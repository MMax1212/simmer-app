"""Fail early on missing deployment inputs; retain simple SQLite development."""
import json
import os
from pathlib import Path
import re
import shutil
import subprocess

import pytest
from pydantic import ValidationError

from app.core.config import Settings

ROOT = Path(__file__).resolve().parents[2]
SECRET = "test-only-not-a-real-secret-0123456789abcdef"
DATABASE = "postgresql://example:example@database.invalid/simmer"


@pytest.fixture(autouse=True)
def isolated_environment(monkeypatch):
    """A developer's shell must not satisfy a missing-input regression by accident."""
    for name in Settings.model_fields:
        monkeypatch.delenv(name.upper(), raising=False)
        monkeypatch.delenv(name, raising=False)


@pytest.mark.parametrize("environment", ["staging", "production"])
@pytest.mark.parametrize("missing", ["database_url", "cors_origins"])
def test_cloud_requires_explicit_database_and_origins(environment, missing):
    values = dict(environment=environment, secret_key=SECRET, database_url=DATABASE,
                  cors_origins=["https://simmer.example"])
    values.pop(missing)
    with pytest.raises(ValidationError, match=missing.upper()):
        Settings(_env_file=None, **values)


# A long public placeholder is still unsuitable for signing real authentication tokens.
@pytest.mark.parametrize("secret", [
    "staging-secret-key-change-in-production-32bytes", " " * 40,
    "change-me-to-a-long-random-string",
])
def test_cloud_rejects_placeholder_secrets(secret):
    with pytest.raises(ValidationError):
        Settings(_env_file=None, environment="staging", secret_key=secret,
                 database_url=DATABASE, cors_origins=[])


def test_cloud_loads_json_origins_and_database_options(monkeypatch):
    values = {
        "ENVIRONMENT": "production", "SECRET_KEY": SECRET, "DATABASE_URL": DATABASE,
        "CORS_ORIGINS": '["https://simmer.example"]', "DB_SSL_MODE": "require",
        "DB_POOL_SIZE": "3", "DB_MAX_OVERFLOW": "2", "DB_POOL_TIMEOUT": "15",
        "DB_POOL_PRE_PING": "true",
    }
    for name, value in values.items():
        monkeypatch.setenv(name, value)
    settings = Settings(_env_file=None)
    assert settings.environment == "production"
    assert settings.cors_origins == ["https://simmer.example"]
    assert "sslmode=require" in settings.normalized_database_url
    assert (settings.db_pool_size, settings.db_max_overflow, settings.db_pool_timeout) == (3, 2, 15)
    assert settings.db_pool_pre_ping is True


# Requiring cloud configuration must not break zero-configuration local development.
def test_development_defaults_remain_available():
    settings = Settings(_env_file=None)
    assert settings.environment == "development"
    assert settings.database_url == "sqlite:///./simmer.db"


def test_compose_requires_inputs_and_forwards_database_options():
    text = (ROOT / "docker-compose.staging.yml").read_text()
    entries = dict(re.findall(r"^      ([A-Z_]+): (.+)$", text, re.MULTILINE))
    assert entries["ENVIRONMENT"] == '"${ENVIRONMENT:-staging}"'
    for name in ["SECRET_KEY", "DATABASE_URL", "CORS_ORIGINS"]:
        assert entries[name].startswith('"${' + name + ':?'), name
    for name in ["DB_SSL_MODE", "DB_POOL_SIZE", "DB_MAX_OVERFLOW",
                 "DB_POOL_TIMEOUT", "DB_POOL_PRE_PING"]:
        assert name in entries
    assert "staging-secret-key-change-in-production-32bytes" not in text


# Actual Compose interpolation needs only the CLI, not a running Docker daemon.
# Settings/mapping cases above still run when a local machine has no Docker CLI.
@pytest.mark.skipif(shutil.which("docker") is None, reason="Docker CLI is not installed")
@pytest.mark.parametrize("missing", [None, "SECRET_KEY", "DATABASE_URL", "CORS_ORIGINS"])
def test_compose_interpolation(missing, tmp_path):
    env = {"PATH": os.environ["PATH"], "HOME": str(tmp_path),
           "ENVIRONMENT": "staging", "SECRET_KEY": SECRET,
           "DATABASE_URL": DATABASE, "CORS_ORIGINS": '["https://simmer.example"]'}
    if missing:
        env.pop(missing)
    empty_env = tmp_path / "empty.env"
    empty_env.write_text("")
    result = subprocess.run(
        ["docker", "compose", "--env-file", str(empty_env), "-f",
         str(ROOT / "docker-compose.staging.yml"), "config", "--format", "json"],
        env=env, capture_output=True, text=True, timeout=30,
    )
    if missing:
        assert result.returncode != 0 and missing in result.stderr
    else:
        assert result.returncode == 0, "Compose config failed; check CLI compatibility"
        values = json.loads(result.stdout)["services"]["backend"]["environment"]
        assert values["ENVIRONMENT"] == "staging"
        # Parse the actual emitted CORS value, not an independently copied example.
        assert json.loads(values["CORS_ORIGINS"]) == ["https://simmer.example"]
        assert values["DATABASE_URL"] == DATABASE

# Bad pool values should be caught during configuration, not on the first DB request.
@pytest.mark.parametrize("values", [
    {"db_pool_size": 0}, {"db_max_overflow": -1}, {"db_pool_timeout": 0},
])
def test_invalid_pool_options_fail_at_startup(values):
    with pytest.raises(ValidationError):
        Settings(_env_file=None, **values)


def test_explicit_same_origin_sqlite_trial_is_allowed():
    settings = Settings(_env_file=None, environment="staging", secret_key=SECRET,
                        database_url="sqlite:////app/data/simmer.db", cors_origins=[])
    assert settings.cors_origins == []
    assert settings.normalized_database_url == "sqlite:////app/data/simmer.db"


# Startup errors can end up in host logs: missing config must not echo supplied secrets.
def test_validation_messages_do_not_echo_secrets_or_connection_strings():
    with pytest.raises(ValidationError) as failure:
        Settings(_env_file=None, environment="production", secret_key=SECRET,
                 database_url=DATABASE)  # Missing explicit CORS should fail.
    assert "input_value" not in str(failure.value)
    assert SECRET not in str(failure.value)
    assert DATABASE not in str(failure.value)

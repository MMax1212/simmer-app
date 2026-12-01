"""Connection configuration and migration wiring, without requiring a PostgreSQL server."""
from pathlib import Path
from unittest.mock import Mock

from alembic import command
from alembic.config import Config
from alembic.migration import MigrationContext
from alembic.script import ScriptDirectory
import pytest
import sqlalchemy
from sqlalchemy.engine import make_url

from app.core.config import Settings, settings

BACKEND = Path(__file__).resolve().parents[1]


# Driver choice must not depend on which SQLAlchemy release happened to be installed.
@pytest.mark.parametrize("prefix", ["postgres", "postgresql", "postgresql+psycopg"])
def test_postgres_urls_select_installed_driver_and_preserve_connection_values(prefix):
    raw = f"{prefix}://chef:p%40ss%2Fword@db.invalid:5433/simmer?connect_timeout=9"
    configured = Settings(_env_file=None, database_url=raw, db_ssl_mode="require")
    url = make_url(configured.normalized_database_url)
    assert url.drivername == "postgresql+psycopg"
    assert (url.username, url.password, url.host, url.port, url.database) == (
        "chef", "p@ss/word", "db.invalid", 5433, "simmer",
    )
    assert url.query["sslmode"] == "require"
    assert url.query["connect_timeout"] == "9"


# Cloud URLs can specify multiple hosts; converting query pairs into a dict loses them.
@pytest.mark.parametrize("ssl", ["", "&sslmode=verify-full"])
def test_normalization_preserves_repeated_query_values_and_explicit_ssl(ssl):
    raw = ("postgresql://chef:password@/simmer?host=one.invalid&host=two.invalid"
           "&connect_timeout=5" + ssl)
    url = make_url(Settings(_env_file=None, database_url=raw,
                            db_ssl_mode="require").normalized_database_url)
    assert url.query["host"] == ("one.invalid", "two.invalid")
    assert url.query["sslmode"] == ("verify-full" if ssl else "require")
    assert url.query["connect_timeout"] == "5"


def test_installed_driver_can_construct_engine_without_opening_a_connection():
    url = Settings(_env_file=None, database_url="postgres://chef:example@db.invalid/simmer")
    engine = sqlalchemy.create_engine(url.normalized_database_url)
    try:
        assert engine.dialect.driver == "psycopg"
        assert engine.dialect.dbapi.__name__ == "psycopg"
    finally:
        engine.dispose()


@pytest.mark.parametrize("raw", ["sqlite:///./local.db", "sqlite:///:memory:"])
def test_sqlite_urls_are_unchanged_by_ssl_or_driver_selection(raw):
    assert Settings(_env_file=None, database_url=raw,
                    db_ssl_mode="require").normalized_database_url == raw


def migration_config() -> Config:
    config = Config(str(BACKEND / "alembic.ini"))
    config.set_main_option("script_location", str(BACKEND / "migrations"))
    return config


# Capture the actual engine URL requested by Alembic. SQLite executes the migrations
# behind the capture so this verifies wiring/schema upgrades, NOT PostgreSQL SQL support.
@pytest.mark.parametrize("override", [None, "postgresql://override:example@other.invalid/other"])
def test_alembic_normalizes_default_and_explicit_urls(monkeypatch, tmp_path, override):
    raw = "postgres://chef:example@db.invalid/simmer"
    monkeypatch.setattr(settings, "database_url", raw)
    monkeypatch.setattr(settings, "db_ssl_mode", "require")
    actual_create_engine = sqlalchemy.create_engine
    destination = f"sqlite:///{tmp_path / 'migration.db'}"
    captured = []

    def capture(url, **kwargs):
        captured.append(url)
        return actual_create_engine(destination, **kwargs)

    monkeypatch.setattr(sqlalchemy, "create_engine", capture)
    config = migration_config()
    if override:
        config.attributes["database_url"] = override
    command.upgrade(config, "head")
    assert len(captured) == 1
    url = make_url(captured[0])
    assert url.drivername == "postgresql+psycopg"
    assert url.host == ("other.invalid" if override else "db.invalid")
    assert url.query["sslmode"] == "require"
    engine = actual_create_engine(destination)
    try:
        with engine.connect() as connection:
            assert MigrationContext.configure(connection).get_current_revision() == (
                ScriptDirectory.from_config(config).get_current_head()
            )
    finally:
        engine.dispose()


# Failed release migrations must still release their connection-pool resources.
def test_alembic_disposes_engine_when_connection_fails(monkeypatch):
    engine = Mock()
    engine.begin.side_effect = RuntimeError("Synthetic connection failure")
    monkeypatch.setattr(sqlalchemy, "create_engine", lambda *args, **kwargs: engine)
    with pytest.raises(RuntimeError, match="Synthetic connection failure"):
        command.upgrade(migration_config(), "head")
    engine.dispose.assert_called_once()


# URL parser exceptions can otherwise echo malformed input in startup/release logs.
@pytest.mark.parametrize("raw", [
    "not-a-url-with-a-secret", "postgresql://chef:secret@db.invalid:bad-port/simmer",
])
def test_invalid_connection_urls_have_generic_errors(raw):
    configured = Settings(_env_file=None, database_url=raw)
    with pytest.raises(ValueError, match="DATABASE_URL is not a valid") as failure:
        _ = configured.normalized_database_url
    assert raw not in str(failure.value)

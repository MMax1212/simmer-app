"""
backend/app/core/config.py — Application Configuration & Cloud Staging Secret Management
========================================================================================
Architectural Context (INF-4.0.2):
In C++ and systems programming, configuring network services requires managing:
  1. Socket endpoints (host, port, protocol)
  2. Transport layer security (TLS/SSL encryption handshakes)
  3. Object pooling (reusing TCP socket connections instead of expensive reconnections)
  4. Environment-gated invariants (asserting strong cryptographic keys in staging/production)

This module uses Pydantic Settings to load and validate these parameters from
environment variables, OS secrets, or local `.env` files.
========================================================================================
"""

from typing import Literal
from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import make_url
from sqlalchemy.exc import ArgumentError


POSTGRES_DRIVER = "postgresql+psycopg"


def normalize_database_url(value: str, ssl_mode: str | None = None) -> str:
    """Use one explicit driver/SSL policy for the app and release migrations.

    SQLAlchemy's URL object preserves encoded credentials and repeated query keys.
    Keeping SQLite strings unchanged preserves relative paths used by local tests.
    """
    raw = value.strip()
    try:
        url = make_url(raw)
    except (ArgumentError, ValueError):
        # Invalid URLs can contain passwords; never include the input in this error.
        raise ValueError("DATABASE_URL is not a valid SQLAlchemy connection URL") from None
    if url.get_backend_name() == "sqlite":
        return raw
    if url.drivername in ("postgres", "postgresql"):
        url = url.set(drivername=POSTGRES_DRIVER)
    if url.get_backend_name() == "postgresql" and ssl_mode and "sslmode" not in url.query:
        url = url.update_query_dict({"sslmode": ssl_mode})
    return url.render_as_string(hide_password=False)


class Settings(BaseSettings):
    """
    Simmer Configuration Class.
    Reads environment variables (case-insensitive) or backend/.env fallback.
    """

    # --------------------------------------------------------------------------
    # Environment Mode
    # --------------------------------------------------------------------------
    # Controls runtime strictness: development, staging, production, or test.
    environment: Literal["development", "staging", "production", "test"] = "development"

    # --------------------------------------------------------------------------
    # Database Connection URI & Pooling Configuration
    # --------------------------------------------------------------------------
    # Default is local SQLite for developer ease.
    # Cloud staging instances (AWS RDS, Neon, Supabase, Render) provide PostgreSQL URIs.
    database_url: str = "sqlite:///./simmer.db"

    # Cloud PostgreSQL SSL Mode:
    # "require" forces encrypted TLS transport over open internet TCP connections.
    # Left as None for local SQLite file connections.
    db_ssl_mode: str | None = None

    # Connection Pooling (C++ Object Pool Pattern):
    # Instead of tearing down and recreating TCP sockets on every HTTP request,
    # SQLAlchemy maintains a persistent pool of open connections.
    # - db_pool_size: Base number of persistent connections kept open in the pool.
    # - db_max_overflow: Maximum additional burst connections allowed under high load.
    # - db_pool_timeout: Maximum seconds an API worker thread will wait for a free connection.
    # - db_pool_pre_ping: Liveness probe ("SELECT 1") before checkout to discard dead sockets.
    db_pool_size: int = Field(default=5, ge=1)
    db_max_overflow: int = Field(default=10, ge=0)
    db_pool_timeout: int = Field(default=30, gt=0)
    db_pool_pre_ping: bool = True

    # --------------------------------------------------------------------------
    # Cryptographic Authentication & Token Secrets
    # --------------------------------------------------------------------------
    # Used by PyJWT to sign and verify HMAC-SHA256 authentication tokens.
    secret_key: str = "dev-only-insecure-secret-change-me"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24

    # --------------------------------------------------------------------------
    # Cross-Origin Resource Sharing (CORS)
    # --------------------------------------------------------------------------
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:80",
        "http://localhost",
    ]

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore",
        case_sensitive=False,
        # Startup validation errors may reach host logs; do not echo input values.
        hide_input_in_errors=True,
    )

    # --------------------------------------------------------------------------
    # URL Normalization & SSL Transport Injection
    # --------------------------------------------------------------------------
    @property
    def normalized_database_url(self) -> str:
        """Apply the shared explicit PostgreSQL driver and optional SSL settings."""
        return normalize_database_url(self.database_url, self.db_ssl_mode)

    # --------------------------------------------------------------------------
    # Security Invariant Enforcement
    # --------------------------------------------------------------------------
    @model_validator(mode="after")
    def validate_production_secrets(self) -> "Settings":
        """
        Prevents critical deployment vulnerabilities:
        In staging and production environments, the service will refuse to boot
        if a published/blank key is used or the key has fewer than 32 characters.
        Length validation does not establish entropy; deployment keys must be random.
        """
        is_cloud_env = self.environment in ("staging", "production")

        if is_cloud_env:
            default_dev_key = "dev-only-insecure-secret-change-me"
            # Published examples and whitespace remain unsafe even when long enough.
            placeholders = {
                default_dev_key, "staging-secret-key-change-in-production-32bytes",
                "change-me-to-a-long-random-string",
            }
            if not self.secret_key.strip() or self.secret_key.strip() in placeholders:
                raise ValueError(
                    f"CRITICAL SECURITY INVARIANT VIOLATION: Environment is '{self.environment}', "
                    "but secret_key is blank or a published placeholder. "
                    "A secure, randomly generated 256-bit secret is required."
                )
            if len(self.secret_key.strip()) < 32:
                raise ValueError(
                    f"CRITICAL SECURITY INVARIANT VIOLATION: Environment is '{self.environment}', "
                    f"but 'secret_key' length is only {len(self.secret_key)} characters. "
                    "Minimum required length is 32 characters for HMAC-SHA256."
                )

            # Cloud boot must never silently select the local database or localhost
            # origins. Explicit SQLite/[] remain possible for an intentional local trial.
            if "database_url" not in self.model_fields_set or not self.database_url.strip():
                raise ValueError(
                    "DATABASE_URL must be explicitly configured for staging/production"
                )
            if "cors_origins" not in self.model_fields_set:
                raise ValueError("CORS_ORIGINS must be explicitly configured as a JSON array")

        return self


# Global singleton settings instance used across backend
settings = Settings()

from alembic import context
from sqlalchemy import create_engine, pool

from app import models  # noqa: F401
from app.core.config import normalize_database_url, settings
from app.core.database import Base

config = context.config
target_metadata = Base.metadata


def run_migrations(connection):
    # Python's SQLite driver otherwise auto-commits DDL before its first write.
    # An explicit transaction lets a failed upgrade restore the original schema/data.
    if connection.dialect.name == "sqlite" and not connection.connection.driver_connection.in_transaction:
        connection.exec_driver_sql("BEGIN")
    context.configure(connection=connection, target_metadata=target_metadata, render_as_batch=True,
                      transactional_ddl=True)
    with context.begin_transaction():
        context.run_migrations()


if context.is_offline_mode():
    raise RuntimeError("Use online migrations so legacy data can be preserved.")
elif config.attributes.get("connection") is not None:
    run_migrations(config.attributes["connection"])
else:
    # Programmatic callers (tests) can explicitly supply their own database URL.
    raw_url = config.attributes.get("database_url", settings.database_url)
    # Overrides still need the same driver/SSL normalization as application startup.
    url = normalize_database_url(raw_url, settings.db_ssl_mode)
    engine = create_engine(url, poolclass=pool.NullPool)
    try:
        with engine.begin() as connection:
            run_migrations(connection)
    finally:
        # A failed release migration must not retain its connection resources.
        engine.dispose()

"""
HabitFlow — Alembic env.py
Connects to Supabase PostgreSQL for schema migrations.

Setup:
    pip install alembic psycopg2-binary
    alembic init alembic
    # Replace alembic/env.py with this file
    alembic revision --autogenerate -m "initial"
    alembic upgrade head
"""
from logging.config import fileConfig
from sqlalchemy import engine_from_config, pool
from alembic import context
import os
from dotenv import load_dotenv

load_dotenv()

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Build Supabase connection URL from env
SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
DB_PASSWORD  = os.environ.get("SUPABASE_DB_PASSWORD", "")
DB_HOST      = SUPABASE_URL.replace("https://", "").replace(".supabase.co", "")

DATABASE_URL = (
    f"postgresql://postgres:{DB_PASSWORD}"
    f"@db.{DB_HOST}.supabase.co:5432/postgres"
)

config.set_main_option("sqlalchemy.url", DATABASE_URL)

target_metadata = None   # set to Base.metadata if using SQLAlchemy ORM


def run_migrations_offline() -> None:
    url = config.get_main_option("sqlalchemy.url")
    context.configure(url=url, target_metadata=target_metadata,
                      literal_binds=True, dialect_opts={"paramstyle": "named"})
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    with connectable.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()

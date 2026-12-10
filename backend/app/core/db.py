"""Database engine and sessions.

SQLite needs three things set on every connection:
- foreign_keys=ON: SQLite ignores foreign keys unless this is on.
- journal_mode=WAL: readers don't block the single writer.
- busy_timeout: wait up to 5 s for a lock instead of failing at once.

We also take over transaction handling from Python's sqlite3 driver (the recipe in
SQLAlchemy's pysqlite docs) so a transaction can start with BEGIN IMMEDIATE. That takes
SQLite's write lock *before* the booking overlap check, so two simultaneous bookings for
the same dates cannot both pass the check.
"""

from collections.abc import Iterator

from sqlalchemy import create_engine, event
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings

BEGIN_MODE_OPTION = "sqlite_begin_mode"


def build_engine(url: str) -> Engine:
    engine = create_engine(url, connect_args={"check_same_thread": False})

    @event.listens_for(engine, "connect")
    def _on_connect(dbapi_connection, _record):
        # Stop the driver from issuing its own BEGIN; we emit it in _on_begin.
        dbapi_connection.isolation_level = None
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.execute("PRAGMA journal_mode=WAL")
        cursor.execute("PRAGMA busy_timeout=5000")
        cursor.close()

    @event.listens_for(engine, "begin")
    def _on_begin(conn):
        mode = conn.get_execution_options().get(BEGIN_MODE_OPTION, "DEFERRED")
        conn.exec_driver_sql(f"BEGIN {mode}")

    return engine


engine = build_engine(get_settings().database_url)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def get_db() -> Iterator[Session]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def begin_immediate(db: Session) -> None:
    """Start a write transaction that holds SQLite's write lock from the first statement.

    Any read-only transaction already open in this session (for example from loading the
    current user) is committed first, so the next transaction can begin IMMEDIATE.
    """
    if db.in_transaction():
        db.commit()
    db.connection(execution_options={BEGIN_MODE_OPTION: "IMMEDIATE"})

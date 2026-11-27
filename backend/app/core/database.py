import logging
from typing import AsyncGenerator
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy import text
from app.core.config import settings

logger = logging.getLogger(__name__)

# Engine configuration with connection pooling and timeouts
engine_args = {
    "echo": False,
    "future": True,
}

if "sqlite" in settings.DATABASE_URL:
    # SQLite-specific settings
    engine_args["connect_args"] = {"check_same_thread": False}
else:
    # PostgreSQL settings
    engine_args["pool_pre_ping"] = True
    engine_args["pool_size"] = 10
    engine_args["max_overflow"] = 20

engine = create_async_engine(settings.DATABASE_URL, **engine_args)

async_session_maker = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Dependency that yields an async database session."""
    async with async_session_maker() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def check_db_connection() -> dict:
    """Verifies relational database connectivity."""
    try:
        async with engine.connect() as conn:
            result = await conn.execute(text("SELECT 1"))
            scalar = result.scalar()
            return {"status": "connected", "ping": scalar}
    except Exception as exc:
        logger.warning(f"Database connection check failed: {exc}")
        return {"status": "disconnected", "error": str(exc)}


async def init_db_tables():
    """Creates database tables defined in SQLAlchemy models if not already existing."""
    from app.models import Base
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    logger.info("Database tables initialized successfully.")

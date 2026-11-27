from fastapi import APIRouter, status
from app.core.config import settings
from app.core.database import check_db_connection

router = APIRouter()


@router.get("/health", status_code=status.HTTP_200_OK)
async def health_check():
    """Application baseline health check."""
    return {
        "status": "healthy",
        "app_name": settings.APP_NAME,
        "environment": settings.APP_ENV,
        "debug": settings.DEBUG,
    }


@router.get("/health/db", status_code=status.HTTP_200_OK)
async def db_health_check():
    """Relational database connectivity probe."""
    db_status = await check_db_connection()
    return {
        "database": db_status,
        "configured_url": settings.DATABASE_URL.split("@")[-1] if "@" in settings.DATABASE_URL else "configured",
    }


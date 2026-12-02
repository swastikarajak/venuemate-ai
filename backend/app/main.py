import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import init_db_tables
from app.api.v1.api import api_router
from app.api.v1.endpoints import locations as locations_endpoint
from app.api.v1.endpoints import venues as venues_endpoint
from app.api.v1.endpoints import ai as ai_endpoint
from app.api.v1.endpoints import recommendations as recommendations_endpoint
from app.api.v1.endpoints import budget as budget_endpoint

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("venuemate")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifecycle event handler for application startup and shutdown."""
    logger.info(f"Starting {settings.APP_NAME} in [{settings.APP_ENV}] mode...")
    try:
        await init_db_tables()
    except Exception as exc:
        logger.warning(f"Could not auto-initialize DB tables on startup (DB may be offline): {exc}")
    yield
    logger.info(f"Shutting down {settings.APP_NAME} gracefully...")


app = FastAPI(
    title=settings.APP_NAME,
    description="Full-stack Agentic AI-powered Event and Venue Booking Platform",
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API routes
app.include_router(api_router, prefix="/api/v1")
app.include_router(locations_endpoint.router, prefix="/api/locations", tags=["Locations"])
app.include_router(venues_endpoint.router, prefix="/api/venues", tags=["Venues"])
app.include_router(ai_endpoint.router, prefix="/api/ai", tags=["Live AI Concierge"])
app.include_router(recommendations_endpoint.router, prefix="/api/recommendations", tags=["Smart Recommendations"])
app.include_router(budget_endpoint.router, prefix="/api/budget", tags=["Budget Optimizer"])


@app.get("/", tags=["Root"])
async def root():
    return {
        "message": f"Welcome to {settings.APP_NAME} API",
        "docs": "/docs",
        "health": "/api/v1/health",
        "venues": "/api/v1/venues",
        "bookings": "/api/v1/bookings",
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "app.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG,
    )

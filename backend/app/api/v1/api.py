from fastapi import APIRouter
from app.api.v1.endpoints import health, venues, bookings, chat, recommendations, budget, vendors, locations, ai

api_router = APIRouter()

# Register core endpoint groups
api_router.include_router(health.router, tags=["Health"])
api_router.include_router(locations.router, prefix="/locations", tags=["Locations"])
api_router.include_router(venues.router, prefix="/venues", tags=["Venues"])
api_router.include_router(bookings.router, prefix="/bookings", tags=["Bookings"])
api_router.include_router(chat.router, prefix="/chat", tags=["AI Concierge Agent"])
api_router.include_router(ai.router, prefix="/ai", tags=["Live AI Concierge"])
api_router.include_router(recommendations.router, prefix="/recommendations", tags=["Smart Recommendations"])
api_router.include_router(budget.router, prefix="/budget", tags=["Budget Optimizer"])
api_router.include_router(vendors.router, prefix="/vendors", tags=["Vendor Marketplace"])

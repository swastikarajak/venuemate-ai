from typing import List, Optional, Dict, Any
from datetime import date
from langchain_core.tools import tool
from sqlalchemy.ext.asyncio import AsyncSession

from app.services.vector_service import vector_service
from app.services.venue_service import VenueService
from app.core.database import async_session_maker


@tool
async def search_venues_semantic(
    query: str,
    top_k: int = 4,
    city: Optional[str] = None,
    max_price: Optional[float] = None,
    min_capacity: Optional[int] = None,
) -> List[Dict[str, Any]]:
    """
    Search venues matching natural language vibe, atmosphere, or event requirements.
    Can optionally filter by city, maximum hourly price, or minimum guest capacity.
    """
    matches = vector_service.search(
        query=query,
        top_k=top_k,
        city=city,
        max_price=max_price,
        min_capacity=min_capacity,
    )

    results = []
    async with async_session_maker() as db:
        for match in matches:
            venue = await VenueService.get_venue_by_id(db=db, venue_id=match["venue_id"])
            if venue:
                results.append({
                    "venue_id": venue.id,
                    "name": venue.name,
                    "slug": venue.slug,
                    "city": venue.city,
                    "state": venue.state,
                    "short_description": venue.short_description,
                    "capacity_min": venue.capacity_min,
                    "capacity_max": venue.capacity_max,
                    "price_per_hour": venue.price_per_hour,
                    "rating": venue.rating,
                    "amenities": [a.name for a in venue.amenities],
                    "similarity_score": match["similarity_score"],
                    "matched_reasons": match["matched_reasons"],
                })
    return results


@tool
async def get_venue_details(venue_id: str) -> Optional[Dict[str, Any]]:
    """
    Retrieve comprehensive details, house rules, cancellation policy, and amenities for a specific venue.
    """
    async with async_session_maker() as db:
        venue = await VenueService.get_venue_by_id(db=db, venue_id=venue_id)
        if not venue:
            return None
        return {
            "id": venue.id,
            "name": venue.name,
            "description": venue.description,
            "short_description": venue.short_description,
            "address": venue.address,
            "city": venue.city,
            "state": venue.state,
            "capacity_min": venue.capacity_min,
            "capacity_max": venue.capacity_max,
            "price_per_hour": venue.price_per_hour,
            "base_booking_fee": venue.base_booking_fee,
            "cleaning_fee": venue.cleaning_fee,
            "rating": venue.rating,
            "rules": venue.rules,
            "cancellation_policy": venue.cancellation_policy,
            "amenities": [{"name": a.name, "category": a.category, "icon": a.icon} for a in venue.amenities],
        }


@tool
async def get_venue_slots(venue_id: str, slot_date: Optional[str] = None) -> List[Dict[str, Any]]:
    """
    Retrieve scheduled operational availability slots for a venue on a given date (YYYY-MM-DD).
    """
    parsed_date = date.fromisoformat(slot_date) if slot_date else None
    async with async_session_maker() as db:
        slots = await VenueService.get_venue_slots(db=db, venue_id=venue_id, slot_date=parsed_date)
        return [
            {
                "id": s.id,
                "date": s.date.isoformat(),
                "start_time": s.start_time.isoformat(),
                "end_time": s.end_time.isoformat(),
                "is_available": s.is_available,
                "custom_hourly_rate": s.custom_hourly_rate,
            }
            for s in slots
        ]

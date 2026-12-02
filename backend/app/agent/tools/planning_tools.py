import logging
import re
from datetime import date, time
from typing import Any, Dict, List, Optional
from langchain_core.tools import tool

import app.core.database as core_db
from app.schemas.booking import PriceQuoteRequest
from app.schemas.budget import BudgetOptimizationRequest
from app.schemas.vendor import VendorRecommendationRequest, VendorSearchRequest
from app.schemas.venue import VenueFilterParams
from app.services.booking_service import BookingService
from app.services.budget_service import budget_service
from app.services.places_service import (
    PlacesServiceError,
    places_service,
)
from app.services.vendor_service import vendor_service
from app.services.venue_service import VenueService

logger = logging.getLogger(__name__)
_VALID_ID_RE = re.compile(r"^[A-Za-z0-9_-]{4,256}$")


def _clean_text(val: Optional[str], max_len: int = 120) -> Optional[str]:
    if val is None:
        return None
    cleaned = val.strip()
    return cleaned[:max_len] if cleaned else None


@tool
async def search_locations(
    query: str,
    lat: Optional[float] = None,
    lng: Optional[float] = None,
    limit: int = 5,
) -> Dict[str, Any]:
    """
    Search real Indian cities, localities, addresses, and landmarks using Google Places API (New).
    Use this when resolving a location name, neighborhood, or landmark into structured place details.
    """
    q = _clean_text(query, 150)
    if not q or len(q) < 2:
        return {"error": "Query must be at least 2 characters.", "suggestions": []}
    bounded_limit = min(max(int(limit), 1), 10)
    try:
        res = await places_service.autocomplete_locations(query=q, lat=lat, lng=lng, limit=bounded_limit)
        return res.model_dump()
    except PlacesServiceError as exc:
        return {"error": str(exc), "suggestions": [], "query": q}


@tool
async def search_real_venues(
    location: Optional[str] = None,
    lat: Optional[float] = None,
    lng: Optional[float] = None,
    radius_meters: int = 15000,
    event_type: Optional[str] = None,
    category: Optional[str] = None,
    keyword: Optional[str] = None,
    limit: int = 6,
) -> Dict[str, Any]:
    """
    Search both Eventora Verified DB venues and live Google Places hotels, banquet halls,
    wedding venues, conference centres, resorts, and restaurants.
    Google Places results have unverified pricing/capacity marked 'Needs confirmation'.
    """
    loc = _clean_text(location, 120)
    kw = _clean_text(keyword, 120)
    ev = _clean_text(event_type, 50)
    cat = _clean_text(category, 50)
    bounded_limit = min(max(int(limit), 1), 10)
    bounded_radius = min(max(int(radius_meters), 500), 50000)

    verified: List[Dict[str, Any]] = []
    async with core_db.async_session_maker() as db:
        db_venues = await VenueService.list_venues(
            db=db,
            params=VenueFilterParams(city=loc, search_query=kw),
        )
        for v in db_venues[:bounded_limit]:
            verified.append({
                "venue_id": v.id,
                "name": v.name,
                "source": "eventora_verified",
                "bookable_directly": True,
                "city": v.city,
                "state": v.state,
                "address": v.address,
                "capacity_min": v.capacity_min,
                "capacity_max": v.capacity_max,
                "price_per_hour": v.price_per_hour,
                "rating": v.rating,
                "reviews_count": v.reviews_count,
                "amenities": [a.name for a in getattr(v, "amenities", [])],
                "availability_status": "Real-time slots available",
            })

    google_places: List[Dict[str, Any]] = []
    google_warning: Optional[str] = None
    try:
        real_places = await places_service.search_real_venues(
            location=loc,
            lat=lat,
            lng=lng,
            radius_meters=bounded_radius,
            event_type=ev,
            category=cat,
            keyword=kw,
            limit=bounded_limit,
        )
        for p in real_places:
            google_places.append({
                "venue_id": p.place_id or p.id,
                "place_id": p.place_id,
                "name": p.name,
                "source": p.source,
                "bookable_directly": False,
                "city": p.city,
                "state": p.state,
                "address": p.address,
                "coordinates": p.coordinates.model_dump() if p.coordinates else None,
                "google_maps_uri": p.google_maps_uri,
                "website_uri": p.website_uri,
                "phone_number": p.phone_number,
                "primary_type_display": p.primary_type_display,
                "rating": p.rating,
                "reviews_count": p.reviews_count,
                "capacity_min": None,
                "capacity_max": None,
                "capacity_status": "Needs confirmation",
                "price_per_hour": None,
                "pricing_status": "Needs confirmation",
                "availability_status": "Needs confirmation",
            })
    except PlacesServiceError as exc:
        google_warning = str(exc)

    return {
        "location": loc,
        "event_type": ev,
        "verified_venues": verified,
        "google_places_venues": google_places,
        "google_warning": google_warning,
        "total_found": len(verified) + len(google_places),
    }


@tool
async def get_venue_details(venue_id: str) -> Dict[str, Any]:
    """
    Retrieve detailed metadata for either an Eventora Verified venue ID or a Google Place ID.
    Never fabricates missing capacity, price, or availability fields.
    """
    vid = _clean_text(venue_id, 256)
    if not vid or not _VALID_ID_RE.match(vid):
        return {"error": "Invalid venue or place ID format."}

    async with core_db.async_session_maker() as db:
        db_venue = await VenueService.get_venue_by_id(db=db, venue_id=vid)
        if db_venue:
            return {
                "venue_id": db_venue.id,
                "source": "eventora_verified",
                "bookable_directly": True,
                "name": db_venue.name,
                "address": db_venue.address,
                "city": db_venue.city,
                "state": db_venue.state,
                "capacity_min": db_venue.capacity_min,
                "capacity_max": db_venue.capacity_max,
                "price_per_hour": db_venue.price_per_hour,
                "base_booking_fee": db_venue.base_booking_fee,
                "cleaning_fee": db_venue.cleaning_fee,
                "rating": db_venue.rating,
                "reviews_count": db_venue.reviews_count,
                "amenities": [a.name for a in getattr(db_venue, "amenities", [])],
                "rules": db_venue.rules,
                "cancellation_policy": db_venue.cancellation_policy,
            }

    try:
        real_detail = await places_service.get_real_venue_details(vid)
        return real_detail.model_dump()
    except PlacesServiceError as exc:
        return {"error": str(exc), "venue_id": vid}


@tool
async def compare_venues(venue_ids: List[str]) -> Dict[str, Any]:
    """
    Compare up to 3 venues (Eventora Verified and/or Google Place IDs) side by side
    using only factual, non-fabricated attributes.
    """
    if not venue_ids:
        return {"error": "Provide 1 to 3 venue IDs to compare.", "venues": []}
    cleaned_ids = [vid.strip() for vid in venue_ids[:3] if vid and _VALID_ID_RE.match(vid.strip())]
    if not cleaned_ids:
        return {"error": "No valid venue IDs provided.", "venues": []}

    compared: List[Dict[str, Any]] = []
    for vid in cleaned_ids:
        details = await get_venue_details.ainvoke({"venue_id": vid})
        if "error" not in details:
            compared.append({
                "venue_id": details.get("venue_id") or details.get("id") or vid,
                "name": details.get("name"),
                "source": details.get("source"),
                "bookable_directly": details.get("bookable_directly", False),
                "city": details.get("city"),
                "address": details.get("address"),
                "rating": details.get("rating"),
                "reviews_count": details.get("reviews_count"),
                "capacity_min": details.get("capacity_min"),
                "capacity_max": details.get("capacity_max"),
                "capacity_status": details.get("capacity_status") or (
                    f"{details.get('capacity_min')} - {details.get('capacity_max')}"
                    if details.get("capacity_max") else "Needs confirmation"
                ),
                "price_per_hour": details.get("price_per_hour"),
                "pricing_status": details.get("pricing_status") or (
                    f"₹{details.get('price_per_hour'):,.0f}/hr"
                    if details.get("price_per_hour") is not None else "Needs confirmation"
                ),
                "availability_status": details.get("availability_status") or (
                    "Real-time slots available" if details.get("bookable_directly") else "Needs confirmation"
                ),
                "google_maps_uri": details.get("google_maps_uri"),
                "phone_number": details.get("phone_number"),
            })
    return {"compared_count": len(compared), "venues": compared}


@tool
async def calculate_event_budget(
    event_type: str = "corporate",
    total_budget: float = 350000.0,
    guest_count: int = 150,
    location: Optional[str] = "Indore",
    duration_hours: float = 6.0,
    catering_tier: str = "standard",
    decor_tier: str = "standard",
    equipment_tier: str = "standard",
) -> Dict[str, Any]:
    """
    Deterministically calculate an optimized INR (₹) event budget breakdown and Plan A/B/C
    scenarios across Venue, Catering, Decor, AV/Equipment, Photography, Entertainment, Taxes, and Contingency.
    """
    safe_budget = max(float(total_budget), 5000.0)
    safe_guests = min(max(int(guest_count), 10), 10000)
    safe_hours = min(max(float(duration_hours), 1.0), 24.0)
    ev = (_clean_text(event_type, 40) or "corporate").lower()
    if ev not in ["wedding", "hackathon", "corporate", "birthday", "conference", "exhibition", "cultural"]:
        ev = "corporate"

    req = BudgetOptimizationRequest(
        event_type=ev,
        location=_clean_text(location, 100) or "Indore",
        guest_count=safe_guests,
        total_budget=safe_budget,
        duration_hours=safe_hours,
        catering_tier=catering_tier if catering_tier in ("none", "standard", "premium", "royal") else "standard",
        decor_tier=decor_tier if decor_tier in ("minimal", "standard", "lavish") else "standard",
        equipment_tier=equipment_tier if equipment_tier in ("basic", "standard", "high_tech") else "standard",
    )

    async with core_db.async_session_maker() as db:
        venues = await VenueService.list_venues(db=db, params=VenueFilterParams(city=req.location))
        if not venues:
            venues = await VenueService.list_venues(db=db, params=VenueFilterParams())
        result = budget_service.optimize_budget(venues=venues, request=req)
        return result.model_dump()


@tool
async def search_vendors(
    event_type: str = "corporate",
    city: Optional[str] = None,
    category: Optional[str] = None,
    guest_count: int = 150,
    budget: Optional[float] = None,
) -> Dict[str, Any]:
    """
    Search Eventora's verified Indian event vendor marketplace (catering, decor, AV/tech,
    photography, DJ/sound, security, transport) with INR (₹) pricing.
    """
    ev = (_clean_text(event_type, 40) or "corporate").lower()
    if ev not in ["wedding", "hackathon", "corporate", "birthday", "conference", "exhibition", "cultural"]:
        ev = "corporate"
    cleaned_city = _clean_text(city, 100)
    cleaned_cat = _clean_text(category, 60)

    async with core_db.async_session_maker() as db:
        if cleaned_cat:
            vendors = await vendor_service.search_vendors(
                db=db,
                params=VendorSearchRequest(category=cleaned_cat, city=cleaned_city),
            )
            return {
                "vendors": [v.model_dump() for v in vendors[:6]],
                "total": len(vendors),
                "source": "eventora_vendor_marketplace",
            }
        rec = await vendor_service.recommend_vendors(
            db=db,
            request=VendorRecommendationRequest(
                event_type=ev,
                city=cleaned_city,
                guest_count=min(max(int(guest_count), 10), 10000),
                budget=budget or 350000.0,
            ),
        )
        return {
            "vendors": [r.vendor.model_dump() for r in rec.recommendations[:6]],
            "total": len(rec.recommendations),
            "source": "eventora_vendor_marketplace",
        }


@tool
async def check_venue_availability(
    venue_id: str,
    booking_date: Optional[str] = None,
    start_time: Optional[str] = None,
    end_time: Optional[str] = None,
    guest_count: Optional[int] = None,
) -> Dict[str, Any]:
    """
    Verify real-time calendar slot availability and exact quote ONLY for Eventora Verified DB venues.
    External Google Places venues are strictly marked as unverified ('Needs confirmation').
    """
    vid = _clean_text(venue_id, 256)
    if not vid or not _VALID_ID_RE.match(vid):
        return {"error": "Invalid venue ID."}

    async with core_db.async_session_maker() as db:
        db_venue = await VenueService.get_venue_by_id(db=db, venue_id=vid)
        if not db_venue:
            return {
                "venue_id": vid,
                "source": "google_places",
                "bookable_directly": False,
                "is_available": None,
                "availability_status": "Needs confirmation directly with venue",
                "message": "This venue is from Google Places and does not expose live booking slots on Eventora.",
            }

        parsed_date = None
        if booking_date:
            try:
                parsed_date = date.fromisoformat(booking_date.strip())
            except ValueError:
                return {"error": "booking_date must be YYYY-MM-DD."}

        slots = await VenueService.get_venue_slots(db=db, venue_id=vid, slot_date=parsed_date)
        slot_summaries = [
            {
                "date": s.date.isoformat(),
                "start_time": s.start_time.isoformat(),
                "end_time": s.end_time.isoformat(),
                "is_available": s.is_available,
            }
            for s in slots[:10]
        ]

        quote_data = None
        if parsed_date and start_time and end_time:
            try:
                q_req = PriceQuoteRequest(
                    venue_id=vid,
                    booking_date=parsed_date,
                    start_time=time.fromisoformat(start_time.strip()),
                    end_time=time.fromisoformat(end_time.strip()),
                    guest_count=guest_count or db_venue.capacity_min,
                )
                quote = await BookingService.create_quote(db=db, request=q_req)
                quote_data = quote.model_dump(mode="json")
            except Exception as exc:
                quote_data = {"error": str(exc)}

        return {
            "venue_id": db_venue.id,
            "venue_name": db_venue.name,
            "source": "eventora_verified",
            "bookable_directly": True,
            "slots_checked": len(slot_summaries),
            "slots": slot_summaries,
            "quote": quote_data,
        }


@tool
async def retrieve_venue_policies(venue_id: str) -> Dict[str, Any]:
    """
    Retrieve house rules, restrictions, and cancellation policy for a venue.
    """
    vid = _clean_text(venue_id, 256)
    if not vid or not _VALID_ID_RE.match(vid):
        return {"error": "Invalid venue ID."}

    async with core_db.async_session_maker() as db:
        db_venue = await VenueService.get_venue_by_id(db=db, venue_id=vid)
        if db_venue:
            return {
                "venue_id": db_venue.id,
                "venue_name": db_venue.name,
                "source": "eventora_verified",
                "rules": db_venue.rules,
                "cancellation_policy": db_venue.cancellation_policy,
            }

    return {
        "venue_id": vid,
        "source": "google_places",
        "rules": ["Needs confirmation directly with venue"],
        "cancellation_policy": "Needs confirmation directly with venue",
    }


@tool
async def generate_event_blueprint(
    event_type: str = "corporate",
    guest_count: int = 150,
    location: str = "Indore",
    duration_hours: float = 6.0,
    total_budget: Optional[float] = None,
) -> Dict[str, Any]:
    """
    Generate a structured operational event blueprint including run-of-show timeline,
    space zones, essential vendor checklist, and logistics recommendations.
    """
    ev = (_clean_text(event_type, 40) or "corporate").lower()
    guests = min(max(int(guest_count), 10), 10000)
    hours = min(max(float(duration_hours), 1.0), 48.0)

    timelines = {
        "wedding": [
            "T-120 min: Vendor load-in, floral mandap check & sound test",
            "T-30 min: Baraat / welcome refreshments & valet marshals active",
            "00:00 - 01:30: Welcome ceremony & cocktail networking",
            "01:30 - 03:30: Main wedding rituals / Sangeet performances",
            "03:30 - 05:30: Royal multi-cuisine buffet & dessert pavilion",
            "05:30 - 06:00: Send-off & venue handover",
        ],
        "hackathon": [
            "Hour 0: Registration, badge check-in & Wi-Fi credential test",
            "Hour 1: Opening keynote, problem tracks & API briefing",
            "Hour 2 - 18: Sprint coding blocks + mentor check-ins + midnight caffeine bar",
            "Hour 19 - 21: Code freeze, pitch deck upload & AV mic check",
            "Hour 21 - 23: Live demo stage judging",
            "Hour 23 - 24: Awards & closing",
        ],
    }
    default_timeline = [
        "T-90 min: AV check, stage lighting & catering staging",
        "00:00 - 00:45: Guest registration & welcome tea/coffee",
        "00:45 - 03:00: Main plenary / celebration program",
        "03:00 - 04:30: Luncheon / dinner banquet & networking",
        "04:30 - 06:00: Closing remarks & teardown",
    ]

    checklists = {
        "wedding": ["Mandap & Floral Decor", "Full-Service Catering & Chaat Counters", "Photography & Drone Crew", "Valet & Guest Shuttles", "Weather Backup Canopy"],
        "hackathon": ["Redundant 1 Gbps Wi-Fi", "16A Power Strips per Table", "4K Stage Projection", "24/7 Catering & Espresso Bar", "Overnight Security"],
        "corporate": ["Plenary Sound & Lapel Mics", "Breakout Rooms", "High-Speed Wi-Fi", "Executive Plated Lunch", "Registration Desk"],
    }

    return {
        "event_type": ev,
        "location": _clean_text(location, 100) or "Indore",
        "guest_count": guests,
        "duration_hours": hours,
        "budget_inr": total_budget,
        "timeline": timelines.get(ev, default_timeline),
        "essential_checklist": checklists.get(ev, checklists["corporate"]),
        "logistics_note": f"Recommended minimum hall capacity: {int(guests * 1.15)} pax for comfortable circulation.",
    }


PLANNING_TOOLS = [
    search_locations,
    search_real_venues,
    get_venue_details,
    compare_venues,
    calculate_event_budget,
    search_vendors,
    check_venue_availability,
    retrieve_venue_policies,
    generate_event_blueprint,
]

PLANNING_TOOLS_BY_NAME = {t.name: t for t in PLANNING_TOOLS}

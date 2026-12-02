from datetime import date
from typing import List, Optional, Literal
from fastapi import APIRouter, Depends, Query, HTTPException, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rate_limit import create_rate_limiter
from app.schemas.venue import (
    VenueRead,
    VenueDetailRead,
    AvailabilitySlotRead,
    VenueFilterParams,
    UnifiedVenueResult,
    VenueSearchRequest,
    VenueSearchResponse,
    RealVenueDetail,
    AmenityRead,
)
from app.schemas.search import SemanticSearchRequest, SemanticSearchResponse, SemanticVenueMatch
from app.services.venue_service import VenueService
from app.services.vector_service import vector_service
from app.services.places_service import (
    places_service,
    PlacesConfigError,
    PlacesRateLimitError,
    PlacesUpstreamError,
    PlacesValidationError,
)

router = APIRouter()
_venue_search_rate_limit = create_rate_limiter("venues_search", window_seconds=60)


def _db_venue_to_unified(v: VenueRead) -> UnifiedVenueResult:
    """Converts an Eventora Verified DB venue into UnifiedVenueResult."""
    amenities = [
        AmenityRead.model_validate(a) for a in (getattr(v, "amenities", None) or [])
    ]
    return UnifiedVenueResult(
        id=v.id,
        place_id=None,
        source="eventora_verified",
        bookable_directly=True,
        name=v.name,
        slug=v.slug,
        short_description=v.short_description,
        description=v.description,
        address=v.address,
        city=v.city,
        state=v.state,
        postal_code=v.postal_code,
        coordinates=None,
        google_maps_uri=None,
        website_uri=None,
        phone_number=None,
        primary_type_display="Eventora Verified Venue",
        place_types=["eventora_verified"],
        capacity_min=v.capacity_min,
        capacity_max=v.capacity_max,
        capacity_status=f"{v.capacity_min} - {v.capacity_max} guests (Verified)",
        price_per_hour=v.price_per_hour,
        pricing_status=f"₹{v.price_per_hour:,.0f}/hr (Verified)",
        availability_status="Real-time slots available",
        rating=v.rating,
        reviews_count=v.reviews_count,
        images=list(v.images or []),
        photos=[],
        amenities=amenities,
        facilities_status="Verified facilities" if amenities else "Not listed",
        rules=list(v.rules or []),
        cancellation_policy=v.cancellation_policy,
        opening_hours=[],
    )


async def _execute_unified_venue_search(
    db: AsyncSession,
    req: VenueSearchRequest,
) -> VenueSearchResponse:
    verified_results: List[UnifiedVenueResult] = []
    google_results: List[UnifiedVenueResult] = []
    warning: Optional[str] = None

    if req.source in ("all", "eventora_verified"):
        db_params = VenueFilterParams(
            city=req.location,
            search_query=req.keyword,
        )
        db_venues = await VenueService.list_venues(db=db, params=db_params)
        verified_results = [_db_venue_to_unified(v) for v in db_venues]

    if req.source in ("all", "google_places"):
        try:
            google_results = await places_service.search_real_venues(
                location=req.location,
                lat=req.lat,
                lng=req.lng,
                radius_meters=req.radius_meters,
                event_type=req.event_type,
                category=req.category,
                keyword=req.keyword,
                limit=req.limit,
            )
            if any(v.source == "openstreetmap" for v in google_results):
                warning = "Showing live OpenStreetMap real-world venues (set GOOGLE_PLACES_API_KEY in backend/.env for Google Places photos & ratings)."
        except PlacesConfigError as exc:
            if req.source == "google_places":
                raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc))
            warning = str(exc)
        except PlacesRateLimitError as exc:
            if req.source == "google_places":
                raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(exc))
            warning = str(exc)
        except PlacesValidationError as exc:
            if req.source == "google_places":
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
            warning = str(exc)
        except PlacesUpstreamError as exc:
            if req.source == "google_places":
                raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc))
            warning = str(exc)

    combined = verified_results + google_results
    query_label = " ".join(
        p for p in [req.keyword, req.category, req.event_type, req.location] if p
    ) or "India event venues"

    return VenueSearchResponse(
        query=query_label,
        location=req.location,
        source_filter=req.source,
        total=len(combined),
        verified_count=len(verified_results),
        google_places_count=len(google_results),
        warning=warning,
        venues=combined,
    )


@router.get("", response_model=List[VenueRead], status_code=status.HTTP_200_OK)
async def list_venues(
    city: Optional[str] = Query(None, description="Filter by city name"),
    min_capacity: Optional[int] = Query(None, ge=1, description="Minimum venue capacity required"),
    max_capacity: Optional[int] = Query(None, ge=1, description="Maximum venue capacity"),
    max_price: Optional[float] = Query(None, ge=0, description="Maximum hourly rate"),
    search_query: Optional[str] = Query(None, description="Search keyword in name, description, city"),
    sort_by: Optional[str] = Query("rating_desc", description="Sort by: rating_desc, price_asc, price_desc, capacity_desc"),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve venues matching relational criteria."""
    params = VenueFilterParams(
        city=city,
        min_capacity=min_capacity,
        max_capacity=max_capacity,
        max_price=max_price,
        search_query=search_query,
        sort_by=sort_by,
    )
    return await VenueService.list_venues(db=db, params=params)


@router.get(
    "/search",
    response_model=VenueSearchResponse,
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(_venue_search_rate_limit)],
)
async def search_venues_get(
    location: Optional[str] = Query(None, max_length=150),
    lat: Optional[float] = Query(None, ge=-90.0, le=90.0),
    lng: Optional[float] = Query(None, ge=-180.0, le=180.0),
    radius_meters: int = Query(15000, ge=500, le=50000),
    event_type: Optional[str] = Query(None, max_length=64),
    category: Optional[str] = Query(None, max_length=64),
    keyword: Optional[str] = Query(None, max_length=150),
    source: Literal["all", "eventora_verified", "google_places"] = Query("all"),
    limit: int = Query(12, ge=1, le=20),
    db: AsyncSession = Depends(get_db),
):
    """Search Eventora Verified DB and/or live Google Places hotels, banquet halls, and event venues."""
    req = VenueSearchRequest(
        location=location,
        lat=lat,
        lng=lng,
        radius_meters=radius_meters,
        event_type=event_type,
        category=category,
        keyword=keyword,
        source=source,
        limit=limit,
    )
    return await _execute_unified_venue_search(db=db, req=req)


@router.post(
    "/search",
    response_model=VenueSearchResponse,
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(_venue_search_rate_limit)],
)
async def search_venues_post(
    request: VenueSearchRequest,
    db: AsyncSession = Depends(get_db),
):
    """POST variant for searching Eventora Verified DB and/or live Google Places venues."""
    return await _execute_unified_venue_search(db=db, req=request)


@router.get(
    "/photos/media",
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(_venue_search_rate_limit)],
)
async def proxy_place_photo(
    name: str = Query(..., min_length=10, max_length=600, description="Google Places photo resource name"),
    max_width_px: int = Query(800, ge=100, le=1600),
):
    """Secure backend proxy for Google Places photos; keeps API keys out of frontend URLs."""
    try:
        content, media_type = await places_service.fetch_place_photo(photo_name=name, max_width_px=max_width_px)
        return Response(
            content=content,
            media_type=media_type,
            headers={"Cache-Control": "public, max-age=86400"},
        )
    except PlacesConfigError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc))
    except PlacesValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    except PlacesRateLimitError as exc:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(exc))
    except PlacesUpstreamError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc))


@router.post("/search/semantic", response_model=SemanticSearchResponse, status_code=status.HTTP_200_OK)
async def semantic_search_venues(
    request: SemanticSearchRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Hybrid Vector Search:
    Queries ChromaDB semantic vector embeddings combined with relational metadata filters.
    """
    matches = vector_service.search(
        query=request.query,
        top_k=request.top_k,
        city=request.city,
        min_capacity=request.min_capacity,
        max_capacity=request.max_capacity,
        max_price=request.max_price,
    )

    results: List[SemanticVenueMatch] = []
    for match in matches:
        venue = await VenueService.get_venue_by_id(db=db, venue_id=match["venue_id"])
        if venue:
            results.append(
                SemanticVenueMatch(
                    venue=venue,
                    similarity_score=match["similarity_score"],
                    distance=match["distance"],
                    matched_reasons=match["matched_reasons"],
                )
            )

    return SemanticSearchResponse(
        query=request.query,
        total_matches=len(results),
        results=results,
    )


@router.get(
    "/{place_id}/details",
    response_model=RealVenueDetail,
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(_venue_search_rate_limit)],
)
async def get_venue_or_place_details(
    place_id: str,
    db: AsyncSession = Depends(get_db),
):
    """
    Unified details endpoint supporting both Eventora Verified venue IDs and Google Place IDs.
    Strictly preserves unverified status for Google Places results without fabricating capacity or pricing.
    """
    db_venue = await VenueService.get_venue_by_id(db=db, venue_id=place_id)
    if db_venue:
        unified = _db_venue_to_unified(db_venue)
        slots = [
            AvailabilitySlotRead.model_validate(s)
            for s in (getattr(db_venue, "slots", None) or [])
        ]
        return RealVenueDetail(
            **unified.model_dump(),
            slots=slots,
            business_status="OPERATIONAL",
            attribution_required=False,
        )

    try:
        return await places_service.get_real_venue_details(place_id)
    except PlacesConfigError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc))
    except PlacesValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    except PlacesRateLimitError as exc:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(exc))
    except PlacesUpstreamError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc))


@router.get("/{venue_id}", response_model=VenueDetailRead, status_code=status.HTTP_200_OK)
async def get_venue(
    venue_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Retrieve comprehensive venue detail including upcoming availability slots and amenities."""
    venue = await VenueService.get_venue_by_id(db=db, venue_id=venue_id)
    if not venue:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Venue with id '{venue_id}' not found",
        )
    return venue


@router.get("/{venue_id}/slots", response_model=List[AvailabilitySlotRead], status_code=status.HTTP_200_OK)
async def get_venue_slots(
    venue_id: str,
    slot_date: Optional[date] = Query(None, description="Filter slots for a specific date (YYYY-MM-DD)"),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve operational availability slots for a venue."""
    return await VenueService.get_venue_slots(db=db, venue_id=venue_id, slot_date=slot_date)

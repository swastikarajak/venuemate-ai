from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.rate_limit import create_rate_limiter
from app.schemas.location import LocationDetail, LocationSearchResponse
from app.services.places_service import (
    PlacesConfigError,
    PlacesRateLimitError,
    PlacesUpstreamError,
    PlacesValidationError,
    places_service,
)

router = APIRouter()
_rate_limit = create_rate_limiter("locations", window_seconds=60)


def _map_places_error(exc: Exception) -> HTTPException:
    if isinstance(exc, PlacesConfigError):
        return HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc))
    if isinstance(exc, PlacesValidationError):
        return HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    if isinstance(exc, PlacesRateLimitError):
        return HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(exc))
    if isinstance(exc, PlacesUpstreamError):
        return HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc))
    return HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Unexpected location search error.")


@router.get(
    "/search",
    response_model=LocationSearchResponse,
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(_rate_limit)],
)
async def search_locations(
    q: str = Query(..., min_length=2, max_length=150, description="City, locality, address, or landmark query"),
    session_token: Optional[str] = Query(None, max_length=128, description="Places autocomplete session token"),
    lat: Optional[float] = Query(None, ge=-90.0, le=90.0, description="Optional latitude bias"),
    lng: Optional[float] = Query(None, ge=-180.0, le=180.0, description="Optional longitude bias"),
    limit: int = Query(8, ge=1, le=10, description="Maximum number of suggestions"),
):
    """Real-world location autocomplete powered by Google Places API (New)."""
    try:
        return await places_service.autocomplete_locations(
            query=q,
            session_token=session_token,
            lat=lat,
            lng=lng,
            limit=limit,
        )
    except Exception as exc:
        raise _map_places_error(exc)


@router.get(
    "/{place_id}",
    response_model=LocationDetail,
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(_rate_limit)],
)
async def get_location_details(
    place_id: str,
    session_token: Optional[str] = Query(None, max_length=128, description="Places autocomplete session token"),
):
    """Resolve a Google Place ID into formatted address, city, state, and exact coordinates."""
    try:
        return await places_service.get_location_details(place_id=place_id, session_token=session_token)
    except Exception as exc:
        raise _map_places_error(exc)

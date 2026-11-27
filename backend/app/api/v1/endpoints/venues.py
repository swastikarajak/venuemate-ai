from datetime import date
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.venue import VenueRead, VenueDetailRead, AvailabilitySlotRead, VenueFilterParams
from app.schemas.search import SemanticSearchRequest, SemanticSearchResponse, SemanticVenueMatch
from app.services.venue_service import VenueService
from app.services.vector_service import vector_service

router = APIRouter()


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

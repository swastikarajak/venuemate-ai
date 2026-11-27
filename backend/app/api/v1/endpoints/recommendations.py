import logging
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.schemas.recommendation import (
    VenueRecommendationRequest,
    VenueRecommendationResponse,
    RecommendationFeedbackCreate,
    RecommendationFeedbackRead,
)
from app.schemas.venue import VenueFilterParams
from app.services.venue_service import VenueService
from app.services.ranking_service import ranking_service
from app.models.feedback import RecommendationFeedback

router = APIRouter()
logger = logging.getLogger(__name__)


@router.post("/venues", response_model=VenueRecommendationResponse, status_code=status.HTTP_200_OK)
async def recommend_venues(
    request: VenueRecommendationRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Smart Venue Recommendation & Ranking API.
    Computes deterministic multi-criteria scores (Budget, Capacity, Facilities, Location, Availability, Suitability)
    and produces grounded rationale ('why_recommended' and 'missing_requirements').
    """
    # Retrieve active venues matching broad filters
    params = VenueFilterParams(
        city=request.location,
        min_capacity=None,  # let ranking engine score and penalize under/over-capacity
    )
    all_venues = await VenueService.list_venues(db=db, params=params)

    # If city filter was specific and returned 0 venues, fall back to all venues for regional ranking
    if not all_venues and request.location:
        all_venues = await VenueService.list_venues(db=db, params=VenueFilterParams())

    # Fetch slots for venues if event_date provided
    slots_by_venue = {}
    if request.event_date:
        for v in all_venues:
            slots = await VenueService.get_venue_slots(db=db, venue_id=v.id, target_date=None)
            slots_by_venue[v.id] = slots

    # Execute deterministic ranking
    ranked_results = ranking_service.rank_venues(
        venues=all_venues,
        request=request,
        slots_by_venue=slots_by_venue,
    )

    return VenueRecommendationResponse(
        event_type=request.event_type,
        location=request.location,
        guest_count=request.guest_count,
        budget=request.budget,
        total_evaluated=len(all_venues),
        results=ranked_results,
    )


@router.post("/venues/{venue_id}/feedback", response_model=RecommendationFeedbackRead, status_code=status.HTTP_201_CREATED)
async def submit_venue_recommendation_feedback(
    venue_id: str,
    feedback: RecommendationFeedbackCreate,
    db: AsyncSession = Depends(get_db),
):
    """
    Submits user recommendation feedback (RELEVANT, NOT_RELEVANT, TOO_EXPENSIVE, LOCATION_UNSUITABLE, MISSING_FACILITIES, SAVED, BOOKED).
    Stores feedback to power analytics and future Learning-to-Rank models.
    """
    # Verify venue exists
    venue = await VenueService.get_venue_by_id(db=db, venue_id=venue_id)
    if not venue:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Venue with id '{venue_id}' not found.",
        )

    record = RecommendationFeedback(
        venue_id=venue_id,
        user_id=feedback.user_id or "guest_user",
        event_plan_id=feedback.event_plan_id,
        feedback_type=feedback.feedback_type.upper(),
        rating=feedback.rating,
        feedback_notes=feedback.feedback_notes,
    )
    db.add(record)
    await db.commit()
    await db.refresh(record)

    return RecommendationFeedbackRead(
        id=record.id,
        venue_id=record.venue_id,
        feedback_type=record.feedback_type,
        rating=record.rating,
        feedback_notes=record.feedback_notes,
        created_at=record.created_at.isoformat(),
    )


@router.get("/venues/{venue_id}/feedback", response_model=List[RecommendationFeedbackRead], status_code=status.HTTP_200_OK)
async def list_venue_feedback(
    venue_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Lists audit feedback for a specific venue."""
    stmt = select(RecommendationFeedback).where(RecommendationFeedback.venue_id == venue_id)
    result = await db.execute(stmt)
    records = result.scalars().all()

    return [
        RecommendationFeedbackRead(
            id=r.id,
            venue_id=r.venue_id,
            feedback_type=r.feedback_type,
            rating=r.rating,
            feedback_notes=r.feedback_notes,
            created_at=r.created_at.isoformat(),
        )
        for r in records
    ]

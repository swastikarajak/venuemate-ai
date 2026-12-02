import json
import logging
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from langchain_core.messages import HumanMessage, SystemMessage
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.schemas.recommendation import (
    VenueRecommendationRequest,
    VenueRecommendationResponse,
    VenueCompareRequest,
    VenueCompareResponse,
    RecommendationFeedbackCreate,
    RecommendationFeedbackRead,
)
from app.schemas.venue import VenueFilterParams
from app.services.ai_provider import AIProviderError, get_llm_provider
from app.services.places_service import PlacesServiceError, places_service
from app.services.venue_service import VenueService
from app.services.ranking_service import ranking_service
from app.models.feedback import RecommendationFeedback

router = APIRouter()
logger = logging.getLogger(__name__)


async def _run_recommendations(request: VenueRecommendationRequest, db: AsyncSession) -> VenueRecommendationResponse:
    params = VenueFilterParams(city=request.location, min_capacity=None)
    all_venues: List[Any] = list(await VenueService.list_venues(db=db, params=params))

    if not all_venues and request.location:
        all_venues = list(await VenueService.list_venues(db=db, params=VenueFilterParams()))

    slots_by_venue = {}
    if request.event_date:
        for v in all_venues:
            slots = await VenueService.get_venue_slots(db=db, venue_id=v.id, slot_date=None)
            slots_by_venue[v.id] = slots

    warning: Optional[str] = None
    if request.include_google_places:
        try:
            gp_venues = await places_service.search_real_venues(
                location=request.location,
                lat=request.lat,
                lng=request.lng,
                radius_meters=request.radius_meters,
                event_type=request.event_type if request.event_type != "general" else None,
                limit=8,
            )
            all_venues.extend(gp_venues)
        except PlacesServiceError as exc:
            warning = str(exc)

    ranked_results = ranking_service.rank_venues(
        venues=all_venues,
        request=request,
        slots_by_venue=slots_by_venue,
    )

    ai_summary: Optional[str] = None
    if request.include_ai_explanation and ranked_results:
        try:
            provider = get_llm_provider()
            if provider.is_configured():
                top_summary = [
                    {
                        "name": r.venue_name,
                        "source": r.source,
                        "score": r.total_score,
                        "data_completeness": r.data_completeness,
                        "why": r.why_recommended,
                        "gaps": r.missing_requirements,
                    }
                    for r in ranked_results[:3]
                ]
                ai_summary = await provider.generate_reply([
                    SystemMessage(
                        content="Explain the deterministic venue rankings below concisely in 2-3 sentences. Do not invent prices, capacities, or recalculate scores."
                    ),
                    HumanMessage(
                        content=f"Event: {request.event_type}, Guests: {request.guest_count}, Top Ranked Data: {json.dumps(top_summary)}"
                    ),
                ])
        except AIProviderError:
            ai_summary = None

    return VenueRecommendationResponse(
        event_type=request.event_type,
        location=request.location,
        guest_count=request.guest_count,
        budget=request.budget,
        total_evaluated=len(all_venues),
        ai_summary=ai_summary,
        warning=warning,
        results=ranked_results,
    )


@router.post("", response_model=VenueRecommendationResponse, status_code=status.HTTP_200_OK)
async def recommend_venues_root(
    request: VenueRecommendationRequest,
    db: AsyncSession = Depends(get_db),
):
    """Root alias for Smart Venue Recommendation & Ranking API (`/api/recommendations`)."""
    return await _run_recommendations(request, db)


@router.post("/venues", response_model=VenueRecommendationResponse, status_code=status.HTTP_200_OK)
async def recommend_venues(
    request: VenueRecommendationRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Smart Venue Recommendation & Ranking API.
    Computes deterministic multi-criteria scores strictly over verified attributes
    and surfaces unverified Google Places gaps transparently.
    """
    return await _run_recommendations(request, db)


@router.post("/compare", response_model=VenueCompareResponse, status_code=status.HTTP_200_OK)
async def compare_venues_scored(
    request: VenueCompareRequest,
    db: AsyncSession = Depends(get_db),
):
    """Side-by-side deterministic comparison across Eventora Verified and Google Places venues."""
    candidates: List[Any] = []
    for vid in request.venue_ids[:3]:
        db_v = await VenueService.get_venue_by_id(db=db, venue_id=vid)
        if db_v:
            candidates.append(db_v)
        else:
            try:
                gp_v = await places_service.get_real_venue_details(vid)
                candidates.append(gp_v)
            except PlacesServiceError:
                continue

    rank_req = VenueRecommendationRequest(
        event_type=request.event_type,
        location=request.location,
        guest_count=request.guest_count,
        budget=request.budget,
        required_facilities=request.required_facilities,
        duration_hours=request.duration_hours,
        top_n=3,
    )
    ranked = ranking_service.rank_venues(venues=candidates, request=rank_req)
    return VenueCompareResponse(
        event_type=request.event_type,
        guest_count=request.guest_count,
        compared_count=len(ranked),
        results=ranked,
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

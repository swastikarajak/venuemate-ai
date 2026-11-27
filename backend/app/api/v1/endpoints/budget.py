import logging
from typing import List, Optional, Dict
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.budget import (
    BudgetOptimizationRequest,
    BudgetOptimizationResponse,
    BudgetScenarioPlan,
)
from app.schemas.venue import VenueFilterParams
from app.services.venue_service import VenueService
from app.services.budget_service import budget_service

router = APIRouter()
logger = logging.getLogger(__name__)

# In-memory saved scenario storage (can also persist to DB)
_SAVED_SCENARIOS: Dict[str, BudgetScenarioPlan] = {}


@router.post("/optimize", response_model=BudgetOptimizationResponse, status_code=status.HTTP_200_OK)
async def optimize_event_budget(
    request: BudgetOptimizationRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Intelligent Event Budget Optimizer.
    Evaluates real Indian venues and vendor service packages across categories
    (Venue, Catering, Decor, Equipment, Media, Entertainment, Taxes, Contingency)
    and deterministically generates Plan A, Plan B, and Plan C scenarios.
    """
    # Fetch venues for location or city
    params = VenueFilterParams(
        city=request.location,
        min_capacity=None,
    )
    venues = await VenueService.list_venues(db=db, params=params)

    # Fall back if specific city had no venues
    if not venues:
        venues = await VenueService.list_venues(db=db, params=VenueFilterParams())

    # If user provided a specific venue_id, prioritize that venue
    if request.venue_id:
        single_v = await VenueService.get_venue_by_id(db=db, venue_id=request.venue_id)
        if single_v:
            venues = [single_v]

    return budget_service.optimize_budget(venues=venues, request=request)


@router.post("/scenarios", response_model=BudgetScenarioPlan, status_code=status.HTTP_201_CREATED)
async def save_budget_scenario(scenario: BudgetScenarioPlan):
    """Saves a customized or chosen budget scenario."""
    _SAVED_SCENARIOS[scenario.plan_id] = scenario
    return scenario


@router.get("/scenarios", response_model=List[BudgetScenarioPlan], status_code=status.HTTP_200_OK)
async def list_saved_budget_scenarios():
    """Lists all saved budget scenarios."""
    return list(_SAVED_SCENARIOS.values())


@router.get("/scenarios/{plan_id}", response_model=BudgetScenarioPlan, status_code=status.HTTP_200_OK)
async def get_budget_scenario(plan_id: str):
    """Retrieves a specific budget scenario by plan_id."""
    if plan_id not in _SAVED_SCENARIOS:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Budget scenario '{plan_id}' not found.",
        )
    return _SAVED_SCENARIOS[plan_id]

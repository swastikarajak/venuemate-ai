import pytest
from httpx import AsyncClient
from app.schemas.budget import BudgetOptimizationRequest
from app.services.budget_service import BudgetService, budget_service


def test_budget_distribution_by_event_type():
    wedding_dist = BudgetService.get_distribution("wedding")
    assert wedding_dist["venue"] == 0.30
    assert wedding_dist["catering"] == 0.35

    hackathon_dist = BudgetService.get_distribution("hackathon")
    assert hackathon_dist["equipment"] == 0.22
    assert hackathon_dist["contingency"] == 0.15


def test_catering_and_service_calculations():
    # Hackathon with 100 students @ standard tier
    cost, desc = BudgetService.calculate_catering_cost(100, "standard", "hackathon")
    assert cost == 55000.0  # 100 * 550
    assert "₹550/person" in desc

    # Wedding with 200 guests @ royal tier
    cost_w, desc_w = BudgetService.calculate_catering_cost(200, "royal", "wedding")
    assert cost_w == 520000.0  # 200 * 2600


def test_budget_optimization_scenarios():
    venues = [
        {
            "id": "v1",
            "name": "Emerald Banquet",
            "capacity_max": 300,
            "price_per_hour": 10000.0,
            "cleaning_fee": 5000.0,
            "base_booking_fee": 2000.0,
        },
        {
            "id": "v2",
            "name": "Royal Pavilion Palace",
            "capacity_max": 500,
            "price_per_hour": 35000.0,
            "cleaning_fee": 15000.0,
            "base_booking_fee": 5000.0,
        },
    ]

    req = BudgetOptimizationRequest(
        event_type="hackathon",
        guest_count=100,
        total_budget=300000.0,
        duration_hours=5.0,
    )

    res = budget_service.optimize_budget(venues, req)
    assert len(res.scenarios) == 3
    assert res.total_budget == 300000.0

    plan_ids = [s.plan_id for s in res.scenarios]
    assert "plan_a" in plan_ids
    assert "plan_b" in plan_ids
    assert "plan_c" in plan_ids

    # Math check: total_estimated_cost = venue + catering + decor + equip + photo + ent + tax + contingency
    for s in res.scenarios:
        subtotal = s.venue_cost + s.catering_cost + s.decor_cost + s.equipment_cost + s.photography_cost + s.entertainment_cost
        assert s.total_estimated_cost == round(subtotal + s.tax_amount + s.contingency_amount, 2)
        assert s.budget_variance == round(300000.0 - s.total_estimated_cost, 2)


@pytest.mark.asyncio
async def test_budget_optimize_api_endpoint(async_client: AsyncClient):
    payload = {
        "event_type": "corporate",
        "location": "San Francisco",
        "guest_count": 50,
        "total_budget": 150000.0,
        "duration_hours": 4.0,
    }
    res = await async_client.post("/api/v1/budget/optimize", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert len(data["scenarios"]) == 3
    assert data["recommended_plan_id"] in ["plan_a", "plan_b", "plan_c"]
    assert len(data["savings_recommendations"]) > 0

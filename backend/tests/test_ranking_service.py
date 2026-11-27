import pytest
from app.schemas.recommendation import (
    RankingWeights,
    VenueRecommendationRequest,
    RankedVenueResult,
)
from app.services.ranking_service import RankingService, ranking_service


def test_ranking_weights_auto_normalization():
    # User provides non-normalized weights e.g. 50, 50, 0, 0, 0, 0
    w = RankingWeights(budget=50, capacity=50, facilities=0, location=0, availability=0, suitability=0)
    assert round(w.budget + w.capacity, 2) == 1.0
    assert w.budget == 0.5
    assert w.capacity == 0.5


def test_score_capacity_hard_constraint():
    svc = RankingService()
    # Venue max is 100, but request is for 150 guests -> must be 0.0
    score = svc.score_capacity(capacity_min=20, capacity_max=100, guest_count=150)
    assert score == 0.0

    # Venue fits 150 guests nicely (within 50-95% utilization of 200 max)
    score_fit = svc.score_capacity(capacity_min=20, capacity_max=200, guest_count=150)
    assert score_fit == 100.0


def test_score_budget_overrun_decay():
    svc = RankingService()
    budget = 100000.0

    # Within budget: perfect score
    assert svc.score_budget(estimated_cost=80000.0, budget=budget) == 100.0

    # Mild overrun (10% over) -> score should be between 50 and 85
    mild = svc.score_budget(estimated_cost=110000.0, budget=budget)
    assert 50.0 <= mild <= 85.0

    # Severe overrun (>50% over, e.g. 200,000 for a 100,000 budget) -> 0.0
    severe = svc.score_budget(estimated_cost=200000.0, budget=budget)
    assert severe == 0.0


def test_score_facilities_matching():
    svc = RankingService()
    amenities = ["High-Speed Wi-Fi", "4K Projector", "Central Air Conditioning", "Podium"]

    # Match all
    score, matched, missing = svc.score_facilities(amenities, ["wifi", "projector"])
    assert score == 100.0
    assert len(matched) == 2
    assert len(missing) == 0

    # Partial match
    score_half, matched_half, missing_half = svc.score_facilities(amenities, ["wifi", "Swimming Pool"])
    assert score_half == 50.0
    assert "wifi" in matched_half
    assert "Swimming Pool" in missing_half


def test_score_location_affinity():
    svc = RankingService()
    # Exact city
    assert svc.score_location("Indore", "Vijay Nagar", "Indore") == 100.0

    # Regional MP hub (Bhopal target vs Indore venue)
    assert svc.score_location("Indore", "Vijay Nagar", "Bhopal") == 65.0

    # Completely different region
    assert svc.score_location("Mumbai", "BKC", "Bhopal") == 15.0


def test_rank_venues_complete_workflow():
    venues = [
        {
            "id": "v1",
            "name": "Grand Imperial Palace",
            "city": "Indore",
            "address": "Bicholi Mardana",
            "description": "Royal palace wedding lawn with Vedic mandap and luxury banquet hall.",
            "capacity_min": 100,
            "capacity_max": 800,
            "price_per_hour": 25000.0,
            "cleaning_fee": 15000.0,
            "base_booking_fee": 10000.0,
            "rating": 4.9,
            "reviews_count": 84,
            "amenities": [{"name": "Mandap Decor"}, {"name": "Banquet Dining"}, {"name": "Valet Parking"}],
            "images": ["/img/v1.jpg"],
        },
        {
            "id": "v2",
            "name": "Small Tech Co-work Space",
            "city": "Indore",
            "address": "Vijay Nagar",
            "description": "Compact meeting room for 15 developers.",
            "capacity_min": 5,
            "capacity_max": 20,
            "price_per_hour": 2000.0,
            "cleaning_fee": 1000.0,
            "base_booking_fee": 500.0,
            "rating": 4.5,
            "reviews_count": 12,
            "amenities": [{"name": "Wi-Fi"}],
            "images": ["/img/v2.jpg"],
        },
    ]

    req = VenueRecommendationRequest(
        event_type="wedding",
        location="Indore",
        guest_count=200,
        budget=200000.0,
        required_facilities=["Banquet Dining", "Valet Parking"],
    )

    ranked = ranking_service.rank_venues(venues, req)
    assert len(ranked) == 2

    top_venue = ranked[0]
    assert top_venue.venue_name == "Grand Imperial Palace"
    assert top_venue.match_percentage > 70
    assert len(top_venue.why_recommended) > 0

    # Small space cannot fit 200 guests -> should be heavily penalized
    bottom_venue = ranked[1]
    assert bottom_venue.venue_name == "Small Tech Co-work Space"
    assert bottom_venue.component_scores.capacity_score == 0.0
    assert bottom_venue.total_score <= 25.0
    assert any("Capacity shortfall" in msg for msg in bottom_venue.missing_requirements)

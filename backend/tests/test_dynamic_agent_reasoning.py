import pytest
from httpx import AsyncClient
from app.core.config import settings
from app.schemas.venue import VenueRead
from app.services.vector_service import vector_service


@pytest.fixture(autouse=True)
def _offline_llm_mode(monkeypatch):
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "mock_dev_key")


@pytest.mark.asyncio
async def test_agent_dynamic_budget_inquiry(async_client: AsyncClient):
    """Verify that when a user asks about budget, the agent gives real breakdown in ₹ and scenarios."""
    payload = {
        "message": "How should I allocate a ₹5,00,000 budget for a wedding in Indore for 200 guests?",
        "thread_id": "test_budget_dynamic_1",
    }
    response = await async_client.post("/api/v1/chat/message", json=payload)
    assert response.status_code == 200
    data = response.json()

    reply = data["reply"]
    # Verify dynamic budget content
    assert "₹" in reply
    assert "Budget Optimization" in reply or "allocation" in reply.lower()
    assert "Catering" in reply or "Venue" in reply
    # Verify scenarios returned
    assert data["budget_scenarios"] is not None
    assert len(data["budget_scenarios"]) >= 3


@pytest.mark.asyncio
async def test_agent_dynamic_vendor_inquiry(async_client: AsyncClient):
    """Verify that when a user asks about vendors, the agent returns verified partners in ₹."""
    payload = {
        "message": "What verified catering and AV vendors do you recommend in Indore?",
        "thread_id": "test_vendor_dynamic_1",
    }
    response = await async_client.post("/api/v1/chat/message", json=payload)
    assert response.status_code == 200
    data = response.json()

    reply = data["reply"]
    assert "Vendor" in reply or "partner" in reply.lower()
    assert "₹" in reply
    assert data["recommended_vendors"] is not None
    assert len(data["recommended_vendors"]) >= 1


@pytest.mark.asyncio
async def test_agent_dynamic_venue_detail_inquiry(async_client: AsyncClient, db_session):
    """Verify that when a user asks about specific venue rules or cancellation, the agent answers specifically."""
    from app.models.venue import Venue

    venue_db = Venue(
        id="test-detail-venue",
        name="Sayaji Grand Ballroom",
        slug="sayaji-grand-ballroom",
        description="Luxury heritage ballroom with 5-star catering and mandap setups.",
        short_description="Indore's finest 5-star ballroom.",
        address="H-1 Scheme 54 Vijay Nagar",
        city="Indore",
        state="Madhya Pradesh",
        postal_code="452010",
        capacity_min=50,
        capacity_max=600,
        price_per_hour=15000.0,
        base_booking_fee=5000.0,
        cleaning_fee=3000.0,
        rating=4.9,
        reviews_count=42,
        images=[],
        rules=["No firecrackers indoors", "Outside catering with prior approval"],
        cancellation_policy="Full refund up to 14 days prior to event.",
    )
    db_session.add(venue_db)
    await db_session.commit()

    venue_mock = VenueRead(
        id="test-detail-venue",
        name="Sayaji Grand Ballroom",
        slug="sayaji-grand-ballroom",
        description="Luxury heritage ballroom with 5-star catering and mandap setups.",
        short_description="Indore's finest 5-star ballroom.",
        address="H-1 Scheme 54 Vijay Nagar",
        city="Indore",
        state="Madhya Pradesh",
        postal_code="452010",
        capacity_min=50,
        capacity_max=600,
        price_per_hour=15000.0,
        base_booking_fee=5000.0,
        cleaning_fee=3000.0,
        rating=4.9,
        reviews_count=42,
        images=[],
        rules=["No firecrackers indoors", "Outside catering with prior approval"],
        cancellation_policy="Full refund up to 14 days prior to event.",
        amenities=[],
    )
    vector_service.index_venue(venue_mock)

    payload = {
        "message": "Tell me about Sayaji Grand Ballroom rules and cancellation policy",
        "thread_id": "test_venue_detail_1",
    }
    response = await async_client.post("/api/v1/chat/message", json=payload)
    assert response.status_code == 200
    data = response.json()

    reply = data["reply"]
    assert "Sayaji Grand Ballroom" in reply
    assert "₹" in reply
    assert "Rules" in reply or "Policy" in reply or "cancellation" in reply.lower()

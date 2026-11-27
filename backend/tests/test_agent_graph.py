import pytest
from httpx import AsyncClient
from app.agent.graph import parse_event_requirements
from app.agent.state import EventRequirements
from app.schemas.venue import VenueRead
from app.services.vector_service import vector_service


def test_parse_event_requirements():
    """Verify deterministic criteria extraction from natural text."""
    raw_text = (
        "I need a botanical glasshouse in San Francisco for 75 guests on 2026-12-20 "
        "from 10:00 to 14:00 for our annual tech summit"
    )
    specs = parse_event_requirements(raw_text, EventRequirements())

    assert specs.city == "San Francisco"
    assert specs.guest_count == 75
    assert specs.booking_date == "2026-12-20"
    assert specs.start_time == "10:00:00"
    assert specs.end_time == "14:00:00"
    assert "botanical" in specs.vibe_keywords or "glasshouse" in specs.vibe_keywords
    assert specs.is_complete is True


@pytest.mark.asyncio
async def test_agent_conversational_discovery(async_client: AsyncClient):
    """Test multi-turn dialogue where agent surfaces recommendations."""
    # Ensure test-venue-1 is indexed
    venue_mock = VenueRead(
        id="test-venue-1",
        name="The Grand Glasshouse",
        slug="grand-glasshouse",
        description="A beautiful botanical venue.",
        short_description="Botanical space with glass ceilings.",
        address="100 Garden Way",
        city="San Francisco",
        state="CA",
        postal_code="94101",
        capacity_min=20,
        capacity_max=200,
        price_per_hour=300.0,
        base_booking_fee=50.0,
        cleaning_fee=100.0,
        rating=4.9,
        reviews_count=25,
        images=[],
        rules=["No smoking"],
        cancellation_policy="Full refund up to 7 days before.",
        amenities=[],
    )
    vector_service.index_venue(venue_mock)

    chat_payload = {
        "message": "Looking for a botanical venue in San Francisco with lush greenery",
        "thread_id": "test_thread_discovery_1",
    }
    response = await async_client.post("/api/v1/chat/message", json=chat_payload)
    assert response.status_code == 200
    data = response.json()

    assert data["thread_id"] == "test_thread_discovery_1"
    assert len(data["candidate_venues"]) >= 1
    assert data["candidate_venues"][0]["name"] == "The Grand Glasshouse"
    assert data["approval_required"] is False


@pytest.mark.asyncio
async def test_agent_human_approval_and_booking_lifecycle(async_client: AsyncClient):
    """
    Test complete Human-in-the-Loop workflow:
    1. User requests reservation -> Graph pauses at approval gate (interrupt).
    2. Draft booking created with status PENDING_APPROVAL.
    3. User clicks approve -> Graph resumes and executes confirmed booking.
    """
    thread_id = "test_thread_hitl_lifecycle"

    # Step 1: User issues full booking instruction
    book_msg = {
        "message": (
            "Please book The Grand Glasshouse in San Francisco for 50 guests on 2026-12-18 "
            "from 10:00 to 14:00"
        ),
        "thread_id": thread_id,
        "user_email": "planner@eventco.com",
        "user_name": "Jordan Lee",
    }
    res1 = await async_client.post("/api/v1/chat/message", json=book_msg)
    assert res1.status_code == 200
    data1 = res1.json()

    # Verify graph halted at human approval gate
    assert data1["approval_required"] is True
    assert data1["draft_booking"] is not None
    assert data1["draft_booking"]["status"] == "PENDING_APPROVAL"
    assert data1["active_quote"] is not None
    assert data1["active_quote"]["duration_hours"] == 4.0
    assert data1["active_quote"]["total_amount"] == 1350.0  # 4 * 300 + 100 + 50

    # Step 2: Client submits approval via HITL resume endpoint
    resume_payload = {
        "decision": "approved",
        "notes": "Approved by event director Jordan Lee",
    }
    res2 = await async_client.post(f"/api/v1/chat/{thread_id}/resume", json=resume_payload)
    assert res2.status_code == 200
    data2 = res2.json()

    # Verify booking is now officially confirmed
    assert data2["approval_required"] is False
    assert data2["confirmed_booking"] is not None
    assert data2["confirmed_booking"]["status"] == "CONFIRMED"
    assert data2["confirmed_booking"]["booking_code"].startswith("VM-")
    assert "Reservation Confirmed" in data2["reply"]

import pytest
from datetime import date, timedelta
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_price_quote_calculation(async_client: AsyncClient):
    """Test pure deterministic price quote calculation."""
    booking_date = (date.today() + timedelta(days=10)).isoformat()
    payload = {
        "venue_id": "test-venue-1",
        "booking_date": booking_date,
        "start_time": "10:00:00",
        "end_time": "14:00:00",  # 4 hours
        "guest_count": 50,
    }

    response = await async_client.post("/api/v1/bookings/quote", json=payload)
    assert response.status_code == 200
    data = response.json()

    assert data["duration_hours"] == 4.0
    assert data["hourly_rate"] == 300.0
    assert data["subtotal"] == 1200.0  # 4 * 300
    assert data["cleaning_fee"] == 100.0
    assert data["base_booking_fee"] == 50.0
    assert data["total_amount"] == 1350.0  # 1200 + 100 + 50
    assert data["is_available"] is True


@pytest.mark.asyncio
async def test_booking_draft_and_confirmation_lifecycle(async_client: AsyncClient):
    """Test full booking lifecycle: Draft (PENDING_APPROVAL) -> Human Approval -> Confirm."""
    booking_date = (date.today() + timedelta(days=12)).isoformat()
    draft_payload = {
        "venue_id": "test-venue-1",
        "user_email": "planner@example.com",
        "user_name": "Elena Fisher",
        "user_phone": "+1-555-0199",
        "event_type": "Corporate Gala",
        "guest_count": 80,
        "booking_date": booking_date,
        "start_time": "18:00:00",
        "end_time": "22:00:00",
        "special_requests": "Need stage setup and cocktail tables.",
    }

    # Step 1: Create draft (Agent or User)
    draft_res = await async_client.post("/api/v1/bookings/draft", json=draft_payload)
    assert draft_res.status_code == 201
    draft_data = draft_res.json()
    assert draft_data["status"] == "PENDING_APPROVAL"
    assert draft_data["booking_code"].startswith("DFT-")
    assert draft_data["total_amount"] == 1350.0
    booking_id = draft_data["id"]

    # Step 2: Confirm booking (Human-in-the-Loop approval)
    confirm_res = await async_client.post(
        f"/api/v1/bookings/{booking_id}/confirm",
        json={"notes": "Approved by client."},
    )
    assert confirm_res.status_code == 200
    confirmed_data = confirm_res.json()
    assert confirmed_data["status"] == "CONFIRMED"
    assert confirmed_data["booking_code"].startswith("VM-")
    assert confirmed_data["confirmed_at"] is not None


@pytest.mark.asyncio
async def test_double_booking_conflict_prevention(async_client: AsyncClient):
    """
    Test deterministic double-booking prevention.
    A second reservation overlapping an active reservation MUST be rejected with HTTP 409 Conflict.
    """
    booking_date = (date.today() + timedelta(days=15)).isoformat()

    # Booking 1: 10:00 to 14:00
    booking_1 = {
        "venue_id": "test-venue-1",
        "user_email": "first@example.com",
        "user_name": "First Booker",
        "event_type": "Workshop",
        "guest_count": 30,
        "booking_date": booking_date,
        "start_time": "10:00:00",
        "end_time": "14:00:00",
    }
    res_1 = await async_client.post("/api/v1/bookings/draft", json=booking_1)
    assert res_1.status_code == 201
    booking_1_id = res_1.json()["id"]

    # Confirm Booking 1
    await async_client.post(f"/api/v1/bookings/{booking_1_id}/confirm")

    # Booking 2: 12:00 to 16:00 (overlaps from 12:00 to 14:00)
    booking_2_overlapping = {
        "venue_id": "test-venue-1",
        "user_email": "second@example.com",
        "user_name": "Second Booker",
        "event_type": "Product Launch",
        "guest_count": 45,
        "booking_date": booking_date,
        "start_time": "12:00:00",
        "end_time": "16:00:00",
    }
    res_2 = await async_client.post("/api/v1/bookings/draft", json=booking_2_overlapping)
    assert res_2.status_code == 409
    assert "already reserved" in res_2.json()["detail"]


@pytest.mark.asyncio
async def test_cancellation_releases_slot(async_client: AsyncClient):
    """Test that cancelling a booking releases the slot for other bookings."""
    booking_date = (date.today() + timedelta(days=20)).isoformat()

    # Step 1: Create and confirm booking
    booking_data = {
        "venue_id": "test-venue-1",
        "user_email": "cancel_test@example.com",
        "user_name": "To Be Cancelled",
        "event_type": "Seminar",
        "guest_count": 25,
        "booking_date": booking_date,
        "start_time": "09:00:00",
        "end_time": "13:00:00",
    }
    b_res = await async_client.post("/api/v1/bookings/draft", json=booking_data)
    b_id = b_res.json()["id"]
    await async_client.post(f"/api/v1/bookings/{b_id}/confirm")

    # Step 2: Cancel booking
    cancel_res = await async_client.post(
        f"/api/v1/bookings/{b_id}/cancel",
        json={"cancellation_reason": "Event rescheduled by host."},
    )
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "CANCELLED"

    # Step 3: Now the exact same slot can be booked by someone else!
    b_new_res = await async_client.post("/api/v1/bookings/draft", json=booking_data)
    assert b_new_res.status_code == 201
    assert b_new_res.json()["status"] == "PENDING_APPROVAL"


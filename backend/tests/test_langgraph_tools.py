import pytest
import httpx
from langchain_core.messages import AIMessage

from app.core.config import settings
from app.core.rate_limit import _limiters
from app.agent.tools.planning_tools import (
    PLANNING_TOOLS,
    PLANNING_TOOLS_BY_NAME,
    calculate_event_budget,
    check_venue_availability,
    compare_venues,
    generate_event_blueprint,
    retrieve_venue_policies,
    search_real_venues,
    search_vendors,
)
from app.services.ai_provider import BaseLLMProvider
from app.services.places_service import places_service


class FakeToolCallingChatModel:
    """Deterministic fake LangChain chat model simulating multi-step tool calls."""

    def __init__(self):
        self.calls = 0

    async def ainvoke(self, messages):
        self.calls += 1
        if self.calls == 1:
            return AIMessage(
                content="",
                tool_calls=[
                    {
                        "name": "calculate_event_budget",
                        "args": {
                            "event_type": "wedding",
                            "total_budget": 500000,
                            "guest_count": 200,
                            "location": "Indore",
                        },
                        "id": "call_budget_1",
                        "type": "tool_call",
                    },
                    {
                        "name": "search_real_venues",
                        "args": {
                            "location": "Indore",
                            "event_type": "wedding",
                            "limit": 3,
                        },
                        "id": "call_venues_1",
                        "type": "tool_call",
                    },
                ],
            )
        return AIMessage(
            content="Based on our live budget optimizer and venue search for Indore, here are your ₹5,00,000 wedding scenarios and venue options."
        )


class FakeToolProvider(BaseLLMProvider):
    def __init__(self):
        self._model = FakeToolCallingChatModel()

    @property
    def provider_name(self) -> str:
        return "fake_gemini"

    @property
    def model_name(self) -> str:
        return "gemini-2.5-flash"

    def is_configured(self) -> bool:
        return True

    def get_chat_model(self, tools=None, temperature: float = 0.3):
        return self._model


def test_security_no_direct_booking_mutation_tools_exposed():
    """Verify LLM tool registry never exposes direct DB mutation tools (confirm/cancel/create booking)."""
    tool_names = set(PLANNING_TOOLS_BY_NAME.keys())
    expected = {
        "search_locations",
        "search_real_venues",
        "get_venue_details",
        "compare_venues",
        "calculate_event_budget",
        "search_vendors",
        "check_venue_availability",
        "retrieve_venue_policies",
        "generate_event_blueprint",
    }
    assert tool_names == expected
    assert "confirm_booking_tool" not in tool_names
    assert "create_booking_draft_tool" not in tool_names


@pytest.mark.asyncio
async def test_individual_planning_tools_with_validation(monkeypatch):
    places_service.clear_cache()
    monkeypatch.setattr(settings, "GOOGLE_PLACES_API_KEY", "test-key")

    def handler(request: httpx.Request) -> httpx.Response:
        if "/places:searchText" in request.url.path:
            return httpx.Response(
                200,
                json={
                    "places": [
                        {
                            "id": "ChIJIndorePlace001",
                            "displayName": {"text": "Hotel Radisson Blu Indore"},
                            "formattedAddress": "12 Ring Road, Indore, MP",
                            "rating": 4.5,
                            "userRatingCount": 3100,
                            "types": ["hotel"],
                            "primaryTypeDisplayName": {"text": "Hotel"},
                        }
                    ]
                },
            )
        return httpx.Response(
            200,
            json={
                "id": "ChIJIndorePlace001",
                "displayName": {"text": "Hotel Radisson Blu Indore"},
                "formattedAddress": "12 Ring Road, Indore, MP",
                "rating": 4.5,
                "userRatingCount": 3100,
            },
        )

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(transport=transport) as mock_client:
        monkeypatch.setattr(places_service, "_external_client", mock_client)
        try:
            venues_res = await search_real_venues.ainvoke({"location": "Indore", "event_type": "corporate"})
            assert venues_res["google_places_venues"][0]["pricing_status"] == "Needs confirmation"
            assert venues_res["google_places_venues"][0]["bookable_directly"] is False

            cmp_res = await compare_venues.ainvoke({"venue_ids": ["ChIJIndorePlace001"]})
            assert cmp_res["compared_count"] == 1
            assert cmp_res["venues"][0]["capacity_status"] == "Needs confirmation"

            avail_res = await check_venue_availability.ainvoke({"venue_id": "ChIJIndorePlace001"})
            assert avail_res["bookable_directly"] is False
            assert "Needs confirmation" in avail_res["availability_status"]

            pol_res = await retrieve_venue_policies.ainvoke({"venue_id": "ChIJIndorePlace001"})
            assert pol_res["source"] == "google_places"
            assert "Needs confirmation" in pol_res["cancellation_policy"]
        finally:
            monkeypatch.setattr(places_service, "_external_client", None)

    budget_res = await calculate_event_budget.ainvoke({
        "event_type": "wedding",
        "total_budget": 500000,
        "guest_count": 200,
        "location": "Indore",
    })
    assert len(budget_res["scenarios"]) == 3

    vendor_res = await search_vendors.ainvoke({"event_type": "wedding", "city": "Indore"})
    assert "vendors" in vendor_res

    bp_res = await generate_event_blueprint.ainvoke({
        "event_type": "hackathon",
        "guest_count": 150,
        "location": "Indore",
    })
    assert len(bp_res["timeline"]) >= 4


@pytest.mark.asyncio
async def test_langgraph_tool_calling_and_sse_events(async_client, monkeypatch):
    for lim in _limiters.values():
        lim.reset()
    places_service.clear_cache()
    monkeypatch.setattr(settings, "GOOGLE_PLACES_API_KEY", "")
    monkeypatch.setattr("app.api.v1.endpoints.ai.get_llm_provider", lambda: FakeToolProvider())

    # 1. Standard /api/ai/chat invokes LangGraph tool-calling and records real tool_events
    resp = await async_client.post(
        "/api/ai/chat",
        json={"message": "Plan a 200-guest wedding in Indore with a ₹5,00,000 budget and show venues."},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert len(data["tool_events"]) == 2
    assert {te["tool_name"] for te in data["tool_events"]} == {"calculate_event_budget", "search_real_venues"}
    assert data["budget_scenarios"] is not None
    assert len(data["budget_scenarios"]) == 3

    # 2. Streaming /api/ai/chat/stream emits real SSE tool_event frames
    provider_stream = FakeToolProvider()
    monkeypatch.setattr("app.api.v1.endpoints.ai.get_llm_provider", lambda: provider_stream)
    s_resp = await async_client.post(
        "/api/ai/chat/stream",
        json={"message": "Plan a 200-guest wedding in Indore with ₹5,00,000 budget."},
    )
    assert s_resp.status_code == 200
    assert "event: tool_event" in s_resp.text
    assert "calculate_event_budget" in s_resp.text
    assert "event: delta" in s_resp.text
    assert "event: done" in s_resp.text

import pytest
from langchain_core.messages import BaseMessage

from app.core.config import settings
from app.core.rate_limit import _limiters
from app.services.ai_provider import (
    AIConfigError,
    AIRateLimitError,
    BaseLLMProvider,
    get_llm_provider,
)


class MockSuccessProvider(BaseLLMProvider):
    def __init__(self):
        self.seen_histories = []

    @property
    def provider_name(self) -> str:
        return "mock_gemini"

    @property
    def model_name(self) -> str:
        return "gemini-2.5-flash"

    def is_configured(self) -> bool:
        return True

    def get_chat_model(self, tools=None, temperature: float = 0.3):
        return None  # Not used directly in overridden methods

    async def generate_reply(self, messages, temperature: float = 0.3) -> str:
        self.seen_histories.append([(type(m).__name__, m.content) for m in messages])
        last = messages[-1].content
        return f"Eventora AI response to: {last}"

    async def stream_reply(self, messages, temperature: float = 0.3):
        self.seen_histories.append([(type(m).__name__, m.content) for m in messages])
        for chunk in ["Planning ", "your ", "Indore ", "wedding!"]:
            yield chunk


def _reset_ai_limiters():
    for lim in _limiters.values():
        lim.reset()


@pytest.mark.asyncio
async def test_ai_provider_missing_key_error(async_client, monkeypatch):
    _reset_ai_limiters()
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "mock_dev_key")
    resp = await async_client.post("/api/ai/chat", json={"message": "Hello"})
    assert resp.status_code == 503
    assert "not configured" in resp.json()["detail"].lower()


@pytest.mark.asyncio
async def test_ai_provider_rate_limit_error(async_client, monkeypatch):
    _reset_ai_limiters()

    class RateLimitedProvider(MockSuccessProvider):
        async def generate_reply(self, messages, temperature: float = 0.3) -> str:
            raise AIRateLimitError("AI service rate limit reached.")

    monkeypatch.setattr("app.api.v1.endpoints.ai.get_llm_provider", lambda: RateLimitedProvider())
    resp = await async_client.post("/api/ai/chat", json={"message": "Hello"})
    assert resp.status_code == 429


@pytest.mark.asyncio
async def test_ai_chat_multiturn_persistence_and_crud(async_client, monkeypatch):
    _reset_ai_limiters()
    provider = MockSuccessProvider()
    monkeypatch.setattr("app.api.v1.endpoints.ai.get_llm_provider", lambda: provider)

    # Turn 1
    r1 = await async_client.post(
        "/api/ai/chat",
        json={"message": "We are planning a wedding in Indore for 250 guests with a budget of 5 lakhs."},
    )
    assert r1.status_code == 200
    d1 = r1.json()
    tid = d1["thread_id"]
    assert d1["event_specs"]["city"] == "Indore"
    assert d1["event_specs"]["guest_count"] == 250
    assert d1["event_specs"]["budget_max"] == 500000.0
    assert d1["event_specs"]["event_type"] == "wedding"

    # Turn 2 in same thread -> preserves prior conversation & merges new details
    r2 = await async_client.post(
        "/api/ai/chat",
        json={
            "thread_id": tid,
            "message": "Make it in Vijay Nagar on 2026-12-20 with catering and stage lighting.",
        },
    )
    assert r2.status_code == 200
    d2 = r2.json()
    assert d2["event_specs"]["locality"] == "Vijay Nagar"
    assert d2["event_specs"]["booking_date"] == "2026-12-20"
    assert "catering" in d2["event_specs"]["vendor_requirements"]
    # Turn 2 saw SystemMessage + Turn1 Human + Turn1 AI + Turn2 Human = 4 messages
    assert len(provider.seen_histories[1]) == 4

    # List conversations
    list_resp = await async_client.get("/api/ai/conversations")
    assert list_resp.status_code == 200
    threads = list_resp.json()
    assert any(t["id"] == tid and t["message_count"] == 4 for t in threads)

    # Get single conversation detail
    det_resp = await async_client.get(f"/api/ai/conversations/{tid}")
    assert det_resp.status_code == 200
    det = det_resp.json()
    assert len(det["messages"]) == 4
    assert det["messages"][0]["role"] == "user"
    assert det["messages"][1]["role"] == "assistant"

    # Delete conversation
    del_resp = await async_client.delete(f"/api/ai/conversations/{tid}")
    assert del_resp.status_code == 200
    assert del_resp.json()["deleted"] is True

    # Confirm 404 after delete
    missing_resp = await async_client.get(f"/api/ai/conversations/{tid}")
    assert missing_resp.status_code == 404


@pytest.mark.asyncio
async def test_ai_chat_streaming_sse(async_client, monkeypatch):
    _reset_ai_limiters()
    provider = MockSuccessProvider()
    monkeypatch.setattr("app.api.v1.endpoints.ai.get_llm_provider", lambda: provider)

    resp = await async_client.post(
        "/api/ai/chat/stream",
        json={"message": "Tips for an outdoor wedding in Indore?"},
    )
    assert resp.status_code == 200
    assert resp.headers["content-type"].startswith("text/event-stream")
    body = resp.text
    assert "event: status" in body
    assert "event: delta" in body
    assert "event: done" in body
    assert "Planning your Indore wedding!" in body

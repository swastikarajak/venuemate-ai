import asyncio
import time
from collections import defaultdict, deque
from typing import Deque, Dict
from fastapi import HTTPException, Request, status

from app.core.config import settings


class SlidingWindowRateLimiter:
    """In-memory per-IP sliding window rate limiter for public API endpoints."""

    def __init__(self, max_requests: int, window_seconds: int = 60):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._buckets: Dict[str, Deque[float]] = defaultdict(deque)
        self._lock = asyncio.Lock()

    async def check(self, key: str) -> None:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        async with self._lock:
            bucket = self._buckets[key]
            while bucket and bucket[0] < cutoff:
                bucket.popleft()
            if len(bucket) >= self.max_requests:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Rate limit exceeded. Please pause briefly and try again.",
                )
            bucket.append(now)

    def reset(self) -> None:
        self._buckets.clear()


_limiters: Dict[str, SlidingWindowRateLimiter] = {}


def create_rate_limiter(scope: str, max_requests: int | None = None, window_seconds: int = 60):
    """Returns a FastAPI dependency enforcing rate limits for the given scope."""
    limit = max_requests if max_requests is not None else settings.RATE_LIMIT_REQUESTS_PER_MINUTE
    if scope not in _limiters:
        _limiters[scope] = SlidingWindowRateLimiter(max_requests=limit, window_seconds=window_seconds)

    async def _dependency(request: Request) -> None:
        client_host = request.client.host if request.client else "unknown"
        await _limiters[scope].check(f"{scope}:{client_host}")

    return _dependency

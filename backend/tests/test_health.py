import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_root_endpoint(async_client: AsyncClient):
    """Verify root welcome endpoint."""
    response = await async_client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert "VenueMate AI" in data["message"]
    assert data["docs"] == "/docs"


@pytest.mark.asyncio
async def test_health_endpoint(async_client: AsyncClient):
    """Verify application health endpoint."""
    response = await async_client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["app_name"] == "VenueMate AI"
    assert "environment" in data


@pytest.mark.asyncio
async def test_db_health_endpoint(async_client: AsyncClient):
    """Verify DB health check responds with structured status."""
    response = await async_client.get("/api/v1/health/db")
    assert response.status_code == 200
    data = response.json()
    assert "database" in data
    assert data["database"]["status"] in ["connected", "disconnected"]


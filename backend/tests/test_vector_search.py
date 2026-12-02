import pytest
import numpy as np
from httpx import AsyncClient
from app.services.vector_service import VectorService, DeterministicEmbeddingFunction
from app.schemas.venue import VenueRead, AmenityRead


def test_deterministic_embedding_function():
    """Verify deterministic embedding function produces normalized, reproducible vectors."""
    ef = DeterministicEmbeddingFunction(dim=128)
    texts = [
        "Lush botanical glasshouse with tropical greenery",
        "Lush botanical glasshouse with tropical greenery",
        "Underground dark concrete parking garage",
    ]
    embeddings = ef(texts)
    assert len(embeddings) == 3
    assert len(embeddings[0]) == 128

    # Norm should be approximately 1.0
    norm_0 = np.linalg.norm(np.array(embeddings[0]))
    assert pytest.approx(norm_0, rel=1e-3) == 1.0

    # Identical texts produce identical embeddings
    assert np.allclose(embeddings[0], embeddings[1])

    # Similar query has higher cosine similarity with text 0 than text 2
    query_emb = np.array(ef(["tropical greenhouse plants"])[0])
    emb_0 = np.array(embeddings[0])
    emb_2 = np.array(embeddings[2])

    sim_0 = float(np.dot(query_emb, emb_0))
    sim_2 = float(np.dot(query_emb, emb_2))
    assert sim_0 > sim_2


def test_vector_service_hybrid_search():
    """Test VectorService indexing and hybrid filtering."""
    # Use isolated in-memory ChromaDB instance for testing
    vs = VectorService(in_memory=True)
    existing = vs.collection.get()
    if existing and existing.get("ids"):
        vs.collection.delete(ids=existing["ids"])

    venue_sf = VenueRead(
        id="venue-sf-glass",
        name="The Glass Conservatory",
        slug="glass-conservatory",
        description="Botanical glasshouse surrounded by tropical trees and orchids.",
        short_description="Botanical greenhouse with natural skylights.",
        address="100 Garden St",
        city="San Francisco",
        state="CA",
        postal_code="94101",
        capacity_min=10,
        capacity_max=250,
        price_per_hour=350.0,
        base_booking_fee=50.0,
        cleaning_fee=100.0,
        rating=4.9,
        reviews_count=20,
        images=[],
        rules=["No smoking"],
        cancellation_policy="Full refund 7 days before.",
        amenities=[AmenityRead(id="a1", name="Skylights", slug="skylights", category="Atmosphere")],
    )

    venue_nyc = VenueRead(
        id="venue-nyc-roof",
        name="Manhattan Cloud Lounge",
        slug="manhattan-cloud-lounge",
        description="Rooftop bar with panoramic skyline view over Midtown Manhattan.",
        short_description="Skyline rooftop cocktail lounge.",
        address="500 5th Ave",
        city="New York",
        state="NY",
        postal_code="10001",
        capacity_min=20,
        capacity_max=100,
        price_per_hour=500.0,
        base_booking_fee=100.0,
        cleaning_fee=150.0,
        rating=4.8,
        reviews_count=15,
        images=[],
        rules=["21+ only"],
        cancellation_policy="50% refund 7 days before.",
        amenities=[AmenityRead(id="a2", name="Rooftop Terrace", slug="rooftop", category="Atmosphere")],
    )

    vs.bulk_index_venues([venue_sf, venue_nyc])

    # 1. Semantic query matching SF greenhouse
    res = vs.search(query="botanical glasshouse and orchids", top_k=2)
    assert len(res) == 2
    assert res[0]["venue_id"] == "venue-sf-glass"
    assert res[0]["similarity_score"] > res[1]["similarity_score"]

    # 2. Hybrid filter: City filter
    res_sf_only = vs.search(query="event space", city="San Francisco")
    assert len(res_sf_only) == 1
    assert res_sf_only[0]["venue_id"] == "venue-sf-glass"

    # 3. Hybrid filter: Max price
    res_budget = vs.search(query="cocktails or garden", max_price=400.0)
    assert len(res_budget) == 1
    assert res_budget[0]["venue_id"] == "venue-sf-glass"


@pytest.mark.asyncio
async def test_semantic_search_endpoint(async_client: AsyncClient):
    """Test POST /api/v1/venues/search/semantic endpoint."""
    # Index test-venue-1 into vector service
    from app.services.vector_service import vector_service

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

    payload = {
        "query": "botanical space with glass ceilings and plants",
        "top_k": 3,
        "city": "San Francisco",
    }
    response = await async_client.post("/api/v1/venues/search/semantic", json=payload)
    assert response.status_code == 200
    data = response.json()

    assert data["query"] == payload["query"]
    assert data["total_matches"] >= 1
    first_match = data["results"][0]
    assert first_match["venue"]["id"] == "test-venue-1"
    assert first_match["similarity_score"] > 0
    assert len(first_match["matched_reasons"]) >= 1

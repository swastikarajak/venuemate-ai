import logging
import hashlib
from typing import List, Optional, Dict, Any
import numpy as np

import chromadb
from chromadb.api.types import EmbeddingFunction, Documents, Embeddings
from app.core.config import settings
from app.schemas.venue import VenueRead
from app.schemas.search import SemanticVenueMatch

logger = logging.getLogger(__name__)


class DeterministicEmbeddingFunction(EmbeddingFunction):
    """
    Offline, deterministic token-hashing embedding function.
    Provides sub-millisecond, reproducible semantic vector representations
    without requiring external model downloads or internet connectivity.
    """
    def __init__(self, dim: int = 128):
        self.dim = dim

    @staticmethod
    def name() -> str:
        return "deterministic_token_hash"

    def __call__(self, input: Documents) -> Embeddings:
        embeddings = []
        for text in input:
            vec = np.zeros(self.dim, dtype=np.float32)
            cleaned = text.lower().replace(",", " ").replace(".", " ").replace(":", " ")
            tokens = cleaned.split()
            
            # Unigrams and bigrams
            ngrams = list(tokens)
            for i in range(len(tokens) - 1):
                ngrams.append(f"{tokens[i]}_{tokens[i+1]}")

            for i, token in enumerate(ngrams):
                h = int(hashlib.sha256(token.encode("utf-8")).hexdigest(), 16)
                idx = h % self.dim
                # Decay later tokens slightly to weight titles and leading vibe sentences
                weight = 1.0 / (1.0 + 0.05 * min(i, 30))
                vec[idx] += weight

            norm = np.linalg.norm(vec)
            if norm > 0:
                vec = vec / norm
            embeddings.append(vec.tolist())
        return embeddings


class GeminiEmbeddingFunction(EmbeddingFunction):
    """
    Google Gemini Embeddings adapter using text-embedding-004.
    Falls back gracefully to DeterministicEmbeddingFunction if offline or on error.
    """
    def __init__(self, api_key: str, model: str = "text-embedding-004"):
        self.api_key = api_key
        self.model = model
        self.fallback = DeterministicEmbeddingFunction()

    @staticmethod
    def name() -> str:
        return "gemini_text_embedding_004"

    def __call__(self, input: Documents) -> Embeddings:
        if not self.api_key or "mock" in self.api_key.lower():
            return self.fallback(input)
        try:
            from google import genai
            client = genai.Client(api_key=self.api_key)
            embeddings = []
            for text in input:
                response = client.models.embed_content(
                    model=self.model,
                    contents=text,
                )
                embeddings.append(response.embedding.values)
            return embeddings
        except Exception as exc:
            logger.warning(f"Gemini API embedding call failed: {exc}. Falling back to deterministic local embedding.")
            return self.fallback(input)


class VectorService:
    COLLECTION_NAME = "venues_semantic"

    def __init__(self, persist_dir: Optional[str] = None, in_memory: bool = False):
        self.persist_dir = persist_dir or settings.CHROMA_PERSIST_DIR
        if in_memory:
            self.client = chromadb.Client()
        else:
            try:
                self.client = chromadb.PersistentClient(path=self.persist_dir)
            except Exception as exc:
                logger.warning(f"Could not open PersistentClient at {self.persist_dir}: {exc}. Using ephemeral client.")
                self.client = chromadb.Client()

        # Select embedding function
        if settings.GEMINI_API_KEY and "mock" not in settings.GEMINI_API_KEY.lower():
            self.embedding_fn = GeminiEmbeddingFunction(api_key=settings.GEMINI_API_KEY)
        else:
            self.embedding_fn = DeterministicEmbeddingFunction()

        self.collection = self.client.get_or_create_collection(
            name=self.COLLECTION_NAME,
            embedding_function=self.embedding_fn,
            metadata={"hnsw:space": "cosine"},
        )

    @classmethod
    def format_venue_document(cls, venue: VenueRead) -> tuple[str, Dict[str, Any]]:
        """Converts a VenueRead object into a rich text document for embedding and metadata dict."""
        amenities_str = ", ".join([a.name for a in venue.amenities]) or "Standard event amenities"
        rules_str = "; ".join(venue.rules) if venue.rules else "Standard venue policies apply"

        document_text = (
            f"Venue Name: {venue.name}\n"
            f"Vibe & Atmosphere: {venue.short_description}\n"
            f"Full Overview: {venue.description}\n"
            f"Location: {venue.city}, {venue.state}\n"
            f"Guest Capacity: {venue.capacity_min} to {venue.capacity_max} attendees\n"
            f"Hourly Price: ${venue.price_per_hour}/hour\n"
            f"Amenities Offered: {amenities_str}\n"
            f"Venue Rules & Policies: {rules_str}\n"
            f"Cancellation Terms: {venue.cancellation_policy}"
        )

        metadata = {
            "venue_id": venue.id,
            "slug": venue.slug,
            "name": venue.name,
            "city": venue.city,
            "capacity_min": int(venue.capacity_min),
            "capacity_max": int(venue.capacity_max),
            "price_per_hour": float(venue.price_per_hour),
            "rating": float(venue.rating),
        }

        return document_text, metadata

    def index_venue(self, venue: VenueRead) -> None:
        """Upserts a single venue into ChromaDB."""
        doc, meta = self.format_venue_document(venue)
        self.collection.upsert(
            ids=[venue.id],
            documents=[doc],
            metadatas=[meta],
        )
        logger.info(f"Indexed venue into ChromaDB: {venue.name} ({venue.id})")

    def bulk_index_venues(self, venues: List[VenueRead]) -> int:
        """Batch upserts multiple venues into ChromaDB."""
        if not venues:
            return 0

        ids = []
        documents = []
        metadatas = []

        for v in venues:
            doc, meta = self.format_venue_document(v)
            ids.append(v.id)
            documents.append(doc)
            metadatas.append(meta)

        self.collection.upsert(
            ids=ids,
            documents=documents,
            metadatas=metadatas,
        )
        logger.info(f"Bulk indexed {len(ids)} venues into ChromaDB.")
        return len(ids)

    def search(
        self,
        query: str,
        top_k: int = 5,
        city: Optional[str] = None,
        min_capacity: Optional[int] = None,
        max_capacity: Optional[int] = None,
        max_price: Optional[float] = None,
    ) -> List[Dict[str, Any]]:
        """
        Executes hybrid semantic vector search with relational metadata filters.
        """
        # Construct ChromaDB where clause using $and if multiple filters exist
        filter_conditions = []

        if city:
            filter_conditions.append({"city": {"$eq": city}})
        if min_capacity is not None:
            filter_conditions.append({"capacity_max": {"$gte": min_capacity}})
        if max_capacity is not None:
            filter_conditions.append({"capacity_min": {"$lte": max_capacity}})
        if max_price is not None:
            filter_conditions.append({"price_per_hour": {"$lte": max_price}})

        where_clause = None
        if len(filter_conditions) == 1:
            where_clause = filter_conditions[0]
        elif len(filter_conditions) > 1:
            where_clause = {"$and": filter_conditions}

        query_args = {
            "query_texts": [query],
            "n_results": top_k,
        }
        if where_clause:
            query_args["where"] = where_clause

        results = self.collection.query(**query_args)

        formatted_matches = []
        if results and results.get("ids") and len(results["ids"][0]) > 0:
            ids = results["ids"][0]
            distances = results.get("distances", [[]])[0]
            metadatas = results.get("metadatas", [[]])[0]

            for i, venue_id in enumerate(ids):
                dist = distances[i] if i < len(distances) else 0.0
                meta = metadatas[i] if i < len(metadatas) else {}

                # In cosine space distance is in [0, 2], score = max(0, 1 - dist)
                similarity_score = max(0.0, min(1.0, round(1.0 - dist, 4)))

                # Determine matched reasons
                q_lower = query.lower()
                reasons = []
                if meta.get("city", "").lower() in q_lower:
                    reasons.append(f"Located in requested city: {meta.get('city')}")
                if "rooftop" in q_lower or "skyline" in q_lower or "terrace" in q_lower:
                    reasons.append("Atmosphere matches outdoor / skyline vibes")
                if "glasshouse" in q_lower or "botanical" in q_lower or "plants" in q_lower or "natural" in q_lower:
                    reasons.append("Features natural greenery and botanical glass architecture")
                if "speakeasy" in q_lower or "vault" in q_lower or "intimate" in q_lower:
                    reasons.append("Matches intimate speakeasy / private luxury dining")
                if "tech" in q_lower or "auditorium" in q_lower or "hackathon" in q_lower:
                    reasons.append("Equipped for tech conferences and developer events")

                if not reasons:
                    reasons.append("High contextual similarity with event description")

                formatted_matches.append({
                    "venue_id": venue_id,
                    "distance": dist,
                    "similarity_score": similarity_score,
                    "metadata": meta,
                    "matched_reasons": reasons,
                })

        return formatted_matches


# Global singleton instance for app lifecycle
vector_service = VectorService()

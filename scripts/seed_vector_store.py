import asyncio
import logging
import os
import sys

# Ensure backend root is on sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend")))

from app.core.database import async_session_maker, init_db_tables
from app.services.venue_service import VenueService
from app.services.vector_service import vector_service

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("seed_vector_store")


async def seed_vector_store():
    logger.info("Connecting to database to index venues into ChromaDB...")
    await init_db_tables()

    async with async_session_maker() as session:
        venues = await VenueService.list_venues(session)
        logger.info(f"Loaded {len(venues)} venues from relational database.")

        if not venues:
            logger.warning("No venues found in database. Run 'python backend/app/seed.py' first.")
            return

        count = vector_service.bulk_index_venues(venues)
        logger.info(f"Successfully embedded and indexed {count} venues into ChromaDB collection '{vector_service.COLLECTION_NAME}'.")

        # Sanity check queries
        test_queries = [
            "intimate underground speakeasy with craft cocktail bar and historic vault",
            "botanical glasshouse with lush tropical plants and natural light",
            "high-tech auditorium with laser projection and fiber gigabit networking",
            "glamorous rooftop skyline lounge with open-air terrace in Manhattan",
        ]

        logger.info("\n--- Running Sanity Semantic Queries ---")
        for q in test_queries:
            results = vector_service.search(query=q, top_k=2)
            logger.info(f"\nQuery: '{q}'")
            for idx, r in enumerate(results, 1):
                meta = r["metadata"]
                logger.info(f"  #{idx} [{r['similarity_score']:.3f}] {meta.get('name')} in {meta.get('city')} (${meta.get('price_per_hour')}/hr)")


def main():
    asyncio.run(seed_vector_store())


if __name__ == "__main__":
    main()

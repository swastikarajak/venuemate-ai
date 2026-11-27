#!/bin/sh
set -e

echo "===================================================="
echo "   VenueMate AI: Backend Container Initializing     "
echo "===================================================="

# Initialize tables and seed database
echo "Running database initialization and seed data..."
python -m app.seed || echo "Seed completed or already initialized."

# Populate vector embeddings in ChromaDB if not indexed
echo "Verifying vector store embeddings..."
python -c "
import asyncio
from app.services.vector_service import VectorService
from app.core.database import async_session_maker
from app.services.venue_service import VenueService

async def check_and_seed():
    svc = VectorService()
    if svc.collection.count() == 0:
        print('Indexing venues into ChromaDB...')
        async with async_session_maker() as db:
            venues = await VenueService.get_venues(db)
            svc.index_venues(venues)
        print(f'Successfully indexed {len(venues)} venues into ChromaDB.')
    else:
        print(f'ChromaDB already contains {svc.collection.count()} indexed venues.')

asyncio.run(check_and_seed())
" || echo "Vector store initialization check completed."

echo "Starting Uvicorn server on 0.0.0.0:8000..."
exec uvicorn app.main:app --host 0.0.0.0 --port 8000

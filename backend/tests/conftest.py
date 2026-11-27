import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.pool import StaticPool

from app.main import app
from app.core.database import get_db
import app.core.database as core_db
import app.agent.tools.venue_tools as v_tools
import app.agent.tools.booking_tools as b_tools

from app.models.base import Base
from app.models.venue import Venue, Amenity, VenueAmenity
from app.models.slot import AvailabilitySlot
from datetime import date, time, timedelta

# In-memory async SQLite engine with StaticPool for test isolation
TEST_DATABASE_URL = "sqlite+aiosqlite:///:memory:"

test_engine = create_async_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)

TestAsyncSessionLocal = async_sessionmaker(
    bind=test_engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)


@pytest_asyncio.fixture(scope="function")
async def db_session():
    """Provides a fresh database session for each test and overrides session makers."""
    orig_core_maker = core_db.async_session_maker
    orig_v_maker = v_tools.async_session_maker
    orig_b_maker = b_tools.async_session_maker

    core_db.async_session_maker = TestAsyncSessionLocal
    v_tools.async_session_maker = TestAsyncSessionLocal
    b_tools.async_session_maker = TestAsyncSessionLocal

    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)

    async with TestAsyncSessionLocal() as session:
        # Seed test amenities
        wifi = Amenity(name="Wi-Fi", slug="wifi", category="Facility", icon="Wifi")
        bar = Amenity(name="Bar", slug="bar", category="Catering", icon="Wine")
        session.add_all([wifi, bar])
        await session.flush()

        # Seed test venue
        venue = Venue(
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
            images=["https://example.com/img1.jpg"],
            rules=["No smoking"],
            cancellation_policy="Full refund up to 7 days before.",
        )
        session.add(venue)
        await session.flush()

        # Link amenity
        session.add(VenueAmenity(venue_id=venue.id, amenity_id=wifi.id))

        # Add slots
        today = date.today()
        session.add(
            AvailabilitySlot(
                venue_id=venue.id,
                date=today + timedelta(days=5),
                start_time=time(10, 0),
                end_time=time(14, 0),
                is_available=True,
            )
        )
        await session.commit()

        try:
            yield session
        finally:
            core_db.async_session_maker = orig_core_maker
            v_tools.async_session_maker = orig_v_maker
            b_tools.async_session_maker = orig_b_maker

    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest_asyncio.fixture(scope="function")
async def async_client(db_session: AsyncSession):
    """Async test client with overridden database dependency."""
    async def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as client:
        yield client
    app.dependency_overrides.clear()

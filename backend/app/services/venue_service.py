from datetime import date
from typing import List, Optional
from sqlalchemy import select, and_, or_, desc, asc
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.venue import Venue, Amenity, VenueAmenity
from app.models.slot import AvailabilitySlot
from app.schemas.venue import VenueFilterParams, AmenityRead, VenueRead, VenueDetailRead, AvailabilitySlotRead


class VenueService:
    @staticmethod
    def _format_venue_read(venue: Venue) -> VenueRead:
        """Converts Venue ORM with linked amenities to VenueRead schema."""
        amenities_data = []
        for link in venue.amenity_links:
            if link.amenity:
                amenities_data.append(
                    AmenityRead(
                        id=link.amenity.id,
                        name=link.amenity.name,
                        slug=link.amenity.slug,
                        category=link.amenity.category,
                        icon=link.amenity.icon,
                        details=link.details,
                    )
                )

        return VenueRead(
            id=venue.id,
            name=venue.name,
            slug=venue.slug,
            description=venue.description,
            short_description=venue.short_description,
            address=venue.address,
            city=venue.city,
            state=venue.state,
            postal_code=venue.postal_code,
            capacity_min=venue.capacity_min,
            capacity_max=venue.capacity_max,
            price_per_hour=venue.price_per_hour,
            base_booking_fee=venue.base_booking_fee,
            cleaning_fee=venue.cleaning_fee,
            rating=venue.rating,
            reviews_count=venue.reviews_count,
            images=venue.images or [],
            rules=venue.rules or [],
            cancellation_policy=venue.cancellation_policy,
            amenities=amenities_data,
        )

    @classmethod
    async def list_venues(
        cls,
        db: AsyncSession,
        params: Optional[VenueFilterParams] = None,
    ) -> List[VenueRead]:
        """Queries venues with deterministic multi-criteria filters."""
        stmt = (
            select(Venue)
            .options(
                selectinload(Venue.amenity_links).selectinload(VenueAmenity.amenity)
            )
        )

        conditions = []

        if params:
            if params.city:
                conditions.append(Venue.city.ilike(f"%{params.city}%"))
            if params.min_capacity:
                conditions.append(Venue.capacity_max >= params.min_capacity)
            if params.max_capacity:
                conditions.append(Venue.capacity_min <= params.max_capacity)
            if params.max_price:
                conditions.append(Venue.price_per_hour <= params.max_price)
            if params.search_query:
                q = f"%{params.search_query}%"
                conditions.append(
                    or_(
                        Venue.name.ilike(q),
                        Venue.short_description.ilike(q),
                        Venue.description.ilike(q),
                        Venue.city.ilike(q),
                    )
                )

        if conditions:
            stmt = stmt.where(and_(*conditions))

        # Sorting
        sort_by = params.sort_by if params and params.sort_by else "rating_desc"
        if sort_by == "price_asc":
            stmt = stmt.order_by(asc(Venue.price_per_hour))
        elif sort_by == "price_desc":
            stmt = stmt.order_by(desc(Venue.price_per_hour))
        elif sort_by == "capacity_desc":
            stmt = stmt.order_by(desc(Venue.capacity_max))
        else:
            stmt = stmt.order_by(desc(Venue.rating), desc(Venue.reviews_count))

        result = await db.execute(stmt)
        venues = result.scalars().all()
        return [cls._format_venue_read(v) for v in venues]

    @classmethod
    async def get_venue_by_id(
        cls,
        db: AsyncSession,
        venue_id: str,
    ) -> Optional[VenueDetailRead]:
        """Fetches full venue detail including upcoming availability slots."""
        stmt = (
            select(Venue)
            .where(Venue.id == venue_id)
            .options(
                selectinload(Venue.amenity_links).selectinload(VenueAmenity.amenity),
                selectinload(Venue.slots),
            )
        )
        result = await db.execute(stmt)
        venue = result.scalar_one_or_none()
        if not venue:
            return None

        base_read = cls._format_venue_read(venue)
        slots_data = [
            AvailabilitySlotRead.model_validate(slot)
            for slot in venue.slots
        ]

        return VenueDetailRead(
            **base_read.model_dump(),
            slots=slots_data,
        )

    @staticmethod
    async def get_venue_slots(
        db: AsyncSession,
        venue_id: str,
        slot_date: Optional[date] = None,
    ) -> List[AvailabilitySlotRead]:
        """Fetches availability slots for a venue on a given date."""
        stmt = select(AvailabilitySlot).where(AvailabilitySlot.venue_id == venue_id)
        if slot_date:
            stmt = stmt.where(AvailabilitySlot.date == slot_date)
        stmt = stmt.order_by(AvailabilitySlot.date, AvailabilitySlot.start_time)

        result = await db.execute(stmt)
        slots = result.scalars().all()
        return [AvailabilitySlotRead.model_validate(s) for s in slots]


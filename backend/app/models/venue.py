from typing import List, Optional
from sqlalchemy import String, Text, Integer, Float, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.base import Base, UUIDMixin, TimestampMixin


class Amenity(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "amenities"

    name: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    category: Mapped[str] = mapped_column(String(50), nullable=False)  # e.g., "A/V", "Catering", "Atmosphere", "Facility"
    icon: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)  # Lucide icon name

    # Relationships
    venues: Mapped[List["VenueAmenity"]] = relationship(
        "VenueAmenity",
        back_populates="amenity",
        cascade="all, delete-orphan",
    )


class VenueAmenity(Base, UUIDMixin):
    __tablename__ = "venue_amenities"

    venue_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("venues.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    amenity_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("amenities.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    details: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)  # e.g., "4K Projector + 120 inch screen"

    # Relationships
    venue: Mapped["Venue"] = relationship("Venue", back_populates="amenity_links")
    amenity: Mapped["Amenity"] = relationship("Amenity", back_populates="venues")


class Venue(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "venues"

    name: Mapped[str] = mapped_column(String(150), nullable=False, index=True)
    slug: Mapped[str] = mapped_column(String(150), unique=True, index=True, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    short_description: Mapped[str] = mapped_column(String(300), nullable=False)
    
    # Location
    address: Mapped[str] = mapped_column(String(255), nullable=False)
    city: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    state: Mapped[str] = mapped_column(String(100), nullable=False)
    postal_code: Mapped[str] = mapped_column(String(20), nullable=False)

    # Capacity & Pricing
    capacity_min: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    capacity_max: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    price_per_hour: Mapped[float] = mapped_column(Float, nullable=False, index=True)
    base_booking_fee: Mapped[float] = mapped_column(Float, default=50.0, nullable=False)
    cleaning_fee: Mapped[float] = mapped_column(Float, default=100.0, nullable=False)

    # Social Proof
    rating: Mapped[float] = mapped_column(Float, default=5.0, nullable=False)
    reviews_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    # Media & Rules
    images: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    rules: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    cancellation_policy: Mapped[str] = mapped_column(
        String(255),
        default="Full refund up to 7 days prior to event; 50% refund thereafter.",
        nullable=False,
    )

    # Relationships
    amenity_links: Mapped[List["VenueAmenity"]] = relationship(
        "VenueAmenity",
        back_populates="venue",
        cascade="all, delete-orphan",
    )
    slots: Mapped[List["AvailabilitySlot"]] = relationship(
        "AvailabilitySlot",
        back_populates="venue",
        cascade="all, delete-orphan",
    )
    bookings: Mapped[List["Booking"]] = relationship(
        "Booking",
        back_populates="venue",
        cascade="all, delete-orphan",
    )


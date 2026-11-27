from datetime import date, time
from typing import Optional
from sqlalchemy import String, Boolean, Date, Time, Float, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.base import Base, UUIDMixin, TimestampMixin


class AvailabilitySlot(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "availability_slots"

    venue_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("venues.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    start_time: Mapped[time] = mapped_column(Time, nullable=False)
    end_time: Mapped[time] = mapped_column(Time, nullable=False)
    is_available: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    custom_hourly_rate: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    # Relationships
    venue: Mapped["Venue"] = relationship("Venue", back_populates="slots")


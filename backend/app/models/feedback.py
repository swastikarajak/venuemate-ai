from typing import Optional
from sqlalchemy import String, Integer, Text, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column
from app.models.base import Base, UUIDMixin, TimestampMixin


class RecommendationFeedback(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "recommendation_feedback"

    venue_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("venues.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    user_id: Mapped[str] = mapped_column(String(100), default="guest_user", nullable=False, index=True)
    event_plan_id: Mapped[Optional[str]] = mapped_column(String(100), nullable=True, index=True)

    # e.g., "RELEVANT", "NOT_RELEVANT", "TOO_EXPENSIVE", "LOCATION_UNSUITABLE", "MISSING_FACILITIES", "SAVED", "BOOKED"
    feedback_type: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    rating: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    feedback_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

from datetime import datetime, timezone
from typing import List, Optional
from sqlalchemy import String, Text, Integer, DateTime, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, UUIDMixin, TimestampMixin


class ConversationThread(Base, TimestampMixin):
    __tablename__ = "conversation_threads"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    title: Mapped[str] = mapped_column(String(200), default="New Event Plan", nullable=False)
    user_id: Mapped[str] = mapped_column(String(64), default="guest_user", nullable=False, index=True)
    user_email: Mapped[str] = mapped_column(String(255), default="guest@venuemate.ai", nullable=False)
    user_name: Mapped[str] = mapped_column(String(120), default="Guest Planner", nullable=False)
    event_type: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    event_specs: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    last_message_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
        index=True,
    )

    messages: Mapped[List["ConversationMessage"]] = relationship(
        "ConversationMessage",
        back_populates="thread",
        cascade="all, delete-orphan",
        order_by="ConversationMessage.created_at",
    )
    tool_logs: Mapped[List["ToolExecutionLog"]] = relationship(
        "ToolExecutionLog",
        back_populates="thread",
        cascade="all, delete-orphan",
        order_by="ToolExecutionLog.created_at",
    )


class ConversationMessage(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "conversation_messages"

    thread_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("conversation_threads.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    role: Mapped[str] = mapped_column(String(24), nullable=False)  # user | assistant | system | tool
    content: Mapped[str] = mapped_column(Text, nullable=False)
    metadata_json: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)

    thread: Mapped["ConversationThread"] = relationship("ConversationThread", back_populates="messages")


class ToolExecutionLog(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "tool_execution_logs"

    thread_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("conversation_threads.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    tool_name: Mapped[str] = mapped_column(String(100), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False)  # started | completed | error
    input_summary: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    output_summary: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    duration_ms: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    thread: Mapped["ConversationThread"] = relationship("ConversationThread", back_populates="tool_logs")

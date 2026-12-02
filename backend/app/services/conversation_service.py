from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from sqlalchemy import select, desc
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.conversation import ConversationThread, ConversationMessage, ToolExecutionLog


class ConversationService:
    """Persistent storage service for multi-turn AI conversations and tool traces."""

    @staticmethod
    async def get_or_create_thread(
        db: AsyncSession,
        thread_id: str,
        user_id: str = "guest_user",
        user_email: str = "guest@venuemate.ai",
        user_name: str = "Guest Planner",
        title: Optional[str] = None,
        event_type: Optional[str] = None,
    ) -> ConversationThread:
        stmt = (
            select(ConversationThread)
            .where(ConversationThread.id == thread_id)
            .options(selectinload(ConversationThread.messages))
            .execution_options(populate_existing=True)
        )
        result = await db.execute(stmt)
        thread = result.scalar_one_or_none()
        if thread:
            return thread

        thread = ConversationThread(
            id=thread_id,
            title=(title or "New Event Plan")[:200],
            user_id=user_id,
            user_email=user_email,
            user_name=user_name,
            event_type=event_type,
            event_specs={},
            last_message_at=datetime.now(timezone.utc),
        )
        db.add(thread)
        await db.commit()
        result = await db.execute(stmt)
        return result.scalar_one()

    @staticmethod
    async def get_messages(db: AsyncSession, thread_id: str) -> List[ConversationMessage]:
        stmt = (
            select(ConversationMessage)
            .where(ConversationMessage.thread_id == thread_id)
            .order_by(ConversationMessage.created_at)
        )
        result = await db.execute(stmt)
        return list(result.scalars().all())

    @staticmethod
    async def list_threads(
        db: AsyncSession,
        user_id: Optional[str] = None,
        limit: int = 30,
    ) -> List[ConversationThread]:
        stmt = (
            select(ConversationThread)
            .options(selectinload(ConversationThread.messages))
            .order_by(desc(ConversationThread.last_message_at))
            .limit(limit)
        )
        if user_id:
            stmt = stmt.where(ConversationThread.user_id == user_id)
        result = await db.execute(stmt)
        return list(result.scalars().all())

    @staticmethod
    async def get_thread(db: AsyncSession, thread_id: str) -> Optional[ConversationThread]:
        stmt = (
            select(ConversationThread)
            .where(ConversationThread.id == thread_id)
            .options(
                selectinload(ConversationThread.messages),
                selectinload(ConversationThread.tool_logs),
            )
        )
        result = await db.execute(stmt)
        return result.scalar_one_or_none()

    @staticmethod
    async def append_message(
        db: AsyncSession,
        thread_id: str,
        role: str,
        content: str,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> ConversationMessage:
        msg = ConversationMessage(
            thread_id=thread_id,
            role=role,
            content=content,
            metadata_json=metadata or {},
        )
        db.add(msg)

        thread_res = await db.execute(
            select(ConversationThread).where(ConversationThread.id == thread_id)
        )
        thread = thread_res.scalar_one_or_none()
        if thread:
            thread.last_message_at = datetime.now(timezone.utc)
            if role == "user" and thread.title == "New Event Plan" and content.strip():
                snippet = content.strip().replace("\n", " ")
                thread.title = snippet[:72] + ("..." if len(snippet) > 72 else "")

        await db.commit()
        await db.refresh(msg)
        return msg

    @staticmethod
    async def update_thread_specs(
        db: AsyncSession,
        thread_id: str,
        event_specs: Dict[str, Any],
        event_type: Optional[str] = None,
    ) -> None:
        thread_res = await db.execute(
            select(ConversationThread).where(ConversationThread.id == thread_id)
        )
        thread = thread_res.scalar_one_or_none()
        if thread:
            thread.event_specs = event_specs
            if event_type:
                thread.event_type = event_type
            await db.commit()

    @staticmethod
    async def log_tool_event(
        db: AsyncSession,
        thread_id: str,
        tool_name: str,
        status: str,
        input_summary: Optional[str] = None,
        output_summary: Optional[str] = None,
        duration_ms: Optional[int] = None,
    ) -> ToolExecutionLog:
        entry = ToolExecutionLog(
            thread_id=thread_id,
            tool_name=tool_name,
            status=status,
            input_summary=input_summary[:500] if input_summary else None,
            output_summary=output_summary[:500] if output_summary else None,
            duration_ms=duration_ms,
        )
        db.add(entry)
        await db.commit()
        await db.refresh(entry)
        return entry

    @staticmethod
    async def delete_thread(db: AsyncSession, thread_id: str) -> bool:
        thread_res = await db.execute(
            select(ConversationThread).where(ConversationThread.id == thread_id)
        )
        thread = thread_res.scalar_one_or_none()
        if not thread:
            return False
        await db.delete(thread)
        await db.commit()
        return True

from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.session import get_session
from app.deps.auth import require_roles
from app.models.tracking import Notification, NotificationType
from app.models.user import User
from app.schemas.notification import ChatMessageCreate, NotificationRead

router = APIRouter(prefix="/api/v1", tags=["notifications"])


async def _get_notification(session: AsyncSession, notification_id: int, user_id: int) -> Notification:
    result = await session.execute(
        select(Notification)
        .where(Notification.id == notification_id, Notification.user_id == user_id)
        .options(selectinload(Notification.notification_type))
    )
    return result.scalar_one_or_none()


@router.get("/notifications", response_model=list[NotificationRead])
async def list_notifications(
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("customer", "manager", "admin", "dispatcher", "driver")),
) -> list[Notification]:
    result = await session.execute(
        select(Notification)
        .where(Notification.user_id == current_user.id)
        .options(selectinload(Notification.notification_type))
        .order_by(Notification.created_at.desc())
    )
    return list(result.scalars().all())


@router.post("/notifications/{notification_id}/read")
async def mark_notification_read(
    notification_id: int,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("customer", "manager", "admin", "dispatcher", "driver")),
) -> dict:
    notification = await _get_notification(session, notification_id, current_user.id)
    if notification is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found")

    notification.is_read = True
    notification.read_at = datetime.utcnow()
    session.add(notification)
    await session.commit()
    return {"detail": "ok"}


@router.post("/chat/messages", status_code=status.HTTP_201_CREATED)
async def send_chat_message(
    payload: ChatMessageCreate,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("customer", "manager", "admin", "dispatcher", "driver")),
) -> dict:
    notif_type_id = await session.scalar(
        select(NotificationType.id).where(NotificationType.name == "chat_message")
    )
    if notif_type_id is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Notification type 'chat_message' not configured",
        )

    notification = Notification(
        user_id=payload.to_user_id,
        order_id=payload.order_id,
        notification_type_id=notif_type_id,
        title=f"Message from {current_user.email}",
        message=payload.message,
    )
    session.add(notification)
    await session.commit()
    return {"detail": "sent"}


@router.get("/chat/messages", response_model=list[NotificationRead])
async def list_chat_messages(
    order_id: int | None = None,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("customer", "manager", "admin", "dispatcher", "driver")),
) -> list[Notification]:
    query = (
        select(Notification)
        .where(Notification.user_id == current_user.id)
        .options(selectinload(Notification.notification_type))
        .order_by(Notification.created_at.desc())
    )
    if order_id is not None:
        query = query.where(Notification.order_id == order_id)

    result = await session.execute(query)
    return [n for n in result.scalars().all() if n.notification_type.name == "chat_message"]

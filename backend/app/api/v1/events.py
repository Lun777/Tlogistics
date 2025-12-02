from __future__ import annotations

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.session import get_session
from app.deps.auth import require_roles
from app.models.request import Order
from app.models.tracking import EventType, OrderEvent
from app.models.user import User
from app.schemas.event import CheckpointPayload, IncidentPayload, OrderEventRead

router = APIRouter(prefix="/api/v1/orders", tags=["order_events"])


async def _get_order(session: AsyncSession, order_id: int) -> Order | None:
    result = await session.execute(
        select(Order).where(Order.id == order_id).options(selectinload(Order.request))
    )
    return result.scalar_one_or_none()


async def _get_event_type_id(session: AsyncSession, name: str) -> int:
    event_type_id = await session.scalar(select(EventType.id).where(EventType.name == name))
    if event_type_id is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Event type '{name}' not configured",
        )
    return event_type_id


@router.post("/{order_id}/checkpoint", response_model=OrderEventRead, status_code=status.HTTP_201_CREATED)
async def add_checkpoint(
    order_id: int,
    payload: CheckpointPayload,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("driver")),
) -> OrderEvent:
    order = await _get_order(session, order_id)
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    if order.driver_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")

    event_type_id = await _get_event_type_id(session, "checkpoint_reached")
    event = OrderEvent(
        order_id=order_id,
        user_id=current_user.id,
        event_type_id=event_type_id,
        latitude=payload.latitude,
        longitude=payload.longitude,
        description={"description": payload.description} if payload.description else None,
    )
    session.add(event)
    await session.commit()
    await session.refresh(event, attribute_names=["event_type"])
    return event


@router.post("/{order_id}/incident", response_model=OrderEventRead, status_code=status.HTTP_201_CREATED)
async def add_incident(
    order_id: int,
    payload: IncidentPayload,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("driver")),
) -> OrderEvent:
    order = await _get_order(session, order_id)
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    if order.driver_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")

    event_type_id = await _get_event_type_id(session, "incident")
    event = OrderEvent(
        order_id=order_id,
        user_id=current_user.id,
        event_type_id=event_type_id,
        latitude=payload.latitude,
        longitude=payload.longitude,
        severity=payload.severity,
        description={"description": payload.description},
    )
    session.add(event)
    await session.commit()
    await session.refresh(event, attribute_names=["event_type"])
    return event


@router.get("/{order_id}/events", response_model=list[OrderEventRead])
async def list_events(
    order_id: int,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("dispatcher", "manager", "admin", "customer")),
) -> list[OrderEvent]:
    order = await _get_order(session, order_id)
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    if current_user.role and current_user.role.name == "customer":
        if order.request.customer_id != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")

    result = await session.execute(
        select(OrderEvent)
        .where(OrderEvent.order_id == order_id)
        .options(selectinload(OrderEvent.event_type))
        .order_by(OrderEvent.created_at.desc())
    )
    return list(result.scalars().all())

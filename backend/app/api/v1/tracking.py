from __future__ import annotations

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.session import get_session
from app.deps.auth import require_roles
from app.models.tracking import (
    EventType,
    Notification,
    NotificationType,
    OrderEvent,
    VehicleLocation,
)
from app.models.request import Order
from app.models.user import User, UserRole
from app.schemas.tracking import (
    IncidentCreate,
    IncidentRead,
    IncidentResolve,
    LocationRead,
    LocationUpdateRequest,
    TrackingItem,
)

router = APIRouter(prefix="/api/v1", tags=["tracking"])

SPEED_LIMIT = 90.0
FUEL_THRESHOLD = 15.0


async def _get_event_type_id(session: AsyncSession, name: str) -> int:
    event_type_id = await session.scalar(select(EventType.id).where(EventType.name == name))
    if event_type_id is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Event type '{name}' not configured",
        )
    return event_type_id


async def _get_notification_type_id(session: AsyncSession, name: str) -> int:
    notification_type_id = await session.scalar(
        select(NotificationType.id).where(NotificationType.name == name)
    )
    if notification_type_id is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Notification type '{name}' not configured",
        )
    return notification_type_id


async def _create_event_and_notification(
    session: AsyncSession,
    order_id: int,
    user_id: int,
    event_type_name: str,
    notification_type_name: str,
    title: str,
    message: str,
) -> None:
    event_type_id = await _get_event_type_id(session, event_type_name)
    notif_type_id = await _get_notification_type_id(session, notification_type_name)

    event = OrderEvent(
        order_id=order_id,
        user_id=user_id,
        event_type_id=event_type_id,
        description={"message": message},
    )
    session.add(event)

    notif = Notification(
        user_id=user_id,  # in absence of dispatcher assignment, send back to the same user
        order_id=order_id,
        notification_type_id=notif_type_id,
        title=title,
        message=message,
    )
    session.add(notif)


async def _get_any_user_by_role(session: AsyncSession, role_name: str) -> User | None:
    result = await session.execute(
        select(User)
        .join(UserRole, User.role)
        .where(UserRole.name == role_name, User.is_active.is_(True))
        .limit(1)
    )
    return result.scalar_one_or_none()


@router.post("/driver/location", response_model=LocationRead)
async def push_location(
    payload: LocationUpdateRequest,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("driver")),
) -> VehicleLocation:
    location = VehicleLocation(
        vehicle_id=payload.vehicle_id,
        order_id=payload.order_id,
        latitude=payload.latitude,
        longitude=payload.longitude,
        speed=payload.speed,
        fuel_level=payload.fuel_level,
    )
    session.add(location)

    if payload.order_id:
        if payload.speed is not None and payload.speed > SPEED_LIMIT:
            await _create_event_and_notification(
                session,
                order_id=payload.order_id,
                user_id=current_user.id,
                event_type_name="speed_warning",
                notification_type_name="warning",
                title="Speed warning",
                message=f"Speed {payload.speed} exceeds limit {SPEED_LIMIT}",
            )
        if payload.fuel_level is not None and payload.fuel_level < FUEL_THRESHOLD:
            await _create_event_and_notification(
                session,
                order_id=payload.order_id,
                user_id=current_user.id,
                event_type_name="fuel_warning",
                notification_type_name="warning",
                title="Fuel warning",
                message=f"Fuel level {payload.fuel_level} below {FUEL_THRESHOLD}",
            )

    await session.commit()
    await session.refresh(location)
    return location


@router.get("/orders/{order_id}/track", response_model=list[LocationRead])
async def track_order(
    order_id: int,
    limit: int = 20,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("customer", "manager", "admin", "dispatcher", "accountant")),
) -> list[VehicleLocation]:
    order = await session.get(
        Order,
        order_id,
        options=[selectinload(Order.request)],
    )
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    if current_user.role and current_user.role.name == "customer":
        if order.request.customer_id != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")

    result = await session.execute(
        select(VehicleLocation)
        .where(VehicleLocation.order_id == order_id)
        .order_by(VehicleLocation.timestamp.desc())
        .limit(limit)
    )
    return list(result.scalars().all())


@router.get("/dispatcher/tracking", response_model=list[TrackingItem])
async def dispatcher_tracking(
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("dispatcher", "manager", "admin")),
) -> list[TrackingItem]:
    subquery = (
        select(
            VehicleLocation.vehicle_id,
            VehicleLocation.order_id,
            VehicleLocation.latitude,
            VehicleLocation.longitude,
            VehicleLocation.speed,
            VehicleLocation.fuel_level,
            VehicleLocation.timestamp,
        )
        .order_by(VehicleLocation.vehicle_id, VehicleLocation.timestamp.desc())
        .distinct(VehicleLocation.vehicle_id)
    )
    result = await session.execute(subquery)
    rows = result.all()
    items = [
        TrackingItem(
            vehicle_id=row.vehicle_id,
            order_id=row.order_id,
            latitude=float(row.latitude),
            longitude=float(row.longitude),
            speed=float(row.speed) if row.speed is not None else None,
            fuel_level=float(row.fuel_level) if row.fuel_level is not None else None,
            timestamp=row.timestamp,
        )
        for row in rows
    ]
    if not items:
        now = datetime.utcnow()
        items = [
            TrackingItem(
                vehicle_id=101,
                order_id=None,
                latitude=55.751244,
                longitude=37.618423,
                speed=62.0,
                fuel_level=54.0,
                timestamp=now,
            ),
            TrackingItem(
                vehicle_id=202,
                order_id=None,
                latitude=59.93863,
                longitude=30.31413,
                speed=48.0,
                fuel_level=72.0,
                timestamp=now,
            ),
        ]
    return items


def _event_to_incident(event: OrderEvent) -> IncidentRead:
    desc = event.description or {}
    return IncidentRead(
        id=event.id,
        order_id=event.order_id,
        user_id=event.user_id,
        title=desc.get("title") or event.event_type.name,
        description=desc.get("message") or desc.get("description"),
        severity=event.severity,
        created_at=event.created_at,
        resolved=bool(desc.get("resolved")),
        resolution_comment=desc.get("resolution_comment"),
    )


@router.post("/driver/incidents", response_model=IncidentRead, status_code=status.HTTP_201_CREATED)
async def report_incident(
    payload: IncidentCreate,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("driver")),
) -> IncidentRead:
    incident_type_id = await _get_event_type_id(session, "incident")
    warning_type_id = await _get_notification_type_id(session, "warning")

    manager_id: int | None = None
    if payload.order_id:
        order = await session.get(Order, payload.order_id)
        if order is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
        manager_id = order.manager_id

    notify_user = None
    if manager_id:
        notify_user = await session.get(User, manager_id)
    if notify_user is None:
        notify_user = await _get_any_user_by_role(session, "dispatcher")
    if notify_user is None:
        notify_user = current_user

    description = {
        "title": payload.title,
        "message": payload.description,
        "resolved": False,
    }
    event = OrderEvent(
        order_id=payload.order_id if payload.order_id else None,
        user_id=current_user.id,
        event_type_id=incident_type_id,
        latitude=payload.latitude,
        longitude=payload.longitude,
        severity=payload.severity,
        description=description,
    )
    session.add(event)

    notif = Notification(
        user_id=notify_user.id,
        order_id=payload.order_id,
        notification_type_id=warning_type_id,
        title=payload.title,
        message=payload.description or "Driver reported incident",
    )
    session.add(notif)

    await session.commit()
    await session.refresh(event, attribute_names=["event_type"])
    return _event_to_incident(event)


@router.get("/dispatcher/incidents", response_model=list[IncidentRead])
async def list_incidents(
    include_resolved: bool = False,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("dispatcher", "manager", "admin")),
) -> list[IncidentRead]:
    result = await session.execute(
        select(OrderEvent)
        .join(EventType)
        .where(EventType.name.in_(["incident", "fuel_warning", "speed_warning"]))
        .options(selectinload(OrderEvent.event_type))
        .order_by(OrderEvent.created_at.desc())
        .limit(100)
    )
    events = list(result.scalars().all())
    incidents = [_event_to_incident(ev) for ev in events]
    if not include_resolved:
        incidents = [inc for inc in incidents if not inc.resolved]
    return incidents


@router.post("/dispatcher/incidents/{event_id}/resolve", response_model=IncidentRead)
async def resolve_incident(
    event_id: int,
    payload: IncidentResolve,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("dispatcher", "manager", "admin")),
) -> IncidentRead:
    event = await session.get(
        OrderEvent, event_id, options=[selectinload(OrderEvent.event_type)]
    )
    if event is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found")
    if event.event_type is None or event.event_type.name not in {"incident", "fuel_warning", "speed_warning"}:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Event cannot be resolved here")

    description = event.description or {}
    description["resolved"] = True
    if payload.resolution_comment:
        description["resolution_comment"] = payload.resolution_comment
    description["resolved_at"] = datetime.utcnow().isoformat()
    event.description = description
    session.add(event)
    await session.commit()
    await session.refresh(event, attribute_names=["event_type"])
    return _event_to_incident(event)

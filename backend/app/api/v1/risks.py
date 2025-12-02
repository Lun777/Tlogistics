from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.session import get_session
from app.deps.auth import require_roles
from app.models.tracking import EventType, OrderEvent
from app.schemas.risk import RiskItem

router = APIRouter(prefix="/api/v1/risks", tags=["risks"])

RISK_EVENT_TYPES = {"speed_warning", "fuel_warning"}


@router.get("", response_model=list[RiskItem])
async def list_risks(
    session: AsyncSession = Depends(get_session),
    current_user=Depends(require_roles("dispatcher", "manager", "admin")),
) -> list[RiskItem]:
    result = await session.execute(
        select(OrderEvent)
        .join(EventType, OrderEvent.event_type)
        .where(EventType.name.in_(RISK_EVENT_TYPES))
        .options(selectinload(OrderEvent.event_type))
        .order_by(OrderEvent.created_at.desc())
        .limit(50)
    )
    events = result.scalars().all()
    risks = [
        RiskItem(
            order_id=e.order_id,
            event_type=e.event_type.name if e.event_type else "",
            message=e.description.get("message") if e.description else "",
            severity=e.severity,
            created_at=e.created_at,
        )
        for e in events
    ]
    return risks

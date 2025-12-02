from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.deps.auth import require_roles
from app.models.request import VehicleType
from app.schemas.reference import VehicleTypeRead

router = APIRouter(prefix="/api/v1/vehicle-types", tags=["vehicle-types"])


@router.get("", response_model=list[VehicleTypeRead])
async def list_vehicle_types(
    session: AsyncSession = Depends(get_session),
    current_user=Depends(require_roles("admin", "manager")),
) -> list[VehicleType]:
    result = await session.execute(select(VehicleType).order_by(VehicleType.name))
    return list(result.scalars().all())

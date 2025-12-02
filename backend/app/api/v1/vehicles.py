from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.session import get_session
from app.deps.auth import require_roles
from app.models.request import Vehicle
from app.schemas.vehicle import VehicleCreate, VehicleRead

router = APIRouter(prefix="/api/v1/vehicles", tags=["vehicles"])


@router.get("", response_model=list[VehicleRead])
async def list_vehicles(
    session: AsyncSession = Depends(get_session),
    current_user=Depends(require_roles("admin", "manager", "dispatcher")),
) -> list[Vehicle]:
    result = await session.execute(
        select(Vehicle).options(selectinload(Vehicle.vehicle_type)).order_by(Vehicle.id.desc())
    )
    return list(result.scalars().all())


@router.post("", response_model=VehicleRead, status_code=status.HTTP_201_CREATED)
async def create_vehicle(
    payload: VehicleCreate,
    session: AsyncSession = Depends(get_session),
    current_user=Depends(require_roles("admin")),
) -> Vehicle:
    vehicle = Vehicle(**payload.model_dump())
    session.add(vehicle)
    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Vehicle with this plate already exists")
    await session.refresh(vehicle, attribute_names=["vehicle_type"])
    return vehicle

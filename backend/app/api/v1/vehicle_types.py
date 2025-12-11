from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.deps.auth import require_roles
from app.models.request import VehicleType
from app.models.user import User
from app.schemas.reference import VehicleTypeCreate, VehicleTypeRead, VehicleTypeUpdate

router = APIRouter(prefix="/api/v1/vehicle-types", tags=["vehicle-types"])


@router.get("", response_model=list[VehicleTypeRead])
async def list_vehicle_types(
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("admin", "manager", "customer")),
) -> list[VehicleType]:
    result = await session.execute(select(VehicleType).order_by(VehicleType.name))
    return list(result.scalars().all())


@router.post("", response_model=VehicleTypeRead, status_code=status.HTTP_201_CREATED)
async def create_vehicle_type(
    payload: VehicleTypeCreate,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("admin")),
) -> VehicleType:
    vehicle_type = VehicleType(name=payload.name, base_tariff=payload.base_tariff)
    session.add(vehicle_type)
    await session.commit()
    await session.refresh(vehicle_type)
    return vehicle_type


@router.put("/{vehicle_type_id}", response_model=VehicleTypeRead)
async def update_vehicle_type(
    vehicle_type_id: int,
    payload: VehicleTypeUpdate,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("admin")),
) -> VehicleType:
    vehicle_type = await session.get(VehicleType, vehicle_type_id)
    if vehicle_type is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vehicle type not found")
    
    if payload.name is not None:
        vehicle_type.name = payload.name
    if payload.base_tariff is not None:
        vehicle_type.base_tariff = payload.base_tariff
    
    session.add(vehicle_type)
    await session.commit()
    await session.refresh(vehicle_type)
    return vehicle_type


@router.delete("/{vehicle_type_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_vehicle_type(
    vehicle_type_id: int,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("admin")),
) -> Response:
    vehicle_type = await session.get(VehicleType, vehicle_type_id)
    if vehicle_type is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vehicle type not found")
    
    await session.delete(vehicle_type)
    await session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)

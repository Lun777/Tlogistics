from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.deps.auth import require_roles
from app.models.request import CargoType
from app.models.user import User
from app.schemas.reference import CargoTypeCreate, CargoTypeRead, CargoTypeUpdate

router = APIRouter(prefix="/api/v1/cargo-types", tags=["cargo-types"])


@router.get("", response_model=list[CargoTypeRead])
async def list_cargo_types(
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("customer", "manager", "dispatcher", "accountant", "driver", "admin")),
) -> list[CargoType]:
    result = await session.execute(select(CargoType).order_by(CargoType.name))
    return list(result.scalars().all())


@router.post("", response_model=CargoTypeRead, status_code=status.HTTP_201_CREATED)
async def create_cargo_type(
    payload: CargoTypeCreate,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("admin")),
) -> CargoType:
    cargo_type = CargoType(name=payload.name, tariff_coef=payload.tariff_coef)
    session.add(cargo_type)
    await session.commit()
    await session.refresh(cargo_type)
    return cargo_type


@router.put("/{cargo_type_id}", response_model=CargoTypeRead)
async def update_cargo_type(
    cargo_type_id: int,
    payload: CargoTypeUpdate,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("admin")),
) -> CargoType:
    cargo_type = await session.get(CargoType, cargo_type_id)
    if cargo_type is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cargo type not found")
    
    if payload.name is not None:
        cargo_type.name = payload.name
    if payload.tariff_coef is not None:
        cargo_type.tariff_coef = payload.tariff_coef
    
    session.add(cargo_type)
    await session.commit()
    await session.refresh(cargo_type)
    return cargo_type


@router.delete("/{cargo_type_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_cargo_type(
    cargo_type_id: int,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("admin")),
) -> Response:
    cargo_type = await session.get(CargoType, cargo_type_id)
    if cargo_type is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cargo type not found")
    
    await session.delete(cargo_type)
    await session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)

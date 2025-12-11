from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.session import get_session
from app.deps.auth import require_roles
from app.models.request import Tariff
from app.models.user import User
from app.schemas.reference import TariffCreate, TariffRead, TariffUpdate

router = APIRouter(prefix="/api/v1/tariffs", tags=["tariffs"])


def _tariff_to_read(tariff: Tariff) -> TariffRead:
    return TariffRead(
        id=tariff.id,
        vehicle_type_id=tariff.vehicle_type_id,
        cargo_type_id=tariff.cargo_type_id,
        vehicle_type_name=tariff.vehicle_type.name if tariff.vehicle_type else None,
        cargo_type_name=tariff.cargo_type.name if tariff.cargo_type else None,
        price=float(tariff.price),
        min_cost=float(tariff.min_cost),
        active_from=tariff.active_from,
        active_until=tariff.active_until,
    )


@router.get("", response_model=list[TariffRead])
async def list_tariffs(
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("admin", "manager")),
) -> list[TariffRead]:
    result = await session.execute(
        select(Tariff)
        .options(selectinload(Tariff.vehicle_type), selectinload(Tariff.cargo_type))
        .order_by(Tariff.active_from.desc())
    )
    tariffs = list(result.scalars().all())
    return [_tariff_to_read(t) for t in tariffs]


@router.post("", response_model=TariffRead, status_code=status.HTTP_201_CREATED)
async def create_tariff(
    payload: TariffCreate,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("admin")),
) -> TariffRead:
    if payload.active_until < payload.active_from:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="active_until must be >= active_from",
        )
    
    tariff = Tariff(
        vehicle_type_id=payload.vehicle_type_id,
        cargo_type_id=payload.cargo_type_id,
        price=payload.price,
        min_cost=payload.min_cost,
        active_from=payload.active_from,
        active_until=payload.active_until,
    )
    session.add(tariff)
    await session.commit()
    await session.refresh(tariff, attribute_names=["vehicle_type", "cargo_type"])
    return _tariff_to_read(tariff)


@router.put("/{tariff_id}", response_model=TariffRead)
async def update_tariff(
    tariff_id: int,
    payload: TariffUpdate,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("admin")),
) -> TariffRead:
    tariff = await session.get(
        Tariff, tariff_id,
        options=[selectinload(Tariff.vehicle_type), selectinload(Tariff.cargo_type)],
    )
    if tariff is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Tariff not found")
    
    if payload.price is not None:
        tariff.price = payload.price
    if payload.min_cost is not None:
        tariff.min_cost = payload.min_cost
    if payload.active_from is not None:
        tariff.active_from = payload.active_from
    if payload.active_until is not None:
        tariff.active_until = payload.active_until
    
    if tariff.active_until < tariff.active_from:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="active_until must be >= active_from",
        )
    
    session.add(tariff)
    await session.commit()
    await session.refresh(tariff, attribute_names=["vehicle_type", "cargo_type"])
    return _tariff_to_read(tariff)


@router.delete("/{tariff_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_tariff(
    tariff_id: int,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("admin")),
) -> Response:
    tariff = await session.get(Tariff, tariff_id)
    if tariff is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Tariff not found")
    
    await session.delete(tariff)
    await session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


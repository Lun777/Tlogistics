from __future__ import annotations

from datetime import date

from fastapi import HTTPException, status
from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.request import CargoType, Request, RequestStatus, Tariff


async def get_status_id(session: AsyncSession, name: str) -> int:
    result = await session.execute(
        select(RequestStatus.id).where(RequestStatus.name == name)
    )
    status_id = result.scalar_one_or_none()
    if status_id is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Request status '{name}' not configured",
        )
    return status_id


async def calculate_cost(
    session: AsyncSession, distance_km: float, cargo_type_id: int, vehicle_type_id: int | None
) -> float:
    today = date.today()
    from sqlalchemy.orm import selectinload

    query = select(Tariff).where(
        Tariff.cargo_type_id == cargo_type_id,
        Tariff.active_from <= today,
        Tariff.active_until >= today,
    ).options(selectinload(Tariff.cargo_type))
    if vehicle_type_id:
        query = query.where(Tariff.vehicle_type_id == vehicle_type_id)
    result = await session.execute(query.order_by(Tariff.active_from.desc()))
    tariff = result.scalars().first()
    if tariff is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No tariff found for provided parameters",
        )

    cargo_type = tariff.cargo_type
    cargo_coef = float(cargo_type.tariff_coef)
    base_cost = float(tariff.price) * distance_km
    cost = max(base_cost * cargo_coef, float(tariff.min_cost))
    return round(cost, 2)


async def ensure_request_owned(session: AsyncSession, request_id: int, user_id: int) -> Request:
    from sqlalchemy.orm import selectinload

    result = await session.execute(
        select(Request)
        .where(Request.id == request_id, Request.customer_id == user_id)
        .options(
            selectinload(Request.cargo),
            selectinload(Request.pickup_address),
            selectinload(Request.delivery_address),
            selectinload(Request.status),
        )
    )
    request = result.scalar_one_or_none()
    if request is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Request not found")
    return request

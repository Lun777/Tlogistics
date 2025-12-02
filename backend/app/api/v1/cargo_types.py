from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_session
from app.deps.auth import require_roles
from app.models.request import CargoType
from app.models.user import User
from app.schemas.reference import CargoTypeRead

router = APIRouter(prefix="/api/v1/cargo-types", tags=["cargo-types"])


@router.get("", response_model=list[CargoTypeRead])
async def list_cargo_types(
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("customer", "manager", "dispatcher", "accountant", "driver")),
) -> list[CargoType]:
    result = await session.execute(select(CargoType).order_by(CargoType.name))
    return list(result.scalars().all())

from __future__ import annotations

from datetime import date
from typing import Optional

from pydantic import BaseModel, Field


class CargoTypeCreate(BaseModel):
    name: str
    tariff_coef: float = Field(..., gt=0)


class CargoTypeUpdate(BaseModel):
    name: Optional[str] = None
    tariff_coef: Optional[float] = Field(default=None, gt=0)


class CargoTypeRead(BaseModel):
    id: int
    name: str
    tariff_coef: float

    class Config:
        from_attributes = True


class VehicleTypeCreate(BaseModel):
    name: str
    base_tariff: float = Field(..., gt=0)


class VehicleTypeUpdate(BaseModel):
    name: Optional[str] = None
    base_tariff: Optional[float] = Field(default=None, gt=0)


class VehicleTypeRead(BaseModel):
    id: int
    name: str
    base_tariff: float

    class Config:
        from_attributes = True


class TariffCreate(BaseModel):
    vehicle_type_id: int
    cargo_type_id: int
    price: float = Field(..., gt=0)
    min_cost: float = Field(..., ge=0)
    active_from: date
    active_until: date


class TariffUpdate(BaseModel):
    price: Optional[float] = Field(default=None, gt=0)
    min_cost: Optional[float] = Field(default=None, ge=0)
    active_from: Optional[date] = None
    active_until: Optional[date] = None


class TariffRead(BaseModel):
    id: int
    vehicle_type_id: int
    cargo_type_id: int
    vehicle_type_name: Optional[str] = None
    cargo_type_name: Optional[str] = None
    price: float
    min_cost: float
    active_from: date
    active_until: date

    class Config:
        from_attributes = True

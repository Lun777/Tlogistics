from __future__ import annotations

from pydantic import BaseModel


class CargoTypeRead(BaseModel):
    id: int
    name: str
    tariff_coef: float

    class Config:
        from_attributes = True


class VehicleTypeRead(BaseModel):
    id: int
    name: str
    base_tariff: float

    class Config:
        from_attributes = True

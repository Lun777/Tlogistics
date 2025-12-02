from __future__ import annotations

from pydantic import BaseModel, Field

from app.schemas.reference import VehicleTypeRead


class VehicleBase(BaseModel):
    license_plate: str
    vehicle_type_id: int
    capacity_weight: float = Field(..., gt=0)
    capacity_volume: float = Field(..., gt=0)
    year_of_manufacture: int = Field(..., ge=1900)
    is_available: bool = True
    current_driver_id: int | None = None


class VehicleCreate(VehicleBase):
  pass


class VehicleRead(VehicleBase):
  id: int
  vehicle_type: VehicleTypeRead | None = None

  class Config:
    from_attributes = True

from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class AddressBase(BaseModel):
    full_address: str
    city: str
    country: str
    region: Optional[str] = None
    postal_code: Optional[str] = None
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)


class AddressCreate(AddressBase):
    pass


class AddressRead(AddressBase):
    id: int

    class Config:
        from_attributes = True


class CargoBase(BaseModel):
    cargo_type_id: int
    weight: float = Field(..., gt=0)
    volume: float = Field(..., gt=0)
    description: Optional[str] = None
    special_requirements: Optional[str] = None


class CargoCreate(CargoBase):
    pass


class CargoRead(CargoBase):
    id: int

    class Config:
        from_attributes = True


class RequestCreate(BaseModel):
    pickup_address: AddressCreate
    delivery_address: AddressCreate
    cargo: CargoCreate
    delivery_date: Optional[datetime] = None
    distance_km: Optional[float] = Field(default=None, gt=0)
    vehicle_type_id: Optional[int] = None


class RequestRead(BaseModel):
    id: int
    status_name: str
    calc_cost: Optional[float]
    delivery_date: Optional[datetime]
    is_paid: bool
    created_at: datetime
    pickup_address: AddressRead
    delivery_address: AddressRead
    cargo: CargoRead

    class Config:
        from_attributes = True


class RequestListItem(BaseModel):
    id: int
    status_name: str
    calc_cost: Optional[float]
    created_at: datetime

    class Config:
        from_attributes = True


class CostCalculationRequest(BaseModel):
    distance_km: float = Field(..., gt=0)
    cargo_type_id: int
    vehicle_type_id: Optional[int] = None


class CostCalculationResponse(BaseModel):
    cost: float


class ApproveRequestPayload(BaseModel):
    driver_id: int
    vehicle_id: int
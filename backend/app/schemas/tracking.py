from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class LocationUpdateRequest(BaseModel):
    vehicle_id: int
    order_id: Optional[int] = None
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    speed: Optional[float] = Field(default=None, ge=0)
    fuel_level: Optional[float] = Field(default=None, ge=0, le=100)


class LocationRead(BaseModel):
    vehicle_id: int
    order_id: Optional[int]
    latitude: float
    longitude: float
    speed: Optional[float]
    fuel_level: Optional[float]
    timestamp: datetime

    class Config:
        from_attributes = True


class TrackingItem(BaseModel):
    vehicle_id: int
    order_id: Optional[int]
    latitude: float
    longitude: float
    speed: Optional[float]
    fuel_level: Optional[float]
    timestamp: datetime


class IncidentCreate(BaseModel):
    order_id: Optional[int] = None
    title: str
    description: Optional[str] = None
    severity: Optional[int] = Field(default=None, ge=1, le=5)
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)


class IncidentRead(BaseModel):
    id: int
    order_id: Optional[int]
    user_id: int
    title: str
    description: Optional[str]
    severity: Optional[int]
    created_at: datetime
    resolved: bool = False
    resolution_comment: Optional[str] = None

    class Config:
        from_attributes = True


class IncidentResolve(BaseModel):
    resolution_comment: Optional[str] = None

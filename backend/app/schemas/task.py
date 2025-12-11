from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class DriverTaskCreate(BaseModel):
    driver_id: Optional[int] = None
    title: str
    description: Optional[str] = None


class DriverTaskRead(BaseModel):
    id: int
    order_id: int
    driver_id: int
    vehicle_id: Optional[int] = None
    is_paid: bool = False
    title: str
    description: Optional[str]
    status_name: str
    created_at: datetime
    updated_at: datetime
    completed_at: Optional[datetime]

    class Config:
        from_attributes = True

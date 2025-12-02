from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field

from app.schemas.request import AddressRead, CargoRead


class OrderAssignRequest(BaseModel):
    driver_id: int
    vehicle_id: int


class OrderMarkPaidRequest(BaseModel):
    is_paid: bool = Field(default=True)


class DocumentCreateRequest(BaseModel):
    content: Optional[str] = None


class OrderStatusUpdateRequest(BaseModel):
    status_name: str


class DocumentRead(BaseModel):
    id: int
    document_type_name: str
    created_at: datetime

    class Config:
        from_attributes = True


class OrderRead(BaseModel):
    id: int
    status_name: str
    driver_id: Optional[int]
    vehicle_id: Optional[int]
    final_cost: Optional[float]
    created_at: datetime
    request_id: int
    cargo: CargoRead
    pickup_address: AddressRead
    delivery_address: AddressRead
    is_paid: bool
    documents: list[DocumentRead] = []

    class Config:
        from_attributes = True


class OrdersSummary(BaseModel):
    total: int
    by_status: dict[str, int]
    unpaid_count: int
    total_final_cost: float

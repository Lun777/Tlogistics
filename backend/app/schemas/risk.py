from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class RiskItem(BaseModel):
    order_id: int
    event_type: str
    message: str
    severity: Optional[int]
    created_at: datetime

    class Config:
        from_attributes = True

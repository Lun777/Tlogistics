from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, field_validator


class NotificationRead(BaseModel):
    id: int
    title: str
    message: str
    is_read: bool
    created_at: datetime
    read_at: Optional[datetime]
    notification_type: str

    class Config:
        from_attributes = True

    @field_validator("notification_type", mode="before")
    @classmethod
    def normalize_type(cls, v: object) -> str:
        if hasattr(v, "name"):
            return str(getattr(v, "name"))
        return str(v)


class ChatMessageCreate(BaseModel):
    order_id: Optional[int] = None
    to_user_id: int
    message: str

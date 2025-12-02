from __future__ import annotations

from pydantic import BaseModel
from app.schemas.user import EmailString


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenPayload(BaseModel):
    sub: int


class LoginRequest(BaseModel):
    email: EmailString
    password: str

from __future__ import annotations

from datetime import date
from typing import Annotated, Any, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

EMAIL_REGEX = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"
EmailString = Annotated[str, Field(pattern=EMAIL_REGEX)]


class UserDataBase(BaseModel):
    full_name: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=50)
    gender: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    avatar_url: Optional[str] = Field(default=None, max_length=255)


class UserDataCreate(UserDataBase):
    pass


class UserDataRead(UserDataBase):
    model_config = ConfigDict(from_attributes=True)


class UserBase(BaseModel):
    email: EmailString
    is_active: bool = True
    role: str


class UserCreate(UserDataBase):
    email: EmailString
    password: str = Field(..., min_length=6)


class EmployeeCreate(UserCreate):
    role: str = Field(..., max_length=50)


class UserUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=50)
    gender: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    avatar_url: Optional[str] = Field(default=None, max_length=255)
    password: Optional[str] = Field(default=None, min_length=6)
    is_active: Optional[bool] = None
    role: Optional[str] = None


class UserRead(BaseModel):
    id: int
    email: EmailString
    is_active: bool
    role: str
    data: Optional[UserDataRead]

    model_config = ConfigDict(from_attributes=True)

    @field_validator("role", mode="before")
    @classmethod
    def extract_role_name(cls, value: Any) -> str | None:
        try:
            return value.name  # type: ignore[attr-defined]
        except AttributeError:
            return value

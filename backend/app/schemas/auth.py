from datetime import datetime

from pydantic import BaseModel, EmailStr, Field

from app.schemas.common import ApiModel


class SignupIn(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserOut(ApiModel):
    id: int
    name: str
    email: str
    avatar_url: str | None
    created_at: datetime
    is_host: bool = (
        False  # has at least one listing: "Switch to hosting" instead of "Become a host"
    )

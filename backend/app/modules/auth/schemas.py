# define the shape of data returned by an API.
from databases import Base
from sqlalchemy.orm import mapped_column, Mapped, relationship, column_property
from pydantic import BaseModel, Field, EmailStr, field_validator, AfterValidator
from datetime import datetime, timezone
from typing import Annotated
import bcrypt
from sqlalchemy import String, DateTime, ForeignKey, UniqueConstraint, func, select


Email = Annotated[EmailStr, AfterValidator(str.lower)]

class user_create(BaseModel):
    username: str=Field(min_length=3, pattern=r"^\S(?:.*\S)?$",max_length=20)
    email: Email
    password: str=Field(min_length=8, max_length=72)
    expertise: str | None = Field(default=None, max_length=20)

    @field_validator("password")
    @classmethod
    def c(cls, v: str) -> str:
        if len(v.encode()) > 72:
            raise ValueError("Password is too long")
        return v

    @field_validator("expertise", check_fields=False)
    @classmethod
    def expertise_in_list(cls, v: str | None) -> str | None:
        if v is None:
            return None
        if v not in ("engineering", "product", "datascience", "business"):
            raise ValueError("expertise must be one of: engineering, product, datascience, business")
        return v
    # check about bcrypt max password

class update_username(BaseModel):
    username: str = Field(min_length=3, pattern=r"^\S(?:.*\S)?$", max_length=20)


class update_bio(BaseModel):
    bio: str | None = Field(default=None, max_length=300)

    @field_validator("bio")
    @classmethod
    def normalize_bio(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.replace("\r\n", "\n").replace("\r", "\n").strip()
        if any(ord(ch) < 32 and ch != "\n" for ch in cleaned) or "\x7f" in cleaned:
            raise ValueError("Bio contains invalid control characters")
        if len(cleaned) > 300:
            raise ValueError("Bio must be at most 300 characters")
        return cleaned or None

class change_pass(BaseModel):
    c_password: str=Field(min_length=8, max_length=72)
    n_password: str=Field(min_length=8, max_length=72)

    @field_validator("n_password", "c_password")
    @classmethod
    def c(cls, v: str) -> str:
        if len(v.encode()) > 72:
            raise ValueError("Password is too long")
        return v

class reset(BaseModel):
    email: Email
    password: str=Field(min_length=8, max_length=72)
    code: str = Field(pattern=r"^\d{6}$")

    @field_validator("password")
    @classmethod
    def c(cls, v: str) -> str:
        if len(v.encode()) > 72:
            raise ValueError("Password is too long")
        return v

class verify_one_code(BaseModel):
    email: Email
    code: str = Field(pattern=r"^\d{6}$")


class send_m(BaseModel):
    email: Email

class deletes(BaseModel):
    confirm: str
    # password: str=Field(min_length=8, max_length=72)

# ghyr zaida hna
    # @field_validator("password")
    # @classmethod
    # def c(cls, v: str) -> str:
    #     if len(v.encode()) > 72:
    #         raise ValueError("Password is too long")
    #     return v


class user_login(BaseModel):
    email: Email
    password: str=Field(min_length=8, max_length=72)

    @field_validator("password")
    @classmethod
    def c(cls, v: str) -> str:
        if len(v.encode()) > 72:
            raise ValueError("Password is too long")
        return v


class TwoFACodePayload(BaseModel):
    code: str = Field(pattern=r"^\d{6}$")


class TwoFALoginPayload(BaseModel):
    temp_token: str = Field(min_length=1)
    code: str = Field(pattern=r"^\d{6}$")


class TwoFADisablePayload(BaseModel):
    password: str | None = Field(default=None, min_length=8, max_length=72)
    code: str = Field(pattern=r"^\d{6}$")

    @field_validator("password")
    @classmethod
    def check_password_bytes(cls, v: str | None) -> str | None:
        if v is not None and len(v.encode()) > 72:
            raise ValueError("Password is too long")
        return v
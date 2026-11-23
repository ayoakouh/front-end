# define the shape of data returned by an API.
from app.databases import Base
from sqlalchemy import String, DateTime, ForeignKey
from sqlalchemy.orm import mapped_column, Mapped, relationship
from pydantic import BaseModel, Field, EmailStr, field_validator, AfterValidator
from datetime import datetime, timezone
from typing import Annotated
import bcrypt

Email = Annotated[EmailStr, AfterValidator(str.lower)]

class user_create(BaseModel):
    username: str=Field(min_length=3, max_length=20)
    email: Email
    password: str=Field(min_length=8, max_length=72)

    @field_validator("password")
    @classmethod
    def c(cls, v: str) -> str:
        if len(v.encode()) > 72:
            raise ValueError("Password is too long")
        return v
    # check about bcrypt max password

class update_username(BaseModel):
    username: str=Field(min_length=3, max_length=20)

class change_pass(BaseModel):
    c_password: str=Field(min_length=8, max_length=72)
    n_password: str=Field(min_length=8, max_length=72)

    @field_validator("n_password")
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
    password: str=Field(min_length=8, max_length=72)

# ghyr zaida hna
    @field_validator("password")
    @classmethod
    def c(cls, v: str) -> str:
        if len(v.encode()) > 72:
            raise ValueError("Password is too long")
        return v


class user_login(BaseModel):
    email: Email
    password: str


# define the db

class user(Base):
    __tablename__ = "USERS"
    id: Mapped[int] = mapped_column(primary_key=True)
    token: Mapped[int] = mapped_column(default=0, nullable=False)
    username: Mapped[str] = mapped_column(String(20), unique=True)
    email: Mapped[str] = mapped_column(String(255), unique=True)
    password: Mapped[str] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column( DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    # edited_at: Mapped[datetime] = mapped_column( DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=True)
    edited_at: Mapped[datetime | None] = mapped_column( DateTime(timezone=True), onupdate=lambda: datetime.now(timezone.utc), nullable=True)
    posts: Mapped[list["Post"]] = relationship(back_populates="author", cascade="all, delete-orphan",)
    fortytwo_id: Mapped[str | None] = mapped_column(String(255), unique=True, nullable=True)

def hash_pass(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def check_pass(password: str, hashed: str) -> bool:
    if len(password.encode()) > 72:
        return False
    else:
        return bcrypt.checkpw(password.encode(), hashed.encode())

class Post(Base):
    __tablename__ = "POSTS"
    id: Mapped[int] = mapped_column(primary_key=True)
    content: Mapped[str] = mapped_column(String(5000), nullable=False)
    author_id: Mapped[int] = mapped_column(ForeignKey("USERS.id", ondelete="CASCADE"), index=True,)
    created_at: Mapped[datetime] = mapped_column( DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    edited_at: Mapped[datetime | None] = mapped_column( DateTime(timezone=True), onupdate=lambda: datetime.now(timezone.utc), nullable=True)
    author: Mapped["user"] = relationship(back_populates="posts")

# In SQLAlchemy, CASCADE means that when a record in one table is deleted, the related records in another table are automatically deleted too.
# ondelete="CASCADE" — deleting a user removes their pending reset; otherwise the FK blocks the delete.
class ResetPassword(Base):
    __tablename__ = "Reset_Pass"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("USERS.id", ondelete="CASCADE"), unique=True)
    hashed: Mapped[str] = mapped_column(String(255)) 
    expires_at: Mapped[datetime] = mapped_column( DateTime(timezone=True))
    attempts: Mapped[int] = mapped_column(default=0)


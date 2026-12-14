# define the shape of data returned by an API.
from enum import StrEnum
from databases import Base
from sqlalchemy.orm import mapped_column, Mapped, relationship, column_property
from pydantic import BaseModel, Field, EmailStr, field_validator, AfterValidator
from datetime import datetime, timezone
from typing import Annotated
from sqlalchemy import BigInteger,CheckConstraint,DateTime,ForeignKey,Index,JSON,String,Text,UniqueConstraint,func,select,text


class InterviewStatus(StrEnum):
    PASSED = "passed"
    FAILED = "failed"
    PENDING = "pending"
    UNVERIFIED = "unverified"


class user(Base):
    __tablename__ = "USERS"
    __table_args__ = (
        CheckConstraint(
            "interview_status IN ('passed', 'failed', 'pending', 'unverified')",
            name="ck_users_interview_status",
        ),
        CheckConstraint(
            "interview_fail_count >= 0",
            name="ck_users_interview_fail_count_nonneg",
        ),
        CheckConstraint(
            "interview_last_score IS NULL OR (interview_last_score >= 0 AND interview_last_score <= 100)",
            name="ck_users_interview_score_range",
        ),
        Index(
            "ix_users_username_trgm",
            "username",
            postgresql_using="gin",
            postgresql_ops={"username": "gin_trgm_ops"},
        ),
        Index(
            "ix_users_expertise_trgm",
            "expertise",
            postgresql_using="gin",
            postgresql_ops={"expertise": "gin_trgm_ops"},
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    token: Mapped[int] = mapped_column(default=0, nullable=False)
    username: Mapped[str] = mapped_column(String(20), unique=True)
    email: Mapped[str] = mapped_column(String(255), unique=True)
    password: Mapped[str] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column( DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    edited_at: Mapped[datetime | None] = mapped_column( DateTime(timezone=True), onupdate=lambda: datetime.now(timezone.utc), nullable=True)
    posts: Mapped[list["Post"]] = relationship(back_populates="author", cascade="all, delete-orphan",)
    google_id: Mapped[str | None] = mapped_column(String(255), unique=True, nullable=True)
    avatar_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    expertise: Mapped[str] = mapped_column(String(40), nullable=True)
    bio: Mapped[str | None] = mapped_column(String(300), nullable=True)
    totp_secret: Mapped[str | None] = mapped_column(String(255), nullable=True)
    totp_enabled: Mapped[bool] = mapped_column(default=False, nullable=False)
    interview_status: Mapped[str] = mapped_column(String(20),default=InterviewStatus.UNVERIFIED.value,server_default=text("'unverified'"),index=True,nullable=False)
    totp_failed_attempts: Mapped[int] = mapped_column(default=0, server_default=text("0"), nullable=False)
    totp_locked_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    totp_last_used_step: Mapped[int | None] = mapped_column(BigInteger, nullable=True)
    interview_fail_count: Mapped[int] = mapped_column(default=0,server_default=text("0"),nullable=False)
    interview_retry_after: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    interview_last_score: Mapped[int | None] = mapped_column(nullable=True)
    interview_last_feedback: Mapped[list[str] | None] = mapped_column(JSON, nullable=True)
    interview_last_reason: Mapped[str | None] = mapped_column(Text, nullable=True)


# In SQLAlchemy, CASCADE means that when a record in one table is deleted, the related records in another table are automatically deleted too.
# ondelete="CASCADE" — deleting a user removes their pending reset; otherwise the FK blocks the delete.
class ResetPassword(Base):
    __tablename__ = "Reset_Pass"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("USERS.id", ondelete="CASCADE"), unique=True)
    hashed: Mapped[str] = mapped_column(String(255)) 
    expires_at: Mapped[datetime] = mapped_column( DateTime(timezone=True), index=True)
    attempts: Mapped[int] = mapped_column(default=0)


class AccountDeletionCode(Base):
    __tablename__ = "Account_Deletion_Codes"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("USERS.id", ondelete="CASCADE"), unique=True)
    hashed: Mapped[str] = mapped_column(String(255))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    attempts: Mapped[int] = mapped_column(default=0)

# class R
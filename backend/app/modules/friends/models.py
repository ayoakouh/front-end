from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.databases import Base

class Friendships(Base):
    __tablename__ = "friendships"

    id: Mapped[int] = mapped_column(primary_key=True)
    requester_id: Mapped[int] = mapped_column(ForeignKey("USERS.id",
        ondelete="CASCADE"), index=True, nullable=False)
    receiver_id: Mapped[int] = mapped_column(ForeignKey("USERS.id",
        ondelete="CASCADE"), index=True, nullable=False)
    status: Mapped[str] = mapped_column(String(16), nullable=False, server_default="pending")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(),
        onupdate=func.now(),
    )
    
    __table_args__ = (CheckConstraint("requester_id <> receiver_id", name="ck_friendships_no_self"),
        CheckConstraint("status IN ('pending', 'accepted', 'declined')", name="ck_friendships_status", ),
        Index("uq_friendships_user_pair", func.least(requester_id, receiver_id),
        func.greatest(requester_id, receiver_id), unique=True,
        ),
    )
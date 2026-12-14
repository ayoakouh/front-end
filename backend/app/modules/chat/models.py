from datetime import datetime
from sqlalchemy import CheckConstraint, Column, Integer, String, Boolean, ForeignKey, DateTime, Index, UniqueConstraint, Text, JSON
from sqlalchemy.orm import relationship, Mapped, mapped_column
from databases import Base
from modules.auth.models import user




class Conversation(Base):
    __tablename__ = "conversations"
    # One conversation per pair of users, enforced by the database: the pair is stored
    # as (smaller id, larger id) so (a, b) and (b, a) hit the same unique key.
    __table_args__ = (
        UniqueConstraint("user_low_id", "user_high_id", name="uq_conversations_user_pair"),
        CheckConstraint("user_low_id < user_high_id", name="ck_conversations_user_pair_order"),
    )
    id: Mapped[int] = mapped_column(primary_key=True)
    # NULL only for legacy rows whose pair could not be backfilled (e.g. a participant was
    # deleted); SET NULL keeps the other user's history when an account is deleted.
    user_low_id: Mapped[int | None] = mapped_column(ForeignKey("USERS.id", ondelete="SET NULL"), nullable=True)
    user_high_id: Mapped[int | None] = mapped_column(ForeignKey("USERS.id", ondelete="SET NULL"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default= datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default= datetime.utcnow, onupdate=datetime.utcnow)
    participants: Mapped[list["ConversationParticipant"]] = relationship(back_populates="conversation", cascade="all, delete-orphan")
    messages: Mapped[list["Message"]] = relationship(back_populates="conversation", cascade="all, delete-orphan", order_by="Message.id")

    @property
    def last_message(self) -> str | None :
        return self.messages[-1].content if self.messages else None

    


class ConversationParticipant(Base):
    __tablename__ = "conversation_participants"
    __table_args__ = UniqueConstraint("conversation_id", "user_id", name="uq_conversation_participant"),

    id: Mapped[int] = mapped_column(primary_key=True)
    conversation_id: Mapped[int] = mapped_column(ForeignKey("conversations.id", ondelete="CASCADE"), index=True)

    user_id: Mapped[int] = mapped_column(ForeignKey("USERS.id", ondelete="CASCADE"), index=True)

    conversation: Mapped["Conversation"] = relationship(back_populates="participants")
    user: Mapped["user"] = relationship("user")

    @property
    def username(self) -> str:
        return self.user.username if self.user else ""

class Message(Base):
    __tablename__ = "messages"
    __table_args__ = Index("ix_messages_conversation_created", "conversation_id", "created_at"),

    id: Mapped[int] = mapped_column(primary_key=True)
    conversation_id: Mapped[int] = mapped_column(ForeignKey("conversations.id", ondelete="CASCADE"))
    sender_id: Mapped[int] = mapped_column(ForeignKey("USERS.id", ondelete="CASCADE"))
    content: Mapped[str] = mapped_column(Text, nullable=False)
    # LEGACY: one boolean cannot say *who* read the message. Read state now
    # lives in MessageRead (one row per reader). The column is kept only so old
    # rows / the seed script keep working; nothing reads it any more.
    is_read: Mapped[bool] = mapped_column(Boolean,  default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    conversation: Mapped["Conversation"] = relationship(back_populates="messages")


class MessageRead(Base):
    """Durable per-user read receipt: user `user_id` has read message `message_id`."""
    __tablename__ = "message_reads"
    __table_args__ = (Index("ix_message_reads_user_id", "user_id"),)

    message_id: Mapped[int] = mapped_column(ForeignKey("messages.id", ondelete="CASCADE"), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("USERS.id", ondelete="CASCADE"), primary_key=True)
    read_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)

class Notification(Base):
    __tablename__ = "notifications"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("USERS.id", ondelete="CASCADE"), index=True
        )
    content: Mapped[str] = mapped_column(Text, nullable=False)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    
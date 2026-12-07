from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime, Index, UniqueConstraint, Text, JSON
from sqlalchemy.orm import relationship, Mapped, mapped_column
from databases import Base
from modules.auth.models import user




class Conversation(Base):
    __tablename__ = "conversations"
    id: Mapped[int] = mapped_column(primary_key=True)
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
    is_read: Mapped[bool] = mapped_column(Boolean,  default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    conversation: Mapped["Conversation"] = relationship(back_populates="messages")

class Notification(Base):
    __tablename__ = "notifications"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("USERS.id", ondelete="CASCADE"), index=True
        )
    content: Mapped[str] = mapped_column(Text, nullable=False)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    
from pydantic import BaseModel, Field, field_validator
from datetime import datetime
from validation import MAX_INT32, reject_nul_bytes

# Same bound is enforced by the REST schema and by the socket handler
# (socket_handlers.send_message validates through MessageCreate).
MESSAGE_MAX_LENGTH = 4000


class MessageCreate(BaseModel):
    content: str = Field(min_length=1, max_length=MESSAGE_MAX_LENGTH)

    @field_validator("content")
    @classmethod
    def _strip_and_check(cls, v: str) -> str:
        reject_nul_bytes(v, "Message")
        v = v.strip()
        if not v:
            raise ValueError("Message cannot be empty")
        return v

class MessageResponse(BaseModel):
    id: int
    sender_id: int
    conversation_id: int
    content: str
    created_at: datetime
    class Config:
        from_attributes = True

class ConversationCreate(BaseModel):
    recipient_id: int = Field(ge=1, le=MAX_INT32)


class ConversationParticipantResponse(BaseModel):
    id: int
    user_id: int
    username: str
    class Config:
        from_attributes = True
    
class ConversationResponse(BaseModel):
    id: int
    created_at: datetime
    updated_at: datetime
    participants: list[ConversationParticipantResponse] = []
    last_message: str | None = None 
    unread_count: int = 0
    class Config:
        from_attributes = True

class NotificationResponse(BaseModel):
    id: int
    user_id: int
    content: str
    is_read: bool
    created_at: datetime
    class Config:
        from_attributes = True


class PaginatedNotificationsResponse(BaseModel):
    items: list[NotificationResponse]
    total: int
    unread_count: int
    page: int
    limit: int
    total_pages: int


class MarkAllNotificationsReadResponse(BaseModel):
    updated_count: int

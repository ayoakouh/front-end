from pydantic import BaseModel, Field
from datetime import datetime

class MessageCreate(BaseModel):
    content: str

class MessageResponse(BaseModel):
    id: int
    sender_id: int
    conversation_id: int
    content: str
    created_at: datetime
    class Config:
        from_attributes = True

class ConversationCreate(BaseModel):
    recipient_id: int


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

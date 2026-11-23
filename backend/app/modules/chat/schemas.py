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
    class Config:
        from_attributes = True
    
class ConversationResponse(BaseModel):
    id: int
    created_at: datetime
    updated_at: datetime
    participants: list[ConversationParticipantResponse] = []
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

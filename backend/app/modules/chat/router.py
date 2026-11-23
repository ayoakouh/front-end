from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
# from auth.main import get_db, get_current_user, User
from app.database import get_db
from app.modules.auth.sessions import get_current_user, User
from .service import ConversationService, MessageService, NotificationService
from .schemas import ConversationResponse, MessageResponse, NotificationResponse, ConversationCreate
# from auth.socket_manager import sio
from app.socket_manager import sio



router = APIRouter(prefix="/chat", tags=["Chat"])

@router.get("/conversations", response_model=list[ConversationResponse])
async def get_conversations(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return ConversationService.get_all(db, user_id=current_user.id)




@router.get("/conversations/{conversation_id}", response_model=ConversationResponse)
async def get_conversation(conversation_id: int,db: Session = Depends(get_db), current_user: User = Depends(get_current_user)): 
    
    if ConversationService.is_participant(db, conversation_id, current_user.id) is False:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You are not a participant in this conversation")
    conversation = ConversationService.get_by_id(db, conversation_id)

    if conversation is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")
    return conversation


@router.get("/conversations/{conversation_id}/messages", response_model=list[MessageResponse])
async def get_conversation_messages(conversation_id: int, limit: int = 50, offset: int = 0, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if ConversationService.is_participant(db, conversation_id, current_user.id) is False:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You are not a participant in this conversation")
    messages = MessageService.get_history(db, conversation_id, limit, offset)
    return messages



@router.post("/notifications/{notification_id}/read", response_model=NotificationResponse)
async def mark_notification_as_read(notification_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    notification = NotificationService.mark_read(db, notification_id, current_user.id)
    if notification is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found or does not belong to you")
    return notification




@router.post("/conversations", response_model=ConversationResponse)
async def create_conversation(payload: ConversationCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    conversation = ConversationService.create(db, current_user.id, payload.recipient_id)
    await sio.emit("conversation:new", {"conversation_id": conversation.id}, room=f"user_{payload.recipient_id}")
    return conversation


#Summary of What You Will Build for Chat

#For your router.py, you will set up an APIRouter() and build endpoints for:
#1. GET /conversations $\rightarrow$ calls ConversationService.get_all(...)
#2. GET /conversations/{conversation_id} $\rightarrow$ calls ConversationService.get_by_id, but first uses .is_participant(...) to protect it!
#3. GET /conversations/{conversation_id}/messages $\rightarrow$ calls MessageService.get_history(...)
#4. POST /notifications/{notification_id}/read $\rightarrow$ calls NotificationService.mark_read(...)


#Here is the exact list with their HTTP methods, paths, and responsibilities:

#1. GET /conversations

#- Purpose: Get all active conversations for the logged-in user (their inbox).
#- Service call: ConversationService.get_all(db, user_id=current_user.id)
#- Response: A list of Conversation objects (using your Pydantic schema for it).

#2. GET /conversations/{conversation_id}

#- Purpose: Get the details of one specific conversation.
#- Security Check: Before returning anything, you MUST check if the user is in this conversation using ConversationService.is_participant(db, conversation_id, current_user.id). If False, raise HTTPException(status.HTTP_403_FORBIDDEN).
#- Service call: ConversationService.get_by_id(db, conversation_id)
#- Response: The single Conversation object.

#3. GET /conversations/{conversation_id}/messages

#- Purpose: Fetch the chat history (paginated messages) for a specific conversation.
#- Query Params: Should accept limit and offset as optional query parameters in the URL (e.g., ?limit=50&offset=0).
#- Security Check: Must use .is_participant(...) to ensure they are allowed to read the history.
#- Service call: MessageService.get_history(db, conversation_id, limit, offset)
#- Response: A list of Message objects.

#4. POST /notifications/{notification_id}/read

#- Purpose: Mark a specific notification as read when the user clicks on it in the UI.
#- Service call: NotificationService.mark_read(db, notification_id, current_user.id)
#- Logic: If the service returns None (it doesn't exist or belongs to someone else), raise HTTPException(status.HTTP_404_NOT_FOUND).
#- Response: The updated Notification object.


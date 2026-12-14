from fastapi import APIRouter, Depends, HTTPException, Path, Query, Request, status
from rate_limit import limiter
from sqlalchemy.orm import Session
from databases import get_db
from modules.auth.models import user as User
from modules.auth.session import get_current_user, require_not_failed
from socket_manager import sio

from modules.chat.service import ConversationService, MessageService, NotificationService
from modules.chat.socket_handlers import get_online_friend_ids
from modules.chat.schemas import (
    ConversationResponse,
    ConversationParticipantResponse,
    MessageResponse,
    NotificationResponse,
    PaginatedNotificationsResponse,
    MarkAllNotificationsReadResponse,
    ConversationCreate,
)
from validation import MAX_OFFSET, MAX_PAGE, PositiveId


router = APIRouter(prefix="/chat", tags=["Chat"])

@router.get("/presence")
async def get_presence(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return {"online_user_ids": get_online_friend_ids(db, current_user.id)}


def _conversation_responses(db: Session, conversations, user_id: int) -> list[ConversationResponse]:
    """Build inbox rows with a fixed number of queries, however many conversations there are.

    Participants must already be loaded (ConversationService.list_page / get_with_participants);
    the last message and the unread count of every conversation come from one query each.
    """
    ids = [conversation.id for conversation in conversations]
    last_messages = ConversationService.last_messages(db, ids)
    unread_counts = MessageService.unread_counts(db, ids, user_id)
    return [
        ConversationResponse(
            id=conversation.id,
            created_at=conversation.created_at,
            updated_at=conversation.updated_at,
            participants=[
                ConversationParticipantResponse.model_validate(participant)
                for participant in conversation.participants
            ],
            last_message=last_messages.get(conversation.id),
            unread_count=unread_counts.get(conversation.id, 0),
        )
        for conversation in conversations
    ]


@router.get("/conversations", response_model=list[ConversationResponse])
async def get_conversations(
    limit: int = Query(30, ge=1, le=100),
    offset: int = Query(0, ge=0, le=1_000_000),  # upper bound stops BIGINT overflow at the DB
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    conversations = ConversationService.list_page(db, current_user.id, limit=limit, offset=offset)
    return _conversation_responses(db, conversations, current_user.id)


@router.get("/unread-count")
async def get_unread_count(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Total unread messages over all conversations (sidebar badge), without loading the inbox."""
    return {"unread_count": MessageService.total_unread(db, current_user.id)}


@router.get("/conversations/{conversation_id}", response_model=ConversationResponse)
async def get_conversation(conversation_id: PositiveId, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)): 
    
    if not ConversationService.is_participant(db, conversation_id, current_user.id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You are not a participant in this conversation")
    conversation = ConversationService.get_with_participants(db, conversation_id)

    if conversation is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")
    return _conversation_responses(db, [conversation], current_user.id)[0]


@router.get("/conversations/{conversation_id}/messages", response_model=list[MessageResponse])
async def get_conversation_messages(
    conversation_id: PositiveId,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0, le=MAX_OFFSET),  # upper bound stops BIGINT overflow at the DB
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not ConversationService.is_participant(db, conversation_id, current_user.id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You are not a participant in this conversation")
    messages = MessageService.get_history(db, conversation_id, limit, offset)
    MessageService.mark_read(db, conversation_id, current_user.id)
    return messages


@router.get("/notifications", response_model=PaginatedNotificationsResponse)
async def get_notifications(
    page: int = Query(1, ge=1, le=MAX_PAGE),
    limit: int = Query(10, ge=1, le=100),
    unread_only: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return NotificationService.get_paginated(
        db,
        current_user.id,
        page=page,
        limit=limit,
        unread_only=unread_only,
    )


@router.post("/notifications/read-all", response_model=MarkAllNotificationsReadResponse)
@limiter.limit("30/minute")
async def mark_all_notifications_as_read(
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    updated_count = NotificationService.mark_all_read(db, current_user.id)
    return {"updated_count": updated_count}


@router.post("/notifications/{notification_id}/read", response_model=NotificationResponse)
@limiter.limit("60/minute")
async def mark_notification_as_read(request: Request, notification_id: PositiveId, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    notification = NotificationService.mark_read(db, notification_id, current_user.id)
    if notification is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found or does not belong to you")
    return notification




@router.post("/conversations", response_model=ConversationResponse)
@limiter.limit("20/minute")
async def create_conversation(request: Request, payload: ConversationCreate, db: Session = Depends(get_db), current_user: User = Depends(require_not_failed)):
    # Validate before touching the conversations table: without these checks a self-chat
    # raised ValueError and an unknown id raised a foreign-key IntegrityError, both 500s.
    if payload.recipient_id == current_user.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You cannot start a conversation with yourself")
    if db.get(User, payload.recipient_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    conversation = ConversationService.create(db, current_user.id, payload.recipient_id)
    await sio.emit("conversation:new", {"conversation_id": conversation.id}, room=f"user_{payload.recipient_id}")
    conversation = ConversationService.get_with_participants(db, conversation.id)
    return _conversation_responses(db, [conversation], current_user.id)[0]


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
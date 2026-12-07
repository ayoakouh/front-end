import math
from datetime import datetime
from sqlalchemy import select, func, update
from socket_manager import sio
from modules.chat.models import Conversation, ConversationParticipant, Message, Notification


#ConversationService

#Step 1 — ConversationService

#Write these methods in this order:

#1. get_all(db, user_id) — return all conversations where user_id is a participant. Needs a join: Conversation → ConversationParticipant filtered by user_id.
#2. get_by_id(db, conversation_id) — return one conversation or None.
#3. create(db, user_id, recipient_id) — this is the interesting one:
#   - Check if a conversation between these two users already exists (query ConversationParticipant for both IDs in the same conversation). If yes, return it, don't create a duplicate.
#   - If no: create Conversation, then two ConversationParticipant rows (one per user).
#4. is_participant(db, conversation_id, user_id) — returns True/False. You'll call this as a guard in router and socket handlers before letting anyone read/write a conversation.


class ConversationService:
    @staticmethod
    def get_by_id(db, conversation_id):
        return db.get(Conversation, conversation_id)

    @staticmethod
    def is_participant(db, conversation_id, user_id) -> bool:
        return db.scalars(select(ConversationParticipant).where(ConversationParticipant.conversation_id == conversation_id, ConversationParticipant.user_id == user_id)).first() is not None

    @staticmethod
    def get_all(db, user_id):
        return db.scalars(select(Conversation).join(ConversationParticipant).where(ConversationParticipant.user_id == user_id).order_by(Conversation.updated_at.desc())).all()

    @staticmethod
    def create(db, user_id, recipient_id):
        if user_id == recipient_id:
            raise ValueError("Cannot create a conversation with yourself.")
        existing_id = db.scalar(select(ConversationParticipant.conversation_id).where(ConversationParticipant.user_id.in_([user_id,
            recipient_id])).group_by(ConversationParticipant.conversation_id).having(func.count(ConversationParticipant.conversation_id) == 2))
        if existing_id:
            return ConversationService.get_by_id(db, existing_id)
        new_conversation = Conversation()
        db.add(new_conversation)
        db.flush()

        db.add_all([
            ConversationParticipant(conversation_id=new_conversation.id, user_id=user_id),
            ConversationParticipant(conversation_id=new_conversation.id, user_id=recipient_id)
        ])
        db.commit()
        db.refresh(new_conversation)
        return new_conversation
    
            
            
#MessageService

#Step 2 — MessageService

#1. get_history(db, conversation_id, limit, offset) — paginated messages for a conversation. Order by created_at ASC. The limit/offset are how you paginate (skip the first N, return the next M).
#2. create(db, conversation_id, sender_id, content) — save a new message. Return it so the caller can immediately broadcast it via socket.


class MessageService:
    
    @staticmethod
    def get_history(db, conversation_id, limit: int = 50, offset: int = 0):
        rows = db.scalars(select(Message).where(Message.conversation_id == conversation_id).order_by(Message.created_at.desc(), Message.id.desc()).offset(offset).limit(limit)).all()
        return list(reversed(rows))

    @staticmethod
    def create(db, conversation_id, sender_id, content):
        message = Message(conversation_id=conversation_id, sender_id=sender_id, content=content)
        db.add(message)

        conversation = db.get(Conversation, conversation_id)
        if conversation is not None:
            conversation.updated_at = datetime.utcnow()

        db.commit()
        db.refresh(message)
        return message


    @staticmethod
    def mark_read(db, conversation_id, user_id):
        db.execute(update(Message).where(
            Message.conversation_id == conversation_id,
            Message.sender_id != user_id,
            Message.is_read.is_(False),
            ).values(is_read=True)
        )
        db.commit()

    @staticmethod
    def unread_count(db, conversation_id, user_id):
        return db.scalar(
            select(func.count(Message.id)).where(
                Message.conversation_id == conversation_id,
                Message.sender_id != user_id,
                Message.is_read.is_(False),
            )
        ) or 0


#NotificationService

#Step 3 — NotificationService

#1. get_all(db, user_id) — all notifications for a user, ordered newest first.
#2. mark_read(db, notification_id, user_id) — set is_read = True. The user_id check is a security guard — a user should only be able to mark their own notifications as read.
#3. create(db, user_id, type, payload) — saves a notification row and returns it. This is the DB half of notify_user.

class NotificationService:

    @staticmethod
    def get_all(db, user_id):
        return db.scalars(
            select(Notification)
            .where(Notification.user_id == user_id)
            .order_by(Notification.created_at.desc(), Notification.id.desc())
        ).all()

    @staticmethod
    def get_paginated(db, user_id: int, page: int = 1, limit: int = 10, unread_only: bool = False):
        conditions = [Notification.user_id == user_id]
        unread_count = db.scalar(
            select(func.count(Notification.id)).where(
                Notification.user_id == user_id,
                Notification.is_read.is_(False),
            )
        ) or 0

        if unread_only:
            conditions.append(Notification.is_read.is_(False))

        total = db.scalar(select(func.count(Notification.id)).where(*conditions)) or 0
        total_pages = max(1, math.ceil(total / limit))
        safe_page = max(1, min(page, total_pages))
        offset = (safe_page - 1) * limit

        items = db.scalars(
            select(Notification)
            .where(*conditions)
            .order_by(Notification.created_at.desc(), Notification.id.desc())
            .offset(offset)
            .limit(limit)
        ).all()

        return {
            "items": items,
            "total": total,
            "unread_count": unread_count,
            "page": safe_page,
            "limit": limit,
            "total_pages": total_pages,
        }

    @staticmethod
    def mark_read(db, notification_id, user_id): 
        notification = db.scalars(select(Notification).where(Notification.id == notification_id, Notification.user_id == user_id)).first()
        if notification:
            notification.is_read = True
            db.commit()
            db.refresh(notification)
        return notification

    @staticmethod
    def mark_all_read(db, user_id: int) -> int:
        result = db.execute(
            update(Notification)
            .where(Notification.user_id == user_id, Notification.is_read.is_(False))
            .values(is_read=True)
        )
        db.commit()
        return result.rowcount or 0

    @staticmethod
    def create(db, user_id, content):
        notification = Notification(user_id=user_id, content=content)
        db.add(notification)
        db.commit()
        db.refresh(notification)
        return notification

#UserService
#Step 4 — notify_user (standalone async function, not a class method)

#async notify_user(db, user_id, type, payload):
#    → call NotificationService.create(db, user_id, type, payload)
#    → check your presence tracker (a dict/set tracking who's online)
#    → if user is online: await sio.emit("notification:new", ..., to=their_sid)


async def notify_user(db, user_id, content):
    notification = NotificationService.create(db, user_id, content)

    payload = {
        "id" : notification.id,
        "user_id" : notification.user_id,
        "content" : notification.content,
        "is_read" : notification.is_read,
        "created_at" : notification.created_at.isoformat() if notification.created_at else None,
    }

    try:
        await sio.emit("notification:new", payload, to=f"user_{user_id}")
    except Exception as e:
        print(f"[Notify] Could not push notification to user {user_id}: {e}")

    return notification
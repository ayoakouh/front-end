import logging
import math
from datetime import datetime
from sqlalchemy import select, func, update, exists, literal, DateTime, Integer
from sqlalchemy.dialects import postgresql, sqlite
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import selectinload
from socket_manager import sio
from modules.chat.models import Conversation, ConversationParticipant, Message, MessageRead, Notification

logger = logging.getLogger(__name__)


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
    def list_page(db, user_id: int, limit: int = 30, offset: int = 0) -> list[Conversation]:
        """One page of the user's inbox, newest activity first.

        Participants and their users are loaded in two extra queries for the whole page
        (selectinload), not one query per conversation.
        """
        return list(db.scalars(
            select(Conversation)
            .join(ConversationParticipant)
            .where(ConversationParticipant.user_id == user_id)
            .options(selectinload(Conversation.participants).selectinload(ConversationParticipant.user))
            .order_by(Conversation.updated_at.desc(), Conversation.id.desc())
            .offset(offset)
            .limit(limit)
        ).all())

    @staticmethod
    def get_with_participants(db, conversation_id: int) -> Conversation | None:
        return db.scalar(
            select(Conversation)
            .where(Conversation.id == conversation_id)
            .options(selectinload(Conversation.participants).selectinload(ConversationParticipant.user))
        )

    @staticmethod
    def last_messages(db, conversation_ids: list[int]) -> dict[int, str]:
        """{conversation_id: content of its newest message}, in ONE query.

        Only the newest row of each conversation is read, never the whole history.
        """
        if not conversation_ids:
            return {}
        newest_ids = (
            select(func.max(Message.id))
            .where(Message.conversation_id.in_(conversation_ids))
            .group_by(Message.conversation_id)
        )
        rows = db.execute(
            select(Message.conversation_id, Message.content).where(Message.id.in_(newest_ids))
        ).all()
        return {conversation_id: content for conversation_id, content in rows}

    @staticmethod
    def _find_by_pair(db, user_low_id, user_high_id):
        return db.scalar(
            select(Conversation).where(
                Conversation.user_low_id == user_low_id,
                Conversation.user_high_id == user_high_id,
            )
        )

    @staticmethod
    def create(db, user_id, recipient_id):
        """Return the pair's conversation, creating it if needed.

        Safe under concurrency: the unique (user_low_id, user_high_id) constraint lets only
        one insert win; a request that loses the race rolls back and returns the winner's row.
        """
        if user_id == recipient_id:
            raise ValueError("Cannot create a conversation with yourself.")
        user_low_id, user_high_id = sorted((user_id, recipient_id))

        existing = ConversationService._find_by_pair(db, user_low_id, user_high_id)
        if existing is not None:
            return existing

        try:
            new_conversation = Conversation(user_low_id=user_low_id, user_high_id=user_high_id)
            db.add(new_conversation)
            db.flush()
            db.add_all([
                ConversationParticipant(conversation_id=new_conversation.id, user_id=user_id),
                ConversationParticipant(conversation_id=new_conversation.id, user_id=recipient_id)
            ])
            db.commit()
        except IntegrityError:
            db.rollback()
            existing = ConversationService._find_by_pair(db, user_low_id, user_high_id)
            if existing is None:
                raise  # not a duplicate pair (e.g. unknown recipient): let the caller see the real error
            return existing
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
    def participant_ids(db, conversation_id) -> list[int]:
        return list(db.scalars(
            select(ConversationParticipant.user_id).where(
                ConversationParticipant.conversation_id == conversation_id
            )
        ).all())

    @staticmethod
    def _unread_condition(conversation_id, user_id):
        """Messages in the conversation, sent by someone else, with no read receipt from user_id."""
        return (
            Message.conversation_id == conversation_id,
            *MessageService._unread_by(user_id),
        )

    @staticmethod
    def _unread_by(user_id):
        """Messages sent by someone else that user_id has no read receipt for (any conversation)."""
        already_read = exists().where(
            MessageRead.message_id == Message.id,
            MessageRead.user_id == user_id,
        )
        return (Message.sender_id != user_id, ~already_read)

    @staticmethod
    def unread_counts(db, conversation_ids: list[int], user_id: int) -> dict[int, int]:
        """{conversation_id: unread count} for many conversations in ONE grouped query.

        Conversations with nothing unread are missing from the dict (read it with .get(id, 0)).
        """
        if not conversation_ids:
            return {}
        rows = db.execute(
            select(Message.conversation_id, func.count(Message.id))
            .where(Message.conversation_id.in_(conversation_ids), *MessageService._unread_by(user_id))
            .group_by(Message.conversation_id)
        ).all()
        return {conversation_id: count for conversation_id, count in rows}

    @staticmethod
    def total_unread(db, user_id: int) -> int:
        """Unread messages across all of the user's conversations, in one query (sidebar badge)."""
        my_conversations = select(ConversationParticipant.conversation_id).where(
            ConversationParticipant.user_id == user_id
        )
        return db.scalar(
            select(func.count(Message.id)).where(
                Message.conversation_id.in_(my_conversations),
                *MessageService._unread_by(user_id),
            )
        ) or 0

    @staticmethod
    def mark_read(db, conversation_id, user_id, up_to_message_id: int | None = None) -> int:
        """Write a MessageRead row for every unread message (optionally up to a message id).

        Idempotent: running it twice, or from two tabs at once, never duplicates rows.
        Returns how many messages were newly marked as read.
        """
        conditions = list(MessageService._unread_condition(conversation_id, user_id))
        if up_to_message_id is not None:
            conditions.append(Message.id <= up_to_message_id)

        now = datetime.utcnow()
        source = select(
            Message.id,
            literal(user_id, Integer),
            literal(now, DateTime),
        ).where(*conditions)

        dialect = db.get_bind().dialect.name
        if dialect == "postgresql":
            stmt = postgresql.insert(MessageRead).from_select(
                ["message_id", "user_id", "read_at"], source
            ).on_conflict_do_nothing()
        elif dialect == "sqlite":
            stmt = sqlite.insert(MessageRead).from_select(
                ["message_id", "user_id", "read_at"], source
            ).on_conflict_do_nothing()
        else:  # pragma: no cover - only postgres (prod) and sqlite (tests) are used
            from sqlalchemy import insert
            stmt = insert(MessageRead).from_select(["message_id", "user_id", "read_at"], source)

        result = db.execute(stmt)
        db.commit()
        return result.rowcount or 0

    @staticmethod
    def unread_count(db, conversation_id, user_id):
        return db.scalar(
            select(func.count(Message.id)).where(
                *MessageService._unread_condition(conversation_id, user_id)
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


def _notification_payload(notification) -> dict:
    return {
        "id" : notification.id,
        "user_id" : notification.user_id,
        "content" : notification.content,
        "is_read" : bool(notification.is_read),
        "created_at" : notification.created_at.isoformat() if notification.created_at else None,
    }


def create_notifications(db, user_ids, content: str) -> list[dict]:
    """Save one notification per user (deduplicated) in a single commit.

    Returns the socket payloads to hand to push_notifications. Notifications are a
    side effect of an action that has already been committed, so a failure here is
    logged and rolled back instead of failing the caller's request.
    """
    unique_ids = list(dict.fromkeys(user_ids))
    if not unique_ids:
        return []
    try:
        rows = [Notification(user_id=user_id, content=content, is_read=False) for user_id in unique_ids]
        db.add_all(rows)
        db.flush()
        payloads = [_notification_payload(row) for row in rows]
        db.commit()
        return payloads
    except SQLAlchemyError:
        db.rollback()
        logger.exception("[Notify] Could not save notifications for users %s", unique_ids)
        return []


async def push_notifications(payloads: list[dict]) -> None:
    """Emit saved notifications to each recipient's socket room (best effort)."""
    for payload in payloads:
        try:
            await sio.emit("notification:new", payload, to=f"user_{payload['user_id']}")
        except Exception:
            logger.exception("[Notify] Could not push notification to user %s", payload["user_id"])


async def notify_user(db, user_id, content):
    notification = NotificationService.create(db, user_id, content)

    payload = _notification_payload(notification)

    try:
        await sio.emit("notification:new", payload, to=f"user_{user_id}")
    except Exception as e:
        print(f"[Notify] Could not push notification to user {user_id}: {e}")

    return notification


async def notify_users(db, user_ids, content):
    ids = list(user_ids)
    if not ids:
        return []
    notifications = [Notification(user_id=uid, content=content) for uid in ids]
    db.add_all(notifications)
    db.commit()
    for notification in notifications:
        payload = {
            "id": notification.id,
            "user_id": notification.user_id,
            "content": notification.content,
            "is_read": notification.is_read,
            "created_at": notification.created_at.isoformat() if notification.created_at else None,
        }
        try:
            await sio.emit("notification:new", payload, to=f"user_{notification.user_id}")
        except Exception as e:
            print(f"[Notify] Could not push notification to user {notification.user_id}: {e}")
    return notifications
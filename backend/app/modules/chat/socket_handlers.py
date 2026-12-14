import time

from pydantic import ValidationError
from sqlalchemy import select
from databases import session
from modules.auth.models import InterviewStatus, user as User
from modules.auth.session import read_token
from socket_manager import sio
from modules.chat.models import Message
from modules.chat.schemas import MessageCreate
from modules.chat.service import ConversationService, MessageService, notify_user
from modules.friends.service import get_friend_ids
from validation import MAX_INT32


active_connections: dict[int, set[str]] = {} # user_id -> set of socket session IDs

sid_to_user_id: dict[str, int] = {} # socket session ID -> user_id


def get_online_user_ids() -> list[int]:
    return [uid for uid, sids in active_connections.items() if sids]


def get_online_friend_ids(db, user_id: int) -> list[int]:
    friend_ids = get_friend_ids(db, user_id)
    return [fid for fid in friend_ids if is_user_online(fid)]


def is_user_online(user_id: int) -> bool:
    return bool(active_connections.get(user_id))


async def _emit_presence_to_friends(
    user_id: int, online: bool, friend_ids: set[int] | None = None
) -> None:
    if friend_ids is None:
        db = session()
        try:
            friend_ids = get_friend_ids(db, user_id)
        except Exception as e:
            print(f"[Socket] Failed to load friends for presence update of user {user_id}: {e}")
            return
        finally:
            db.close()
    payload = {"user_id": user_id, "online": online}
    for friend_id in friend_ids:
        if is_user_online(friend_id):
            await sio.emit("presence:update", payload, room=f"user_{friend_id}")


async def revoke_user_sockets(user_id: int, friend_ids: set[int] | None = None) -> list[str]:
    sids = list(active_connections.pop(user_id, set()))
    for sid in sids:
        sid_to_user_id.pop(sid, None)
        try:
            await sio.disconnect(sid)
        except Exception as e:
            print(f"[Socket] Failed to disconnect sid {sid} for user {user_id}: {e}")
    if sids:
        try:
            await _emit_presence_to_friends(user_id, False, friend_ids=friend_ids)
        except Exception as e:
            print(f"[Socket] Failed to broadcast offline presence for user {user_id}: {e}")
    return sids


# Socket auth requires the access token in the Socket.IO handshake `auth` payload.
@sio.on("connect")
async def connect(sid, environ, auth: dict | None = None):
    token = auth.get("token") if isinstance(auth, dict) else None
    if not isinstance(token, str) or not token.strip():
        return False
    user_id = read_token(token.strip())

    if user_id is None:
        return False

    db = session()
    try:
        u = db.get(User, user_id)
        if not u:
            return False
        friend_ids = get_friend_ids(db, user_id)
    finally:
        db.close()
    sid_to_user_id[sid] = user_id
    was_offline = not active_connections.get(user_id)
    if user_id not in active_connections:
        active_connections[user_id] = set()
    active_connections[user_id].add(sid)
    await sio.enter_room(sid, f"user_{user_id}")
    online_friends = [fid for fid in friend_ids if is_user_online(fid)]
    await sio.emit("presence:snapshot", {"online_user_ids": online_friends}, to=sid)
    if was_offline:
        await _emit_presence_to_friends(user_id, True, friend_ids=friend_ids)


@sio.on("disconnect")
async def disconnect(sid: str):
    user_id = sid_to_user_id.pop(sid, None)
    went_offline = False
    if user_id and user_id in active_connections:
        active_connections[user_id].discard(sid)
        if not active_connections[user_id]:
            del active_connections[user_id]
            went_offline = True
    if went_offline and user_id is not None:
        await _emit_presence_to_friends(user_id, False)
    print(f"[Socket] User {user_id} disconnected (sid: {sid})")


@sio.on("presence:sync")
async def presence_sync(sid: str, _data: dict | None = None):
    user_id = sid_to_user_id.get(sid)
    if user_id is None:
        return
    db = session()
    try:
        online_friends = get_online_friend_ids(db, user_id)
    finally:
        db.close()
    await sio.emit("presence:snapshot", {"online_user_ids": online_friends}, to=sid)

# Every event handler below takes `data=None`: a client may emit an event with no
# payload at all, and Socket.IO then calls the handler with only `sid`. Without the
# default that raised TypeError (traceback in the log, and no ack for the client).

# ---------------------------------------------------------------------------
# Helpers shared by the conversation events
# ---------------------------------------------------------------------------

READ_ONLY_DETAIL = "Read-only mode: pass the verification interview to send messages."

# Remembers (user_id, client_id) -> (message_id, timestamp) for a few minutes so a
# client that re-sends after a lost ack does not create the same message twice.
_CLIENT_ID_TTL_SECONDS = 600
_CLIENT_ID_MAX_ENTRIES = 5000
_recent_client_ids: dict[tuple[int, str], tuple[int, float]] = {}


def _parse_positive_int(value: object) -> int | None:
    """Accept a positive 32-bit int (or a digit string); reject bools, floats, junk, overflows."""
    if isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value if 0 < value <= MAX_INT32 else None
    if isinstance(value, str) and value.isdigit():
        parsed = int(value)
        return parsed if 0 < parsed <= MAX_INT32 else None
    return None


def _parse_client_id(value: object) -> str | None:
    if isinstance(value, str) and 0 < len(value) <= 64:
        return value
    return None


def _remember_client_id(user_id: int, client_id: str, message_id: int) -> None:
    now = time.monotonic()
    if len(_recent_client_ids) >= _CLIENT_ID_MAX_ENTRIES:
        cutoff = now - _CLIENT_ID_TTL_SECONDS
        for key in [k for k, (_, ts) in _recent_client_ids.items() if ts < cutoff]:
            _recent_client_ids.pop(key, None)
        if len(_recent_client_ids) >= _CLIENT_ID_MAX_ENTRIES:
            _recent_client_ids.clear()
    _recent_client_ids[(user_id, client_id)] = (message_id, now)


def _lookup_client_id(user_id: int, client_id: str) -> int | None:
    entry = _recent_client_ids.get((user_id, client_id))
    if entry is None:
        return None
    message_id, ts = entry
    if time.monotonic() - ts > _CLIENT_ID_TTL_SECONDS:
        _recent_client_ids.pop((user_id, client_id), None)
        return None
    return message_id


def _message_payload(message, sender_username: str | None, client_id: str | None = None) -> dict:
    return {
        "id": message.id,
        "conversation_id": message.conversation_id,
        "sender_id": message.sender_id,
        "sender_username": sender_username,
        "content": message.content,
        "created_at": message.created_at.isoformat() if message.created_at else None,
        "client_id": client_id,
    }


async def _send_failed(sid: str, code: str, detail: str, conversation_id=None, client_id=None) -> dict:
    """Every message:send failure goes through here: one message:error event + a failed ack."""
    error = {
        "ok": False,
        "code": code,
        "detail": detail,
        "conversation_id": conversation_id,
        "client_id": client_id,
    }
    await sio.emit("message:error", error, to=sid)
    return error


def _authorize(db, user_id: int, conversation_id: int, *, require_can_write: bool) -> str | None:
    """Return None when allowed, otherwise an error code.

    require_can_write=True also applies the interview-status gate (failed users are read-only).
    """
    if require_can_write:
        user_status = db.scalar(select(User.interview_status).where(User.id == user_id))
        if user_status is None:
            return "not_authenticated"
        if user_status != InterviewStatus.PASSED.value:
            return "read_only"
    if not ConversationService.is_participant(db, conversation_id, user_id):
        return "not_participant"
    return None


def _is_authorized_for_conversation(user_id: int, conversation_id: object, *, require_can_write: bool = True) -> bool:
    """Participant check (+ interview gate by default) with its own short-lived DB session."""
    parsed_id = _parse_positive_int(conversation_id)
    if parsed_id is None:
        return False
    db = session()
    try:
        return _authorize(db, user_id, parsed_id, require_can_write=require_can_write) is None
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Conversation rooms (used for typing indicators and read receipts)
# ---------------------------------------------------------------------------

@sio.on("conversation:join")
async def join_conversation(sid: str, data: dict | None = None):
    user_id = sid_to_user_id.get(sid)
    if not user_id or not isinstance(data, dict):
        return
    conversation_id = _parse_positive_int(data.get("conversation_id"))
    if conversation_id is None:
        return
    if not _is_authorized_for_conversation(user_id, conversation_id, require_can_write=False):
        return
    room = f"conversation_{conversation_id}"
    await sio.enter_room(sid, room)


@sio.on("conversation:leave")
async def leave_conversation(sid: str, data: dict | None = None):
    user_id = sid_to_user_id.get(sid)
    if not user_id or not isinstance(data, dict):
        return
    conversation_id = _parse_positive_int(data.get("conversation_id"))
    if conversation_id is None:
        return
    await sio.leave_room(sid, f"conversation_{conversation_id}")


# ---------------------------------------------------------------------------
# message:send  — validated, acknowledged, idempotent per client_id
#
# Client:  socket.timeout(8000).emitWithAck("message:send",
#              {conversation_id, content, client_id})
# Ack:     {"ok": true,  "message": {...payload...}}
#       or {"ok": false, "code": "...", "detail": "...", ...}
# Every failure ALSO emits "message:error" to the sender (same shape).
# ---------------------------------------------------------------------------

@sio.on("message:send")
async def send_message(sid: str, data: dict | None = None):
    user_id = sid_to_user_id.get(sid)
    raw = data if isinstance(data, dict) else {}
    client_id = _parse_client_id(raw.get("client_id"))
    conversation_id = _parse_positive_int(raw.get("conversation_id"))

    if not user_id:
        return await _send_failed(sid, "not_authenticated", "You are not signed in.", conversation_id, client_id)
    if conversation_id is None:
        return await _send_failed(sid, "invalid_conversation", "Unknown conversation.", None, client_id)

    try:
        content = MessageCreate.model_validate({"content": raw.get("content")}).content
    except ValidationError:
        return await _send_failed(
            sid,
            "invalid_content",
            "Messages must be between 1 and 4000 characters.",
            conversation_id,
            client_id,
        )

    db = session()
    try:
        denied = _authorize(db, user_id, conversation_id, require_can_write=True)
        if denied == "read_only":
            return await _send_failed(sid, denied, READ_ONLY_DETAIL, conversation_id, client_id)
        if denied == "not_participant":
            return await _send_failed(
                sid, denied, "You are not a participant in this conversation.", conversation_id, client_id
            )
        if denied:
            return await _send_failed(sid, denied, "You are not signed in.", conversation_id, client_id)

        sender = db.get(User, user_id)
        sender_username = sender.username if sender else None

        # Re-send after a lost ack: answer with the message that already exists.
        if client_id:
            existing_id = _lookup_client_id(user_id, client_id)
            if existing_id is not None:
                existing = db.get(Message, existing_id)
                if existing is not None:
                    return {"ok": True, "message": _message_payload(existing, sender_username, client_id)}

        message = MessageService.create(db, conversation_id, user_id, content)
        if client_id:
            _remember_client_id(user_id, client_id, message.id)

        payload = _message_payload(message, sender_username, client_id)

        # Deliver to every participant's personal room (all their tabs), not only to
        # sockets that currently have this conversation open. That lets the chat
        # list update the right row live even when the conversation is closed.
        participant_ids = MessageService.participant_ids(db, conversation_id)
        for participant_id in participant_ids:
            await sio.emit("message:new", payload, room=f"user_{participant_id}")

        preview = content[:60]
        for participant_id in participant_ids:
            if participant_id != user_id:
                try:
                    await notify_user(db, participant_id, f"New message from {sender_username or 'someone'}: {preview}")
                except Exception as e:  # a notification failure must not fail the send
                    db.rollback()
                    print(f"[Socket] notify_user failed for user {participant_id}: {e}")

        return {"ok": True, "message": payload}
    except Exception as e:
        db.rollback()
        print(f"[Socket] message:send failed for user {user_id}: {e}")
        return await _send_failed(sid, "server_error", "Message could not be sent. Please try again.", conversation_id, client_id)
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Typing indicators — participant + interview gate before any emit
# ---------------------------------------------------------------------------

async def _emit_typing(sid: str, data: dict | None, is_typing: bool) -> None:
    if not isinstance(data, dict):
        return
    user_id = sid_to_user_id.get(sid)
    conversation_id = _parse_positive_int(data.get("conversation_id"))
    if not user_id or conversation_id is None:
        return
    if not _is_authorized_for_conversation(user_id, conversation_id, require_can_write=True):
        return
    await sio.emit(
        "typing",
        {"conversation_id": conversation_id, "user_id": user_id, "is_typing": is_typing},
        room=f"conversation_{conversation_id}",
        skip_sid=sid,
    )


@sio.on("typing:start")
async def typing_start(sid: str, data: dict | None = None):
    await _emit_typing(sid, data, True)


@sio.on("typing:stop")
async def typing_stop(sid: str, data: dict | None = None):
    await _emit_typing(sid, data, False)


# ---------------------------------------------------------------------------
# message:read — persists MessageRead rows, then tells the reader's tabs and
# the other participants.
#
# Client:  emit("message:read", {conversation_id, last_message_id?})
# Ack:     {"ok": true, "unread_count": 0, "marked": <n>}
#
# Only the participant check applies here (no interview gate): read-only users
# can still open conversations over REST, which also marks them read.
# ---------------------------------------------------------------------------

@sio.on("message:read")
async def message_read(sid: str, data: dict | None = None):
    if not isinstance(data, dict):
        return {"ok": False, "code": "invalid_payload"}
    user_id = sid_to_user_id.get(sid)
    conversation_id = _parse_positive_int(data.get("conversation_id"))
    if not user_id or conversation_id is None:
        return {"ok": False, "code": "invalid_conversation"}
    last_message_id = _parse_positive_int(data.get("last_message_id"))

    db = session()
    try:
        if _authorize(db, user_id, conversation_id, require_can_write=False) is not None:
            return {"ok": False, "code": "not_participant"}
        marked = MessageService.mark_read(db, conversation_id, user_id, last_message_id)
        unread = MessageService.unread_count(db, conversation_id, user_id)
    except Exception as e:
        db.rollback()
        print(f"[Socket] message:read failed for user {user_id}: {e}")
        return {"ok": False, "code": "server_error"}
    finally:
        db.close()

    update = {"conversation_id": conversation_id, "user_id": user_id, "unread_count": unread}
    # Reader's own tabs + sidebar badge.
    await sio.emit("unread:update", update, room=f"user_{user_id}")
    # Read receipt for the other participants who have the conversation open.
    if marked:
        await sio.emit(
            "conversation:read",
            {"conversation_id": conversation_id, "user_id": user_id, "last_message_id": last_message_id},
            room=f"conversation_{conversation_id}",
            skip_sid=sid,
        )
    return {"ok": True, "unread_count": unread, "marked": marked}

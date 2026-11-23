# from auth.socket_manager import sio
from ..socket_manager import sio
from auth.session import read_token
from auth.main import SessionLocal, User
from .service import ConversationService, MessageService

active_connections: dict[int, set[str]] = {} # user_id -> set of socket session IDs

sid_to_user_id: dict[str, int] = {} # socket session ID -> user_id


def _extract_session_token(environ: dict):
    headers = dict(environ.get("asgi.scope", {}).get("headers", []))
    cookie_bytes = headers.get(b"cookie")

    if not cookie_bytes:
        cookie_str = environ.get("HTTP_COOKIE", "")
    else:
        cookie_str = cookie_bytes.decode("utf-8")
    
    for part in cookie_str.split(";"):
        part = part.strip()
        if part.startswith("session="):
            return part.split("=", 1)[1]
    return None 



@sio.on("connect")
async def connect(sid, environ, auth: dict | None = None):
    session_token = _extract_session_token(environ)
    if not session_token:
        return False # Reject connection if no session token is found
    user_id = read_token(session_token)
    if user_id is None:
        return False # Reject connection if session token is invalid
    db = SessionLocal()
    try:
        user = db.get(User, user_id)
        if not user:
            return False # Reject connection if user does not exist
    finally:
        db.close()
    sid_to_user_id[sid] = user_id
    if user_id not in active_connections:
        active_connections[user_id] = set()
    active_connections[user_id].add(sid)
    await sio.enter_room(sid, f"user_{user_id}")
    print(f"[Socket] User {user_id} connected (sid: {sid})")



@sio.on("disconnect")
async def disconnect(sid: str):
    user_id = sid_to_user_id.pop(sid, None)
    if user_id and user_id in active_connections:
        active_connections[user_id].discard(sid)
        if not active_connections[user_id]:
            del active_connections[user_id]
    print(f"[Socket] User {user_id} disconnected (sid: {sid})")

@sio.on("conversation:join")
async def join_conversation(sid: str, data: dict):
    user_id = sid_to_user_id.get(sid)
    if not user_id:
        return
    conversation_id = data.get("conversation_id")
    if not conversation_id:
        return
    db = SessionLocal()
    try:
        if not ConversationService.is_participant(db, conversation_id, user_id):
            return
    finally:
        db.close()
    room = f"conversation_{conversation_id}"
    await sio.enter_room(sid, room)
    print(f"[Socket] User {user_id} joined room {room}")

@sio.on("conversation:leave")
async def leave_conversation(sid: str, data: dict):
    user_id = sid_to_user_id.get(sid)
    if not user_id:
        return
    conversation_id = data.get("conversation_id")
    if not conversation_id:
        return
    room = f"conversation_{conversation_id}"
    await sio.leave_room(sid, room)
    print(f"[Socket] User {user_id} left room {room}")




@sio.on("message:send")
async def send_message(sid: str, data: dict):
    user_id = sid_to_user_id.get(sid)
    if not user_id:
        return
    conversation_id = data.get("conversation_id")
    content = data.get("content")
    if not conversation_id or not content:
        return
    db = SessionLocal()
    try:
        if not ConversationService.is_participant(db, conversation_id, user_id):
            return
        message = MessageService.create(db, conversation_id, user_id, content)
        room = f"conversation_{conversation_id}"

        payload = {
            "id": message.id,
            "conversation_id": message.conversation_id,
            "sender_id": message.sender_id,
            "content": message.content,
            "created_at": message.created_at.isoformat() if message.created_at else None,
            }
        
        await sio.emit("message:new", payload, room=room)
        print(f"[Socket] User {user_id} sent message to room {room}")
    finally:
        db.close()

@sio.on("typing:start")
async def typing_start(sid: str, data: dict):
    user_id = sid_to_user_id.get(sid)
    conversation_id = data.get("conversation_id")
    if user_id and conversation_id:
        room = f"conversation_{conversation_id}"
        await sio.emit("typing", {"conversation_id": conversation_id, "user_id": user_id, "is_typing": True}, room=room, skip_sid=sid)
        print(f"[Socket] User {user_id} started typing in room {room}")

@sio.on("typing:stop")
async def typing_stop(sid: str, data: dict):
    user_id = sid_to_user_id.get(sid)
    conversation_id = data.get("conversation_id")
    if user_id and conversation_id:
        room = f"conversation_{conversation_id}"
        await sio.emit("typing", {"conversation_id": conversation_id, "user_id": user_id, "is_typing": False}, room=room, skip_sid=sid)
        print(f"[Socket] User {user_id} stopped typing in room {room}")



@sio.on("message:read")
async def message_read(sid: str, data: dict):
    user_id = sid_to_user_id.get(sid)
    conversation_id = data.get("conversation_id") if data else None
    if user_id and conversation_id:
       room = f"conversation_{conversation_id}"
       await sio.emit("unread:update", {"conversation_id": conversation_id, "user_id": user_id}, room=room, skip_sid=sid)
       print(f"[Socket] User {user_id} read messages in room {room}")

            







#[x] connect event
#[x] disconnect event
#[x] conversation:join event
#[x] conversation:leave event
#[x] message:send event
#[x] typing:start event
#[x] typing:stop event
#[x] message:read

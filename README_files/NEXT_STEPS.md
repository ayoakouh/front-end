# Person 5 — What to Do After the Demo App

> You've learned Socket.IO basics from `demo_for_chat_app`. Here's your exact next steps, mapped to your 15-day roadmap.

---

## 🗺️ Where You Are Right Now

```
✅ DONE (demo_for_chat_app):
   - Socket.IO server + client basics (connect, emit, disconnect)
   - FastAPI + python-socketio mounting
   - CORS setup
   - React Socket.IO client basics

❌ NOT DONE YET (the real module):
   - Everything. All 5 files in chat/ are empty.
   - No shared infrastructure exists yet (no main.py, database.py,
     socket_manager.py, or config.py in backend/app/)
```

---

## 📋 Your Next Steps (in order)

---

### Step 1: Talk to Person 1 FIRST (Day 1 blocker)

Before writing ANY code, you need answers to these questions:

1. **Has Person 1 created `backend/app/main.py`?** — You need the FastAPI app to exist so you can mount Socket.IO on it.
2. **Has Person 1 created `backend/app/database.py`?** — You need the SQLAlchemy engine/session to write your models.
3. **Has Person 1 created the User model?** — Your `Message.sender_id` and `Notification.user_id` are foreign keys to `users.id`. You need to know the exact table name and `id` column type.
4. **Is JWT auth working?** — You need to verify tokens at Socket.IO connect time (Day 4).

**If Person 1 hasn't done any of this yet:** you can still do Steps 2-3 below while waiting, but you CANNOT write `models.py` or `service.py` without the database layer.

**What to say to Person 1:**
> "I need these from you before I can start my real module:
> 1. `backend/app/database.py` with `get_db`, `Base`, and `engine`
> 2. `backend/app/main.py` with the FastAPI app
> 3. `backend/app/socket_manager.py` with the shared `AsyncServer` instance
> 4. Your User model table name and id type
> 5. A working JWT token I can verify at handshake time"

---

### Step 2: Write `SOCKET_EVENTS.md` (Day 1 — do this NOW)

This is **the most important thing you do all project**. It's the contract that Person 3 (Posts) and Person 4 (Friends) will integrate against.

**Location:** `/home/anas/Desktop/ft_transcendence/SOCKET_EVENTS.md` (already exists, empty)

**What to write:**

```markdown
# Socket.IO Event Contract v1

## Connection
- Path: `/sockets`
- Auth: JWT token in `auth.token` on connect

## Events: Client → Server

| Event | Payload | Description |
|-------|---------|-------------|
| `message:send` | `{ conversation_id: int, content: str }` | Send a chat message |
| `conversation:join` | `{ conversation_id: int }` | Join a conversation room |
| `conversation:leave` | `{ conversation_id: int }` | Leave a conversation room |
| `typing:start` | `{ conversation_id: int }` | User started typing |
| `typing:stop` | `{ conversation_id: int }` | User stopped typing |
| `message:read` | `{ conversation_id: int }` | Mark messages as read |

## Events: Server → Client

| Event | Payload | Description |
|-------|---------|-------------|
| `message:new` | `{ id, conversation_id, sender_id, content, created_at }` | New message in a conversation |
| `notification:new` | `{ id, type, payload, created_at }` | New notification |
| `user:online` | `{ user_id }` | User came online |
| `user:offline` | `{ user_id }` | User went offline |
| `typing` | `{ conversation_id, user_id, is_typing }` | Typing indicator |
| `unread:update` | `{ conversation_id, count }` | Unread count changed |

## Events: Other Modules → Chat Service (internal function calls)

| Caller | Function | When |
|--------|----------|------|
| Person 3 (Posts) | `notify_user(user_id, type="post_comment", payload={...})` | Someone comments on a post |
| Person 3 (Posts) | `notify_user(user_id, type="post_like", payload={...})` | Someone likes a post |
| Person 4 (Friends) | `notify_user(user_id, type="friend_request", payload={...})` | Friend request sent |
| Person 4 (Friends) | `notify_user(user_id, type="friend_accepted", payload={...})` | Friend request accepted |

## Notification Types

| Type | Payload Shape | Triggered By |
|------|--------------|-------------|
| `new_message` | `{ conversation_id, sender_id, preview }` | Chat module |
| `friend_request` | `{ from_user_id, from_username }` | Friends module |
| `friend_accepted` | `{ user_id, username }` | Friends module |
| `post_comment` | `{ post_id, commenter_id, comment_preview }` | Posts module |
| `post_like` | `{ post_id, liker_id }` | Posts module |
```

**Share this with the whole team the same day you write it.** This is what unblocks Person 3 and Person 4 in Week 3.

---

### Step 3: Write Your Models (Day 2-3)

**File:** `backend/app/modules/chat/models.py`

You need 4 tables (do NOT create a User model — Person 1 owns that):

```
1. Conversation       → id, created_at
2. ConversationParticipant (join table) → conversation_id, user_id, joined_at
3. Message            → id, conversation_id, sender_id, body, created_at
4. Notification       → id, user_id, type, payload (JSON), read, created_at
```

**Important:** Your foreign keys (`sender_id`, `user_id`) point to Person 1's `users` table. You need to know the exact table name before writing this. Ask them.

**After writing models:** Run the Alembic migration:
```bash
cd backend
alembic revision --autogenerate -m "Add chat tables: conversation, message, notification"
alembic upgrade head
```

Verify with a manual query:
```bash
psql -d ft_transcendence -c "\dt"  # Should show your new tables
```

---

### Step 4: Write Schemas (Day 3)

**File:** `backend/app/modules/chat/schemas.py`

Pydantic models for:
- `MessageCreate` (content + conversation_id)
- `MessageResponse` (id, content, sender_id, created_at, etc.)
- `ConversationCreate` / `ConversationResponse`
- `NotificationResponse`

Keep it minimal — only add what you actually use in `router.py`.

---

### Step 5: Write Service Layer (Day 3-4)

**File:** `backend/app/modules/chat/service.py`

Three service classes:
- `ConversationService` — create conversation, list user's conversations, add/remove participant
- `MessageService` — send message (save to DB), get history (paginated), unread count, mark read
- `NotificationService` — create notification, list user's notifications, mark read

**The key pattern (from your checklist):** Save-then-broadcast. The service saves to DB. The socket handler broadcasts AFTER the service succeeds.

---

### Step 6: Auth at Handshake (Day 4)

**File:** `backend/app/modules/chat/socket_handlers.py`

Before ANY chat logic, implement token verification at connect:

```python
@sio.event
async def connect(sid, environ, auth):
    token = auth.get("token") if auth else None
    if not token:
        return False  # REJECT — no token

    user = verify_jwt(token)  # Use Person 1's JWT verification
    if not user:
        return False  # REJECT — invalid token

    # Store user_id ↔ sid mapping
    # Accept connection
```

**Test this:** Try connecting with no token → should fail. Connect with valid token → should succeed.

---

### Step 7: Presence Tracking (Day 5)

**File:** `backend/app/modules/chat/socket_handlers.py`

```python
# Track as a SET per user, not a boolean
active_connections: dict[int, set[str]] = {}

# On connect: active_connections[user_id].add(sid)
# On disconnect: active_connections[user_id].discard(sid)
#   If set is now empty → broadcast user:offline
#   If set went from 0→1 → broadcast user:online
```

**Why a set:** User opens 2 tabs = 2 SIDs. First tab closes → set still has 1 SID → user is STILL online. Only broadcast offline when the set is empty.

---

### Step 8: REST Endpoints (Day 6-7)

**File:** `backend/app/modules/chat/router.py`

```
GET  /conversations              → list user's conversations
GET  /conversations/{id}/messages → message history (paginated)
POST /conversations              → start new conversation
GET  /notifications              → list user's notifications
POST /notifications/{id}/read    → mark notification as read
```

**Why REST endpoints matter:** Sockets are for LIVE delivery only. When a user refreshes the page or reconnects, they need REST to catch up on what they missed.

---

### Step 9: Rooms (Day 8)

**File:** `backend/app/modules/chat/socket_handlers.py`

```python
@sio.event
async def join_conversation(sid, data):
    conv_id = data["conversation_id"]
    await sio.enter_room(sid, f"conv_{conv_id}")

@sio.event
async def leave_conversation(sid, data):
    conv_id = data["conversation_id"]
    await sio.leave_room(sid, f"conv_{conv_id}")
```

**This is the #1 concept for avoiding privacy leaks.** Without rooms, every message goes to every connected user. With rooms, messages only go to conversation participants.

---

### Step 10: Send Message Flow (Day 9)

**File:** `backend/app/modules/chat/socket_handlers.py`

```python
@sio.event
async def send_message(sid, data):
    try:
        # 1. Save to DB FIRST
        message = MessageService.send_message(db, data, sender_id)

        # 2. THEN broadcast to room
        await sio.emit("message:new", {
            "id": message.id,
            "conversation_id": message.conversation_id,
            "sender_id": message.sender_id,
            "content": message.content,
            "created_at": str(message.created_at),
        }, room=f"conv_{message.conversation_id}")
    except Exception as e:
        await sio.emit("error", {"message": str(e)}, room=sid)
```

**The golden rule:** DB save FIRST, broadcast SECOND. If the DB fails, no phantom messages.

---

### Step 11: Unread Counts (Day 10)

Add to `MessageService`:
- Count unread messages per conversation per user
- Emit `unread:update` event when a new message arrives
- Mark messages as read when user opens conversation

---

### Step 12: Notification Triggers (Day 11)

Create a function other modules can call:

```python
# In service.py — this is what Person 3 and Person 4 will call
async def notify_user(user_id: int, type: str, payload: dict):
    # 1. Save to DB
    notification = NotificationService.create(db, user_id, type, payload)

    # 2. If user is online, push via socket
    if user_id in active_connections:
        for sid in active_connections[user_id]:
            await sio.emit("notification:new", {
                "id": notification.id,
                "type": type,
                "payload": payload,
                "created_at": str(notification.created_at),
            }, room=sid)
```

---

### Step 13: Reconnection Catch-up (Day 12)

REST endpoint that returns everything since a timestamp:

```
GET /conversations/{id}/messages?since=2026-09-20T14:30:00
```

Client reconnects → calls this endpoint → gets missed messages → re-joins rooms.

---

### Step 14: Hardening (Day 13)

- Rate limiting on `send_message` (max 30 messages/minute per user)
- Try/except in EVERY socket handler
- Re-audit: are you broadcasting to rooms, not globally?

---

### Step 15: Testing + Docs (Day 14-15)

- Test with 2 separate clients (2 different users)
- Test: connect → exchange messages → disconnect → reconnect → verify history loads from REST
- Test: close one tab → user should still show online (multi-tab)
- Finalize `SOCKET_EVENTS.md` v2
- Write a README for your module

---

## 🚨 Blockers You'll Hit (and solutions)

| Blocker | Who to Ask | Workaround |
|---------|-----------|------------|
| No `database.py` exists | Person 1 | Create a temporary one yourself with SQLite for testing |
| No `main.py` exists | Person 1 | Create a standalone `main.py` in your module for now |
| No User model to FK against | Person 1 | Use `Integer` column without FK constraint for now, add FK later |
| No JWT to verify | Person 1 | Skip auth check temporarily, add it when Person 1 delivers |
| No `socket_manager.py` | Person 1 | Create `sio` instance in your own `socket_handlers.py` for now |

**The pattern:** Don't wait. Build with temporary workarounds, then swap in the real thing when Person 1 delivers.

---

## 📁 Build Order Summary

```
Day 1:  SOCKET_EVENTS.md (share with team)
Day 2:  models.py (tables design)
Day 3:  models.py (migration) + schemas.py
Day 4:  socket_handlers.py (auth at handshake)
Day 5:  socket_handlers.py (presence tracking)
Day 6:  router.py (GET conversations, GET messages)
Day 7:  router.py (GET notifications, POST mark-read)
Day 8:  socket_handlers.py (rooms)
Day 9:  socket_handlers.py (send message: save-then-broadcast)
Day 10: service.py (unread counts)
Day 11: service.py (notification triggers for other modules)
Day 12: router.py (reconnection catch-up endpoint)
Day 13: Hardening (rate limits, error handling, audit)
Day 14: Testing with 2 clients
Day 15: Docs, SOCKET_EVENTS.md v2, README, handoff
```

---

## ✅ Definition of Done (Day 15)

Before you move to frontend work, ALL of these must be true:

- [ ] No socket connection succeeds without a valid JWT
- [ ] Two users can exchange messages live via socket, and messages are saved in DB
- [ ] REST endpoints alone can reconstruct full history after a cold start
- [ ] Online/offline correctly handles multiple tabs per user
- [ ] Notifications table accepts entries from all planned types
- [ ] `SOCKET_EVENTS.md` is finalized and shared with team

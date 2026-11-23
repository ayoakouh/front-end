# What to Build in `chat/` Module — Complete Plan

> Based on the `demo_for_chat_app` working code and the Learning Checklist.
> You're Person 5: Chat & Notifications.

---

## 📐 Overview: What Each File Does

```
chat/
├── models.py          → Database models (SQLAlchemy)
├── schemas.py         → Pydantic models for request/response validation
├── service.py         → Business logic (the "brain" between router and DB)
├── router.py          → FastAPI routes (REST endpoints for HTTP clients)
├── socket_handlers.py → Socket.IO event handlers (real-time events)
└── demo_chat/         → Your working demo (already done, study it)
```

The **rule** (from memory): *Service calls only, never direct cross-module DB writes.*
So the flow is always:
```
Router / Socket Handler → Service → models.py (database)
```

---

---

# PART 1: `models.py`

## What goes here: SQLAlchemy database models

Based on the Learning Checklist (Stage B), you need **3 models**:

### Model 1: `User`

```python
# chat/models.py

from sqlalchemy import Column, Integer, String, DateTime, Boolean, Text, JSON
from sqlalchemy.orm import relationship, declarative_base
from datetime import datetime

Base = declarative_base()

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    email = Column(String(100), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)  # from auth module
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships (Stage B): a User can be in many Conversations
    conversations = relationship("ConversationParticipant", back_populates="user")
    notifications = relationship("Notification", back_populates="user")

    def __repr__(self):
        return f"<User(id={self.id}, username='{self.username}', email='{self.email}')>"
```

**Why these columns:**
- `id` — unique identifier (auto-increments)
- `username` / `email` — unique strings for login/display
- `hashed_password` — **never store plain text passwords** (this is handled by the auth module)
- `is_active` — soft delete flag (deactivate without removing from DB)
- `created_at` / `updated_at` — timestamps for tracking
- `relationships` — links to other tables (Stage B: many-to-many)

---

### Model 2: `Conversation`

```python
class Conversation(Base):
    __tablename__ = "conversations"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=True)  # optional group name
    is_group = Column(Boolean, default=False)  # DM vs group chat
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Stage B: many-to-many through ConversationParticipant
    participants = relationship("ConversationParticipant", back_populates="conversation", cascade="all, delete-orphan")
    messages = relationship("Message", back_populates="conversation", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Conversation(id={self.id}, name='{self.name}', is_group={self.is_group})>"
```

**Why:**
- A conversation holds many messages (one-to-many).
- Many users can be in one conversation (many-to-many via `ConversationParticipant`).
- `is_group` distinguishes 1-on-1 DMs from group chats.

---

### Model 3: `ConversationParticipant` (Join Table)

```python
class ConversationParticipant(Base):
    __tablename__ = "conversation_participants"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, Column(Integer), nullable=False)  # Wait, see note below
    conversation_id = Column(Integer, nullable=False)
    joined_at = Column(DateTime, default=datetime.utcnow)
    role = Column(String(20), default="member")  # "member", "admin", "owner"

    # Foreign keys (corrected):
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    conversation_id = Column(Integer, ForeignKey("conversations.id"), nullable=False)

    # Relationships
    user = relationship("User", back_populates="conversations")
    conversation = relationship("Conversation", back_populates="participants")

    def __repr__(self):
        return f"<ConversationParticipant(user_id={self.user_id}, conversation_id={self.conversation_id})>"
```

**Why this join table:**
- Stage B checklist says: "a User can be in many Conversations, a Conversation has many Users → `conversation_participants` join table"
- This is the **many-to-many** implementation. Without it, you can't have users in multiple conversations.
- **Note:** The corrected version above uses `ForeignKey` — you need to add `from sqlalchemy import ForeignKey` at the top.

---

### Model 4: `Message`

```python
class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(Integer, ForeignKey("conversations.id"), nullable=False)
    sender_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    content = Column(Text, nullable=False)  # The actual message text
    is_read = Column(Boolean, default=False)  # For unread counts
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    conversation = relationship("Conversation", back_populates="messages")
    sender = relationship("User", back_populates="messages_sent")  # You'd add this to User

    def __repr__(self):
        return f"<Message(id={self.id}, conversation_id={self.conversation_id}, sender_id={self.sender_id})>"
```

**Why:**
- Stage B: "a Conversation has many Messages"
- `is_read` tracks whether the recipient has seen the message (for unread counts).
- `content` uses `Text` type (not `String`) because chat messages can be long.

---

### Model 5: `Notification`

```python
class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    type = Column(String(50), nullable=False)  # "message", "friend_request", "post_comment"
    payload = Column(JSON, default={})  # Flexible data — no schema changes needed
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="notifications")

    def __repr__(self):
        return f"<Notification(id={self.id}, user_id={self.user_id}, type='{self.type}')>"
```

**Why (Stage B):** "one `Notification` table with a `type` field + JSON `payload` column, so new notification kinds never require schema changes."
- If you want to add a new notification type (e.g., "friend_request"), just set `type="friend_request"` — **no database migration needed** because `payload` is JSON.

---

### What to add to `models.py` — Imports you need

```python
from sqlalchemy import (
    Column, Integer, String, Boolean, Text, JSON,
    DateTime, ForeignKey, func
)
from sqlalchemy.orm import relationship, declarative_base
from datetime import datetime

Base = declarative_base()
```

---

---

# PART 2: `schemas.py`

## What goes here: Pydantic models for request/response validation

Pydantic models **validate incoming data** before it reaches your service. They define what a request should look like and what a response should return.

### Schema 1: User Schemas

```python
# chat/schemas.py

from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime

# --- CREATE/REGISTER ---
class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=8)

# --- LOGIN ---
class UserLogin(BaseModel):
    email: EmailStr
    password: str

# --- RESPONSE ---
class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True  # Allows converting from SQLAlchemy model

# --- UPDATE (partial) ---
class UserUpdate(BaseModel):
    username: Optional[str] = Field(None, min_length=3, max_length=50)
    email: Optional[EmailStr] = None
    is_active: Optional[bool] = None
```

**Why each schema:**
- `UserCreate` — Validates registration data (username 3+ chars, valid email, password 8+ chars). Pydantic will automatically reject invalid data and return a clear error.
- `UserLogin` — Validates login credentials.
- `UserResponse` — **Strips sensitive data** (no `hashed_password`). Only returns safe fields to the client.
- `UserUpdate` — Optional fields for partial updates (user might only change email, not username).

---

### Schema 2: Conversation Schemas

```python
class ConversationCreate(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    is_group: bool = False

class ConversationResponse(BaseModel):
    id: int
    name: Optional[str]
    is_group: bool
    created_at: datetime

    class Config:
        from_attributes = True

class ConversationParticipantCreate(BaseModel):
    conversation_id: int
    user_id: int
    role: str = "member"  # "member", "admin"

class ConversationParticipantResponse(BaseModel):
    id: int
    user_id: int
    conversation_id: int
    role: str
    joined_at: datetime

    class Config:
        from_attributes = True
```

---

### Schema 3: Message Schemas

```python
class MessageCreate(BaseModel):
    conversation_id: int
    content: str = Field(..., min_length=1, max_length=10000)  # Max message length

class MessageResponse(BaseModel):
    id: int
    conversation_id: int
    sender_id: int
    content: str
    is_read: bool
    created_at: datetime
    sender_username: Optional[str] = None  # Denormalized for convenience

    class Config:
        from_attributes = True
```

**Why `max_length=10000`:** Prevents spam/DOS by limiting message size. The demo app didn't have this, but the real module needs it.

---

### Schema 4: Notification Schemas

```python
class NotificationCreate(BaseModel):
    user_id: int
    type: str  # "message", "friend_request", etc.
    payload: dict = {}  # JSON data — flexible

class NotificationResponse(BaseModel):
    id: int
    user_id: int
    type: str
    payload: dict
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True
```

---

### Schema 5: Socket Event Schemas (for type safety)

```python
class ChatEvent(BaseModel):
    conversation_id: int
    content: str

class JoinEvent(BaseModel):
    conversation_id: int
    user_id: int

class TypingEvent(BaseModel):
    conversation_id: int
    user_id: int
    is_typing: bool
```

**Why:** These schemas validate Socket.IO events before they reach `socket_handlers.py`. If a client sends malformed data, Pydantic catches it immediately.

---

### What to add to `schemas.py` — Imports

```python
from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime
```

> **Note:** `EmailStr` requires `pip install email-validator`. Add it to your requirements.

---

---

# PART 3: `service.py`

## What goes here: Business logic (the brain between router/socket and DB)

The **golden rule** (from memory): *Service calls only, never direct cross-module DB writes.* This means:
- `router.py` and `socket_handlers.py` **never** touch the database directly.
- They call `service.py` functions.
- `service.py` uses `models.py` to interact with the database.

### Service 1: `UserService`

```python
# chat/service.py

from sqlalchemy.orm import Session
from passlib.context import CryptContext  # For password hashing
from models import User
from schemas import UserCreate, UserUpdate

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

class UserService:
    @staticmethod
    def get_user_by_id(db: Session, user_id: int) -> Optional[User]:
        return db.query(User).filter(User.id == user_id).first()

    @staticmethod
    def get_user_by_email(db: Session, email: str) -> Optional[User]:
        return db.query(User).filter(User.email == email).first()

    @staticmethod
    def get_user_by_username(db: Session, username: str) -> Optional[User]:
        return db.query(User).filter(User.username == username).first()

    @staticmethod
    def get_users(db: Session, skip: int = 0, limit: int = 100) -> list[User]:
        return db.query(User).offset(skip).limit(limit).all()

    @staticmethod
    def create_user(db: Session, user_data: UserCreate) -> User:
        hashed_pwd = pwd_context.hash(user_data.password)
        db_user = User(
            username=user_data.username,
            email=user_data.email,
            hashed_password=hashed_pwd,
        )
        db.add(db_user)
        db.commit()
        db.refresh(db_user)
        return db_user

    @staticmethod
    def verify_password(plain_password: str, hashed_password: str) -> bool:
        return pwd_context.verify(plain_password, hashed_password)

    @staticmethod
    def update_user(db: Session, user: User, update_data: UserUpdate) -> User:
        for field, value in update_data.model_dump(exclude_unset=True).items():
            setattr(user, field, value)
        db.commit()
        db.refresh(user)
        return user

    @staticmethod
    def delete_user(db: Session, user: User):
        db.delete(user)
        db.commit()
```

**Why `UserService`:** All user-related logic in one place. The router doesn't know about hashing — the service does. If you change hashing from bcrypt to argon2, you only change the service.

---

### Service 2: `ConversationService`

```python
from sqlalchemy.orm import Session
from models import Conversation, ConversationParticipant, User
from schemas import ConversationCreate, ConversationParticipantCreate

class ConversationService:
    @staticmethod
    def create_conversation(db: Session, conv_data: ConversationCreate, creator_id: int) -> Conversation:
        db_conv = Conversation(name=conv_data.name, is_group=conv_data.is_group)
        db.add(db_conv)
        db.commit()
        db.refresh(db_conv)

        # Add creator as participant
        participant = ConversationParticipant(
            conversation_id=db_conv.id,
            user_id=creator_id,
            role="owner"
        )
        db.add(participant)
        db.commit()
        db.refresh(db_conv)
        return db_conv

    @staticmethod
    def get_conversation(db: Session, conv_id: int) -> Optional[Conversation]:
        return db.query(Conversation).filter(Conversation.id == conv_id).first()

    @staticmethod
    def get_user_conversations(db: Session, user_id: int) -> list[Conversation]:
        return db.query(Conversation).join(ConversationParticipant).filter(
            ConversationParticipant.user_id == user_id
        ).all()

    @staticmethod
    def add_participant(db: Session, participant_data: ConversationParticipantCreate) -> ConversationParticipant:
        participant = ConversationParticipant(**participant_data.model_dump())
        db.add(participant)
        db.commit()
        db.refresh(participant)
        return participant

    @staticmethod
    def get_conversation_participants(db: Session, conv_id: int) -> list[User]:
        return db.query(User).join(ConversationParticipant).filter(
            ConversationParticipant.conversation_id == conv_id
        ).all()

    @staticmethod
    def remove_participant(db: Session, conv_id: int, user_id: int):
        db.query(ConversationParticipant).filter(
            ConversationParticipant.conversation_id == conv_id,
            ConversationParticipant.user_id == user_id
        ).delete()
        db.commit()
```

---

### Service 3: `MessageService`

```python
from sqlalchemy.orm import Session
from sqlalchemy import desc
from models import Message, Conversation
from schemas import MessageCreate

class MessageService:
    @staticmethod
    def send_message(db: Session, message_data: MessageCreate, sender_id: int) -> Message:
        # Stage E: Save-then-broadcast pattern — save to DB FIRST
        db_message = Message(
            conversation_id=message_data.conversation_id,
            sender_id=sender_id,
            content=message_data.content,
        )
        db.add(db_message)
        db.commit()
        db.refresh(db_message)
        return db_message

    @staticmethod
    def get_messages(db: Session, conv_id: int, skip: int = 0, limit: int = 50) -> list[Message]:
        return db.query(Message).filter(
            Message.conversation_id == conv_id
        ).order_by(desc(Message.created_at)).offset(skip).limit(limit).all()

    @staticmethod
    def get_unread_count(db: Session, user_id: int, conv_id: int) -> int:
        return db.query(Message).filter(
            Message.conversation_id == conv_id,
            Message.is_read == False,
            Message.sender_id != user_id
        ).count()

    @staticmethod
    def mark_as_read(db: Session, conv_id: int, user_id: int):
        db.query(Message).filter(
            Message.conversation_id == conv_id,
            Message.is_read == False,
            Message.sender_id != user_id
        ).update({Message.is_read: True})
        db.commit()
```

**Why `MessageService`:** The "save-then-broadcast" pattern (Stage E) lives here. The socket handler calls `MessageService.send_message()` to persist, THEN calls `socket_handlers` to emit to the room.

---

### Service 4: `NotificationService`

```python
from sqlalchemy.orm import Session
from models import Notification
from schemas import NotificationCreate

class NotificationService:
    @staticmethod
    def create_notification(db: Session, notif_data: NotificationCreate) -> Notification:
        db_notif = Notification(
            user_id=notif_data.user_id,
            type=notif_data.type,
            payload=notif_data.payload,
        )
        db.add(db_notif)
        db.commit()
        db.refresh(db_notif)
        return db_notif

    @staticmethod
    def get_user_notifications(db: Session, user_id: int, unread_only: bool = False) -> list[Notification]:
        query = db.query(Notification).filter(Notification.user_id == user_id)
        if unread_only:
            query = query.filter(Notification.is_read == False)
        return query.order_by(desc(Notification.created_at)).all()

    @staticmethod
    def mark_as_read(db: Session, notif_id: int, user_id: int):
        db.query(Notification).filter(
            Notification.id == notif_id,
            Notification.user_id == user_id
        ).update({Notification.is_read: True})
        db.commit()
```

---

### What to add to `service.py` — Imports

```python
from sqlalchemy.orm import Session
from typing import Optional, List
from passlib.context import CryptContext
from models import User, Conversation, ConversationParticipant, Message, Notification
from schemas import UserCreate, UserUpdate, ConversationCreate, ConversationParticipantCreate, MessageCreate, NotificationCreate
```

> **Note:** `passlib[bcrypt]` is needed for password hashing. Add to requirements.

---

---

# PART 4: `router.py`

## What goes here: REST API endpoints (HTTP routes)

These are the **regular HTTP endpoints** that the React frontend (or any client) calls using `fetch`/`axios`. They handle login, register, user lists, conversations, message history, etc.

```python
# chat/router.py

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List

from models import User, Conversation, Message
from schemas import UserCreate, UserLogin, UserResponse, UserUpdate, MessageCreate, MessageResponse, ConversationCreate, ConversationResponse, ConversationParticipantCreate
from service import UserService, ConversationService, MessageService
from database import get_db  # Your DB session dependency

router = APIRouter(prefix="/api/v1", tags=["chat"])

# =============================================================================
# AUTH ROUTES (Login, Register)
# =============================================================================

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    """Register a new user."""
    # Check if user exists
    existing = UserService.get_user_by_email(db, user_data.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    user = UserService.create_user(db, user_data)
    return user

@router.post("/login", response_model=UserResponse)
def login(user_data: UserLogin, db: Session = Depends(get_db)):
    """Login and return user info + token (simplified)."""
    user = UserService.get_user_by_email(db, user_data.email)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if not UserService.verify_password(user_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    # Stage C: In a full app, generate JWT token here
    return user

# =============================================================================
# USER ROUTES
# =============================================================================

@router.get("/users", response_model=List[UserResponse])
def list_users(skip: int = Query(0, ge=0), limit: int = Query(100, ge=1, le=100), db: Session = Depends(get_db)):
    """List all registered users."""
    return UserService.get_users(db, skip=skip, limit=limit)

@router.get("/users/me", response_model=UserResponse)
def get_me(db: Session = Depends(get_db)):
    """Get current logged-in user (requires auth)."""
    # In a full app: get current user from JWT token
    # Simplified for demo
    raise HTTPException(status_code=501, detail="Auth middleware needed")

@router.put("/users/me", response_model=UserResponse)
def update_me(user_data: UserUpdate, db: Session = Depends(get_db)):
    """Update current user profile."""
    # In full app: get user from JWT
    # For now: simplified
    raise HTTPException(status_code=501, detail="Auth middleware needed")

# =============================================================================
# CONVERSATION ROUTES
# =============================================================================

@router.post("/conversations", response_model=ConversationResponse, status_code=status.HTTP_201_CREATED)
def create_conversation(conv_data: ConversationCreate, db: Session = Depends(get_db)):
    """Create a new conversation (DM or group)."""
    # In full app: get creator_id from JWT
    conv = ConversationService.create_conversation(db, conv_data, creator_id=1)  # Simplified
    return conv

@router.get("/conversations", response_model=List[ConversationResponse])
def list_conversations(db: Session = Depends(get_db)):
    """List all conversations for current user."""
    # In full app: get user_id from JWT
    return ConversationService.get_user_conversations(db, user_id=1)  # Simplified

@router.get("/conversations/{conv_id}", response_model=ConversationResponse)
def get_conversation(conv_id: int, db: Session = Depends(get_db)):
    """Get a specific conversation."""
    conv = ConversationService.get_conversation(db, conv_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conv

@router.post("/conversations/{conv_id}/participants", response_model=ConversationResponse)
def add_participant(conv_id: int, participant_data: ConversationParticipantCreate, db: Session = Depends(get_db)):
    """Add a user to a conversation."""
    ConversationService.add_participant(db, participant_data)
    conv = ConversationService.get_conversation(db, conv_id)
    return conv

# =============================================================================
# MESSAGE ROUTES
# =============================================================================

@router.post("/conversations/{conv_id}/messages", response_model=MessageResponse, status_code=status.HTTP_201_CREATED)
def send_message(conv_id: int, message_data: MessageCreate, db: Session = Depends(get_db)):
    """Send a message to a conversation."""
    # Stage E: Save-then-broadcast — the service saves to DB
    # The socket handler broadcasts to the room
    # This REST endpoint is for catching up on missed messages
    message = MessageService.send_message(db, message_data, sender_id=1)  # Simplified
    return message

@router.get("/conversations/{conv_id}/messages", response_model=List[MessageResponse])
def get_messages(conv_id: int, skip: int = Query(0, ge=0), limit: int = Query(50, ge=1, le=100), db: Session = Depends(get_db)):
    """Get message history for a conversation."""
    return MessageService.get_messages(db, conv_id, skip=skip, limit=limit)

@router.get("/conversations/{conv_id}/unread-count")
def get_unread_count(conv_id: int, db: Session = Depends(get_db)):
    """Get unread message count for a conversation."""
    # In full app: get user_id from JWT
    return {"unread_count": MessageService.get_unread_count(db, user_id=1, conv_id=conv_id)}  # Simplified

# =============================================================================
# NOTIFICATION ROUTES
# =============================================================================

@router.post("/notifications", response_model=dict)
def create_notification(notif_data: NotificationCreate, db: Session = Depends(get_db)):
    """Create a notification."""
    notif = NotificationService.create_notification(db, notif_data)
    return {"id": notif.id, "type": notif.type, "created_at": notif.created_at}

@router.get("/notifications", response_model=List[dict])
def list_notifications(user_id: int = Query(...), unread_only: bool = False, db: Session = Depends(get_db)):
    """List notifications for a user."""
    return NotificationService.get_user_notifications(db, user_id, unread_only)

@router.post("/notifications/{notif_id}/read")
def mark_notification_read(notif_id: int, db: Session = Depends(get_db)):
    """Mark a notification as read."""
    NotificationService.mark_as_read(db, notif_id, user_id=1)  # Simplified
    return {"status": "read"}
```

**Key design decisions in `router.py`:**

1. **`APIRouter(prefix="/api/v1")`** — All routes are prefixed with `/api/v1` for versioning.
2. **`Depends(get_db)`** — Every route gets a database session automatically. This comes from your database setup file.
3. **No DB logic in router** — Router only calls service methods. The golden rule is maintained.
4. **HTTPException for errors** — Clear error codes and messages.
5. **`response_model`** — Pydantic validates the response before sending it.
6. **Simplified auth** — `creator_id=1` and `user_id=1` are placeholders. In a full app, you'd extract them from JWT tokens.

---

### What to add to `router.py` — Imports

```python
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List
from models import User, Conversation, Message
from schemas import (
    UserCreate, UserLogin, UserResponse, UserUpdate,
    MessageCreate, MessageResponse,
    ConversationCreate, ConversationResponse, ConversationParticipantCreate,
    NotificationCreate
)
from service import UserService, ConversationService, MessageService, NotificationService
from database import get_db
```

---

---

# PART 5: `socket_handlers.py`

## What goes here: Socket.IO real-time event handlers

This is where the **real-time magic** lives. Based on `demo_for_chat_app/sockets.py` but with **rooms, auth, and DB persistence**.

```python
# chat/socket_handlers.py

import socketio
from sqlalchemy.orm import Session
from typing import Optional

from models import User, Conversation, ConversationParticipant, Message
from schemas import ChatEvent, JoinEvent
from service import MessageService, ConversationService, UserService
from database import get_db  # Async session or sync session depending on setup

# Create the Socket.IO server (async mode for FastAPI)
sio = socketio.AsyncServer(
    async_mode='asgi',
    cors_allowed_origins=[]
)

# Store active connections for presence tracking (Stage D)
# Format: {user_id: set(sid1, sid2, ...)} — one user can have multiple tabs
active_connections: dict[int, set] = {}


@sio.event
async def connect(sid, environ, auth):
    """Stage C: Verify token on connect. Reject if invalid."""
    token = auth.get("token") or environ.get("query_string", b"").decode().split("token=")[-1]

    if not token:
        # Reject connection — no token provided
        return False  # Stage C: Return False to refuse connection

    # Verify token (in full app: decode JWT)
    # Simplified: assume token is valid and extract user_id
    user_id = _verify_token(token)
    if not user_id:
        return False  # Reject invalid token

    # Store connection for presence tracking (Stage D)
    if user_id not in active_connections:
        active_connections[user_id] = set()
    active_connections[user_id].add(sid)

    print(f"User {user_id} connected with SID {sid}")

    # Join default room (Stage D: users join a room)
    await sio.enter_room(sid, "global")

    # Emit join confirmation
    await sio.emit("connected", {"user_id": user_id, "sid": sid}, room=sid)


@sio.event
async def disconnect(sid):
    """Stage D: Track when user actually goes offline."""
    # Find which user this SID belongs to
    for user_id, sids in active_connections.items():
        if sid in sids:
            sids.discard(sid)
            if not sids:
                # This user has no more connections — truly offline
                del active_connections[user_id]
                await sio.emit("user_offline", {"user_id": user_id}, room="global")
            else:
                # User has other tabs open — still online
                pass
            break

    print(f"SID {sid} disconnected")


@sio.event
async def join_room(sid, data: JoinEvent):
    """Stage D: Join a conversation room."""
    conversation_id = data.conversation_id
    user_id = data.user_id

    await sio.enter_room(sid, f"conversation_{conversation_id}")
    print(f"User {user_id} joined room {conversation_id}")

    # Broadcast to room that user joined
    await sio.emit("user_joined", {
        "user_id": user_id,
        "conversation_id": conversation_id
    }, room=f"conversation_{conversation_id}")


@sio.event
async def leave_room(sid, data: JoinEvent):
    """Stage D: Leave a conversation room."""
    conversation_id = data.conversation_id
    await sio.leave_room(sid, f"conversation_{conversation_id}")
    print(f"SID {sid} left room {conversation_id}")


@sio.event
async def send_message(sid, data: ChatEvent):
    """Stage E: Save-then-broadcast pattern."""
    db = next(get_db())  # Get DB session
    try:
        # Stage E: Save to DB FIRST before broadcasting
        message = MessageService.send_message(
            db=db,
            message_data=ChatEvent(
                conversation_id=data.conversation_id,
                content=data.content
            ),
            sender_id=_get_user_id_from_sid(sid)  # Extract user from active_connections
        )
        db.commit()

        # Stage E: Room-scoped emit — only people in this conversation get it
        await sio.emit("message:new", {
            "id": message.id,
            "conversation_id": message.conversation_id,
            "sender_id": message.sender_id,
            "content": message.content,
            "created_at": str(message.created_at),
            "is_read": message.is_read
        }, room=f"conversation_{message.conversation_id}")

        # Stage E: Update unread count for other participants
        await sio.emit("unread_update", {
            "conversation_id": message.conversation_id,
            "unread_count": MessageService.get_unread_count(db, user_id=1, conv_id=message.conversation_id)
        }, room=f"conversation_{message.conversation_id}")

    except Exception as e:
        # Stage G: Error handling — don't crash silently
        await sio.emit("error", {"message": str(e)}, room=sid)
    finally:
        db.close()


@sio.event
async def typing(sid, data: dict):
    """Optional: Broadcast typing indicator."""
    conversation_id = data["conversation_id"]
    user_id = data["user_id"]
    is_typing = data["is_typing"]

    await sio.emit("typing", {
        "conversation_id": conversation_id,
        "user_id": user_id,
        "is_typing": is_typing
    }, room=f"conversation_{conversation_id}")


# =============================================================================
# Helper functions
# =============================================================================

def _verify_token(token: str) -> Optional[int]:
    """Stage C: Verify JWT token and return user_id."""
    # In full implementation: decode JWT, validate signature
    # Simplified for demo: return a hardcoded user_id
    try:
        # jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
        return 1  # Simplified
    except:
        return None

def _get_user_id_from_sid(sid: str) -> Optional[int]:
    """Find which user owns a given SID."""
    for user_id, sids in active_connections.items():
        if sid in sids:
            return user_id
    return None
```

---

### Key Design Decisions in `socket_handlers.py`:

1. **`return False` in `connect`** (Stage C): Rejects unauthenticated connections. The client gets a `connect_error` instead of `connect`.

2. **`active_connections: dict[int, set]`** (Stage D): Tracks connections per user as a **set** (not a boolean). If user opens 2 tabs, both SIDs are in the set. User only goes offline when the set is empty.

3. **`sio.enter_room(sid, f"conversation_{conv_id}")`** (Stage D): Each conversation is a **room**. Messages are only emitted to people in that room — **privacy protection**.

4. **`await sio.emit(..., room=f"conversation_{conv_id}")`** (Stage E): **Room-scoped emit** — Stage E checklist says "never global broadcast once past hello-world."

5. **Save-then-broadcast** (Stage E): The message is **committed to the DB** before the emit. If the DB fails, the client gets an error — no phantom messages.

6. **`try/except/finally`** (Stage G): Errors are caught and sent back as Socket.IO events, not silently failing.

7. **`get_db()` as generator** (Stage F): For reconnection catch-up, the client calls REST endpoints with timestamps.

---

### What to add to `socket_handlers.py` — Imports

```python
import socketio
from sqlalchemy.orm import Session
from typing import Optional, Dict, Set
from models import User, Conversation, ConversationParticipant, Message
from schemas import ChatEvent, JoinEvent
from service import MessageService, ConversationService, UserService
from database import get_db

sio = socketio.AsyncServer(async_mode='asgi', cors_allowed_origins=[])
active_connections: Dict[int, Set[str]] = {}
```

---

---

# PART 6: WHAT TO ADD TO THE DATABASE

## `database.py` (New file you need to create)

This doesn't exist yet — you need it. It provides the `get_db` dependency.

```python
# chat/database.py

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase

SQLALCHEMY_DATABASE_URL = "postgresql://user:password@localhost/ft_transcendence"

engine = create_engine(SQLALCHEMY_DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

class Base(DeclarativeBase):
    pass

def get_db():
    """Dependency that yields a DB session and closes it after use."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
```

---

## Alembic Migration (Stage: Database Migration Workflow)

```bash
# Initialize Alembic
cd backend
alembic init alembic

# Configure alembic/env.py to use your models
# Create initial migration:
alembic revision --autogenerate -m "Initial chat module"
alembic upgrade head
```

---

---

# PART 7: UPDATING `main.py` TO USE THE CHAT MODULE

The real `main.py` (in `chat/`) should look like this:

```python
# chat/main.py (the real one, not the demo)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from socketio import ASGIApp

from router import router as chat_router
from socket_handlers import sio

# Create Socket.IO ASGI app to mount in FastAPI
sio_app = ASGIApp(
    socketio_server=sio,
    socketio_path="/sockets"
)

app = FastAPI(title="Chat Module", version="1.0.0")

# Mount Socket.IO
app.mount("/", app=sio_app)

# Add CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include chat REST routes
app.include_router(chat_router)

@app.get("/health")
async def health():
    return {"status": "healthy"}
```

---

---

# PART 8: UPDATING `Pipfile` FOR THE REAL MODULE

Add these packages to `chat/Pipfile`:

```toml
[packages]
fastapi = "*"
uvicorn = "*"
python-socketio = {extras = ["asyncio_client"], version = "*"}
sqlalchemy = "*"                    # ORM
psycopg2-binary = "*"              # PostgreSQL driver
alembic = "*"                       # Database migrations
passlib[bcrypt] = "*"              # Password hashing
python-jose = "*"                   # JWT tokens
email-validator = "*"              # For Pydantic EmailStr
slowapi = "*"                       # Rate limiting (Stage G)
python-multipart = "*"             # For file uploads (if needed)
```

---

---

# PART 9: COMPLETE FILE BY FILE SUMMARY

| File | What goes in | Lines of code (est) | Stages from checklist |
|------|-------------|---------------------|-----------------------|
| `models.py` | 5 SQLAlchemy models: User, Conversation, ConversationParticipant, Message, Notification | ~150 | Stage B |
| `schemas.py` | 8+ Pydantic models for validation | ~100 | All stages |
| `service.py` | 4 service classes with CRUD + business logic | ~200 | Stage E (save-then-broadcast) |
| `router.py` | FastAPI routes for auth, users, conversations, messages, notifications | ~250 | Stage F (REST for catch-up) |
| `socket_handlers.py` | Socket.IO handlers with rooms, auth, persistence, presence | ~300 | Stages C, D, E, G |
| `database.py` | SQLAlchemy engine, session factory, `get_db` dependency | ~30 | Infrastructure |
| `Pipfile` | Updated dependencies | ~25 | Infrastructure |
| `main.py` | FastAPI app with Socket.IO mount and router inclusion | ~50 | Integration |

**Total: ~1,100 lines** across all files.

---

---

# PART 10: BUILDING ORDER (DO THEM IN THIS SEQUENCE)

```
Step 1: models.py     ← Foundation — all other files depend on these
Step 2: database.py   ← Connection layer
Step 3: schemas.py    ← Validation layer
Step 4: service.py    ← Business logic (depends on models)
Step 5: router.py     ← REST endpoints (depends on service)
Step 6: socket_handlers.py  ← Real-time events (depends on service + models)
Step 7: main.py       ← App assembly (depends on everything)
Step 8: Pipfile       ← Dependencies
Step 9: Migrations    ← Alembic setup
Step 10: Test         ← Verify each piece works
```

---

# PART 11: HOW THE FRONTEND CONNECTS TO THE NEW MODULE

The React client in `demo_for_chat_app/client/` currently connects to `http://localhost:8000/sockets`. When you have the real module running:

1. **REST calls** (register, login, user list, message history) → `http://localhost:8000/api/v1/...`
2. **Socket.IO events** (send_message, join_room, typing) → `ws://localhost:8000/sockets`

Update `Chat.js` to use the new REST endpoints:

```javascript
// Old (demo):
const socket = io(process.env.REACT_APP_API_URL, { path: process.env.REACT_APP_SOCKET_PATH });

// New (real module):
const socket = io(process.env.REACT_APP_API_URL, {
  path: process.env.REACT_APP_SOCKET_PATH,
  auth: { token: localStorage.getItem('token') }  // Stage C: JWT in auth
});
```

And use `fetch` for REST calls instead of relying on Socket.IO for everything:
```javascript
// Get message history (Stage F: catch-up)
const history = await fetch(`/api/v1/conversations/${convId}/messages`).then(r => r.json());

// Register (REST, not Socket.IO)
await fetch('/api/v1/register', { method: 'POST', body: JSON.stringify(userData) });
```

---

# TROUBLESHOOTING

| Error | Cause | Fix |
|-------|-------|-----|
| `No module named 'sqlalchemy'` | Not installed | `pip install sqlalchemy psycopg2-binary` |
| `No module named 'passlib'` | Not installed | `pip install passlib[bcrypt]` |
| `No module named 'jose'` | Not installed | `pip install python-jose` |
| `Connection refused to /sockets` | Socket.IO path mismatch | Verify `socketio_path` in server matches `path` in client |
| `connect_error (403)` | Auth rejected | Stage C: Return `False` from connect handler means rejection |
| `Messages not appearing in room` | Wrong room name | Verify `room=f"conversation_{conv_id}"` matches on both emit and join |
| `Circular import` | Import order issue | Import inside functions, not at top level |
| `DB session closed` | `get_db()` exhausted | Ensure `db.close()` is in `finally` block |

---

*You now know exactly what to build in each file, why, and in what order. Start with `models.py` and work your way up!*

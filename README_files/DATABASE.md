# Database Architecture for FT Transcendence

This document defines the database architecture, schema inventory, and cross-module rules for the 5-person FT Transcendence modular monolith project.

## 1. Shared Database Infrastructure

Despite having 5 separate modules, the project uses **a single PostgreSQL database**, a **single SQLAlchemy Engine**, and a **single set of Alembic migrations**.

### Core Foundation
- **Location**: `backend/app/database.py` (Created by Person 1 on Day 0/1)
- **Shared Base**: Defines the declarative `Base = declarative_base()`, which every module's `models.py` must import and inherit from.
- **Engine & Session**: Configured centrally using the `.env` database URL.

```python
# backend/app/database.py
from sqlalchemy.ext.declarative import declarative_base

Base = declarative_base()
```

Each person defines their models in their respective module folder, importing the shared base:
```python
# backend/app/modules/posts/models.py
from app.database import Base
from sqlalchemy import Column, Integer, String, ForeignKey

class Post(Base):
    __tablename__ = "posts"
    id = Column(Integer, primary_key=True, index=True)
    author_id = Column(Integer, ForeignKey("users.id")) # Cross-module FK works!
```

---

## 2. Table Inventory & Ownership

Each module owns specific tables. Because they share one database, Foreign Keys (FKs) across modules work seamlessly (e.g., everything links to `User.id`).

| Module / Owner | Tables | Schema Definition & Key Fields |
|---|---|---|
| **Auth & Profiles (Person 1)** | `users`<br>`profiles` | **User**: `id`, `email`, `username`, `hashed_password`, `created_at`<br>**Profile**: `user_id(FK)`, `bio`, `expertise_fields`, `verified(bool)`, `avatar`, `created_at`<br>*(Note: `verified` is the master gate for interacting with the app)* |
| **AI Interview (Person 2)** | `interview_sessions`<br>`interview_questions`<br>`interview_answers` | **Session**: `id`, `user_id(FK)`, `field`, `status`, `started_at`<br>**Question**: `id`, `session_id(FK)`, `question_text`, `order`<br>**Answer**: `id`, `question_id(FK)`, `answer_text`, `submitted_at`<br>*(Passing the interview flips `Profile.verified` to true)* |
| **Posts & Feed (Person 3)** | `posts`<br>`comments` | **Post**: `id`, `author_id(FK)`, `title`, `body`, `expertise_tag`, `published(bool)`, `created_at`<br>**Comment**: `id`, `post_id(FK)`, `author_id(FK)`, `body`, `created_at` |
| **Friends (Person 4)** | `friendships` | **Friendship**: `id`, `requester_id(FK)`, `receiver_id(FK)`, `status(pending/accepted/declined)`, `created_at`, `updated_at`<br>*(Symmetric model; determines who can chat)* |
| **Chat & Notif (Person 5)** | `conversations`<br>`conversation_participants`<br>`messages`<br>`notifications` | **Conversation**: `id`, `created_at`<br>**Participants**: `conversation_id(FK)`, `user_id(FK)` (many-to-many join table)<br>**Message**: `id`, `conversation_id(FK)`, `sender_id(FK)`, `body`, `read_at`, `created_at`<br>**Notification**: `id`, `user_id(FK)`, `type(str)`, `payload(json)`, `read(bool)`, `created_at` |

---

## 3. The Golden Rule: Service Calls, Not Direct Database Writes

Even though tables live in the same database, **modules must never reach directly into another module's tables to modify data.** 

**The Rule:** Cross-module interaction happens strictly through service function calls.

🟢 **Correct (Service Call):** 
Person 3 (Posts) wants to trigger a notification when someone comments on a post.
Inside `backend/app/modules/posts/service.py`:
```python
from app.modules.chat.service import notify_user

# Posts module logic...
await notify_user(post.author_id, "post_comment", {"post_id": post.id, "commenter": user.username})
```

🔴 **Incorrect (Direct DB Write):**
Person 3 (Posts) directly adds a row to Person 5's Notification table.
Inside `backend/app/modules/posts/service.py`:
```python
# BAD! Do not import models from other modules to modify them.
from app.modules.chat.models import Notification

new_notification = Notification(user_id=post.author_id, type="post_comment", ...)
db.add(new_notification) 
```

**Why?** If Person 5 changes how notifications are stored in the database, only `chat/service.py` needs to change. Person 3's code remains completely unbroken.

---

## 4. The Cross-Module Integration Point: Notifications

The `notifications` table is the nervous system of the app. It is designed to be **generic** so that Posts, Friends, and Chat can all use it without requiring database schema changes every time a new feature is added.

- **`type` (string):** Defines the "kind" of notification.
- **`payload` (JSONB / JSON):** A flexible column that holds whatever specific data that notification type needs.

**Known Event Types & Example Payloads:**
- `new_message`: `{"conversation_id": 4, "sender_name": "Alice", "preview": "Hey!"}`
- `friend_request`: `{"requester_id": 12, "requester_username": "Bob"}`
- `friend_accepted`: `{"accepter_id": 12, "accepter_username": "Bob"}`
- `post_comment`: `{"post_id": 99, "post_title": "My FastAPI Guide", "commenter": "Charlie"}`
- `post_like`: `{"post_id": 99, "liker": "Dave"}`

Person 5 owns the `chat/service.py` functions that create these notifications and broadcast them to connected Socket.IO clients.

---

## 5. Migration Workflow and Coordination

With 5 people building out a single database in 15 days, database migrations (`alembic/versions/`) are the highest-risk area for merge conflicts.

### The Migration Rules
1. **Person 1 goes first:** Person 1 owns `User`. Because every other table in the project links to `User.id`, Person 1's migration **must** land in `main` first (Day 1).
2. **Rebase, don't duplicate:** If Person 2 and Person 3 both generate migrations based on revision `A`, and Person 2 merges first (creating revision `B`), Person 3's PR is now out of date. Person 3 must **regenerate** their migration so it runs *after* revision `B`. Do not merge two migrations that branch from the same parent.
3. **The Tiebreaker:** Person 1 acts as the database foundation owner. If conflicts arise on pulling migrations, Person 1 reviews and orchestrates the merge order.

### How to add your tables (Day 2/3)
1. Pull the latest `main` (ensuring Person 1's `database.py` and `User` migration are present).
2. Write your `models.py` inside your module.
3. Run `alembic revision --autogenerate -m "Add [module_name] tables"`.
4. Review the generated file in `alembic/versions/`, run `alembic upgrade head`, and open a PR.

---

## 6. Real-Time Interactions (Person 5 Specifics)

Person 5 (Chat & Notifications) also manages the real-time websocket layer. While the database stores the durable history of messages and notifications, `python-socketio` is mounted alongside FastAPI to handle live delivery.

- The application uses `socketio.AsyncServer` running in `asgi` mode, wrapped with `socketio.ASGIApp` and mounted into the FastAPI app.
- Sockets are for **live delivery only**. If a client disconnects and reconnects, they must fetch missed messages/notifications via standard REST endpoints querying these database tables (e.g., `GET /api/chat/conversations/{id}/messages`).
- The database is the source of truth, establishing whether a message or notification actually exists. Socket events should fire *after* the database commits.

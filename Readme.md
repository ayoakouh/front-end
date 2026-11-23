#this is some ressource of uv

this command to install uv locally

curl -LsSf https://astral.sh/uv/install.sh | sh


and if you want the docker image that has uv by default:
    https://github.com/astral-sh/uv/pkgs/container/uv


There's 2 files :

inst.sh file will install uv
unin.sh file will remove (uninstall) uv

these cmd are the one's that used to add libraries with uv for this project:
uv add sqlalchemy psycopg fastapi uvicorn[standard] python-dotenv

uv add slowapi cryptography itsdangerous
 
for frontend:
npm install tailwindcss @tailwindcss/vite react-router-dom -D @types/node pwdlib[argon2]


npx shadcn@latest init

npx shadcn@latest add button input label card


Done :
-  ** single PostgreSQL database**
- **Location**: `backend/app/database.py`
Still:  
-  **single SQLAlchemy Engine**, and a **single set of Alembic migrations**.
- **Shared Base**: Defines the declarative `Base = declarative_base()`, which every module's `models.py` must import and inherit from.
- **Engine & Session**: Configured centrally using the `.env` database URL.

# FT Transcendence — Architecture & Repo Structure

## 1. Architecture overview

A **modular monolith**, not microservices: one FastAPI process, one PostgreSQL database, one deploy target. Internally split into per-feature modules so five people can work in parallel without constant merge conflicts, but nothing is deployed or scaled separately.

```
Next.js frontend
      |
      | HTTP + WebSocket (same origin/port)
      v
+-----------------------------------------------+
|              FastAPI backend                   |
|              (modular monolith)                |
|                                                  |
|   +----------------+      +------------------+  |
|   |   REST API     |      |    Socket.IO     |  |
|   | per-module      |      |  real-time       |  |
|   | routers         |      |  events          |  |
|   +----------------+      +------------------+  |
|                                                  |
+-----------------------------------------------+
                     |
                     | reads/writes
                     v
              PostgreSQL (SQLAlchemy)
```

**Why not microservices:** five beginners, 15 days, one product. Separate services would mean separate deployments, network calls between services, and distributed auth — all overhead with zero payoff at this scale. The modular monolith gets the same benefit (clear per-person ownership, minimal file conflicts) without that cost.

**Golden rule:** modules never reach directly into another module's tables. Posts and Friends trigger notifications through a function call into the chat/notifications service (or the documented Socket.IO event contract) — never by writing straight into the `Notification` table from their own module.

---

## 2. Internal layering (every module follows this)

```
Router            <- receives HTTP request or Socket.IO event, validates
                      shape with a Pydantic schema, calls the service layer.
                      No business logic here.
   |
   v
Service           <- where the actual logic lives (e.g. "save message,
                      then broadcast to the room" is a service function,
                      not code stuffed inside the socket handler).
   |
   v
SQLAlchemy models <- table definitions for this module.
   |
   v
PostgreSQL        <- one shared database, so cross-module foreign keys
                      (e.g. Notification.user_id -> User.id) work directly.
```

The Chat & Notifications module has two entry points into the same service layer instead of one: normal REST endpoints and Socket.IO event handlers. Both call the same underlying service functions, so "save a message" has exactly one implementation whether it was triggered by a REST call or a live socket event.

---

## 3. Repo structure

Single repo (monorepo), two top-level app folders:

```
ft-transcendence/
├── backend/
│   ├── app/
│   │   ├── main.py                 # FastAPI app creation, mounts routers + Socket.IO ASGI app
│   │   ├── database.py             # SQLAlchemy engine, session, Base
│   │   ├── config.py                # env var loading (.env)
│   │   ├── socket_manager.py       # python-socketio AsyncServer instance, shared across modules
│   │   │
│   │   └── modules/
│   │       ├── auth/               # Person 1
│   │       │   ├── router.py
│   │       │   ├── models.py       # User, Profile
│   │       │   ├── schemas.py
│   │       │   └── service.py
│   │       │
│   │       ├── interview/          # Person 2
│   │       │   ├── router.py
│   │       │   ├── models.py       # InterviewSession, Question, Answer
│   │       │   ├── schemas.py
│   │       │   └── service.py
│   │       │
│   │       ├── posts/              # Person 3
│   │       │   ├── router.py
│   │       │   ├── models.py       # Post, Comment
│   │       │   ├── schemas.py
│   │       │   └── service.py
│   │       │
│   │       ├── friends/            # Person 4
│   │       │   ├── router.py
│   │       │   ├── models.py       # Friendship
│   │       │   ├── schemas.py
│   │       │   └── service.py
│   │       │
│   │       └── chat/               # Person 5 (you)
│   │           ├── router.py               # REST endpoints
│   │           ├── socket_handlers.py       # Socket.IO event handlers
│   │           ├── models.py                # Conversation, Message, Notification
│   │           ├── schemas.py
│   │           └── service.py               # shared logic used by both entry points
│   │
│   ├── alembic/
│   │   ├── versions/                # one migration file per schema change
│   │   └── env.py
│   ├── alembic.ini
│   ├── tests/                       # optional given the timeline — manual testing is fine
│   ├── requirements.txt
│   ├── .env.example
│   └── Dockerfile
│
├── frontend/
│   ├── app/                         # Next.js App Router pages
│   ├── components/
│   │   └── ui/                      # shared button, input, verified badge, online dot, etc.
│   ├── lib/
│   │   ├── api.ts                   # shared fetch wrapper (Person 1 owns v1, shared infra)
│   │   └── socket.ts                # socket.io-client connection setup
│   ├── middleware.ts                # reads auth cookie, gates protected routes
│   ├── package.json
│   ├── tailwind.config.ts
│   └── .env.local.example
│
├── SOCKET_EVENTS.md                 # Person 5 owns; the event contract every module
│                                     # integrates against — treat changes as breaking
├── docker-compose.yml                # backend + Postgres (+ frontend if containerized)
├── .env.example                     # shared root-level values (DB URL, JWT secret, etc.)
└── README.md
```

### Key structural decisions

- **`app/modules/{name}/`** — one folder per person/feature. This is what keeps five people from editing the same files. Nobody edits inside another module's folder without a PR review from its owner.
- **`socket_manager.py` lives at the app root, not inside `chat/`** — the `AsyncServer` instance needs to be importable by `main.py` (to mount it) and by `chat/socket_handlers.py` (to register events), so it's shared infrastructure, not module-owned.
- **One `alembic/versions/` folder, shared** — every module's migrations land here in sequence. Whoever's migration lands second rebases on top of the first rather than both editing the same revision file. Person 1 is the natural reviewer/tiebreaker as the foundation owner.
- **`SOCKET_EVENTS.md` at repo root, not inside `chat/`** — it needs to be visible to the whole team, not buried in one module's folder. It's an API contract: changing an event shape after another module has integrated with it is a breaking change, flag it in standup.
- **`frontend/lib/api.ts`** — the shared fetch wrapper every page imports for authenticated requests. Person 1 ships the first version; after that it's shared infrastructure anyone can extend, not a personal file.
- **`components/ui/`** — extract shared design-system pieces (buttons, inputs, the verified badge, the online-status dot) here in Week 1, so later pages aren't each reinventing the same styling by hand.

---

## 4. Chat & Notifications module — schema summary

```
Conversation
  id, created_at

conversation_participants   (join table, many-to-many)
  conversation_id, user_id

Message
  id, conversation_id, sender_id, body, created_at

Notification
  id, user_id, type, payload (JSON), read (bool), created_at
```

`type` + `payload` is a **generic** model on purpose — new notification kinds (comment, like, friend request, message) don't require new tables, just a new `type` value and whatever JSON shape makes sense for that type.
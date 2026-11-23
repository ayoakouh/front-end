@everyone  pls fallow this  Repo structure from the start to make mergin easy ; 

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
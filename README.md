*This project has been created as part of the 42 curriculum by abrami, anel-men, ayoakouh, Theo.*

# FD Transcendence

## Description

**FD Transcendence** is a knowledge-sharing social network built as the final
Common Core project of the 42 curriculum. The goal is a smaller, calmer alternative
to engagement-driven social platforms: users create an account, publish posts,
discuss them through comments and likes, and exchange direct messages in real time.

The application is a web app with a React frontend, a FastAPI backend and a
PostgreSQL database. It is designed to run on a single host behind an nginx TLS
reverse proxy.

Key features:

- Email/password registration and login, with bcrypt password hashing.
- Google OAuth 2.0 login using PKCE and a CSRF `state` check.
- Short-lived JWT access tokens plus an HttpOnly refresh cookie with server-side
  revocation.
- Password reset by a 6-digit code sent over email.
- Public profiles, avatar upload, username change, password change and account
  deletion.
- Posts with create, read, edit and delete; likes; comments; a public feed.
- Direct chat backend with conversations, message history, unread counts and
  Socket.IO events for messages, typing and read receipts.
- Persistent notifications for new chat messages.
- Docker Compose for PostgreSQL and nginx, with a self-signed TLS certificate.
- Alembic migrations for the full schema.

> Current status: the authentication, posts and chat **backend** are implemented.
> The chat/realtime feature does not yet have a frontend client, and a few modules
> are still in progress. See [Modules](#modules) for the honest point calculation
> and [Known limitations](#known-limitations).

## Instructions

### Prerequisites

- Docker and Docker Compose
- Python 3.13 or newer
- Node.js 20 or newer and npm
- A Google OAuth client (only needed for Google login)
- An SMTP account with an app password (only needed for password-reset emails)

### 1. Environment variables

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` and set:

| Variable | Purpose |
|---|---|
| `DB` | PostgreSQL URL, e.g. `postgresql+psycopg://TEST:TSET@localhost:5432/testdb` |
| `SESSION_SECRET` | Random secret used to sign JWTs |
| `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASSWORD` | SMTP server and credentials for reset codes |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth client credentials |
| `GOOGLE_REDIRECT_URI` | Must exactly match the redirect URI registered with Google |
| `FRONTEND_URL` | Where the browser lands after Google login |
| `COOKIE_SECURE` | `true` behind HTTPS, `false` for plain HTTP development |

Generate a session secret with:

```bash
python3 -c "import secrets; print(secrets.token_urlsafe(64))"
```

Do not commit `backend/.env`. The committed `.env.example` must contain placeholders,
not real credentials.

### 2. Start PostgreSQL (and nginx)

```bash
make db
```

This creates `/home/$USER/data/postgres`, starts the Compose services and waits a
couple of seconds. The Compose file currently starts **PostgreSQL and nginx only**;
the backend and frontend run on the host.

### 3. Backend

```bash
python3 -m venv backend/venv
source backend/venv/bin/activate

pip install fastapi uvicorn sqlalchemy "psycopg[binary]" python-socketio slowapi \
            bcrypt PyJWT httpx python-dotenv email-validator alembic

cd backend/app
alembic upgrade head
uvicorn main:app --reload --port 8000
```

- API: `http://localhost:8000`
- Swagger UI: `http://localhost:8000/docs`
- Socket.IO endpoint: `http://localhost:8000/sockets/`

Migrations must be applied once per fresh database. `make back` does both the
migration and the server start; `make all` does not run migrations.

### 4. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/auth`, `/posts`, `/uploads` and
`/sockets` to port 8000.

### 5. HTTPS through nginx

`make db` also starts nginx, which listens on `https://localhost` (self-signed
certificate), proxies `/` to the Vite dev server and proxies the API paths and
Socket.IO to uvicorn. The browser will warn about the self-signed certificate; accept
it for local testing. Use `COOKIE_SECURE=false` when browsing the plain HTTP Vite
origin and `true` when using HTTPS.

### Development shortcuts

| Command | Effect |
|---|---|
| `make db` | Start PostgreSQL and nginx in Docker |
| `make back` | Run migrations, then uvicorn on port 8000 |
| `make front` | Run the Vite dev server |
| `make all` | Start PostgreSQL, then backend and frontend (no migration step) |
| `make down` | Stop the containers |
| `make clean` | Stop containers and remove volumes/images |
| `make fclean` | Also delete `/home/$USER/data` (destroys the database) |

## Resources

Documentation and references used by the project:

- [42 ft_transcendence subject](en.subject.pdf) (version 21.2, included in this repository)
- [React documentation](https://react.dev/)
- [Vite documentation](https://vite.dev/)
- [Tailwind CSS documentation](https://tailwindcss.com/docs)
- [React Router documentation](https://reactrouter.com/)
- [FastAPI documentation](https://fastapi.tiangolo.com/)
- [Pydantic documentation](https://docs.pydantic.dev/)
- [SQLAlchemy 2.0 documentation](https://docs.sqlalchemy.org/en/20/)
- [Alembic documentation](https://alembic.sqlalchemy.org/)
- [PostgreSQL documentation](https://www.postgresql.org/docs/)
- [python-socketio documentation](https://python-socketio.readthedocs.io/)
- [Socket.IO documentation](https://socket.io/docs/v4/)
- [bcrypt documentation](https://pypi.org/project/bcrypt/)
- [PyJWT documentation](https://pyjwt.readthedocs.io/)
- [Google OAuth 2.0 and OpenID Connect](https://developers.google.com/identity/protocols/oauth2)
- [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)

### AI usage

AI assistants were used to:

- draft this README and the Privacy Policy / Terms of Service pages;
- write the detailed internal project explanation in `con/PROJECT_EXPLAINED.md`;
- review parts of the code and point out bugs, inconsistencies and security risks.

The team reviewed the output and remains responsible for every part of the
implementation. No AI-generated content was merged without being read and tested by
a team member.

## Team Information

| 42 login | Name | Role(s) | Responsibilities |
|---|---|---|---|
| `abrami` | Abdelali Rami | Product Owner, Technical Lead, Developer | Product scope, authentication and session design, Google OAuth, posts API, database migrations, Docker/nginx setup, frontend auth store and settings integration, code review. |
| `anel-men` | Anas El Mendili | Project Manager / Scrum Master, Developer | Work coordination, merge and branch management, frontend post/feed pages, routing and UI integration. |
| `ayoakouh` | Ayoub Akouhar | Developer | Chat module: models, services, REST endpoints and Socket.IO handlers; notifications; friends module work on its branch. |
| `Theo` | Abdelhadi Akroud | Developer | Backend structure and session work, interview module (models, schemas, service, router) on the `Theo` branch. |

The roles above reflect the responsibilities the team agreed on for the project.
Individual code areas are listed in [Individual Contributions](#individual-contributions).

## Project Management

- **Work organisation:** one Git branch per member (`abrami`, `anel-men`, `ayoakouh`,
  `Theo`) plus `main` and `Test`. Features were developed on the member branch and
  merged into `main` when they worked.
- **Task tracking:** Git branches, commit history and merge messages are the recorded
  source of truth. The team coordinated day-to-day work in a private chat outside the
  repository.
- **Meetings:** regular short syncs to review progress, blockers and the next merge.
  Meeting notes were not stored in the repository.
- **Code review:** critical changes (authentication, database schema, proxy
  configuration) were reviewed by another member before being merged into `main`.
- **Communication:** a private team chat for quick coordination; Git merge commits for
  decisions that affect the codebase.

## Technical Stack

### Frontend

- **React 19** with **TypeScript** — component-based UI and typed API payloads.
- **Vite 8** — fast development server, HMR and production bundling.
- **React Router 7** — client-side routes for the landing page, login, registration,
  profile, settings, password reset and the legal pages.
- **Tailwind CSS 4** — the styling solution; utility classes live next to the markup,
  with a dark palette and responsive breakpoints.

### Backend

- **FastAPI** — HTTP routing, dependency injection, automatic OpenAPI docs and
  Pydantic validation.
- **Pydantic** — request/response schemas and backend-side validation.
- **SQLAlchemy 2** — typed ORM models, relationships and queries.
- **Alembic** — versioned schema migrations.
- **python-socketio** — realtime chat events, rooms and personal notification
  channels, mounted in the same ASGI app as FastAPI.
- **slowapi** — per-IP rate limiting on authentication endpoints.
- **bcrypt**, **PyJWT**, **httpx** — password hashing, signed sessions and the Google
  OAuth HTTP calls.

### Database

- **PostgreSQL**, run in Docker with a bind-mounted data directory.
- Chosen for strong relational integrity: unique usernames/emails, unique likes,
  foreign keys with cascading deletes, and clear relations between users, posts,
  comments, conversations and messages.

### Infrastructure

- **Docker Compose** for PostgreSQL and nginx.
- **nginx** for TLS termination, routing, WebSocket upgrade, request-size limits and
  rate limiting.
- **OpenSSL** generates a self-signed certificate at container start.

### Why these choices

React and FastAPI are productive, well documented and explicitly accepted as
frameworks by the subject. PostgreSQL matches the relational shape of the data and
gives the project real constraints instead of application-only checks. SQLAlchemy and
Alembic make the schema reproducible and satisfy the ORM module. JWT plus an HttpOnly
refresh cookie keeps the long-lived credential out of JavaScript while still allowing
server-side revocation through a token version. Socket.IO provides rooms and
reconnection without writing a WebSocket protocol from scratch.

## Database Schema

```
USERS ──< POSTS ──< COMMENTS
  │         └──< POST_LIKES
  ├──< Reset_Pass              (one row per user)
  ├──< conversation_participants >── conversations
  ├──< messages                (sender)
  └──< notifications
```

| Table | Key fields | Relations |
|---|---|---|
| `USERS` | `id`, `username` (unique), `email` (unique), `password` (bcrypt), `token` (session version), `google_id` (unique, nullable), `avatar_url`, timestamps | Parent of posts, comments, likes, messages, notifications, reset rows. |
| `Reset_Pass` | `id`, `user_id` (unique), `hashed` (bcrypt of code), `expires_at`, `attempts` | One-to-one with `USERS`, `ON DELETE CASCADE`. |
| `POSTS` | `id`, `content` (≤5000), `author_id`, `created_at`, `edited_at` | Belongs to `USERS`; has many comments and likes. |
| `POST_LIKES` | `id`, `post_id`, `user_id`, `created_at` | `UNIQUE(post_id, user_id)`; cascades from post and user. |
| `COMMENTS` | `id`, `post_id`, `author_id`, `content` (≤2000), `created_at` | Belongs to a post and an author. |
| `conversations` | `id`, `created_at`, `updated_at` | Has many participants and messages. |
| `conversation_participants` | `id`, `conversation_id`, `user_id` | `UNIQUE(conversation_id, user_id)`; many-to-many between users and conversations. |
| `messages` | `id`, `conversation_id`, `sender_id`, `content`, `is_read`, `created_at` | Belongs to a conversation and a sender; cascades on delete. |
| `notifications` | `id`, `user_id`, `content`, `is_read`, `created_at` | Belongs to a user; cascades on delete. |

The full migration is in `backend/app/migration/versions/7888ed31aac7_init.py`.

## Features List

| Feature | Owner | Description |
|---|---|---|
| Email/password registration | `abrami` | Creates a user with a unique username/email and a bcrypt-hashed password. Frontend and backend validation. |
| Login and session restore | `abrami` | Verifies the password, returns a 10-minute access token and sets a 12-hour HttpOnly refresh cookie. The SPA restores the session on reload. |
| Google OAuth login | `abrami` | OAuth 2.0 authorization-code flow with PKCE and state validation; creates an account on first login. |
| Logout and revocation | `abrami` | Increments the user's token version, invalidating every access/refresh token for that account, and clears the cookie. |
| Password reset | `abrami` | Sends a 6-digit code by email, stores only its bcrypt hash, expires it after 10 minutes, caps attempts and resets the password. |
| Profile and settings | `abrami` | `/auth/me`, username change, password change, account deletion and avatar upload (PNG/JPEG, magic-byte and size checks). |
| Posts CRUD and feed | `abrami` / `anel-men` | Create, list, edit and delete posts with ownership checks; global and per-user feeds with pagination. The React feed/composer lives in `components/posts/`. |
| Likes | `abrami` | Toggle a like with a unique constraint preventing duplicates; returns the new state and count. |
| Comments | `abrami` | List, create and delete comments with ownership checks. |
| Chat backend | `ayoakouh` | 1-to-1 conversations, participants, message history, unread counts, read state and REST endpoints under `/chat`. |
| Realtime chat events | `ayoakouh` | Socket.IO events for connect/disconnect, joining conversations, sending messages, typing indicators and read receipts. |
| Notifications | `ayoakouh` | Persisted notifications for new chat messages, plus a `notification:new` event to the recipient's room. |
| TLS and reverse proxy | `abrami` | nginx serves HTTPS with a self-signed certificate and proxies the SPA, API and WebSocket endpoint. |
| Legal pages | `abrami` | Privacy Policy and Terms of Service, linked from every page footer. |

## Modules

Point values: Major = 2 points, Minor = 1 point. The project needs **14 points**.
Only modules that can be demonstrated end-to-end are claimed during evaluation.

| Module | Type | Points | Status | Implementation | Owner |
|---|---|---|---|---|---|
| Use a framework for both frontend and backend | Web Major | 2 | **Implemented** | React 19 + FastAPI | `abrami`, `anel-men` |
| Use an ORM for the database | Web Minor | 1 | **Implemented** | SQLAlchemy 2 models + Alembic migrations | `abrami` |
| Remote authentication with OAuth 2.0 | User Management Minor | 1 | **Implemented** | Google OAuth with PKCE, state cookie and verified email | `abrami` |
| Real-time features using WebSockets | Web Major | 2 | **Backend implemented, client pending** | Socket.IO server with rooms and broadcast events | `ayoakouh` |
| Users interact: basic chat, profiles, friends | Web Major | 2 | **Partial** | Chat backend and profile pages exist; the friends system and chat UI are not merged | `ayoakouh`, `abrami` |
| Standard user management and authentication | User Management Major | 2 | **Partial** | Profile update, avatar and profile page exist; friends list and online status are missing | `abrami` |
| Notification system for create/update/delete | Web Minor | 1 | **Partial** | Notifications cover chat messages only; no UI yet | `ayoakouh` |
| File upload and management | Web Minor | 1 | **Partial** | Avatar upload with type/size checks; no documents, preview, progress or delete UI | `abrami` |
| Advanced chat | Gaming and UX Minor | 1 | **Partial** | Backend typing/read/history exists; blocking, invites and profile-from-chat are missing | `ayoakouh` |
| Custom design system (10 reusable components) | Web Minor | 1 | **Planned** | Tailwind styling is inline; reusable components are not extracted yet | `anel-men` |
| Advanced search | Web Minor | 1 | **Planned** | Search inputs are presentational | — |
| PWA, SSR, i18n, RTL | Web / Accessibility Minors | 1 each | **Planned** | Not implemented | — |

**Current point calculation:** 4 points are fully implemented and claimable
(framework 2 + ORM 1 + OAuth 1). The remaining modules are in progress and score 0
until they are complete and demonstrable. The team's target is 14 points.

The shortest path to 14 with the existing code is: finish the chat client (real-time,
2), add friends and online status (users interact 2 + standard user management 2),
complete the notification system (1), generalise file uploads (1), extract the custom
design system (1) and finish advanced chat (1). Each of these must be finished and
demonstrable before it is claimed.

## Individual Contributions

### `abrami` — Abdelali Rami

- Authentication module: `router.py`, `modules/auth/*`, JWT access/refresh tokens,
  bcrypt hashing, session revocation, password reset and email delivery.
- Google OAuth 2.0 with PKCE, state validation and account creation.
- Posts API: CRUD, likes, comments, ownership checks and feed pagination.
- Database models for users, posts, comments, likes and reset codes; Alembic setup
  and the initial migration.
- Avatar upload validation and file cleanup.
- Docker Compose, nginx configuration, TLS entrypoint and Makefile.
- Frontend auth store (`utils/api.ts`), profile/settings integration and the
  README/legal documentation.

### `anel-men` — Anas El Mendili

- Frontend post and feed work: post pages, post components, create-post flow,
  routing and UI integration.
- Interview-related pages on the `anel-men` branch.
- Branch coordination and merges into `main`.
- Contributed to the frontend structure used by the profile and settings pages.

### `ayoakouh` — Ayoub Akouhar

- Chat module: conversation/message/notification models, services and REST routes.
- Socket.IO handlers for connect/disconnect, conversation rooms, message send,
  typing indicators and read receipts.
- Friends module work on the `ayoakouh` branch.
- Backend structure and early application wiring.

### `Theo` — Abdelhadi Akroud

- Interview module on the `Theo` branch: models, schemas, service and router.
- Backend session/directory work and early backend structure.
- Early project setup and TODO planning.

Some work exists on member branches and is not part of the current `main`
integration. The commit history and branch names show the original ownership.

## Known Limitations

- The chat and notification backends do not have a frontend client yet, and
  `/chat` is not included in the Vite or nginx proxy rules.
- Friends, online status, user search, the AI interview and the "verified" badge are
  not implemented; the profile badge and some profile text are presentational.
- Only 4 module points are currently claimable; the project needs 14.
- `docker compose up` starts PostgreSQL and nginx only. The backend and frontend run
  on the host, so the current setup is not yet a single-command containerised
  deployment of the whole application.
- The nginx certificate is self-signed, so browsers show a warning.
- No automated test suite or CI is included.
- Backend dependencies are not pinned in a `requirements.txt`/`pyproject.toml`.
- The profile contains some hard-coded presentation values (field, join date,
  connections/followers counts) that are not read from the database.

## License

No license file is included. This is a student project created for the 42
curriculum; the code and documentation belong to the project contributors.

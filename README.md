*This project has been created as part of the 42 curriculum by abrami, ayoakouh, anel-men, melkess.*

# FT Transcendence

## Description

**FT Transcendence** is an expertise-driven social publishing platform. Credibility is earned, not
claimed: before a user can publish anything, they pass an AI-powered knowledge interview in a field
they declare. Readers can then trust that authors know their subject. Reading, searching, adding
friends and chatting are open to every signed-in user.

The social network replaces the classic Pong game entirely, so no game modules are implemented.

### Key features

- **AI knowledge interview** — three generated questions in the user's declared field, evaluated by
  an LLM; passing unlocks publishing and grants a verified badge. Failures show a dedicated page
  with the reason and enforce a retake cooldown.
- **Profiles** — avatar (default when none is uploaded), bio, expertise, editable information,
  verified badge, two-factor authentication.
- **Posts and feed** — long-form posts with inline formatting, likes, nested comments and comment
  likes, editing and deletion, and a personalised feed.
- **Advanced search** — one endpoint over posts and users with type, expertise, date-range and
  has-comments filters, three sort orders and pagination, backed by PostgreSQL full-text and
  trigram indexes.
- **Friends** — send, accept, decline and remove friend requests, friends list, and live online
  status of friends.
- **Real-time chat** — direct conversations over WebSockets with connect/disconnect handling,
  message history and unread counts.
- **Notifications** — created for friend invites, messages and social activity, with read/unread
  state and a mark-all-read action.
- **Authentication** — email and password, Google OAuth 2.0, HTTP-only refresh cookie with short
  lived JWT access tokens, TOTP 2FA, email-verified password reset and account deletion.
- **Languages and RTL** — English, French and Arabic with an in-app switcher and full right-to-left
  layout mirroring.

## Instructions

### Prerequisites

| Tool | Version used |
|---|---|
| Docker Engine | 24 or newer |
| Docker Compose | v2 (`docker compose`) |
| make | any GNU make |
| Free TCP ports | 8443 (HTTPS entry point), 5432, 8000, 5173 |

Nothing else is installed on the host: PostgreSQL, Python 3.13 and Node 22 all run in containers.
nginx generates a local certificate with mkcert on first start, so no certificate files are needed.

### Configuration

```bash
cp .env.example .env
```

Fill in `.env` — it is read by every service:

| Variable | Purpose |
|---|---|
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Database credentials |
| `DB` | SQLAlchemy URL, built from the three values above |
| `SESSION_SECRET` | Signing key for access and refresh tokens |
| `TOTP_ENCRYPTION_KEY` | Fernet key that encrypts 2FA secrets (see `docs/2FA_README.md`) |
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | Cloudflare Workers AI credentials for the interview |
| `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASSWORD` | SMTP account used for verification codes |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` | Google OAuth 2.0 client |
| `FRONTEND_URL`, `CORS_ORIGINS` | Public origin (`https://localhost:8443`) |
| `COOKIE_SECURE` | `true` under HTTPS |

Generate the two keys with:

```bash
python3 -c "import secrets; print(secrets.token_urlsafe(64))"                      # SESSION_SECRET
python3 -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"  # TOTP key
```

### Run

```bash
make          # same as make db — builds and starts postgresql, backend, frontend, nginx
```

Then open **https://localhost:8443**. The browser warns about the self-signed certificate; to remove
the warning once, trust the generated root CA as described in `docs/HTTPS_README.md`.

Alembic migrations run automatically when the backend container starts, so the schema is created on
first boot. Optional sample data: `docker compose -f docker_compose.yml exec backend python scripts/seed_all.py`.

| Command | Effect |
|---|---|
| `make` / `make db` | Build and start all four services |
| `make restart` | Restart the containers |
| `make down` | Stop the containers |
| `make clean` | Stop the containers and remove their images |
| `make fclean` | Same as `clean` |
| `make cleans` | Prune all unused Docker data, including the database volume |
| `make re` | `fclean` then `db` |

### Manual (without Docker)

```bash
pip install -r requirements.txt
cd backend/app && alembic upgrade head && uvicorn main:app --reload --port 8000
cd frontend && npm install && npm run dev     # Vite on :5173, proxies the API
```

## Resources

### References

- 42 subject: *ft_transcendence* — the module list and evaluation grid.
- React 19 — <https://react.dev>
- TypeScript — <https://www.typescriptlang.org/docs/>
- Tailwind CSS 4 — <https://tailwindcss.com/docs>
- FastAPI — <https://fastapi.tiangolo.com>
- SQLAlchemy 2 (ORM) — <https://docs.sqlalchemy.org/en/20/>
- Alembic (migrations) — <https://alembic.sqlalchemy.org>
- PostgreSQL: full-text search — <https://www.postgresql.org/docs/current/textsearch.html>
- Socket.IO — <https://socket.io/docs/v4/>
- Python Socket.IO server — <https://python-socketio.readthedocs.io>
- JWT — <https://datatracker.ietf.org/doc/html/rfc7519>
- TOTP / RFC 6238 — <https://datatracker.ietf.org/doc/html/rfc6238>
- Google OAuth 2.0 — <https://developers.google.com/identity/protocols/oauth2>
- Cloudflare Workers AI — <https://developers.cloudflare.com/workers-ai/>
- OWASP Authentication Cheat Sheet — <https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html>

Repository documents: `docs/PUBLIC_API_README.md` (HTTP API), `docs/2FA_README.md` (TOTP flow),
`docs/HTTPS_README.md` (local certificates), `PROJECT_ANALYSIS.md` (codebase audit).

## Team Information

All four members are developers; coordination roles are listed in addition to that.

| Login | Role(s) | Responsibilities |
|---|---|---|
| **abrami** | Product Owner, Tech Lead, Developer | Project scope and module selection, repository and PR integration, infrastructure (Docker Compose, nginx TLS, `.env`), authentication, profiles, posts and feed backend; authentication and profiles, i18n and RTL on the frontend. |
| **ayoakouh** | Developer | Friends system (send, accept, decline, remove) on backend and frontend; AI interview backend (question generation, evaluation, failure state and cooldown). |
| **anel-men** | Developer | Chat and notifications on backend and frontend; posts/feed and AI interview frontend; task list maintenance. |
| **melkess** | Project Manager, Developer | Task breakdown and code review documents, advanced search, 2FA (TOTP) and online status on backend and frontend, AI interview failure page, migrations. |

## Project Management

**Organization.** Work was split by feature area, one owner per area (see the tables below). The
project advanced in phases: authentication and profiles, then posts/feed and friends, then search
and 2FA, then chat, notifications and the AI interview, with a final review and hardening phase. Each
feature was developed on its own branch (`abrami`, `ayoakouh`, `anel-men`, `feat/search-pagination`,
`feat/upgrade_Post_Page`, …), reviewed, and merged into `main` through a pull request.

**Tools.** Git and GitHub (branches, pull requests and merge reviews), Markdown task and issue files
in the repository (`TO_DO_LIST.md`, `docs/issues-by-owner.md`, `docs/to-do-from-review.md`), Docker
Compose for reproducible local environments.

**Communication.** A Discord server for daily coordination and stand-up style updates, GitHub pull
request threads for code discussion, and short meetings at the start and end of each phase to agree
on scope and unblock each other.

## Technical Stack

| Layer | Technology | Why |
|---|---|---|
| Frontend | React 19 + TypeScript, Vite, Tailwind CSS 4, React Router 7 | Component model suits a feed, chat and settings UI; TypeScript catches integration mistakes early across a shared API; Vite gives fast HMR while four people edit the same app. |
| Backend | FastAPI (Python 3.13), modular monolith | Async-ready, typed request/response models with Pydantic, automatic OpenAPI docs for the team to work against, and one deployable unit for a small team. |
| Database | PostgreSQL (official `postgres:bookworm` image) | Relational data with real integrity constraints (foreign keys with `ON DELETE CASCADE`, unique pairs, check constraints), plus built-in full-text search and `pg_trgm` for the search module — no extra search service needed. |
| ORM / migrations | SQLAlchemy 2 + Alembic | Typed models close to the SQL, explicit relationships, and versioned schema changes that four people can apply without hand-editing the database. |
| Real-time | Socket.IO (Python server + JS client) | Rooms, reconnection and fallbacks out of the box; upgrades cleanly through the nginx proxy. |
| Auth | JWT access tokens + HttpOnly refresh cookie, Google OAuth 2.0, TOTP (RFC 6238) | Short-lived access tokens keep the blast radius small, the refresh cookie keeps it out of JavaScript, and TOTP needs no SMS provider. |
| AI | Cloudflare Workers AI (Llama 3.1 8B) | Server-side only, no self-hosted GPU, and JSON-schema responses make the pass/fail verdict parseable. |
| i18n | Custom React context + dictionary (`frontend/src/i18n.tsx`) | Three complete dictionaries and a `dir` switch for Arabic; no extra dependency. |
| Infra | Docker Compose, nginx (TLS termination, reverse proxy), make | One command to run everything, one origin for HTTPS and WebSocket, matching what the evaluator runs. |

## Database Schema

One PostgreSQL database, 15 tables, touched only through SQLAlchemy models and Alembic migrations.
Every user-owned row cascades on user deletion.

```
USERS ─┬─ POSTS ──── COMMENTS ──┐
       │              └─ COMMENT_LIKES
       ├─ POST_LIKES (unique post+user)
       ├─ friendships (requester, receiver, status)
       ├─ conversations ── conversation_participants ── messages
       ├─ notifications
       ├─ interview_sessions ── interview_questions ── interview_answers
       ├─ Reset_Pass (one row per user)
       └─ Account_Deletion_Codes (one row per user)
```

| Table | Key fields |
|---|---|
| `USERS` | `id`, `username` (unique, 20), `email` (unique), `password` (bcrypt hash), `google_id` (unique, nullable), `avatar_url`, `bio` (300), `expertise` (40), `totp_secret`, `totp_enabled`, `totp_failed_attempts`, `totp_locked_until`, `interview_status` (`passed`/`failed`/`pending`/`unverified`), `interview_fail_count`, `interview_retry_after`, `interview_last_score`, `interview_last_feedback` (JSON), `token` (session version), `created_at`, `edited_at` |
| `POSTS` | `id`, `author_id` → `USERS`, `content` (5000), `created_at`, `edited_at`; GIN indexes for full-text and trigram search |
| `POST_LIKES` | `post_id` → `POSTS`, `user_id` → `USERS`, unique (`post_id`, `user_id`) |
| `COMMENTS` | `post_id` → `POSTS`, `author_id` → `USERS`, `parent_id` → `COMMENTS` (nested replies), `content` (2000), `edited_at` |
| `COMMENT_LIKES` | `comment_id`, `user_id`, unique pair |
| `friendships` | `requester_id`, `receiver_id` → `USERS`, `status` (`pending`/`accepted`/`declined`), unique unordered pair |
| `conversations` | `id`, `created_at`, `updated_at` |
| `conversation_participants` | `conversation_id`, `user_id`, unique pair |
| `messages` | `conversation_id`, `sender_id`, `content`, `is_read`, `created_at` |
| `notifications` | `user_id`, `content`, `is_read`, `created_at` |
| `interview_sessions` | `user_id`, `field`, `status` (`in_progress`/`passed`/`failed`), `started_at`, `finished_at` |
| `interview_questions` | `session_id`, `question_text`, `order` |
| `interview_answers` | `question_id` (unique), `answer_text`, `submitted_at` |
| `Reset_Pass`, `Account_Deletion_Codes` | `user_id` (unique), `hashed` one-time code, `expires_at`, `attempts` |

## Features List

| Feature | Who | Description |
|---|---|---|
| Registration, login, logout | abrami | Email + password with bcrypt, non-enumerating errors, token versioning that revokes sessions on logout and password change. |
| Google OAuth 2.0 | abrami | Server-side authorization-code flow with state and PKCE cookies; verified Google emails only. |
| Password reset | abrami | Emailed one-time code, stored hashed with expiry and attempt limits. |
| Two-factor authentication | melkess | TOTP enrolment with QR code, second step at login, encrypted secret, 5-attempt lockout. |
| Profile page and editing | abrami | Avatar upload (re-encoded with Pillow), bio, expertise, default avatar, verified badge. |
| Account deletion | melkess | Email code + 2FA confirmation, cascade delete of all owned rows and the avatar file. |
| Posts, feed, editing | abrami | Create/edit/delete posts, feed with pagination. |
| Likes and nested comments | abrami / anel-men | Post and comment likes (unique per user), threaded replies, comment editing and deletion. |
| AI knowledge interview | ayoakouh (backend), anel-men (frontend) | Field selection, generated questions, answer submission, AI evaluation, pass/fail with feedback. |
| Interview failure handling | ayoakouh / melkess | Failure page, cooldown with retry time, read-only account until a later pass. |
| Friends | ayoakouh | Send, accept, decline, remove; friends list; online status of friends. |
| Real-time chat | anel-men | Direct conversations over Socket.IO, message history, unread counts per conversation, graceful disconnect. |
| Notifications | anel-men | Created for friend and social events, read/unread, mark-all-read, live delivery. |
| Advanced search | melkess | One search endpoint over posts and users with filters, three sort orders and pagination, plus suggestions. |
| Online presence | melkess | Connected users tracked through Socket.IO and shown as online to their friends. |
| i18n and RTL | abrami | English/French/Arabic dictionaries, switcher persisted in local storage, `dir` switch for Arabic. |
| HTTPS and deployment | abrami | Docker Compose stack, nginx TLS termination, WebSocket proxying, generated local certificates. |

## Modules

4 Major × 2 points + 10 Minor × 1 point = **18 points** (14 required, 4 points of margin).

### Major modules

| Module | Pts | Why chosen | How it is implemented | Who |
|---|---|---|---|---|
| Real-time features with WebSockets | 2 | The product needs chat, live notifications and presence; this is the load-bearing module. | Socket.IO attached to the FastAPI app at `/sockets`, JWT-authenticated handshake, per-user rooms, events for messages, notifications and presence, graceful connect/disconnect. | anel-men, melkess (presence) |
| Allow users to interact with other users | 2 | A social network is defined by interaction, not by storage. | Chat conversations, profile pages, friends system (add/remove/list), likes and nested comments. | anel-men, ayoakouh, abrami |
| Standard user management and authentication | 2 | Every other module depends on identity and a safe session. | Editable profile with avatar and default, bcrypt passwords, JWT + refresh cookie, token revocation, friends with online status. | abrami, melkess |
| Complete LLM system interface | 2 | The knowledge gate is the concept of the project. | Backend-only Cloudflare Workers AI calls: question generation (3 distinct questions), evaluation with a strict JSON schema and prompt-injection-resistant system message, timeout and invalid-response handling, rate limits and retake cooldown. | ayoakouh |

### Minor modules

| Module | Pts | Why chosen | How it is implemented | Who |
|---|---|---|---|---|
| Frontend framework | 1 | Required foundation; React with TypeScript keeps a shared UI legible for four people. | React 19 + TypeScript SPA built with Vite, routes with React Router 7. | all |
| Backend framework | 1 | FastAPI gives typed endpoints and auto-generated OpenAPI docs the frontend develops against. | FastAPI modular monolith: `auth`, `posts`, `friends`, `chat`, `search`, `interview`, Pydantic schemas, rate limiting with slowapi. | all |
| ORM for the database | 1 | Four people editing one schema need migrations and typed models, not hand-written SQL. | SQLAlchemy 2 mapped models, relationships and cascades, Alembic migrations. | all, migrations by melkess |
| Complete notification system | 1 | Social activity (friend invites, messages, likes, comments) is otherwise invisible. | `notifications` table, endpoints under `/chat/notifications`, created by friends/chat/posts services, pushed live over Socket.IO, read state. | anel-men |
| Advanced search | 1 | A publishing platform is useless without finding content. | `GET /search` with `type` (all/posts/users), `sort` (relevance/recent/popular), `date_range`, `expertise`, `has_comments` and `page`/`limit`; PostgreSQL full-text plus `pg_trgm` indexes and relevance ordering; `/search/suggest` for the search bar. | melkess |
| Remote authentication with OAuth 2.0 | 1 | Lets users sign in without another password, and is standard for a real product. | Google authorization-code flow, state + PKCE stored in HttpOnly cookies, verified-email check, account linking by `google_id`. | abrami |
| Complete 2FA system | 1 | Accounts protect authored content; TOTP is the cheapest strong second factor. | `pyotp` TOTP, encrypted secret, QR enrolment, second login step with a temporary token, lockout after 5 failures, disable flow. | melkess |
| Support for multiple languages | 1 | The subject requires it and the audience is international. | Dictionary-based i18n context in `frontend/src/i18n.tsx`, three complete translations, switcher persisted in local storage. | abrami |
| Right-to-left language support | 1 | Arabic is our third language; correct RTL is more than translating strings. | `documentElement.dir = 'rtl'` for Arabic, mirrored layout, spacing and icon direction, full LTR ↔ RTL switching. | abrami |
| Support for additional browsers | 1 | The subject requires testing beyond Chrome; cross-browser bugs are cheap to fix early. | Manual testing on Firefox and Safari/WebKit (layout, WebSocket reconnection, OAuth redirects, clipboard and upload paths), with fixes in CSS and connection handling. | all |

## Individual Contributions

### abrami — Product Owner, Tech Lead, Developer

- Selected and justified the module list, defined the architecture (React SPA, FastAPI monolith,
  PostgreSQL, Socket.IO), and shipped the Docker/nginx/HTTPS environment everyone ran.
- Backend: authentication (register, login, refresh, logout, token versioning, non-enumerating
  registration errors), Google OAuth 2.0, password reset, profiles and avatar upload with Pillow
  re-encoding, posts and feed, likes and nested comments.
- Frontend: authentication pages, profile pages, post composer and feed, i18n with three languages
  and RTL, and the legal pages.
- Reviewed and merged the team's pull requests into `main`.
- *Challenges:* keeping OAuth redirects and cookies working under HTTPS behind nginx (fixed the
  proxy headers, `COOKIE_SECURE` and `X-Forwarded-*` handling); preventing avatar upload from
  being used to store a script or oversized image (re-encode with Pillow, size cap); making
  registration errors identical for existing and new emails.

### ayoakouh — Developer

- Friends system on backend and frontend: send, accept, decline and remove requests, friends list,
  and the queries behind the “friends online” view.
- AI interview backend: session creation, three-question generation, answer storage, evaluation,
  pass/fail state, failure counters, cooldown and read-only mode for failed accounts.
- *Challenges:* the LLM sometimes returned prose or malformed JSON around the verdict; solved by
  requesting a JSON schema, parsing the first JSON object defensively, and mapping provider errors
  to clear 502/503 responses. Also hardened the evaluation prompt against instructions embedded in
  answers (the model is told the interview data is untrusted and copied questions are wrong).

### anel-men — Developer

- Chat and notifications, backend and frontend: conversation creation, message history, read
  state, unread counts, Socket.IO handlers, live delivery, notification list and mark-all-read.
- Frontend: posts/feed views, the interview flow (questions, submission, result), and the chat UI.
- Maintained the team task list (`TO_DO_LIST.md`).
- *Challenges:* authenticating the Socket.IO handshake with the same JWT as the REST API, and
  keeping presence correct when a user closes several tabs; solved with a per-user room, a
  connection counter and cleanup on disconnect. Also fixed duplicated messages when a socket
  reconnected.

### melkess — Project Manager, Developer

- Advanced search (posts and users) with filters, sorting and pagination, plus the PostgreSQL
  full-text and trigram indexes.
- 2FA (TOTP) enrolment, login step, lockout and encrypted storage; online status of friends; the
  AI interview failure page; account deletion with email code.
- Project management: task breakdown and codebase review documents (`docs/review.md` and
  `docs/issues-by-owner.md`), migrations, and the API/2FA/HTTPS documentation.
- *Challenges:* several Alembic heads after parallel branches — resolved by a merge migration and a
  shared rule that schema changes ship with their own revision. Rate limits originally keyed
  incorrectly behind nginx; corrected using the real client IP from the proxy headers.

## Known Limitations

- The frontend container serves the Vite development server (fast rebuilds during evaluation), not a
  production build with a CDN.
- The interview depends on a third-party AI API: without a valid Cloudflare token the endpoints
  return 503, and grading quality depends on the model.
- Online status is in-process state; running several backend instances would need a shared store.
- Email codes require a working SMTP account; without one, verification and deletion emails fail.
- Cross-browser support was verified manually on Chrome, Firefox and WebKit, not with an automated
  matrix.


# FT Transcendence — Build Roadmap (5-person team)
 
## 0. Stack (updated)
 
| Layer | Choice |
|---|---|
| Backend | FastAPI (Python), monolith with internal modules |
| Database | PostgreSQL |
| ORM / migrations | SQLAlchemy + Alembic |
| Frontend | **Next.js** (App Router) + Tailwind CSS |
| Real-time | `python-socketio` mounted on the FastAPI ASGI app (server) + `socket.io-client` (Next.js client) — plain FastAPI `WebSocket` does not speak the Socket.io protocol, so the server side needs the `python-socketio` package, not raw websockets |
| Auth | JWT, access token in an httpOnly cookie set by FastAPI; Next.js middleware reads it to gate protected routes |
| AI interview | Anthropic Claude API, called server-side only (never expose the API key to the Next.js client) |
| Design system | The 12 static HTML mockups already built — treated as the visual spec to convert into Next.js components, not shipped as-is |
 
**Why this matters for the split below:** switching from Vite/React to Next.js changes two things structurally — (1) routing and data-fetching now go through Next.js conventions (App Router, server components, route handlers), and (2) someone needs to own the Next.js↔FastAPI auth bridge (cookie-based JWT) as a shared foundation piece, not a per-module concern.
 
---
 
## 1. Timeline shape
 
Default to **3 build weeks + 1 buffer/polish week** (fits inside your 2–4 week window; compress to 3 total if the team is faster than expected, or use the full 4 if not).
 
```
Week 0 (Day 0–1): Setup & scaffolding      — everyone
Week 1:            Foundations              — Auth, DB, sockets, app shell
Week 2:            Core feature build       — each module in parallel
Week 3:            Integration              — modules wired together, gating logic, bug bash
Week 4 (buffer):    Polish, deploy, demo prep
```
 
Two people are on the **critical path from Day 1** because everything else depends on them:
- **Person 1** — without working auth, no other module can gate or attribute anything to a user.
- **Person 5** — without the Socket.io server mounted, chat and live notifications can't be built or tested by anyone else.
---
 
## 2. Team & module ownership
 
| Person | Module | Why it's theirs |
|---|---|---|
| 1 | Auth & Profiles | Foundation everyone depends on |
| 2 | AI Interview (Claude API) | Self-contained, well-scoped, good for isolating API-key handling |
| 3 | Posts & Feed | Core content loop, depends on Auth + interview-pass status |
| 4 | Friends & Connections | Depends on Auth + Profiles |
| 5 | Chat & Notifications | Hardest — touches every other module (friends → who you can chat with, posts → what triggers a notification, auth → who's online) |
 
---
 
## 3. Day 0–1: Setup & scaffolding (everyone, together)
 
Do this as a group, not solo, so nobody starts on an inconsistent foundation.
 
- [ ] Create the monorepo: `/backend` (FastAPI) and `/frontend` (Next.js), or two repos if you prefer — pick one and don't debate it further than 10 minutes.
- [ ] **Person 1**: stand up FastAPI app skeleton, PostgreSQL connection, SQLAlchemy base, first Alembic migration (empty).
- [ ] **Person 1**: agree and document the module folder convention inside `/backend`, e.g. `app/modules/{auth,interview,posts,friends,chat}/{router.py, models.py, schemas.py, service.py}`. This is what keeps 5 people from stepping on each other's files.
- [ ] **Person 5**: mount `python-socketio` on the FastAPI ASGI app, confirm a client can connect and receive a test "ping" event.
- [ ] Whoever's most comfortable with frontend: `create-next-app` with App Router + Tailwind, import the design tokens (colors, fonts) from the HTML mockups into `tailwind.config` and a `globals.css`.
- [ ] Agree on Git workflow: one branch per module (`feature/auth`, `feature/interview`, etc.), PRs into `main`, at least one other person reviews before merge.
- [ ] Set up a shared `.env.example` (DB URL, JWT secret, Claude API key placeholder, Socket.io CORS origin) so nobody is guessing config values.
- [ ] 15-minute daily standup, same time every day, for the rest of the project. Non-negotiable for a 5-person team on a tight clock — this is where cross-module blockers surface early.
**Definition of done for Day 0–1:** everyone can run `docker compose up` (or equivalent) and hit `GET /health` on the backend and load a blank Next.js page, on their own machine, without help.
 
---
 
## 4. Week 1 — Foundations
 
### Person 1 — Auth & Profiles
- [ ] User model (id, email, username, hashed password, created_at) + Alembic migration.
- [ ] Signup, login, logout, "me" endpoints. JWT issued as httpOnly cookie.
- [ ] Password hashing (bcrypt/argon2), basic validation (email format, password length).
- [ ] Profile model (bio, declared expertise field(s), verified status, avatar placeholder) — verified status is a boolean/enum that **Person 2's module will flip**, so agree on that field name and location together now.
- [ ] Next.js middleware (`middleware.ts`) that reads the auth cookie and redirects unauthenticated users away from protected routes.
- [ ] A small shared `lib/api.ts` fetch wrapper in the Next.js app that attaches credentials — **this is the piece every other frontend page will import**, so ship it early and tell the team it exists.
- [ ] Convert `01-landing.html`, `02-signup.html`, `03-login.html` mockups into real Next.js pages wired to these endpoints.
### Person 2 — AI Interview
- [ ] Design the interview data model: `expertise_fields`, `interview_sessions` (user_id, field, status, started_at), `interview_questions` (session_id, question_text, order), `interview_answers` (question_id, answer_text, submitted_at).
- [ ] Build the Claude API integration server-side: given a declared field and prior Q&A, generate the next question. Keep this behind a service function (`interview_service.py`) so the prompt logic is isolated and testable without hitting the real API every time (use a mock/fixture mode for development).
- [ ] Endpoints: start session, submit answer / get next question, get session status, finalize (pass/fail → writes back to Person 1's `verified` field on Profile).
- [ ] **Explicit dependency to raise on Day 1 of this week:** you need Person 1's user/profile model to exist before you can attach a session to a user. Coordinate the exact moment their migration lands.
- [ ] Convert `04-interview.html` and `12-declare-expertise.html` mockups into Next.js pages/components.
### Person 3 — Posts & Feed
- [ ] Post model (author_id, title, body, expertise_tag, created_at, published boolean).
- [ ] CRUD endpoints for posts; feed endpoint with pagination.
- [ ] Gating logic stub: publishing endpoint checks `profile.verified` (Person 1/2's field) before allowing a post — write this as a clearly named guard function so it's trivial to wire once Person 2's flag is real.
- [ ] Basic feed query: most recent posts, later extendable to "posts from people you follow" once Person 4's friend graph exists.
- [ ] Start converting `05-home-feed.html` and `06-post-detail.html` into Next.js pages using placeholder/mock data while waiting on the real endpoints.
### Person 4 — Friends & Connections
- [ ] Friendship/follow model — decide now: is this a symmetric "friend" (both must accept) or asymmetric "follow"? The mockup page name ("Friends / Connections") suggests symmetric — confirm with the group since Person 5's chat module depends on this answer (you typically can't DM someone who hasn't connected with you).
- [ ] Friend request endpoints: send, accept, reject, list pending, list friends.
- [ ] Depends on Person 1's user/profile model — same coordination note as Person 2.
- [ ] Convert `07-user-profile.html` and `11-friends-connections.html` into Next.js pages.
### Person 5 — Chat & Notifications
- [ ] Socket.io event contract, written down and shared with the whole team before building anything else: what events exist (`message:new`, `notification:new`, `user:online`, etc.), what payload shape each has. This is the single most important artifact this week because everyone else's module will eventually emit into it.
- [ ] Notification model (user_id, type, payload, read boolean, created_at) — generic enough that Posts, Friends, and Chat can all write into it later.
- [ ] Conversation + Message models (participants, messages with sender/timestamp).
- [ ] Basic chat endpoints (start conversation, send message, fetch history) plus the Socket.io handlers for live delivery.
- [ ] Online-status tracking (the emerald dot in the design system) via Socket.io connect/disconnect events.
- [ ] Convert `09-notifications.html` and `10-chat-messages.html` into Next.js pages with the `socket.io-client` connection wired up.
**Definition of done for Week 1:** a user can sign up, log in, see their (empty) profile, and every other person's backend module has its core tables migrated and at least a stub endpoint responding — even if the real logic isn't finished, the shape should exist so Week 2 doesn't start with schema surprises.
 
---
 
## 5. Week 2 — Core feature build
 
Each person deepens their own module. This is the least cross-dependent week — treat it as focused build time, but **keep the daily standup** because this is exactly when someone quietly changes a shared schema field and breaks another module without realizing it.
 
- **Person 1**: profile editing, avatar handling, account settings page (`07-user-profile.html` settings section), input validation edge cases, rate-limit login attempts.
- **Person 2**: finish the full interview flow end to end (declare field → N questions → pass/fail decision), tune the Claude prompt for question quality, handle the "fail, can retry after X" case if that's in scope, write the finalize-session logic that flips `verified`.
- **Person 3**: comments, likes/reactions if in scope, post editing, expertise-tag filtering on the feed, finish `08-write-editor.html` as the actual authoring flow (this is the payoff screen for passing the interview — make sure the gate from Person 2 is actually enforced here).
- **Person 4**: friend suggestions (even simple "same expertise field" logic is fine), unfriend/block, connection count on profiles.
- **Person 5**: unread counts, notification triggers wired into stub events (even if Posts/Friends aren't emitting real ones yet, agree on the event names now), typing indicators if in scope, message read receipts if in scope.
**Definition of done for Week 2:** each module works end-to-end in isolation, testable via API docs (FastAPI's automatic `/docs`) or a bare frontend page, without needing any other module to be finished.
 
---
 
## 6. Week 3 — Integration
 
This is where the monolith actually becomes one coherent product. Pair up rather than working solo:
 
- [ ] **Person 3 + Person 2**: wire the real publish-gate (only verified users can hit the publish endpoint; unverified users see a clear "complete your interview" prompt instead of a broken button).
- [ ] **Person 5 + Person 3**: posts trigger notifications (someone commented on/liked your post) via the real event contract from Week 1.
- [ ] **Person 5 + Person 4**: friend requests trigger notifications; accepted friendships unlock a chat conversation.
- [ ] **Person 4 + Person 3**: feed can optionally filter to "people you follow" using the real friend graph.
- [ ] **Person 1 + everyone**: audit every protected endpoint — is auth actually being checked, or did someone forget the dependency injection on their router?
- [ ] Full click-through of all 12 pages as one flow: landing → signup → interview → feed → write a post → get a friend request → accept it → chat → get a notification. Assign one person (rotate) to drive this end-to-end test each day and log bugs as they're found.
- [ ] Cross-browser/responsive sanity check if that's in scope — the mockups were built at a fixed 1440px desktop width, so decide as a group whether responsive layout is in scope for this deadline or explicitly out of scope (say so in the README either way).
**Definition of done for Week 3:** the full user journey above works without a developer manually fixing data in the database mid-demo.
 
---
 
## 7. Week 4 (buffer) — Polish, deploy, demo prep
 
- [ ] Fix whatever the Week 3 bug bash surfaced (there will be more than you expect — budget the whole week for this even if Week 3 "felt done").
- [ ] Environment variables and secrets finalized for whatever hosting you're using (don't leave the Claude API key in a committed `.env`).
- [ ] Seed script: a handful of realistic users/posts/conversations so the demo doesn't open on an empty database.
- [ ] Error states: what does the UI show on a failed API call, an expired session, a Claude API timeout during the interview? These are exactly the moments that make a live demo look unfinished if untested.
- [ ] Deployment: backend + Postgres somewhere (Railway/Render/Fly.io are common for a student-team timeline), Next.js frontend on Vercel is the path of least resistance given the stack choice.
- [ ] Assign who presents which part of the demo and rehearse the click-through once as a group.
---
 
## 8. Cross-cutting responsibilities (don't let these fall through the cracks)
 
These don't belong to one person's "module" but someone still has to own them — assign explicitly, don't leave them implicit:
 
- **Alembic migration conflicts**: agree that whoever's migration lands second rebases on top of the first rather than both editing the same revision file. Person 1, as the foundation owner, is the natural tiebreaker/reviewer for migration PRs.
- **The Socket.io event contract document**: Person 5 owns it, but it needs to live somewhere everyone can see (a shared doc or a `SOCKET_EVENTS.md` in the repo), and it should be treated as an API contract — changing an event shape after another module has integrated with it is a breaking change, flag it in standup.
- **The `lib/api.ts` fetch wrapper and auth cookie handling** on the Next.js side: Person 1 owns the initial version, but it's shared infrastructure — anyone hitting a weird 401 should check this file before assuming their own endpoint is broken.
- **Design system fidelity**: whoever converts each HTML mockup into a Next.js component should extract the shared bits (color tokens, button/input components, the verified badge, the online dot) into a small shared `components/ui/` folder in Week 1, so pages 05–12 aren't each reinventing the same button styling by hand.
- **CORS and cookie config**: once Next.js and FastAPI are on different ports/domains, someone needs to get `SameSite`/`credentials` cookie settings right early, or every single module's auth-dependent request will silently fail. Do this in Week 0–1, not Week 3.
---
 
## 9. Risks specific to this team shape
 
- **5 beginners + a 2–4 week window is tight** for 12 pages, an AI-integrated interview, real-time chat, and a friend graph. If Week 2 checkpoints slip, the first things to cut are: typing indicators, read receipts, friend suggestions, and responsive layout — not auth, not the publish gate, not core chat delivery.
- **Person 5's module has the most integration surface area** — if they fall behind, notifications and chat will feel bolted-on at the end. Consider having Person 1 (lightest load once auth stabilizes in Week 2) pair with Person 5 in Week 2–3.
- **The Claude API interview is the product's core differentiator** — don't let it become an afterthought relative to the more "standard CRUD" modules. Person 2 should get a working (even ugly) end-to-end interview by end of Week 1, then polish the prompt quality in Week 2, rather than building the full data model first and leaving the actual AI call until late.
---
 
## 10. Immediate next actions
 
1. Confirm this timeline (3 weeks + buffer, or full 4) with the team.
2. Run the Day 0–1 setup checklist together, live, in one sitting.
3. Person 1 and Person 5 start their Day 1 foundation work immediately after setup — everyone else can begin their data models in parallel once the folder convention and first migration exist.
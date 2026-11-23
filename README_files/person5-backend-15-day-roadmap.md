# Person 5 — 15-Day Backend Roadmap (Chat & Notifications)
 
Backend only. Frontend starts after Day 15. Scope: `python-socketio` on FastAPI, Conversation/Message/Notification models, REST endpoints, live delivery, presence, and an event contract the rest of the team can build against.
 
---
 
## Day-by-Day Plan
 
### Day 1 — Hello world + the contract
- [ ] Mount `python-socketio` on the FastAPI ASGI app.
- [ ] Confirm with a simple test client (not the frontend) that you can connect, emit a test event, and get a response back.
- [ ] Configure CORS explicitly so a Socket.io client from the Next.js dev server origin can connect — test it, don't assume it.
- [ ] Draft v1 of your **event contract document** (`SOCKET_EVENTS.md`): list every event you expect (`message:new`, `notification:new`, `user:online`, `user:offline`, `typing:start/stop`, `message:read`), and for each one, plain-English description of payload + who triggers it. Share it with the team today, even incomplete.
- [ ] Ask Person 1 for a concrete date their User model/auth will be ready — you need it to verify JWTs at handshake.
### Day 2 — Schema design
- [ ] Design tables on paper/diagram first: `Conversation`, a participants join table (many-to-many between users and conversations), `Message` (conversation_id, sender_id, body, created_at), `Notification` (user_id, type, payload JSON, read boolean, created_at).
- [ ] Decide the notification `type` values you already know you'll need (`new_message`, `friend_request`, `friend_accepted`, `post_comment`, `post_like`) — payload stays generic JSON so new types don't require schema changes.
- [ ] Review the design with one teammate before writing migration code.
### Day 3 — Migrations
- [ ] Write your SQLAlchemy models for the tables above.
- [ ] Write and run the Alembic migration.
- [ ] If Person 1's User table migration hasn't landed yet, coordinate directly rather than guessing the shape (id type, table name).
- [ ] Verify tables exist correctly with a quick manual insert/query.
### Day 4 — Auth at the handshake
- [ ] Implement JWT verification at socket connection time (pull the token from the auth payload/query/headers `python-socketio` exposes at connect).
- [ ] Reject the connection outright if the token is missing or invalid — do this before any chat logic exists, not after.
- [ ] Write a quick test: connect with a bad/missing token and confirm rejection; connect with a valid token and confirm acceptance.
### Day 5 — Presence tracking
- [ ] On connect, record the user has an active connection; on disconnect, remove it.
- [ ] Track connections as a **count or set per user**, not a boolean — a second tab shouldn't get marked offline when the first tab closes.
- [ ] Broadcast a status-change event only when the online/offline state actually flips (not on every connect/disconnect).
### Day 6 — REST endpoints, part 1
- [ ] `GET` list a user's conversations.
- [ ] `GET` fetch a conversation's message history, paginated.
- [ ] Test both through FastAPI's `/docs` before moving on.
### Day 7 — REST endpoints, part 2
- [ ] `GET` list a user's notifications.
- [ ] `POST`/`PATCH` mark a notification as read.
- [ ] `POST` start a new conversation (or confirm with Person 4 whether accepted friendships auto-create one).
- [ ] All endpoints should work with zero live socket events — this is what the frontend loads on page open.
### Day 8 — Rooms
- [ ] Learn and implement rooms: one room per conversation so a broadcast only reaches that conversation's participants, not every connected user.
- [ ] Implement join-room on "open conversation" and leave-room on "close conversation."
- [ ] Think through and handle: same conversation open in two tabs for one user.
### Day 9 — Send-message flow
- [ ] Implement the emit handler for sending a message: **save to the database first**, then broadcast to the conversation's room only.
- [ ] Test with two separate test-client connections (simulating two users) — confirm only participants receive the event.
- [ ] Confirm a DB failure does not result in a broadcast (no "phantom" delivered messages).
### Day 10 — Unread counts
- [ ] Implement per-conversation unread count.
- [ ] Implement a global unread badge count (chat + notifications combined, if that's the design) if in scope.
- [ ] Confirm counts update correctly on new message and on marking read.
### Day 11 — Notification triggers + typing (if in scope)
- [ ] Stub the notification-triggering events Posts and Friends will eventually call, using the exact contract from Day 1 — agree on final event names/payloads in writing now, since Person 3 and Person 4 will integrate against this later.
- [ ] If typing indicators are in scope: implement as ephemeral only (never persisted), short timeout on the receiving end.
### Day 12 — Read receipts + reconnection
- [ ] If read receipts are in scope: add a "read at" timestamp to messages, updated when the recipient views the conversation.
- [ ] Implement the reconnection pattern: client can call a REST "catch me up since X" endpoint after reconnecting, rather than relying on the socket alone. Build the backend support for this now even though the frontend doesn't exist yet.
### Day 13 — Hardening
- [ ] Add basic rate limiting / cooldown on message sending (simple max-per-minute is enough).
- [ ] Re-audit every socket handler against the common-mistakes list below (broadcasting to everyone instead of a room, skipping auth, emitting before persisting, blocking calls inside async handlers, treating "connected" as a boolean).
- [ ] Check every socket handler has proper error handling — an uncaught exception in a handler can silently fail to deliver an event without crashing anything visibly.
### Day 14 — Multi-connection testing
- [ ] Use two separate test-client scripts (simulating two different logged-in users who are "friends") to walk through: connect, exchange messages live, receive notifications, disconnect/reconnect.
- [ ] Test the cold-start case: disconnect fully, reconnect, confirm conversation list / history / unread counts reflect the database, not just what arrived live.
- [ ] Watch server logs closely during all of this — quietly failing broadcasts are the most common real-time bug and won't show up any other way.
### Day 15 — Buffer, docs, handoff
- [ ] Fix whatever Day 14 testing surfaced.
- [ ] Finalize `SOCKET_EVENTS.md` (v2) — this is the contract Person 3 and Person 4 will integrate against in Week 3 of the overall project.
- [ ] Write a short README for your module: how to run it, what endpoints/events exist, current known limitations.
- [ ] Confirm with the team that your backend module hits its Definition of Done (below) before switching to frontend work.
---
 
## Definition of Done (backend only, end of Day 15)
 
- [ ] No socket connection succeeds without a valid JWT.
- [ ] Two authenticated test users can exchange messages live via the socket layer, and the messages are persisted.
- [ ] REST endpoints alone (no socket) can reconstruct full conversation history, unread counts, and notification list after a "cold start."
- [ ] Online/offline status correctly accounts for multiple simultaneous connections per user.
- [ ] Notifications table can accept entries from at least the notification types you've stubbed (message, friend, post), using the generic type/payload model.
- [ ] `SOCKET_EVENTS.md` is finalized and shared — this is what unblocks Person 3 and Person 4 later.
---
 
## Learning Checklist (in the order you'll need it)
 
**Before Day 1**
- [ ] Async vs. sync in Python — what `async def`/`await` actually do, and why blocking calls inside async handlers are dangerous for real-time systems.
- [ ] What ASGI is and why `python-socketio` needs an ASGI app to mount onto (this is why FastAPI, not just any Python framework).
- [ ] The difference between raw WebSocket and the Socket.io protocol — why your team needs `python-socketio` server-side and `socket.io-client` on the frontend, not the browser's native WebSocket API.
**Before Day 2**
- [ ] SQLAlchemy relationships: one-to-many (conversation → messages) and many-to-many with a join table (users ↔ conversations).
- [ ] The "generic notification model" pattern — one table, a type field, a flexible JSON payload, instead of one table per notification type.
**Before Day 4**
- [ ] JWT verification outside a normal HTTP request — how to pull and verify a token during a Socket.io handshake instead of via normal request middleware.
**Before Day 8**
- [ ] Rooms in Socket.io — scoping a broadcast to only the relevant connected clients. This is the single most important concept for avoiding privacy leaks.
- [ ] Namespaces, briefly — know what they are; you likely won't need them at this project's scale.
**Before Day 5 (can overlap with above)**
- [ ] Presence tracking pattern — connections as a count/set per user, not a boolean; broadcast only on actual state change.
**Before Day 12**
- [ ] Reconnection and missed-message handling — sockets are for live delivery only; the database + REST is the source of truth for anything missed while disconnected.
**Before Day 13**
- [ ] Basic rate limiting / abuse prevention concepts — a simple cooldown or max-per-minute check is enough for this scale.
**Nice to know, not required at this scale**
- [ ] Horizontal scaling of Socket.io via a Redis adapter — only relevant with multiple backend instances. Know it exists in case it comes up in a demo/review, but don't build it.
---
 
## Common Mistakes to Watch For (review this on Day 13, and again on Day 14)
 
- Broadcasting to everyone instead of a room — the most damaging version is a privacy leak (one conversation's message reaching every connected user).
- Skipping auth on the handshake "to get chat working first" — retrofitting auth is more error-prone than building it in from the start.
- Emitting before persisting — if the broadcast happens before the DB save succeeds, a failure leaves the recipient having seen something that doesn't exist in history.
- Blocking (synchronous) calls inside async socket handlers — this can stall delivery for every connected user, not just one.
- Treating "connected" as a single boolean instead of a per-user count/set — breaks multi-tab/multi-device presence.
# Person 5 — Learning Checklist (Chat & Notifications)

Work through each section **in order**. Check items off as you go.
Practice each concept in `demo_for_chat_app/` before touching the real module.

---

## Stage A — Foundations (before writing any real code)

- [ ] **Async vs sync in Python** — understand `async def`, `await`, and why blocking calls inside async handlers freeze delivery for *every* connected user, not just one.
- [ ] **What ASGI is** — why `python-socketio` needs an ASGI app to mount onto, and why FastAPI (not Flask/Django) was chosen.
- [ ] **Raw WebSocket vs Socket.IO protocol** — Socket.IO adds named events, rooms, auto-reconnection on top of WebSocket. Server = `python-socketio`, client = `socket.io-client` (not the browser's native `WebSocket` API).

---

## Stage B — Database layer (early Week 1)

- [ ] **SQLAlchemy one-to-many** — a Conversation has many Messages.
- [ ] **SQLAlchemy many-to-many with a join table** — a User can be in many Conversations, a Conversation has many Users → `conversation_participants` join table.
- [ ] **Generic notification model** — one `Notification` table with a `type` field + JSON `payload` column, so new notification kinds (message, friend request, post comment) never require schema changes.

---

## Stage C — Auth on the socket (before Day 4)

- [ ] **JWT/session verification outside HTTP** — how to pull and verify a token during `python-socketio`'s `connect` event (via `auth` param, headers, or query string), not via normal FastAPI middleware.
- [ ] **Reject unauthenticated connections** — return `False` from the connect handler to refuse a socket with a missing/invalid token.

---

## Stage D — Rooms & presence (before Day 8)

- [ ] **Rooms** — `sio.enter_room(sid, room_id)` / `sio.leave_room(sid, room_id)`. One room per conversation so broadcasts only reach participants. This is the #1 concept for avoiding privacy leaks.
- [ ] **Namespaces** — know what they are (multiple logical endpoints on one socket). You likely don't need them; one namespace + rooms is enough at this scale.
- [ ] **Presence tracking** — track connections as a **count or set per user**, not a boolean. A second tab closing shouldn't mark the user offline. Broadcast status-change only when online/offline actually flips.

---

## Stage E — Real-time message flow (Week 2)

- [ ] **Save-then-broadcast pattern** — always persist the message to the DB *before* emitting to the room. A DB failure must not result in a phantom delivered message.
- [ ] **Room-scoped emit** — `sio.emit('message:new', data, room=room_id)`, never global broadcast once past hello-world.
- [ ] **Unread counts** — per-conversation unread count, updated on new message and on marking read.

---

## Stage F — Reconnection & catch-up (before Day 12)

- [ ] **Sockets are for live delivery only** — the database + REST endpoints are the source of truth for anything missed while disconnected.
- [ ] **"Catch me up since X" pattern** — on reconnect, client calls a REST endpoint with a timestamp/last-message-id to fetch missed messages, then re-joins rooms.

---

## Stage G — Hardening (before Day 13)

- [ ] **Rate limiting on message sending** — simple max-messages-per-minute check. `slowapi` or a manual counter is enough.
- [ ] **Error handling in socket handlers** — an uncaught exception silently fails to deliver an event without crashing anything visible. Always wrap handler logic.

---

## Stage H — Frontend gotcha (before integration)

- [ ] **React Strict Mode double-connection** — in dev mode, `useEffect` runs twice → two socket connections → duplicate messages. Always return a cleanup function that disconnects the socket.

---

## Nice to know (not required)

- [ ] **Redis adapter for horizontal scaling** — only needed with multiple backend instances. Know it exists for demo/review conversations, don't build it.

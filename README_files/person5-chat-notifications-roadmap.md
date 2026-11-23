# Your Roadmap — Person 5: Chat & Notifications
 
## Why this module is the hardest one (read this first)
 
Every other module on the team owns one clean slice: auth owns users, interview owns the Q&A flow, posts own content, friends own the social graph. Yours doesn't work that way. Chat and notifications are the *nervous system* that connects everyone else's actions to something the user sees live, without a page refresh. That means:
 
- You depend on Auth (Person 1) to know *who* is connected.
- You depend on Friends (Person 4) to know *who's allowed* to chat with whom.
- You depend on Posts (Person 3) and Friends for *what triggers* a notification.
- Everyone else eventually depends on *you* to actually deliver that notification or message live.
This is why you start Day 1 alongside Person 1, and why the single most valuable thing you can produce in your first week isn't code — it's a clear, written contract that the other four people can build against before your module is even finished.
 
---
 
## Part 1 — What to learn, in order
 
Don't try to learn everything before starting. Learn just enough for each stage, then build, then come back for the next concept. Below is the order that actually matches when you'll need each thing.
 
### Stage A — Before you write anything (Day 0)
 
**1. Async vs sync in Python, at a conceptual level.**
FastAPI is built on `asyncio`. You don't need to become an async expert, but you need to understand the core idea: an async function can pause while waiting on something slow (a database call, a network request) and let other work happen in the meantime, instead of blocking the whole server. This matters specifically for you because real-time systems live or die on not blocking — one slow database query inside a chat handler can freeze message delivery for every connected user, not just one. Read enough to understand `async def`, `await`, and why you can't mix blocking (synchronous) database calls into async handlers without consequences.
 
**2. What ASGI is, and why it matters for Socket.io.**
FastAPI runs on ASGI (as opposed to the older WSGI standard). Socket.io's Python server library, `python-socketio`, needs an ASGI-compatible app to mount onto. You don't need deep server-internals knowledge — you need to understand this one fact clearly, because it explains why you can't just bolt Socket.io onto any Python web framework, and why FastAPI was chosen specifically to make this work.
 
**3. The difference between raw WebSockets and the Socket.io protocol.**
FastAPI has built-in `WebSocket` support, but it speaks *plain* WebSocket — a raw bidirectional pipe with no built-in concept of named events, rooms, or automatic reconnection. Socket.io is a protocol and library built *on top of* WebSocket (with fallbacks) that adds those conveniences. Your team decided on Socket.io, which means: server side you need `python-socketio`, and the Next.js frontend needs `socket.io-client` — not the browser's native `WebSocket` API. Read the official Socket.io "what is Socket.io" page and the `python-socketio` quickstart to see the shape of this before building anything.
 
### Stage B — Before you touch the database (early Week 1)
 
**4. SQLAlchemy relationships: one-to-many and many-to-many.**
A conversation has many messages (one-to-many). A conversation has many participants, and a user can be in many conversations (many-to-many, needing an association table). You need to understand these two relationship patterns conceptually before designing your schema — specifically how a many-to-many relationship is usually implemented with a separate join table, and how to query "give me all conversations this user is part of."
 
**5. Designing a "generic" notification model.**
Notifications will come from wildly different sources (a new message, a friend request, a comment on your post). Learn the pattern of a notification table with a generic "type" field and a flexible payload (often a JSON column) rather than a separate table per notification type. This is what lets Posts and Friends plug into your system later without you having to change your schema every time someone adds a new kind of notification.
 
**6. JWT verification outside of a normal HTTP request.**
Your REST endpoints will get auth "for free" the same way everyone else's do. But a Socket.io connection isn't an HTTP request in the usual sense — it's a handshake, and you need to verify the user's identity *at that handshake* before letting the connection through. Learn how `python-socketio` exposes connection-time data (headers, query params, or an auth payload the client sends) so you can pull out and verify the same JWT everyone else uses.
 
### Stage C — Before you build live delivery (Week 1 into Week 2)
 
**7. Rooms (and namespaces, briefly).**
This is the single most important Socket.io concept for you. A "room" is a way to scope a broadcast so only certain connected clients receive an event — e.g., only the participants of conversation #42 should receive a new message in that conversation, not every connected user on the platform. Learn how joining/leaving rooms works and why you'll likely have one room per conversation, plus possibly one room per user for personal notifications. Namespaces are a related but separate concept (multiple logical endpoints on one socket connection) — understand what they are, but you likely don't need them for a project this size; one namespace with well-organized rooms is enough.
 
**8. Presence tracking (online/offline status).**
This is what powers the emerald "online" dot in your design system. Learn the standard pattern: on connect, record that this user has an active socket; on disconnect, remove it (accounting for a user having multiple tabs/devices open at once, which means "online" should really mean "at least one active connection," not just "the most recent one didn't close"); broadcast a status-change event when a user's online/offline state actually flips.
 
**9. Reconnection and missed-message handling.**
Real users lose connection constantly — a laptop sleeps, wifi drops. Learn the conceptual pattern: the client should track the last message/notification it successfully received, and on reconnect, ask the server "catch me up since X" via a normal REST call, rather than assuming the socket alone will deliver everything reliably. Sockets are for *live* delivery; the database plus REST endpoints are your source of truth for anything that happened while disconnected.
 
### Stage D — Before integration week (Week 2 into Week 3)
 
**10. Rate limiting / basic abuse prevention for chat.**
Even in a class project, it's worth understanding the concept: nothing currently stops a user from spamming messages. You don't need a sophisticated system — just understand the idea of a simple cooldown or max-messages-per-minute check, and decide with your team whether it's in scope.
 
**11. React's effect lifecycle, specifically around Socket.io connections.**
This one is a genuine, extremely common trap. In React (and therefore Next.js) development mode, effects can run twice due to Strict Mode. If you're not careful, this creates two socket connections per page load in development, leading to duplicate messages or confusing bugs that "don't happen in production." Learn about `useEffect` cleanup functions and how to make sure a socket connection is properly closed when a component unmounts, before you spend hours debugging "duplicate message" bugs that are actually just this.
 
### Stage E — Nice to know, not required for this project's scale
 
**12. Horizontal scaling of Socket.io (Redis adapter).**
If you ever needed multiple backend server instances, Socket.io connections would need a shared adapter (commonly Redis) so events broadcast correctly across instances. For a single-instance class project deployment, you don't need this — but knowing the concept exists means you won't be confused if you read about it, and you can mention it as a "future consideration" if asked in a demo/review.
 
---
 
## Part 2 — What to actually do, week by week
 
### Day 0–1 (Setup, alongside Person 1)
 
- [ ] Get `python-socketio` mounted on top of the FastAPI ASGI app. Confirm — using a simple test client, not the full frontend yet — that you can connect, send a test event, and receive a response back. This is your "hello world" and it should be the first thing you get working, before any database design.
- [ ] Confirm CORS is configured so that a Socket.io client running on the Next.js dev server's origin can actually connect. This is a very common first blocker — don't assume it works, test it explicitly.
- [ ] Draft version 1 of your **event contract document** (a plain text/markdown file, not code): list every event you can currently think of (new message, new notification, user online, user offline, typing-start/stop if in scope, message-read if in scope) and for each one, describe in plain English what data it carries and who triggers it. Share this with the whole team before the day is over. It will be wrong and incomplete — that's fine, it's a starting point everyone can react to.
- [ ] Explicitly ask Person 1 when their user/profile model and auth will be ready enough for you to verify a JWT during a socket handshake. This is your first real dependency — get a date, not a vague "soon."
### Week 1 — Foundations
 
- [ ] Design your database schema: a Conversation table, a way to represent participants (a join table between users and conversations), a Message table (conversation, sender, body, timestamp), and a Notification table (user, type, a flexible payload, read/unread flag, timestamp).
- [ ] Write and run your Alembic migration for these tables. If Person 1's migration hasn't landed yet, coordinate directly with them rather than guessing at the shape of the User table.
- [ ] Implement authentication at the socket connection level: when a client connects, extract and verify the same JWT everyone else uses, and reject the connection if it's missing or invalid. Do this before building any actual chat logic — an unauthenticated chat system is a dead end you'd have to unwind later.
- [ ] Implement presence tracking: when a user connects, mark them online; when their last connection drops, mark them offline; broadcast the change. Keep it simple at first — you can refine "multiple tabs" edge cases later.
- [ ] Build the plain REST endpoints (not socket events) for: listing a user's conversations, fetching a conversation's message history with pagination, listing a user's notifications, and marking a notification as read. These exist so the frontend has something to load on page open, before any live socket event has happened yet.
- [ ] Start converting the Notifications and Chat/Messages mockup pages into real Next.js pages. At this stage, it's fine if they only show data from your REST endpoints with no live updates yet — get the static shell right first.
- [ ] Get a `socket.io-client` connection established from a logged-in Next.js session, purely to confirm the auth handshake you built actually works end to end from the real frontend, not just your test client.
### Week 2 — Core feature build
 
- [ ] Implement the full send-message flow: when a client emits a "send message" event, save it to the database first, then broadcast it only to the room representing that conversation (not to every connected user). Getting the "save first, then broadcast" order right matters — you don't want to tell someone a message was sent if it never actually persisted.
- [ ] Implement room membership: when a user opens a conversation, join the corresponding room; when they leave/close it, leave the room. Think through what happens if a user has the same conversation open in two tabs.
- [ ] Implement unread counts — both per-conversation and, if in scope, a single global badge count for the whole chat/notifications UI.
- [ ] Stub out the notification-triggering events even before Posts or Friends are ready to send them for real. Agree on the exact event names and payload shapes now, in writing, so that when Person 3 and Person 4 are ready to integrate in Week 3, they're plugging into something stable instead of guessing.
- [ ] If typing indicators are in scope: understand that these should be *ephemeral* — they're not saved to the database, they're just a live "user X is typing" event with a short timeout on the receiving end. Don't over-engineer this; it's meant to be lightweight and forgiving of missed events.
- [ ] If read receipts are in scope: add a "read at" timestamp concept to messages, updated when the recipient views the conversation.
- [ ] Build reconnection handling on the client: when a socket reconnects after a drop, re-join whatever rooms are relevant and fetch anything missed via your REST endpoints, rather than assuming nothing happened while disconnected.
### Week 3 — Integration
 
- [ ] Pair directly with Person 3: wire real notification events for post interactions (comments, likes — whatever's in scope) into your notification system, using the contract you agreed on in Week 1–2.
- [ ] Pair directly with Person 4: wire real notification events for friend requests and acceptances. Confirm with them whether an accepted friendship should automatically create a conversation, or whether users have to manually start one — this is a product decision, not just a technical one, so make sure it's actually been decided rather than assumed.
- [ ] Do a real multi-user test: two browser windows (or one normal + one incognito), logged in as two different users who are friends, and walk through sending messages back and forth live, watching notifications appear, and closing/reopening a tab to confirm reconnection actually recovers state correctly.
- [ ] Specifically test the React Strict Mode double-connection issue mentioned above — open your browser's network/dev tools and confirm you only have one active socket connection per tab, not two.
- [ ] Join the whole-team end-to-end click-through testing. Your module tends to be where integration bugs surface last (since it depends on everyone else), so expect to be actively fixing things during this week even if your own module felt "done" in Week 2.
### Week 4 — Polish
 
- [ ] Build clear error/edge states: what does the UI show if the socket disconnects mid-session (a small, unobtrusive indicator, not a jarring error page)? What does an empty conversation list or empty notification list look like (per your design system: one line of text, no illustration)? What happens if a message fails to send — does the user get a retry option?
- [ ] Finalize your production CORS origin and any cookie/token handling differences between local development and deployment — this is a common last-minute breakage point for real-time features specifically, because it's easy to test locally and forget it needs separate configuration for the deployed domain.
- [ ] Contribute realistic seed data for the demo: a few sample conversations with message history, a few unread notifications, so the demo doesn't open on an empty inbox.
- [ ] Do one final full run-through of the "friend someone → chat with them → get a notification" loop as if you were a brand new demo viewer seeing it for the first time.
---
 
## Part 3 — Testing approach (without writing automated tests, if time is tight)
 
Given the timeline, manual but *deliberate* testing will likely be your main tool:
 
- Use two separate browser profiles or one normal + one incognito window to simulate two real users interacting live — this is the single most useful testing setup for anything real-time.
- Test the "cold start" case regularly: close the tab entirely, reopen, log back in — does the conversation list, message history, and unread count all reflect reality, or only what happened to arrive live while you were connected?
- Deliberately kill your network connection for a few seconds while a chat window is open, then restore it, and confirm the reconnection logic actually recovers rather than silently failing.
- Keep an eye on your terminal/server logs while testing — a surprising number of real-time bugs show up as a quietly failing broadcast (an exception in a socket handler) that doesn't crash anything visibly, it just silently doesn't deliver the event.
---
 
## Part 4 — The most common mistakes in real-time systems (so you can watch for them specifically)
 
- **Broadcasting to everyone instead of a room.** The most damaging version of this is a privacy leak — a message meant for one conversation accidentally sent to every connected user. Always double check you're emitting to a room, not globally, once you're past your initial "hello world" test.
- **Skipping auth on the socket handshake.** It's tempting to get chat "working" first and add auth later. Don't — build the auth check in from the very first real feature, because retrofitting it onto working code is more error-prone than including it from the start.
- **Emitting before persisting.** If you broadcast a message before confirming it saved to the database, a database error means the recipient saw a message that doesn't actually exist in history — confusing on reconnect or reload.
- **Blocking calls inside async handlers.** A synchronous, slow database call inside your socket event handler can stall message delivery for everyone connected, not just the user who triggered it. If something feels surprisingly slow for all users at once, this is the first thing to check.
- **Assuming "connected" means "online."** A user can have multiple tabs or devices open. Track connections as a count or a set per user, not a single boolean, or closing one tab will incorrectly mark them offline while they're still active elsewhere.
- **Treating the socket as the only source of truth.** If your frontend only ever learns about messages/notifications through live socket events, anything that happens while disconnected is permanently invisible until you build the "catch up via REST" fallback. Build that fallback early, not as an afterthought.
---
 
## Part 5 — Definition of done for your module
 
You'll know your piece is genuinely finished (not just "the happy path works once") when:
 
- A user cannot connect to the socket server without a valid auth token.
- Two friends can exchange messages live, and see them appear without a page refresh.
- Closing and reopening the app shows accurate conversation history and unread counts, regardless of whether the app was open when messages arrived.
- The online/offline status dot reflects reality even when a user has multiple tabs open.
- A notification from posts, friends, and chat all show up in the same unified notification list, using the generic model you built in Week 1.
- Disconnecting and reconnecting your network mid-session recovers cleanly, without duplicate messages or a stuck-looking UI.
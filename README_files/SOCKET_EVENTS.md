# Socket.IO Event Contract v1

> **What is this?** This is the shared rulebook for every real-time event in the FT Transcendence app. Every module (Chat, Posts, Friends) uses these events to communicate with each other. If you're building something that sends or receives data in real-time, it goes in this document.
>
> **Who owns it?** Person 5 (Chat). But every person on the team needs to follow it.
>
> **When to update it?** Whenever a new event type is added or an existing event's payload changes.

---

## Connection

All Socket.IO connections go through a single shared path. Every client must prove who they are before they can send or receive any events.

- **Path:** `/sockets`
- **Auth:** JWT token passed in `auth.token` when connecting
- **If no token or invalid token:** Connection is rejected immediately

```
Client connects → sends token → server verifies token → if valid, connection accepted
```

---

## Events: Client → Server

These are events the **browser sends to the server**. When a user does something in the chat (sends a message, joins a room), the browser emits one of these.

| Event | Payload | Description |
|-------|---------|-------------|
| `message:send` | `{ conversation_id: int, content: str }` | User sends a chat message |
| `conversation:join` | `{ conversation_id: int }` | User joins a conversation room |
| `conversation:leave` | `{ conversation_id: int }` | User leaves a conversation room |
| `typing:start` | `{ conversation_id: int }` | User started typing a message |
| `typing:stop` | `{ conversation_id: int }` | User stopped typing |
| `message:read` | `{ conversation_id: int }` | User opened conversation, mark messages as read |

**How it works (simple example):**

When you type a message and hit send, your browser does:
```
socket.emit("message:send", { conversation_id: 5, content: "hello there" })
```
The server receives this, saves the message to the database, then broadcasts it to everyone else in that conversation.

---

## Events: Server → Client

These are events the **server pushes to the browser**. When something happens that the user needs to know about instantly (new message, someone came online), the server emits one of these.

| Event | Payload | Description |
|-------|---------|-------------|
| `message:new` | `{ id, conversation_id, sender_id, content, created_at }` | A new message was sent in a conversation |
| `notification:new` | `{ id, type, payload, created_at }` | A new notification was created |
| `user:online` | `{ user_id }` | A user came online (first tab opened) |
| `user:offline` | `{ user_id }` | A user went offline (all tabs closed) |
| `typing` | `{ conversation_id, user_id, is_typing }` | Typing indicator — someone is or isn't typing |
| `unread:update` | `{ conversation_id, count }` | Number of unread messages changed |

**How it works (simple example):**

When someone sends a message, everyone in that conversation receives:
```
socket.on("message:new", (data) => {
  // data = { id: 42, conversation_id: 5, sender_id: 3, content: "hello there", created_at: "..." }
  // Add the message to the chat window
})
```

---

## Events: Other Modules → Chat Service (internal function calls)

These are **not** Socket.IO events. These are **regular function calls** that other modules make to the Chat module's service layer. When someone likes a post (Posts module) or sends a friend request (Friends module), they call `notify_user` inside the Chat service to create a notification and push it to the user if they're online.

| Caller | Function | When |
|--------|----------|------|
| Person 3 (Posts) | `notify_user(user_id, type="post_comment", payload={...})` | Someone comments on a post |
| Person 3 (Posts) | `notify_user(user_id, type="post_like", payload={...})` | Someone likes a post |
| Person 4 (Friends) | `notify_user(user_id, type="friend_request", payload={...})` | Friend request sent |
| Person 4 (Friends) | `notify_user(user_id, type="friend_accepted", payload={...})` | Friend request accepted |

**How it works (simple example):**

Inside `service.py`, you write a function like:
```python
async def notify_user(user_id: int, type: str, payload: dict):
    # 1. Save notification to database
    # 2. If user is online, push it to them via socket
```
Person 3 and Person 4 call this function. You implement it.

**Important:** Other modules do NOT use Socket.IO directly to talk to you. They call this function. This keeps things clean and separate — each module handles its own Socket.IO connection, but they all route through your service layer.

---

## Notification Types

Notifications tell users something happened that they should know about. Each notification type carries a specific shape of data.

| Type | Payload Shape | Triggered By |
|------|--------------|-------------|
| `new_message` | `{ conversation_id, sender_id, preview }` | Chat module (someone sent a message) |
| `friend_request` | `{ from_user_id, from_username }` | Friends module (someone sent a friend request) |
| `friend_accepted` | `{ user_id, username }` | Friends module (someone accepted your friend request) |
| `post_comment` | `{ post_id, commenter_id, comment_preview }` | Posts module (someone commented on your post) |
| `post_like` | `{ post_id, liker_id }` | Posts module (someone liked your post) |

**How notifications are delivered:**

1. The triggering module calls `notify_user(user_id, type, payload)`
2. Chat service saves the notification to the `notifications` database table
3. If the user is currently online (has an active socket connection), the notification is pushed immediately via the `notification:new` event
4. If the user is offline, the notification is still saved — they'll see it when they check their notifications list (via REST endpoint)

---

## How Everything Fits Together

```
User A sends a message in conversation 5
  → Browser emits "message:send" to server
  → Server saves message to database (via MessageService)
  → Server broadcasts "message:new" to everyone in conversation 5's room
  → User B's browser receives "message:new" and shows it instantly

User B comments on User A's post
  → Posts module calls notify_user(user_id=A, type="post_comment", payload={...})
  → Chat service saves notification to database
  → If User A is online, server pushes "notification:new" to User A
  → User A sees the notification instantly

User A refreshes the page
  → Browser calls REST endpoint GET /conversations/5/messages?since=...
  → Server returns all messages since that timestamp
  → User A sees everything they missed
```

---

## Change Log

| Date | Change | Author |
|------|--------|--------|
| Day 1 (initial) | Contract created with all v1 events | Person 5 |
| TBD | Future updates as features are added | — |

---

> **Remember:** This document is the contract. If you change an event name or payload shape, tell the whole team before you do.

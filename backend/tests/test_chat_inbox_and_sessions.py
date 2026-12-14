"""Chat fixes: socket events without a payload, inbox paging with a fixed query count,
socket revocation on auth changes, and 400/404 (not 500) from POST /chat/conversations."""
import asyncio
import os
import sys
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch

os.environ.setdefault("DB", "sqlite:///:memory:")
os.environ.setdefault("EMAIL_USER", "test@example.com")
os.environ.setdefault("EMAIL_PASSWORD", "test-password")
os.environ.setdefault("SESSION_SECRET", "test-secret-key-for-unit-tests")
os.environ.setdefault("GOOGLE_CLIENT_ID", "test-google-client-id")
os.environ.setdefault("GOOGLE_CLIENT_SECRET", "test-google-client-secret")

APP_DIR = Path(__file__).resolve().parents[1] / "app"
if str(APP_DIR) not in sys.path:
    sys.path.insert(0, str(APP_DIR))

from fastapi import Depends, FastAPI  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from slowapi import _rate_limit_exceeded_handler  # noqa: E402
from slowapi.errors import RateLimitExceeded  # noqa: E402
from sqlalchemy import create_engine, event  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

import main  # noqa: E402,F401  (registers every model so relationships resolve)
from databases import Base, get_db  # noqa: E402
from modules.auth.functions import hash_pass  # noqa: E402
from modules.auth.models import user as User  # noqa: E402
from modules.auth.router import router as auth_router  # noqa: E402
from modules.auth.session import get_current_user, require_not_failed  # noqa: E402
from modules.auth.tokens import ac_token  # noqa: E402
from modules.chat import socket_handlers  # noqa: E402
from modules.chat.models import Conversation, ConversationParticipant, Message, MessageRead  # noqa: E402
from modules.chat.router import router as chat_router  # noqa: E402
from modules.chat.service import ConversationService  # noqa: E402
from rate_limit import limiter  # noqa: E402
from socket_manager import sio  # noqa: E402


def _make_engine():
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    tables = [User.__table__, Conversation.__table__, ConversationParticipant.__table__,
              Message.__table__, MessageRead.__table__]
    pg_indexes = []
    for table in tables:
        for idx in list(table.indexes):
            if idx.dialect_options.get("postgresql"):
                pg_indexes.append((table, idx))
                table.indexes.remove(idx)
    try:
        Base.metadata.create_all(engine, tables=tables)
    finally:
        for table, idx in pg_indexes:
            table.indexes.add(idx)
    return engine


class _AppCase(unittest.TestCase):
    def setUp(self):
        self.engine = _make_engine()
        self.SessionLocal = sessionmaker(bind=self.engine, autoflush=False)
        self.db = self.SessionLocal()
        self.alice = User(username="alice", email="alice@example.com", password=hash_pass("old-password-1"))
        self.db.add(self.alice)
        self.db.commit()
        self.db.refresh(self.alice)

        app = FastAPI()
        limiter.reset()
        app.state.limiter = limiter
        app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
        app.include_router(chat_router)
        app.include_router(auth_router)

        def override_get_db():
            db = self.SessionLocal()
            try:
                yield db
            finally:
                db.close()

        app.dependency_overrides[get_db] = override_get_db
        self.app = app
        self.client = TestClient(app)
        self.emit = patch.object(sio, "emit", new_callable=AsyncMock).start()
        self.disconnect = patch.object(sio, "disconnect", new_callable=AsyncMock).start()

    def tearDown(self):
        patch.stopall()
        socket_handlers.active_connections.clear()
        socket_handlers.sid_to_user_id.clear()
        self.db.close()
        self.engine.dispose()

    def _as(self, who):
        """Authenticate requests as `who` (dependency override, like the other router tests)."""
        # Same request-scoped session as the endpoint, like the real get_current_user.
        def current(db=Depends(get_db)):
            return db.get(User, who.id)
        self.app.dependency_overrides[get_current_user] = current
        self.app.dependency_overrides[require_not_failed] = current

    def _add_users(self, n):
        start = self.db.query(User).count()
        users = [User(username=f"user{i}", email=f"user{i}@example.com", password="x") for i in range(start, start + n)]
        self.db.add_all(users)
        self.db.commit()
        for u in users:
            self.db.refresh(u)
        return users


# --- 1. socket events with no payload -----------------------------------------

class SocketNoPayloadTests(_AppCase):
    def _trigger(self, event_name, *args):
        # The real dispatch path: python-socketio calls the handler with only the sid
        # when the client emits an event with no data.
        return asyncio.run(sio._trigger_event(event_name, "/", "sid-1", *args))

    def test_every_chat_event_accepts_a_missing_payload(self):
        socket_handlers.sid_to_user_id["sid-1"] = self.alice.id
        for event_name in ("conversation:join", "conversation:leave", "typing:start", "typing:stop"):
            with self.subTest(event=event_name):
                self.assertIsNone(self._trigger(event_name))

        ack = self._trigger("message:send")
        self.assertEqual(ack["ok"], False)
        self.assertEqual(ack["code"], "invalid_conversation")

        self.assertEqual(self._trigger("message:read"), {"ok": False, "code": "invalid_payload"})


# --- 2. inbox: paging + fixed number of queries --------------------------------

class InboxTests(_AppCase):
    def _make_conversations(self, n, messages_each=3):
        others = self._add_users(n)
        conversations = []
        for i, other in enumerate(others):
            conv = ConversationService.create(self.db, self.alice.id, other.id)
            for k in range(messages_each):
                self.db.add(Message(conversation_id=conv.id, sender_id=other.id, content=f"c{i}-m{k}"))
            self.db.commit()
            conversations.append(conv)
        return others, conversations

    def _count_queries(self, fn):
        statements = []

        def before(conn, cursor, statement, *_):
            if statement.lstrip().upper().startswith("SELECT"):
                statements.append(statement)

        event.listen(self.engine, "before_cursor_execute", before)
        try:
            result = fn()
        finally:
            event.remove(self.engine, "before_cursor_execute", before)
        return result, len(statements)

    def test_inbox_query_count_does_not_grow_with_conversations(self):
        self._as(self.alice)
        self._make_conversations(2)
        _, small = self._count_queries(lambda: self.client.get("/chat/conversations"))
        self._make_conversations(10)
        response, large = self._count_queries(lambda: self.client.get("/chat/conversations"))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()), 12)
        self.assertEqual(small, large)

    def test_inbox_rows_have_last_message_unread_and_participants(self):
        self._as(self.alice)
        others, conversations = self._make_conversations(2)
        # Alice has read the first message of conversation 0.
        first = self.db.query(Message).filter_by(conversation_id=conversations[0].id).order_by(Message.id).first()
        self.db.add(MessageRead(message_id=first.id, user_id=self.alice.id))
        self.db.commit()

        rows = {row["id"]: row for row in self.client.get("/chat/conversations").json()}
        row0 = rows[conversations[0].id]
        self.assertEqual(row0["last_message"], "c0-m2")
        self.assertEqual(row0["unread_count"], 2)
        self.assertEqual({p["username"] for p in row0["participants"]}, {"alice", others[0].username})
        self.assertEqual(rows[conversations[1].id]["unread_count"], 3)

    def test_inbox_is_paged_newest_first(self):
        self._as(self.alice)
        _, conversations = self._make_conversations(5, messages_each=1)
        newest_first = [c.id for c in reversed(conversations)]

        page1 = [c["id"] for c in self.client.get("/chat/conversations?limit=2&offset=0").json()]
        page2 = [c["id"] for c in self.client.get("/chat/conversations?limit=2&offset=2").json()]
        page3 = [c["id"] for c in self.client.get("/chat/conversations?limit=2&offset=4").json()]
        self.assertEqual(page1 + page2 + page3, newest_first)
        self.assertEqual(self.client.get("/chat/conversations?limit=101").status_code, 422)
        self.assertEqual(self.client.get("/chat/conversations?limit=0").status_code, 422)

    def test_unread_count_endpoint_sums_all_conversations(self):
        self._as(self.alice)
        self._make_conversations(3, messages_each=2)
        # Alice's own message never counts as unread.
        conv = self.db.query(Conversation).first()
        self.db.add(Message(conversation_id=conv.id, sender_id=self.alice.id, content="mine"))
        self.db.commit()

        response = self.client.get("/chat/unread-count")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"unread_count": 6})

    def test_single_conversation_uses_the_same_summary(self):
        self._as(self.alice)
        _, conversations = self._make_conversations(1, messages_each=2)
        body = self.client.get(f"/chat/conversations/{conversations[0].id}").json()
        self.assertEqual(body["last_message"], "c0-m1")
        self.assertEqual(body["unread_count"], 2)


# --- 3. POST /chat/conversations: 400 / 404 / 422 instead of 500 --------------

class CreateConversationTests(_AppCase):
    def test_self_conversation_is_400(self):
        self._as(self.alice)
        response = self.client.post("/chat/conversations", json={"recipient_id": self.alice.id})
        self.assertEqual(response.status_code, 400)

    def test_unknown_recipient_is_404(self):
        self._as(self.alice)
        response = self.client.post("/chat/conversations", json={"recipient_id": 999_999})
        self.assertEqual(response.status_code, 404)

    def test_out_of_range_recipient_is_422(self):
        self._as(self.alice)
        for bad in (0, -1, 2**31, 2**63):
            with self.subTest(recipient_id=bad):
                self.assertEqual(
                    self.client.post("/chat/conversations", json={"recipient_id": bad}).status_code, 422
                )

    def test_valid_recipient_still_works_and_is_idempotent(self):
        self._as(self.alice)
        (bob,) = self._add_users(1)
        first = self.client.post("/chat/conversations", json={"recipient_id": bob.id})
        second = self.client.post("/chat/conversations", json={"recipient_id": bob.id})
        self.assertEqual(first.status_code, 200)
        self.assertEqual(first.json()["id"], second.json()["id"])
        self.assertEqual({p["user_id"] for p in first.json()["participants"]}, {self.alice.id, bob.id})


# --- 4. auth changes disconnect live sockets ----------------------------------

class AuthRevokesSocketsTests(_AppCase):
    def setUp(self):
        super().setUp()
        socket_handlers.active_connections[self.alice.id] = {"sid-a", "sid-b"}
        socket_handlers.sid_to_user_id.update({"sid-a": self.alice.id, "sid-b": self.alice.id})

    def _token(self, kind="access"):
        self.db.refresh(self.alice)
        return ac_token(self.alice.id, self.alice.token, cr=(kind == "access"))

    def _assert_sockets_revoked(self):
        kicked = {call.args[0] for call in self.disconnect.await_args_list}
        self.assertEqual(kicked, {"sid-a", "sid-b"})
        self.assertNotIn(self.alice.id, socket_handlers.active_connections)

    def test_logout_disconnects_sockets(self):
        token = self._token()
        response = self.client.post("/auth/logout", headers={"Authorization": f"Bearer {token}"})
        self.assertEqual(response.status_code, 200)
        self._assert_sockets_revoked()

    def test_logout_with_a_stale_token_changes_nothing(self):
        stale = ac_token(self.alice.id, self.alice.token - 1, cr=True)
        self.client.post("/auth/logout", headers={"Authorization": f"Bearer {stale}"})
        self.disconnect.assert_not_awaited()

    def test_password_change_disconnects_sockets(self):
        self._as(self.alice)
        response = self.client.post(
            "/auth/change-password",
            json={"c_password": "old-password-1", "n_password": "new-password-2"},
        )
        self.assertEqual(response.status_code, 200, response.text)
        self.assertIn("access_token", response.json())
        self._assert_sockets_revoked()

    def test_wrong_current_password_keeps_sockets(self):
        self._as(self.alice)
        response = self.client.post(
            "/auth/change-password",
            json={"c_password": "wrong-password-9", "n_password": "new-password-2"},
        )
        self.assertEqual(response.status_code, 401)
        self.disconnect.assert_not_awaited()

    def test_enabling_2fa_rotates_the_session_and_disconnects_sockets(self):
        self._as(self.alice)
        old_version = self.alice.token
        with patch("modules.auth.router.decrypt_totp_secret", return_value="SECRET"), \
             patch("modules.auth.router.verify_totp_code", return_value=True):
            self.db.query(User).filter_by(id=self.alice.id).update({"totp_secret": "encrypted"})
            self.db.commit()
            response = self.client.post("/auth/2fa/verify-setup", json={"code": "123456"})

        self.assertEqual(response.status_code, 200, response.text)
        body = response.json()
        self.assertTrue(body["totp_enabled"])
        self.assertIn("access_token", body)
        self.assertIn("refresh", response.cookies)
        self.db.refresh(self.alice)
        self.assertEqual(self.alice.token, old_version + 1)
        self._assert_sockets_revoked()

    def test_disabling_2fa_disconnects_sockets(self):
        self._as(self.alice)
        self.db.query(User).filter_by(id=self.alice.id).update({"totp_secret": "encrypted", "totp_enabled": True})
        self.db.commit()
        with patch("modules.auth.router.decrypt_totp_secret", return_value="SECRET"), \
             patch("modules.auth.router.verify_totp_code", return_value=True):
            response = self.client.post(
                "/auth/2fa/disable", json={"code": "123456", "password": "old-password-1"}
            )
        self.assertEqual(response.status_code, 200, response.text)
        self._assert_sockets_revoked()


if __name__ == "__main__":
    unittest.main()

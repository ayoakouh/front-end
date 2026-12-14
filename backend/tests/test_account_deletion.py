import asyncio
import os
import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock, patch

import pyotp
from cryptography.fernet import Fernet
from fastapi import BackgroundTasks, HTTPException, Response
from pydantic import ValidationError
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

APP_DIR = Path(__file__).resolve().parents[1] / "app"
if str(APP_DIR) not in sys.path:
    sys.path.insert(0, str(APP_DIR))

os.environ.setdefault("DB", "sqlite:///:memory:")
os.environ.setdefault("EMAIL_USER", "test@verity.dev")
os.environ.setdefault("EMAIL_PASSWORD", "test-password")
os.environ.setdefault("SESSION_SECRET", "test-session-secret")
os.environ.setdefault("TOTP_ENCRYPTION_KEY", Fernet.generate_key().decode())
os.environ.setdefault("GOOGLE_CLIENT_ID", "test-google-client-id")
os.environ.setdefault("GOOGLE_CLIENT_SECRET", "test-google-client-secret")

from databases import Base  # noqa: E402
from modules.auth.functions import hash_pass  # noqa: E402
from modules.auth.models import AccountDeletionCode, ResetPassword, user as User  # noqa: E402
from modules.auth.router import delete as delete_endpoint, send_delete_code  # noqa: E402
from modules.auth.schemas import deletes  # noqa: E402
from modules.auth.totp import encrypt_totp_secret, generate_totp_secret  # noqa: E402
from modules.chat import socket_handlers  # noqa: E402
from modules.friends.models import Friendships  # noqa: E402
from modules.posts.model import Comment, Post, PostLike  # noqa: E402
from rate_limit import limiter  # noqa: E402


def _make_request():
    req = MagicMock()
    req.client.host = "127.0.0.1"
    return req


class AccountDeletionTests(unittest.TestCase):
    def setUp(self):
        limiter.enabled = False
        self.engine = create_engine("sqlite:///:memory:")
        tables = [
            User.__table__,
            Post.__table__,
            PostLike.__table__,
            Comment.__table__,
            ResetPassword.__table__,
            AccountDeletionCode.__table__,
            Friendships.__table__,
        ]
        removed = []
        for table in tables:
            for idx in list(table.indexes):
                if idx.dialect_options.get("postgresql") or idx.name == "uq_friendships_user_pair":
                    table.indexes.remove(idx)
                    removed.append((table, idx))
        try:
            Base.metadata.create_all(self.engine, tables=tables)
        finally:
            for table, idx in removed:
                table.indexes.add(idx)
        self.SessionLocal = sessionmaker(bind=self.engine)
        self.db = self.SessionLocal()

        socket_handlers.active_connections.clear()
        socket_handlers.sid_to_user_id.clear()

        self.user = User(
            username="deluser",
            email="deluser@verity.dev",
            password=hash_pass("unused-password"),
            expertise="engineering",
        )
        self.db.add(self.user)
        self.db.commit()
        self.db.refresh(self.user)

    def tearDown(self):
        socket_handlers.active_connections.clear()
        socket_handlers.sid_to_user_id.clear()
        self.db.close()
        self.engine.dispose()
        limiter.enabled = True

    def test_deletes_schema_requires_six_digit_code_and_no_password(self):
        with self.assertRaises(ValidationError):
            deletes(confirm="Delete Account")  # type: ignore[call-arg]
        with self.assertRaises(ValidationError):
            deletes(confirm="Delete Account", code="12345")
        with self.assertRaises(ValidationError):
            deletes(confirm="Delete Account", code="abcdef")

        payload = deletes(confirm="Delete Account", code="123456")
        self.assertEqual(payload.confirm, "Delete Account")
        self.assertEqual(payload.code, "123456")

    def test_email_code_deletion_flow_and_socket_revocation(self):
        bg = BackgroundTasks()
        res = send_delete_code(_make_request(), bg, current_user=self.user, db=self.db)
        self.assertTrue(res["sent"])
        self.assertEqual(len(bg.tasks), 1)
        sent_email, sent_code = bg.tasks[0].args
        self.assertEqual(sent_email, self.user.email)
        self.assertRegex(sent_code, r"^\d{6}$")

        # Cooldown rejects immediate resend
        with self.assertRaises(HTTPException) as cooldown_ctx:
            send_delete_code(_make_request(), BackgroundTasks(), current_user=self.user, db=self.db)
        self.assertEqual(cooldown_ctx.exception.status_code, 429)

        # Wrong code fails and increments attempts
        wrong_code = "000000" if sent_code != "000000" else "999999"
        with self.assertRaises(HTTPException) as bad_ctx:
            asyncio.run(
                delete_endpoint(
                    _make_request(),
                    deletes(confirm="Delete Account", code=wrong_code),
                    Response(),
                    current_user=self.user,
                    db=self.db,
                )
            )
        self.assertEqual(bad_ctx.exception.status_code, 401)

        # Register active sockets for user and an online friend
        friend = User(
            username="delfriend",
            email="delfriend@verity.dev",
            password=hash_pass("unused-password"),
            expertise="engineering",
        )
        self.db.add(friend)
        self.db.commit()
        self.db.refresh(friend)
        self.db.add(Friendships(requester_id=self.user.id, receiver_id=friend.id, status="accepted"))
        self.db.commit()

        socket_handlers.active_connections[self.user.id] = {"sid-1", "sid-2"}
        socket_handlers.active_connections[friend.id] = {"sid-friend"}
        socket_handlers.sid_to_user_id["sid-1"] = self.user.id
        socket_handlers.sid_to_user_id["sid-2"] = self.user.id
        socket_handlers.sid_to_user_id["sid-friend"] = friend.id

        mock_disconnect = AsyncMock()
        mock_emit = AsyncMock()
        user_id = self.user.id
        with (
            patch.object(socket_handlers.sio, "disconnect", mock_disconnect),
            patch.object(socket_handlers.sio, "emit", mock_emit),
        ):
            ok = asyncio.run(
                delete_endpoint(
                    _make_request(),
                    deletes(confirm="Delete Account", code=sent_code),
                    Response(),
                    current_user=self.user,
                    db=self.db,
                )
            )

        self.assertTrue(ok)
        self.assertIsNone(self.db.get(User, user_id))
        self.assertNotIn(user_id, socket_handlers.active_connections)
        self.assertNotIn("sid-1", socket_handlers.sid_to_user_id)
        self.assertNotIn("sid-2", socket_handlers.sid_to_user_id)
        self.assertEqual(mock_disconnect.await_count, 2)
        mock_emit.assert_awaited_once_with(
            "presence:update",
            {"user_id": user_id, "online": False},
            room=f"user_{friend.id}",
        )

    def test_totp_deletion_flow_without_password(self):
        secret = generate_totp_secret()
        self.user.totp_secret = encrypt_totp_secret(secret)
        self.user.totp_enabled = True
        self.db.commit()

        # Email code endpoint directs TOTP users to authenticator app
        with self.assertRaises(HTTPException) as email_ctx:
            send_delete_code(_make_request(), BackgroundTasks(), current_user=self.user, db=self.db)
        self.assertEqual(email_ctx.exception.status_code, 400)

        # Wrong TOTP code rejected
        valid_code = pyotp.TOTP(secret).now()
        wrong_code = "000000" if valid_code != "000000" else "999999"
        with self.assertRaises(HTTPException) as bad_ctx:
            asyncio.run(
                delete_endpoint(
                    _make_request(),
                    deletes(confirm="Delete Account", code=wrong_code),
                    Response(),
                    current_user=self.user,
                    db=self.db,
                )
            )
        self.assertEqual(bad_ctx.exception.status_code, 401)
        self.assertEqual(self.user.totp_failed_attempts, 1)

        # Valid TOTP code deletes account and revokes sockets
        socket_handlers.active_connections[self.user.id] = {"sid-totp"}
        socket_handlers.sid_to_user_id["sid-totp"] = self.user.id
        mock_disconnect = AsyncMock()
        mock_emit = AsyncMock()
        user_id = self.user.id
        with (
            patch.object(socket_handlers.sio, "disconnect", mock_disconnect),
            patch.object(socket_handlers.sio, "emit", mock_emit),
        ):
            ok = asyncio.run(
                delete_endpoint(
                    _make_request(),
                    deletes(confirm="Delete Account", code=valid_code),
                    Response(),
                    current_user=self.user,
                    db=self.db,
                )
            )
        self.assertTrue(ok)
        self.assertIsNone(self.db.get(User, user_id))
        self.assertNotIn(user_id, socket_handlers.active_connections)
        mock_disconnect.assert_awaited_once_with("sid-totp")

    def test_expired_email_code_rejected(self):
        self.db.add(
            AccountDeletionCode(
                user_id=self.user.id,
                hashed=hash_pass("123456"),
                expires_at=datetime.now(timezone.utc) - timedelta(minutes=1),
                attempts=0,
            )
        )
        self.db.commit()

        with self.assertRaises(HTTPException) as exp_ctx:
            asyncio.run(
                delete_endpoint(
                    _make_request(),
                    deletes(confirm="Delete Account", code="123456"),
                    Response(),
                    current_user=self.user,
                    db=self.db,
                )
            )
        self.assertEqual(exp_ctx.exception.status_code, 401)


if __name__ == "__main__":
    unittest.main()

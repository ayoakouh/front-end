import asyncio
import os
import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import AsyncMock, patch

import pyotp
from cryptography.fernet import Fernet

os.environ.setdefault("DB", "sqlite:///:memory:")
os.environ.setdefault("EMAIL_USER", "test@example.com")
os.environ.setdefault("EMAIL_PASSWORD", "test-password")
os.environ.setdefault("SESSION_SECRET", "test-secret-key-for-unit-tests")
os.environ.setdefault("GOOGLE_CLIENT_ID", "test-google-client-id")
os.environ.setdefault("GOOGLE_CLIENT_SECRET", "test-google-client-secret")
os.environ.setdefault("CLOUDFLARE_ACCOUNT_ID", "test-cf-account")
os.environ.setdefault("CLOUDFLARE_API_TOKEN", "test-cf-token")
os.environ.setdefault("TOTP_ENCRYPTION_KEY", Fernet.generate_key().decode())

APP_DIR = Path(__file__).resolve().parents[1] / "app"
if str(APP_DIR) not in sys.path:
    sys.path.insert(0, str(APP_DIR))

from fastapi import FastAPI, Request  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from slowapi import _rate_limit_exceeded_handler  # noqa: E402
from slowapi.errors import RateLimitExceeded  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

from databases import Base, get_db  # noqa: E402
from rate_limit import limiter  # noqa: E402
from modules.auth.models import InterviewStatus, user as User  # noqa: E402
from modules.auth.router import router as auth_router  # noqa: E402
from modules.auth.session import get_current_user, get_optional_user  # noqa: E402
from modules.auth.totp import (  # noqa: E402
    encrypt_totp_secret,
    generate_totp_secret,
    verify_and_consume_totp_code,
)
from modules.chat import socket_handlers  # noqa: E402
from modules.chat.router import router as chat_router  # noqa: E402
from modules.friends.models import Friendships  # noqa: E402
from modules.interview.models import InterviewSession  # noqa: E402
from modules.posts.model import Comment, CommentLike, Post, PostLike  # noqa: E402
from modules.posts.router import router as posts_router  # noqa: E402
from modules.public_api.dependencies import (  # noqa: E402
    MAX_API_KEYS_PER_USER,
    public_api_limiter,
    rate_limit_by_api_key,
)
from modules.public_api.models import ApiKey  # noqa: E402
from modules.public_api.router import keys_router, public_router  # noqa: E402


def _create_sqlite_schema(engine):
    tables = [
        User.__table__,
        Post.__table__,
        PostLike.__table__,
        Comment.__table__,
        CommentLike.__table__,
        ApiKey.__table__,
        Friendships.__table__,
        InterviewSession.__table__,
    ]
    removed_indexes = []
    for table in tables:
        for idx in list(table.indexes):
            if idx.dialect_options.get("postgresql") or idx.name == "uq_friendships_user_pair":
                removed_indexes.append((table, idx))
                table.indexes.remove(idx)
    try:
        Base.metadata.create_all(engine, tables=tables)
    finally:
        for table, idx in removed_indexes:
            table.indexes.add(idx)


class AmineSecurityFixesTests(unittest.TestCase):
    def setUp(self):
        limiter.reset()
        public_api_limiter.reset()
        self.engine = create_engine(
            "sqlite:///:memory:",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        _create_sqlite_schema(self.engine)
        self.SessionLocal = sessionmaker(bind=self.engine, autoflush=False)
        self.db = self.SessionLocal()

        self.verified = User(
            username="verified_u",
            email="verified@example.com",
            password="hashed_password",
            expertise="engineering",
            interview_status=InterviewStatus.PASSED.value,
        )
        self.unverified = User(
            username="unverified_u",
            email="unverified@example.com",
            password="hashed_password",
            expertise="engineering",
            interview_status=InterviewStatus.UNVERIFIED.value,
        )
        self.pending = User(
            username="pending_u",
            email="pending@example.com",
            password="hashed_password",
            expertise="engineering",
            interview_status=InterviewStatus.PENDING.value,
        )
        self.stranger = User(
            username="stranger_u",
            email="stranger@example.com",
            password="hashed_password",
            expertise="design",
            interview_status=InterviewStatus.PASSED.value,
        )
        self.db.add_all([self.verified, self.unverified, self.pending, self.stranger])
        self.db.commit()
        for u in (self.verified, self.unverified, self.pending, self.stranger):
            self.db.refresh(u)

        self.active_user = self.verified

        self.app = FastAPI()
        self.app.state.limiter = limiter
        self.app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
        self.app.include_router(auth_router)
        self.app.include_router(posts_router)
        self.app.include_router(chat_router)
        self.app.include_router(keys_router)
        self.app.include_router(public_router)

        def override_get_db():
            db = self.SessionLocal()
            try:
                yield db
            finally:
                db.close()

        def override_get_current_user():
            return self.active_user

        def override_get_optional_user():
            return self.active_user

        self.app.dependency_overrides[get_db] = override_get_db
        self.app.dependency_overrides[get_current_user] = override_get_current_user
        self.app.dependency_overrides[get_optional_user] = override_get_optional_user
        self.client = TestClient(self.app)

    def tearDown(self):
        socket_handlers.active_connections.clear()
        socket_handlers.sid_to_user_id.clear()
        self.db.close()
        self.engine.dispose()

    def _make_api_key(self, owner: User, name: str = "k") -> str:
        self.active_user = owner
        resp = self.client.post("/api-keys", json={"name": name})
        self.assertEqual(resp.status_code, 201, resp.text)
        return resp.json()["api_key"]

    # Issues 1 & 4: Unverified / pending users cannot post via REST or Public API
    def test_unverified_and_pending_users_blocked_on_rest_and_public_api(self):
        for blocked_user in (self.unverified, self.pending):
            self.active_user = blocked_user
            rest_resp = self.client.post(
                "/posts",
                json={"content": "This is a valid post length over ten chars"},
            )
            self.assertEqual(rest_resp.status_code, 403)

            key = self._make_api_key(blocked_user, name=f"key-{blocked_user.username}")
            pub_resp = self.client.post(
                "/api/v1/posts",
                headers={"X-API-Key": key},
                json={"content": "This is a valid post length over ten chars"},
            )
            self.assertEqual(pub_resp.status_code, 403)

        # Verified user succeeds on both
        self.active_user = self.verified
        key = self._make_api_key(self.verified, name="verified-key")
        self.assertEqual(
            self.client.post(
                "/api/v1/posts",
                headers={"X-API-Key": key},
                json={"content": "Verified user post content!"},
            ).status_code,
            201,
        )

    # Issue 2: Out-of-range IDs and offsets return 422 instead of 500
    def test_out_of_range_ids_and_offsets_return_422(self):
        huge_id = 2**70
        key = self._make_api_key(self.verified, name="range-key")

        self.assertEqual(self.client.get(f"/posts/{huge_id}").status_code, 422)
        self.assertEqual(self.client.get(f"/posts?offset={10**20}").status_code, 422)
        self.assertEqual(
            self.client.get(f"/api/v1/posts/{huge_id}", headers={"X-API-Key": key}).status_code,
            422,
        )
        self.assertEqual(
            self.client.get(f"/api/v1/posts?offset={10**20}", headers={"X-API-Key": key}).status_code,
            422,
        )
        self.assertEqual(self.client.delete(f"/api-keys/{huge_id}").status_code, 422)

    # Issue 3: NUL byte in text returns 422 on REST and Public API
    def test_nul_byte_in_text_returns_422(self):
        key = self._make_api_key(self.verified, name="nul-key")
        self.active_user = self.verified

        rest_resp = self.client.post(
            "/posts",
            json={"content": "Hello\x00world with enough length"},
        )
        self.assertEqual(rest_resp.status_code, 422)

        pub_resp = self.client.post(
            "/api/v1/posts",
            headers={"X-API-Key": key},
            json={"content": "Hello\x00world with enough length"},
        )
        self.assertEqual(pub_resp.status_code, 422)

    # Issue 5: Public API rate limit is per user (not per key) and keys per user are capped
    def test_public_api_rate_limit_key_is_per_user_and_keys_capped(self):
        keys = [
            self._make_api_key(self.verified, name=f"key-{i}")
            for i in range(MAX_API_KEYS_PER_USER)
        ]

        # Creating one more key beyond the cap is rejected with 400
        self.active_user = self.verified
        extra = self.client.post("/api-keys", json={"name": "too-many"})
        self.assertEqual(extra.status_code, 400)

        # Two different keys for the same user resolve to the exact same rate-limit bucket
        def _fake_request(api_key: str) -> Request:
            req = Request(
                {
                    "type": "http",
                    "method": "GET",
                    "path": "/api/v1/posts",
                    "headers": [(b"x-api-key", api_key.encode())],
                    "client": ("127.0.0.1", 12345),
                    "app": self.app,
                }
            )
            return req

        bucket_0 = rate_limit_by_api_key(_fake_request(keys[0]))
        bucket_1 = rate_limit_by_api_key(_fake_request(keys[1]))
        self.assertEqual(bucket_0, f"apiuser:{self.verified.id}")
        self.assertEqual(bucket_0, bucket_1)

    # Issue 6: Public API enforces the same min_length=10 post validation as REST
    def test_public_api_enforces_min_length_10(self):
        key = self._make_api_key(self.verified, name="val-key")

        short_create = self.client.post(
            "/api/v1/posts",
            headers={"X-API-Key": key},
            json={"content": "too short"},
        )
        self.assertEqual(short_create.status_code, 422)

        padded_short = self.client.post(
            "/api/v1/posts",
            headers={"X-API-Key": key},
            json={"content": "   123456789   "},
        )
        self.assertEqual(padded_short.status_code, 422)

        created = self.client.post(
            "/api/v1/posts",
            headers={"X-API-Key": key},
            json={"content": "Valid initial content"},
        )
        self.assertEqual(created.status_code, 201)
        post_id = created.json()["id"]

        short_update = self.client.put(
            f"/api/v1/posts/{post_id}",
            headers={"X-API-Key": key},
            json={"content": "short"},
        )
        self.assertEqual(short_update.status_code, 422)

    # Issue 7: Presence only leaks friends, never strangers
    def test_presence_only_exposes_friends(self):
        # verified <-> unverified are friends; stranger is NOT a friend
        self.db.add(
            Friendships(
                requester_id=self.verified.id,
                receiver_id=self.unverified.id,
                status="accepted",
            )
        )
        self.db.commit()

        socket_handlers.active_connections[self.verified.id] = {"sid_v"}
        socket_handlers.active_connections[self.unverified.id] = {"sid_u"}
        socket_handlers.active_connections[self.stranger.id] = {"sid_s"}

        # GET /chat/presence for verified returns only unverified (friend), not stranger
        self.active_user = self.verified
        resp = self.client.get("/chat/presence")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json()["online_user_ids"], [self.unverified.id])

        # GET /auth/users/{username} hides online status for non-friend, shows for friend
        stranger_prof = self.client.get(f"/auth/users/{self.stranger.username}")
        self.assertEqual(stranger_prof.status_code, 200)
        self.assertFalse(stranger_prof.json()["is_online"])

        friend_prof = self.client.get(f"/auth/users/{self.unverified.username}")
        self.assertEqual(friend_prof.status_code, 200)
        self.assertTrue(friend_prof.json()["is_online"])

        # Socket broadcast on offline only emits to friends' rooms, never globally or to strangers
        with patch.object(socket_handlers.sio, "emit", new_callable=AsyncMock) as mock_emit:
            asyncio.run(
                socket_handlers._emit_presence_to_friends(
                    self.verified.id, False, friend_ids={self.unverified.id}
                )
            )
        mock_emit.assert_awaited_once_with(
            "presence:update",
            {"user_id": self.verified.id, "online": False},
            room=f"user_{self.unverified.id}",
        )

    # Issue 8: OAuth 2FA callback sets HttpOnly cookie instead of ?2fa_token= in URL
    def test_oauth_2fa_uses_httponly_cookie_not_query_string(self):
        secret = generate_totp_secret()
        self.verified.google_id = "google-sub-123"
        self.verified.totp_enabled = True
        self.verified.totp_secret = encrypt_totp_secret(secret)
        self.db.commit()

        with (
            patch("modules.auth.router.ex_code_for_token", return_value="fake-access"),
            patch(
                "modules.auth.router.fetch_user",
                return_value={
                    "google_id": "google-sub-123",
                    "email": self.verified.email,
                    "name": self.verified.username,
                    "email_verified": True,
                },
            ),
        ):
            cb_resp = self.client.get(
                "/auth/google/callback?code=abc&state=s1",
                cookies={"oauth_state": "s1", "oauth_verifier": "v1"},
                follow_redirects=False,
            )

        self.assertEqual(cb_resp.status_code, 307)
        location = cb_resp.headers["location"]
        self.assertTrue(location.endswith("/login?2fa=1"))
        self.assertNotIn("2fa_token", location)
        set_cookie = cb_resp.headers.get("set-cookie", "")
        self.assertIn("2fa_pending=", set_cookie)
        self.assertIn("HttpOnly", set_cookie)

        # Completing /auth/2fa/login using only the cookie + code succeeds
        code = pyotp.TOTP(secret).now()
        login_resp = self.client.post(
            "/auth/2fa/login",
            json={"code": code},
            cookies={"2fa_pending": cb_resp.cookies["2fa_pending"]},
        )
        self.assertEqual(login_resp.status_code, 200, login_resp.text)
        self.assertIn("access_token", login_resp.json())

    # Issue 9: TOTP codes cannot be replayed within their time window
    def test_totp_code_cannot_be_replayed(self):
        secret = generate_totp_secret()
        totp = pyotp.TOTP(secret)
        t0 = datetime(2026, 12, 13, 12, 0, 15, tzinfo=timezone.utc)
        code_t0 = totp.at(t0)

        # First use succeeds and records step
        self.assertTrue(verify_and_consume_totp_code(self.verified, secret, code_t0, now=t0))
        self.assertIsNotNone(self.verified.totp_last_used_step)

        # Immediate replay at t0 is rejected
        self.assertFalse(verify_and_consume_totp_code(self.verified, secret, code_t0, now=t0))

        # Replay 10 seconds later (same 30s window) is rejected
        self.assertFalse(
            verify_and_consume_totp_code(self.verified, secret, code_t0, now=t0 + timedelta(seconds=10))
        )

        # Replay 30 seconds later (valid_window=1 previous step) is ALSO rejected
        self.assertFalse(
            verify_and_consume_totp_code(self.verified, secret, code_t0, now=t0 + timedelta(seconds=30))
        )

        # Next time step's fresh code succeeds
        t1 = t0 + timedelta(seconds=30)
        code_t1 = totp.at(t1)
        self.assertTrue(verify_and_consume_totp_code(self.verified, secret, code_t1, now=t1))


if __name__ == "__main__":
    unittest.main()

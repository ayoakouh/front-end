import os
import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

os.environ.setdefault("DB", "sqlite:///:memory:")
os.environ.setdefault("EMAIL_USER", "test@example.com")
os.environ.setdefault("EMAIL_PASSWORD", "test-password")
os.environ.setdefault("SESSION_SECRET", "test-secret-key-for-unit-tests")
os.environ.setdefault("GOOGLE_CLIENT_ID", "test-google-client-id")
os.environ.setdefault("GOOGLE_CLIENT_SECRET", "test-google-client-secret")

APP_DIR = Path(__file__).resolve().parents[1] / "app"
if str(APP_DIR) not in sys.path:
    sys.path.insert(0, str(APP_DIR))

from fastapi import FastAPI  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from unittest.mock import AsyncMock, patch  # noqa: E402
from slowapi import Limiter, _rate_limit_exceeded_handler  # noqa: E402
from slowapi.errors import RateLimitExceeded  # noqa: E402
from sqlalchemy import create_engine, event  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

from databases import Base, get_db  # noqa: E402
from rate_limit import limiter  # noqa: E402
from modules.auth.models import InterviewStatus, user as User  # noqa: E402
from modules.auth.session import get_current_user  # noqa: E402
from modules.chat.models import Notification  # noqa: E402
from modules.friends.models import Friendships  # noqa: E402
from modules.posts.model import Comment, CommentLike, Post, PostLike  # noqa: E402, F401
from modules.public_api.dependencies import hash_api_key, public_api_limiter, rate_limit_by_api_key  # noqa: E402
from modules.public_api.models import ApiKey  # noqa: E402
from modules.public_api.router import keys_router, public_router  # noqa: E402


def _create_sqlite_schema(engine):
    # friendships has a Postgres expression index on least()/greatest(); give SQLite the same functions.
    @event.listens_for(engine, "connect")
    def _sqlite_least_greatest(dbapi_connection, _record):
        dbapi_connection.create_function("least", 2, min, deterministic=True)
        dbapi_connection.create_function("greatest", 2, max, deterministic=True)

    tables = [
        User.__table__, Post.__table__, PostLike.__table__, Comment.__table__, CommentLike.__table__, ApiKey.__table__,
        Friendships.__table__, Notification.__table__,
    ]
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


class PublicApiTests(unittest.TestCase):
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

        self.alice = User(
            username="alice",
            email="alice@example.com",
            password="hashed_password",
            expertise="engineering",
            interview_status=InterviewStatus.PASSED.value,
        )
        self.bob = User(
            username="bob",
            email="bob@example.com",
            password="hashed_password",
            expertise="design",
            interview_status=InterviewStatus.PASSED.value,
        )
        self.db.add_all([self.alice, self.bob])
        self.db.commit()
        self.db.refresh(self.alice)
        self.db.refresh(self.bob)

        self.active_jwt_user = self.alice

        self.app = FastAPI()
        self.app.state.limiter = Limiter(key_func=rate_limit_by_api_key)
        self.app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
        self.app.include_router(keys_router)
        self.app.include_router(public_router)

        def override_get_db():
            db = self.SessionLocal()
            try:
                yield db
            finally:
                db.close()

        def override_get_current_user():
            return self.active_jwt_user

        self.app.dependency_overrides[get_db] = override_get_db
        self.app.dependency_overrides[get_current_user] = override_get_current_user
        self.client = TestClient(self.app)

    def tearDown(self):
        self.db.close()
        self.engine.dispose()

    def _create_key_for(self, owner: User, name: str = "cli-key", expires_in_days: int | None = None) -> dict:
        self.active_jwt_user = owner
        payload = {"name": name}
        if expires_in_days is not None:
            payload["expires_in_days"] = expires_in_days
        resp = self.client.post("/api-keys", json=payload)
        self.assertEqual(resp.status_code, 201)
        return resp.json()

    def test_key_lifecycle_create_list_revoke(self):
        created = self._create_key_for(self.alice, name="  My CLI Script  ", expires_in_days=7)
        self.assertEqual(created["name"], "My CLI Script")
        self.assertTrue(created["api_key"].startswith("fdt_"))
        self.assertEqual(created["key_prefix"], created["api_key"][:12])
        self.assertIsNotNone(created["expires_at"])

        # Raw key is not stored in DB; SHA-256 hash is stored instead
        row = self.db.get(ApiKey, created["id"])
        self.assertIsNotNone(row)
        self.assertEqual(row.key_hash, hash_api_key(created["api_key"]))
        self.assertNotEqual(row.key_hash, created["api_key"])

        # List keys returns metadata without raw key
        listed = self.client.get("/api-keys")
        self.assertEqual(listed.status_code, 200)
        items = listed.json()
        self.assertEqual(len(items), 1)
        self.assertNotIn("api_key", items[0])
        self.assertEqual(items[0]["key_prefix"], created["key_prefix"])

        # Another user cannot revoke Alice's key
        self.active_jwt_user = self.bob
        forbidden_del = self.client.delete(f"/api-keys/{created['id']}")
        self.assertEqual(forbidden_del.status_code, 404)

        # Alice can revoke her key, and subsequent Public API calls return 401
        self.active_jwt_user = self.alice
        del_resp = self.client.delete(f"/api-keys/{created['id']}")
        self.assertEqual(del_resp.status_code, 204)

        unauth_resp = self.client.get("/api/v1/posts", headers={"X-API-Key": created["api_key"]})
        self.assertEqual(unauth_resp.status_code, 401)

    def test_public_posts_crud_and_ownership(self):
        # Missing API key -> 401
        self.assertEqual(self.client.get("/api/v1/posts").status_code, 401)

        alice_key = self._create_key_for(self.alice, name="alice-key")["api_key"]
        bob_key = self._create_key_for(self.bob, name="bob-key")["api_key"]

        # Create post as Alice
        create_resp = self.client.post(
            "/api/v1/posts",
            headers={"X-API-Key": alice_key},
            json={"content": "  Hello from the Public API!  "},
        )
        self.assertEqual(create_resp.status_code, 201)
        post = create_resp.json()
        self.assertEqual(post["content"], "Hello from the Public API!")
        self.assertEqual(post["author_id"], self.alice.id)
        post_id = post["id"]

        # Blank content -> 422
        blank_resp = self.client.post(
            "/api/v1/posts",
            headers={"X-API-Key": alice_key},
            json={"content": "   "},
        )
        self.assertEqual(blank_resp.status_code, 422)

        # List & get single
        list_resp = self.client.get("/api/v1/posts", headers={"X-API-Key": bob_key})
        self.assertEqual(list_resp.status_code, 200)
        self.assertEqual(len(list_resp.json()["items"]), 1)

        get_resp = self.client.get(f"/api/v1/posts/{post_id}", headers={"X-API-Key": bob_key})
        self.assertEqual(get_resp.status_code, 200)
        self.assertEqual(get_resp.json()["id"], post_id)

        # Bob cannot edit or delete Alice's post -> 403
        self.assertEqual(
            self.client.put(
                f"/api/v1/posts/{post_id}",
                headers={"X-API-Key": bob_key},
                json={"content": "Hijacked content!"},
            ).status_code,
            403,
        )
        self.assertEqual(
            self.client.delete(f"/api/v1/posts/{post_id}", headers={"X-API-Key": bob_key}).status_code,
            403,
        )

        # Alice can edit & delete her post
        put_resp = self.client.put(
            f"/api/v1/posts/{post_id}",
            headers={"X-API-Key": alice_key},
            json={"content": "Edited via Public API"},
        )
        self.assertEqual(put_resp.status_code, 200)
        self.assertEqual(put_resp.json()["content"], "Edited via Public API")
        self.assertIsNotNone(put_resp.json()["edited_at"])

        del_resp = self.client.delete(f"/api/v1/posts/{post_id}", headers={"X-API-Key": alice_key})
        self.assertEqual(del_resp.status_code, 204)
        self.assertEqual(
            self.client.get(f"/api/v1/posts/{post_id}", headers={"X-API-Key": alice_key}).status_code,
            404,
        )

    def _notifications_for(self, recipient: User) -> list[str]:
        self.db.expire_all()
        return [n.content for n in self.db.query(Notification).filter_by(user_id=recipient.id).order_by(Notification.id)]

    def test_post_create_update_delete_notify_friends(self):
        carol = User(username="carol", email="carol@example.com", password="hashed_password")
        self.db.add(carol)
        self.db.commit()
        # Bob is Alice's friend; Carol only has a pending request, so she must not be notified.
        self.db.add_all([
            Friendships(requester_id=self.alice.id, receiver_id=self.bob.id, status="accepted"),
            Friendships(requester_id=carol.id, receiver_id=self.alice.id, status="pending"),
        ])
        self.db.commit()
        alice_key = self._create_key_for(self.alice, name="alice-key")["api_key"]
        headers = {"X-API-Key": alice_key}

        with patch("modules.chat.service.sio.emit", new_callable=AsyncMock) as emit:
            post_id = self.client.post("/api/v1/posts", headers=headers, json={"content": "First version"}).json()["id"]
            self.client.put(f"/api/v1/posts/{post_id}", headers=headers, json={"content": "First version"})  # no change
            self.client.put(f"/api/v1/posts/{post_id}", headers=headers, json={"content": "Second version"})
            self.assertEqual(self.client.delete(f"/api/v1/posts/{post_id}", headers=headers).status_code, 204)

        self.assertEqual(
            self._notifications_for(self.bob),
            ["alice created a new post", "alice updated a post", "alice deleted a post"],
        )
        self.assertEqual(self._notifications_for(carol), [])
        self.assertEqual(self._notifications_for(self.alice), [])
        self.assertEqual(emit.await_count, 3)
        self.assertEqual(emit.await_args.kwargs["to"], f"user_{self.bob.id}")

    def test_expired_key_and_failed_interview_guard(self):
        created = self._create_key_for(self.alice, name="expiring")
        row = self.db.get(ApiKey, created["id"])
        row.expires_at = datetime.now(timezone.utc) - timedelta(minutes=1)
        self.db.commit()

        expired_resp = self.client.get("/api/v1/posts", headers={"X-API-Key": created["api_key"]})
        self.assertEqual(expired_resp.status_code, 401)

        # Failed interview user can read via API key, but cannot mutate posts -> 403
        bob_key = self._create_key_for(self.bob, name="bob-readonly")["api_key"]
        bob_row = self.db.get(User, self.bob.id)
        bob_row.interview_status = InterviewStatus.FAILED.value
        self.db.commit()

        self.assertEqual(
            self.client.get("/api/v1/posts", headers={"X-API-Key": bob_key}).status_code,
            200,
        )
        self.assertEqual(
            self.client.post(
                "/api/v1/posts",
                headers={"X-API-Key": bob_key},
                json={"content": "Should be blocked"},
            ).status_code,
            403,
        )


if __name__ == "__main__":
    unittest.main()

import os
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

# Keep the module import away from the real database and mail credentials.
os.environ.setdefault("DB", "sqlite://")
os.environ.setdefault("EMAIL_USER", "test@example.com")
os.environ.setdefault("EMAIL_PASSWORD", "test")
os.environ.setdefault("SESSION_SECRET", "test-secret")

APP_DIR = Path(__file__).resolve().parents[1] / "app"
if str(APP_DIR) not in sys.path:
    sys.path.insert(0, str(APP_DIR))

from fastapi import HTTPException  # noqa: E402
from sqlalchemy import create_engine, func, select  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402

import modules.auth.router as auth_router  # noqa: E402
from databases import Base  # noqa: E402
from modules.auth.models import user as User  # noqa: E402
from modules.posts.model import Post  # noqa: E402, F401


class _NoRows:
    def scalars(self):
        return self

    def first(self):
        return None


class RegistrationEnumerationTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite:///:memory:")
        # Only the table register touches; the posts table has Postgres-only indexes.
        Base.metadata.create_all(self.engine, tables=[User.__table__])
        self.Session = sessionmaker(bind=self.engine)
        self.db = self.Session()

    def tearDown(self):
        self.db.close()
        self.engine.dispose()

    def register(self, username, email, password="password123"):
        # The limiter wrapper is not part of this behaviour; call the endpoint body.
        return auth_router.register.__wrapped__(
            None,
            auth_router.user_create(username=username, email=email, password=password),
            self.db,
        )

    def seed(self, username="alice", email="alice@example.com"):
        with patch.object(auth_router, "hash_pass", return_value="hashed"):
            return self.register(username, email)

    def assert_generic_conflict(self, username, email):
        with patch.object(auth_router, "hash_pass", return_value="hashed") as hasher:
            with self.assertRaises(HTTPException) as ctx:
                self.register(username, email)
        hasher.assert_called_once()  # duplicate must still pay the bcrypt cost
        self.assertEqual(ctx.exception.status_code, 409)
        self.assertEqual(ctx.exception.detail, auth_router.REGISTRATION_FAILED)
        for leak in ("already taken", "email", "username", "exists"):
            self.assertNotIn(leak, ctx.exception.detail.lower())
        self.assertEqual(self.db.scalar(select(func.count()).select_from(User)), 1)

    def test_unique_registration_still_succeeds(self):
        result = self.seed()
        self.assertEqual(result["username"], "alice")
        self.assertEqual(result["email"], "alice@example.com")
        self.assertEqual(self.db.scalar(select(func.count()).select_from(User)), 1)

    def test_taken_email_is_generic(self):
        self.seed()
        self.assert_generic_conflict("bob", "alice@example.com")

    def test_taken_username_is_generic(self):
        self.seed()
        self.assert_generic_conflict("alice", "bob@example.com")

    def test_both_taken_is_generic(self):
        self.seed()
        self.assert_generic_conflict("alice", "alice@example.com")

    def test_email_case_does_not_slip_through(self):
        self.seed()
        self.assert_generic_conflict("bob", "ALICE@example.com")

    def test_unique_violation_race_uses_the_same_message(self):
        self.seed()
        with patch.object(self.db, "execute", return_value=_NoRows()), patch.object(
            auth_router, "hash_pass", return_value="hashed"
        ):
            with self.assertRaises(HTTPException) as ctx:
                self.register("bob", "alice@example.com")
        self.assertEqual(ctx.exception.status_code, 409)
        self.assertEqual(ctx.exception.detail, auth_router.REGISTRATION_FAILED)
        self.assertEqual(self.db.scalar(select(func.count()).select_from(User)), 1)

    def test_no_register_error_mentions_specific_fields(self):
        source = Path(auth_router.__file__).read_text()
        self.assertNotIn("Username or email already taken", source)
        self.assertIn("REGISTRATION_FAILED = ", source)


if __name__ == "__main__":
    unittest.main()

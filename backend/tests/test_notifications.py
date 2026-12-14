"""Notifications for update/delete actions (subject: notification system for all create, update and delete actions)."""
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

from fastapi import FastAPI  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from slowapi import Limiter, _rate_limit_exceeded_handler  # noqa: E402
from slowapi.errors import RateLimitExceeded  # noqa: E402
from sqlalchemy import create_engine, event  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

from databases import Base, get_db  # noqa: E402
from modules.auth.models import user as User  # noqa: E402
from modules.auth.session import get_current_user, require_not_failed  # noqa: E402
from modules.chat.models import Notification  # noqa: E402
from modules.friends.models import Friendships  # noqa: E402
from modules.friends.router import router as friends_router  # noqa: E402
from modules.interview.models import InterviewSession  # noqa: E402
from modules.posts.model import Comment, CommentLike, Post, PostLike  # noqa: E402
from modules.posts.router import router as posts_router  # noqa: E402
from rate_limit import limiter  # noqa: E402


def _create_sqlite_schema(engine):
    # friendships has a Postgres expression index on least()/greatest(); give SQLite the same functions.
    @event.listens_for(engine, "connect")
    def _sqlite_least_greatest(dbapi_connection, _record):
        dbapi_connection.create_function("least", 2, min, deterministic=True)
        dbapi_connection.create_function("greatest", 2, max, deterministic=True)

    tables = [
        User.__table__, Post.__table__, PostLike.__table__, Comment.__table__, CommentLike.__table__,
        Friendships.__table__, Notification.__table__, InterviewSession.__table__,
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


class NotificationActionTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine(
            "sqlite:///:memory:", connect_args={"check_same_thread": False}, poolclass=StaticPool
        )
        _create_sqlite_schema(self.engine)
        self.SessionLocal = sessionmaker(bind=self.engine, autoflush=False)
        self.db = self.SessionLocal()

        self.alice = User(username="alice", email="alice@example.com", password="x")
        self.bob = User(username="bob", email="bob@example.com", password="x")
        self.carol = User(username="carol", email="carol@example.com", password="x")
        self.db.add_all([self.alice, self.bob, self.carol])
        self.db.commit()
        for u in (self.alice, self.bob, self.carol):
            self.db.refresh(u)

        self.post = Post(content="Alice's post content", author_id=self.alice.id)
        self.db.add(self.post)
        self.db.commit()
        self.db.refresh(self.post)

        self.actor = self.bob
        app = FastAPI()
        limiter.reset()
        app.state.limiter = limiter
        app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
        app.include_router(posts_router)
        app.include_router(friends_router)

        def override_get_db():
            db = self.SessionLocal()
            try:
                yield db
            finally:
                db.close()

        app.dependency_overrides[get_db] = override_get_db
        app.dependency_overrides[get_current_user] = lambda: self.actor
        app.dependency_overrides[require_not_failed] = lambda: self.actor
        self.client = TestClient(app)

        self.emit_patch = patch("modules.chat.service.sio.emit", new_callable=AsyncMock)
        self.emit = self.emit_patch.start()

    def tearDown(self):
        self.emit_patch.stop()
        self.db.close()
        self.engine.dispose()

    def _notifications_for(self, recipient: User) -> list[str]:
        self.db.expire_all()
        return [n.content for n in self.db.query(Notification).filter_by(user_id=recipient.id).order_by(Notification.id)]

    def _add_comment(self, author: User, parent: Comment | None = None) -> Comment:
        comment = Comment(
            post_id=self.post.id, author_id=author.id, content="a comment",
            parent_id=parent.id if parent else None,
        )
        self.db.add(comment)
        self.db.commit()
        self.db.refresh(comment)
        return comment

    # --- comments ---------------------------------------------------------

    def test_comment_edit_and_delete_notify_post_author(self):
        comment = self._add_comment(self.bob)
        url = f"/posts/{self.post.id}/comments/{comment.id}"

        self.assertEqual(self.client.patch(url, json={"content": "a comment"}).status_code, 200)  # unchanged
        self.assertEqual(self.client.patch(url, json={"content": "edited text"}).status_code, 200)
        self.assertEqual(self.client.delete(url).status_code, 204)

        self.assertEqual(
            self._notifications_for(self.alice),
            ["bob edited their comment on your post", "bob deleted their comment on your post"],
        )
        self.assertEqual(self._notifications_for(self.bob), [])
        self.assertEqual(self.emit.await_count, 2)

    def test_reply_edit_and_delete_notify_parent_author_not_post_author(self):
        parent = self._add_comment(self.carol)
        reply = self._add_comment(self.bob, parent=parent)
        url = f"/posts/{self.post.id}/comments/{reply.id}"

        self.client.patch(url, json={"content": "edited reply"})
        self.client.delete(url)

        self.assertEqual(
            self._notifications_for(self.carol),
            ["bob edited their reply to your comment", "bob deleted their reply to your comment"],
        )
        self.assertEqual(self._notifications_for(self.alice), [])

    def test_own_comment_on_own_post_sends_nothing(self):
        self.actor = self.alice
        comment = self._add_comment(self.alice)
        url = f"/posts/{self.post.id}/comments/{comment.id}"

        self.client.patch(url, json={"content": "edited text"})
        self.client.delete(url)

        self.assertEqual(self._notifications_for(self.alice), [])
        self.emit.assert_not_awaited()

    # --- friends ----------------------------------------------------------

    def _friendship(self, requester: User, receiver: User, status: str) -> Friendships:
        row = Friendships(requester_id=requester.id, receiver_id=receiver.id, status=status)
        self.db.add(row)
        self.db.commit()
        self.db.refresh(row)
        return row

    def test_decline_notifies_requester(self):
        request = self._friendship(self.alice, self.bob, "pending")
        self.assertEqual(self.client.post(f"/friends/requests/{request.id}/decline").status_code, 200)
        self.assertEqual(self._notifications_for(self.alice), ["bob declined your friend request"])

    def test_cancel_notifies_receiver(self):
        request = self._friendship(self.bob, self.alice, "pending")
        self.assertEqual(self.client.delete(f"/friends/requests/{request.id}").status_code, 204)
        self.assertEqual(self._notifications_for(self.alice), ["bob canceled their friend request"])

    def test_remove_friend_notifies_other_user(self):
        self._friendship(self.alice, self.bob, "accepted")
        self.assertEqual(self.client.delete(f"/friends/{self.alice.id}").status_code, 204)
        self.assertEqual(self._notifications_for(self.alice), ["bob removed you from their friends"])
        self.assertEqual(self.emit.await_args.kwargs["to"], f"user_{self.alice.id}")

    def test_failed_action_sends_nothing(self):
        # Carol cannot decline a request she did not receive -> 403 and no notification
        request = self._friendship(self.alice, self.bob, "pending")
        self.actor = self.carol
        self.assertEqual(self.client.post(f"/friends/requests/{request.id}/decline").status_code, 403)
        self.assertEqual(self._notifications_for(self.alice), [])


if __name__ == "__main__":
    unittest.main()

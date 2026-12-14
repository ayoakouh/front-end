"""One conversation per pair of users, even when two requests race (bug: duplicate conversations)."""
import os
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

os.environ.setdefault("DB", "sqlite:///:memory:")
os.environ.setdefault("EMAIL_USER", "test@example.com")
os.environ.setdefault("EMAIL_PASSWORD", "test-password")
os.environ.setdefault("SESSION_SECRET", "test-secret-key-for-unit-tests")
os.environ.setdefault("GOOGLE_CLIENT_ID", "test-google-client-id")
os.environ.setdefault("GOOGLE_CLIENT_SECRET", "test-google-client-secret")

APP_DIR = Path(__file__).resolve().parents[1] / "app"
if str(APP_DIR) not in sys.path:
    sys.path.insert(0, str(APP_DIR))

from sqlalchemy import create_engine, func, select  # noqa: E402
from sqlalchemy.exc import IntegrityError  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402

import main  # noqa: E402,F401  (registers every model so relationships resolve)
from databases import Base  # noqa: E402
from modules.auth.models import user as User  # noqa: E402
from modules.chat.models import Conversation, ConversationParticipant, Message, MessageRead  # noqa: E402
from modules.chat.service import ConversationService  # noqa: E402


class ConversationPairTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite:///:memory:")
        tables = [User.__table__, Conversation.__table__, ConversationParticipant.__table__,
                  Message.__table__, MessageRead.__table__]
        pg_indexes = []
        for table in tables:
            for idx in list(table.indexes):
                if idx.dialect_options.get("postgresql"):
                    pg_indexes.append((table, idx))
                    table.indexes.remove(idx)
        try:
            Base.metadata.create_all(self.engine, tables=tables)
        finally:
            for table, idx in pg_indexes:
                table.indexes.add(idx)
        self.db = sessionmaker(bind=self.engine)()
        self.alice = User(username="alice", email="alice@example.com", password="x")
        self.bob = User(username="bob", email="bob@example.com", password="x")
        self.db.add_all([self.alice, self.bob])
        self.db.commit()

    def tearDown(self):
        self.db.close()
        self.engine.dispose()

    def _conversation_count(self) -> int:
        return self.db.scalar(select(func.count()).select_from(Conversation))

    def test_same_pair_in_either_order_returns_one_conversation(self):
        first = ConversationService.create(self.db, self.alice.id, self.bob.id)
        second = ConversationService.create(self.db, self.bob.id, self.alice.id)

        self.assertEqual(first.id, second.id)
        self.assertEqual(self._conversation_count(), 1)
        self.assertEqual((first.user_low_id, first.user_high_id), tuple(sorted((self.alice.id, self.bob.id))))
        self.assertEqual({p.user_id for p in first.participants}, {self.alice.id, self.bob.id})

    def test_losing_a_race_returns_the_winners_conversation(self):
        # Another request already inserted the pair, but our existence check ran before that commit.
        winner = ConversationService.create(self.db, self.alice.id, self.bob.id)
        real_lookup = ConversationService._find_by_pair
        with patch.object(
            ConversationService, "_find_by_pair", side_effect=[None, real_lookup(self.db, *sorted((self.alice.id, self.bob.id)))]
        ):
            loser = ConversationService.create(self.db, self.bob.id, self.alice.id)

        self.assertEqual(loser.id, winner.id)
        self.assertEqual(self._conversation_count(), 1)
        self.assertEqual(self.db.scalar(select(func.count()).select_from(ConversationParticipant)), 2)

    def test_database_rejects_a_duplicate_pair(self):
        low, high = sorted((self.alice.id, self.bob.id))
        self.db.add(Conversation(user_low_id=low, user_high_id=high))
        self.db.commit()
        self.db.add(Conversation(user_low_id=low, user_high_id=high))
        with self.assertRaises(IntegrityError):
            self.db.commit()
        self.db.rollback()

    def test_database_rejects_an_unordered_pair(self):
        low, high = sorted((self.alice.id, self.bob.id))
        self.db.add(Conversation(user_low_id=high, user_high_id=low))
        with self.assertRaises(IntegrityError):
            self.db.commit()
        self.db.rollback()

    def test_conversation_with_yourself_is_refused(self):
        with self.assertRaises(ValueError):
            ConversationService.create(self.db, self.alice.id, self.alice.id)
        self.assertEqual(self._conversation_count(), 0)


if __name__ == "__main__":
    unittest.main()

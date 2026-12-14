"""one conversation per user pair (unique constraint)

Revision ID: 20261214_conv_user_pair
Revises: 20261213_merge_api_keys
Create Date: 2026-12-14 10:00:00.000000

Two concurrent "start chat" requests could both pass the "does a conversation exist?"
check and insert two conversations for the same pair. This adds
conversations.user_low_id / user_high_id (the pair as smaller id, larger id) with a
UNIQUE constraint so the database rejects the second insert.

Before adding the constraint, existing duplicates are merged: for each pair the oldest
conversation (lowest id) is kept, the other conversations' messages are moved into it,
and the now-empty duplicates are deleted (their participant rows cascade).
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op


revision: str = "20261214_conv_user_pair"
down_revision: Union[str, Sequence[str], None] = "20261213_merge_api_keys"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "conversations",
        sa.Column("user_low_id", sa.Integer(), sa.ForeignKey("USERS.id", ondelete="SET NULL"), nullable=True),
    )
    op.add_column(
        "conversations",
        sa.Column("user_high_id", sa.Integer(), sa.ForeignKey("USERS.id", ondelete="SET NULL"), nullable=True),
    )

    # Pair of every two-person conversation, and the conversation each pair keeps.
    op.execute(
        """
        CREATE TEMPORARY TABLE conv_pairs ON COMMIT DROP AS
        SELECT conversation_id,
               MIN(user_id) AS user_low_id,
               MAX(user_id) AS user_high_id
        FROM conversation_participants
        GROUP BY conversation_id
        HAVING COUNT(DISTINCT user_id) = 2
        """
    )
    op.execute(
        """
        CREATE TEMPORARY TABLE conv_keep ON COMMIT DROP AS
        SELECT conversation_id,
               user_low_id,
               user_high_id,
               MIN(conversation_id) OVER (PARTITION BY user_low_id, user_high_id) AS keep_id
        FROM conv_pairs
        """
    )

    # Merge duplicates into the kept conversation.
    op.execute(
        """
        UPDATE messages AS m
        SET conversation_id = k.keep_id
        FROM conv_keep AS k
        WHERE m.conversation_id = k.conversation_id
          AND k.conversation_id <> k.keep_id
        """
    )
    op.execute(
        """
        UPDATE conversations AS c
        SET updated_at = d.latest
        FROM (
            SELECT k.keep_id, MAX(c2.updated_at) AS latest
            FROM conv_keep AS k
            JOIN conversations AS c2 ON c2.id = k.conversation_id
            GROUP BY k.keep_id
        ) AS d
        WHERE c.id = d.keep_id
          AND d.latest IS NOT NULL
          AND (c.updated_at IS NULL OR d.latest > c.updated_at)
        """
    )
    op.execute(
        """
        DELETE FROM conversations
        WHERE id IN (SELECT conversation_id FROM conv_keep WHERE conversation_id <> keep_id)
        """
    )

    # Backfill the pair on the surviving conversations.
    op.execute(
        """
        UPDATE conversations AS c
        SET user_low_id = k.user_low_id,
            user_high_id = k.user_high_id
        FROM conv_keep AS k
        WHERE c.id = k.conversation_id
          AND k.conversation_id = k.keep_id
        """
    )

    op.create_unique_constraint(
        "uq_conversations_user_pair", "conversations", ["user_low_id", "user_high_id"]
    )
    op.create_check_constraint(
        "ck_conversations_user_pair_order", "conversations", "user_low_id < user_high_id"
    )


def downgrade() -> None:
    # Merged duplicates are not restored.
    op.drop_constraint("ck_conversations_user_pair_order", "conversations", type_="check")
    op.drop_constraint("uq_conversations_user_pair", "conversations", type_="unique")
    op.drop_column("conversations", "user_high_id")
    op.drop_column("conversations", "user_low_id")

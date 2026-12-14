"""add message_reads table (durable per-user read receipts)

Revision ID: 20261209_add_message_reads
Revises: 20261208_add_delete_codes
Create Date: 2026-12-09 15:00:00.000000

Backfills one receipt per (message, non-sender participant) for every message
whose legacy messages.is_read flag is already TRUE, so nobody's unread badge
jumps up after the upgrade. The legacy column is left in place.
"""
from typing import Sequence, Union

from alembic import op


revision: str = "20261209_add_message_reads"
down_revision: Union[str, Sequence[str], None] = "20261208_add_delete_codes"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        '''
        CREATE TABLE IF NOT EXISTS message_reads (
            message_id INTEGER NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
            user_id    INTEGER NOT NULL REFERENCES "USERS"(id) ON DELETE CASCADE,
            read_at    TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT (now() AT TIME ZONE 'utc'),
            PRIMARY KEY (message_id, user_id)
        )
        '''
    )
    op.execute(
        "CREATE INDEX IF NOT EXISTS ix_message_reads_user_id ON message_reads (user_id)"
    )
    op.execute(
        '''
        INSERT INTO message_reads (message_id, user_id, read_at)
        SELECT m.id, cp.user_id, COALESCE(m.created_at, now() AT TIME ZONE 'utc')
        FROM messages m
        JOIN conversation_participants cp ON cp.conversation_id = m.conversation_id
        WHERE m.is_read IS TRUE
          AND cp.user_id <> m.sender_id
        ON CONFLICT DO NOTHING
        '''
    )


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS message_reads")

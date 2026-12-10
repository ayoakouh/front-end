"""add account deletion verification codes table

Revision ID: 20261208_add_delete_codes
Revises: 20261208_add_totp_lockout
Create Date: 2026-12-08 16:20:00.000000

"""
from typing import Sequence, Union

from alembic import op


revision: str = "20261208_add_delete_codes"
down_revision: Union[str, Sequence[str], None] = "20261208_add_totp_lockout"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        '''
        CREATE TABLE IF NOT EXISTS "Account_Deletion_Codes" (
            id SERIAL PRIMARY KEY,
            user_id INTEGER NOT NULL UNIQUE REFERENCES "USERS"(id) ON DELETE CASCADE,
            hashed VARCHAR(255) NOT NULL,
            expires_at TIMESTAMPTZ NOT NULL,
            attempts INTEGER NOT NULL DEFAULT 0
        )
        '''
    )
    op.execute(
        'CREATE INDEX IF NOT EXISTS ix_account_deletion_codes_expires_at '
        'ON "Account_Deletion_Codes" (expires_at)'
    )


def downgrade() -> None:
    op.execute('DROP TABLE IF EXISTS "Account_Deletion_Codes"')

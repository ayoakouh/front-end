"""add totp lockout columns to users

Revision ID: 20261208_add_totp_lockout
Revises: 48fd8fdfa40c
Create Date: 2026-12-08 11:50:00.000000

"""
from typing import Sequence, Union

from alembic import op


revision: str = "20261208_add_totp_lockout"
down_revision: Union[str, Sequence[str], None] = "48fd8fdfa40c"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        'ALTER TABLE "USERS" ADD COLUMN IF NOT EXISTS totp_failed_attempts INTEGER NOT NULL DEFAULT 0'
    )
    op.execute(
        'ALTER TABLE "USERS" ADD COLUMN IF NOT EXISTS totp_locked_until TIMESTAMPTZ'
    )


def downgrade() -> None:
    op.execute('ALTER TABLE "USERS" DROP COLUMN IF EXISTS totp_locked_until')
    op.execute('ALTER TABLE "USERS" DROP COLUMN IF EXISTS totp_failed_attempts')

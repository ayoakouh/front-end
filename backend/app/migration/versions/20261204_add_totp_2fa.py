"""add totp 2fa columns to users

Revision ID: 20261204_add_totp_2fa
Revises: 20261203_add_search_indexes
Create Date: 2026-12-04

"""
from typing import Sequence, Union

from alembic import op


revision: str = "20261204_add_totp_2fa"
down_revision: Union[str, Sequence[str], None] = "20261203_add_search_indexes"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        'ALTER TABLE "USERS" ADD COLUMN IF NOT EXISTS totp_secret VARCHAR(255)'
    )
    op.execute(
        'ALTER TABLE "USERS" ADD COLUMN IF NOT EXISTS totp_enabled BOOLEAN NOT NULL DEFAULT FALSE'
    )


def downgrade() -> None:
    op.execute('ALTER TABLE "USERS" DROP COLUMN IF EXISTS totp_enabled')
    op.execute('ALTER TABLE "USERS" DROP COLUMN IF EXISTS totp_secret')

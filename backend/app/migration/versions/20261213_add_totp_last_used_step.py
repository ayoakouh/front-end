"""add totp_last_used_step for TOTP replay protection

Revision ID: 20261213_totp_replay
Revises: 20261213_merge_api_keys
Create Date: 2026-12-13 17:15:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "20261213_totp_replay"
down_revision: Union[str, Sequence[str], None] = "20261213_merge_api_keys"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("USERS", sa.Column("totp_last_used_step", sa.BigInteger(), nullable=True))


def downgrade() -> None:
    op.drop_column("USERS", "totp_last_used_step")

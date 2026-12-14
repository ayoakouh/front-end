"""add api keys table

Revision ID: 20261207_api_keys
Revises: 48fd8fdfa40c
Create Date: 2026-12-07 09:36:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "20261207_api_keys"
down_revision: Union[str, Sequence[str], None] = "48fd8fdfa40c"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create API_KEYS table and indexes."""
    op.create_table(
        "API_KEYS",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        sa.Column("key_prefix", sa.String(length=16), nullable=False),
        sa.Column("key_hash", sa.String(length=64), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("last_used_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["user_id"], ["USERS.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_API_KEYS_key_hash"), "API_KEYS", ["key_hash"], unique=True)
    op.create_index(op.f("ix_API_KEYS_user_id"), "API_KEYS", ["user_id"], unique=False)


def downgrade() -> None:
    """Drop API_KEYS table and indexes."""
    op.drop_index(op.f("ix_API_KEYS_user_id"), table_name="API_KEYS")
    op.drop_index(op.f("ix_API_KEYS_key_hash"), table_name="API_KEYS")
    op.drop_table("API_KEYS")

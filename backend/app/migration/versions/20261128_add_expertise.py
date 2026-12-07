"""add expertise to users

Revision ID: 20261128_add_expertise
Revises: 7888ed31aac7
Create Date: 2026-11-28

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "20261128_add_expertise"
down_revision: Union[str, Sequence[str], None] = "7888ed31aac7"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "USERS",
        sa.Column("expertise", sa.String(length=40), nullable=True),
    )
    op.create_index(op.f("ix_USERS_expertise"), "USERS", ["expertise"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_USERS_expertise"), table_name="USERS")
    op.drop_column("USERS", "expertise")

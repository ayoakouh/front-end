"""merge migrations

Revision ID: 48fd8fdfa40c
Revises: 53ff3da3f9ee
Create Date: 2026-12-06 14:42:22.101774

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '48fd8fdfa40c'
down_revision: Union[str, Sequence[str], None] = '53ff3da3f9ee'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass

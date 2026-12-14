"""merge heads

Revision ID: 6440289a2a3b
Revises: 20261214_conv_user_pair, 90822025a9a9
Create Date: 2026-12-13 20:05:29.070021

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '6440289a2a3b'
down_revision: Union[str, Sequence[str], None] = ('20261214_conv_user_pair', '90822025a9a9')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass

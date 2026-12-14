"""merge heads

Revision ID: 90822025a9a9
Revises: 188fcc6229b6, 20261213_totp_replay
Create Date: 2026-12-13 18:35:56.348826

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '90822025a9a9'
down_revision: Union[str, Sequence[str], None] = ('188fcc6229b6', '20261213_totp_replay')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass

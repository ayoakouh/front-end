"""merge api_keys and backfill_expertise heads

Revision ID: 20261213_merge_api_keys
Revises: 20261211_backfill_expertise, 20261207_api_keys
Create Date: 2026-12-13 09:35:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '20261213_merge_api_keys'
down_revision: Union[str, Sequence[str], None] = ('20261211_backfill_expertise', '20261207_api_keys')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass

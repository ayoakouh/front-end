"""merge message_reads and interview_status heads

Revision ID: 89d17ba2d101
Revises: 20261209_add_message_reads, 9361793d6d16
Create Date: 2026-12-10 11:19:28.303024

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '89d17ba2d101'
down_revision: Union[str, Sequence[str], None] = ('20261209_add_message_reads', '9361793d6d16')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass

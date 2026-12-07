"""merge comment likes + interview cascade heads

Revision ID: 20261205_merge_heads
Revises: 20261205_comment_likes, e01056ee0249
"""
from typing import Sequence, Union

revision: str = "20261205_merge_heads"
down_revision: Union[str, Sequence[str], None] = ("20261205_comment_likes", "e01056ee0249")
branch_labels = None
depends_on = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
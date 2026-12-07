"""merge interview/friends and search/2fa/failure migration heads

Revision ID: 20261204_merge_heads
Revises: b42d9da70a81, 20261204_interview_failure
Create Date: 2026-12-04

"""
from typing import Sequence, Union


revision: str = "20261204_merge_heads"
down_revision: Union[str, Sequence[str], None] = (
    "b42d9da70a81",
    "20261204_interview_failure",
)
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass

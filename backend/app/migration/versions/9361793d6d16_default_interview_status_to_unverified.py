"""default interview status to unverified

Revision ID: 9361793d6d16
Revises: 48fd8fdfa40c
Create Date: 2026-12-07 22:19:44.393901

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '9361793d6d16'
down_revision: Union[str, Sequence[str], None] = '20261208_add_delete_codes'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.alter_column(
        "USERS",
        "interview_status",
        server_default=sa.text("'unverified'"),
    )

    op.execute("""
        UPDATE "USERS" AS u
        SET interview_status = 'unverified'
        WHERE u.interview_status = 'passed'
          AND NOT EXISTS (
              SELECT 1
              FROM interview_sessions AS s
              WHERE s.user_id = u.id
                AND s.status = 'passed'
          )
    """)


def downgrade() -> None:
    op.alter_column(
        "USERS",
        "interview_status",
        server_default=sa.text("'passed'"),
    )
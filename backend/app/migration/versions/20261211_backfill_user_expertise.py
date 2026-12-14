"""backfill user expertise from interview sessions

Revision ID: 20261211_backfill_expertise
Revises: 89d17ba2d101
Create Date: 2026-12-11 09:00:00.000000

"""
from typing import Sequence, Union

from alembic import op


revision: str = "20261211_backfill_expertise"
down_revision: Union[str, Sequence[str], None] = "89d17ba2d101"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Normalize any non-canonical display labels stored directly in USERS.expertise.
    op.execute(
        """
        UPDATE "USERS"
        SET expertise = CASE
            WHEN LOWER(BTRIM(expertise)) IN ('engineering', 'engineering & technology', 'software engineering') THEN 'engineering'
            WHEN LOWER(BTRIM(expertise)) IN ('product', 'product & design') THEN 'product'
            WHEN LOWER(BTRIM(expertise)) IN ('datascience', 'data science & ai') THEN 'datascience'
            WHEN LOWER(BTRIM(expertise)) IN ('business', 'business & strategy') THEN 'business'
            ELSE expertise
        END
        WHERE expertise IS NOT NULL AND BTRIM(expertise) <> ''
        """
    )

    # Backfill missing USERS.expertise from the user's interview session field.
    op.execute(
        """
        UPDATE "USERS" AS u
        SET expertise = CASE
            WHEN LOWER(BTRIM(s.field)) IN ('engineering', 'engineering & technology', 'software engineering') THEN 'engineering'
            WHEN LOWER(BTRIM(s.field)) IN ('product', 'product & design') THEN 'product'
            WHEN LOWER(BTRIM(s.field)) IN ('datascience', 'data science & ai') THEN 'datascience'
            WHEN LOWER(BTRIM(s.field)) IN ('business', 'business & strategy') THEN 'business'
            ELSE 'engineering'
        END
        FROM (
            SELECT DISTINCT ON (user_id) user_id, field
            FROM interview_sessions
            WHERE field IS NOT NULL AND BTRIM(field) <> ''
            ORDER BY user_id, (status = 'passed') DESC, started_at DESC
        ) AS s
        WHERE u.id = s.user_id
          AND (u.expertise IS NULL OR BTRIM(u.expertise) = '')
        """
    )


def downgrade() -> None:
    pass

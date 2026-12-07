"""add postgresql full-text and trigram search indexes

Revision ID: 20261203_add_search_indexes
Revises: 20261128_add_expertise
Create Date: 2026-12-03

"""
from typing import Sequence, Union

from alembic import op


revision: str = "20261203_add_search_indexes"
down_revision: Union[str, Sequence[str], None] = "20261128_add_expertise"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS pg_trgm")
    op.execute(
        'CREATE INDEX IF NOT EXISTS ix_posts_content_fts '
        'ON "POSTS" USING GIN (to_tsvector(\'simple\', content))'
    )
    op.execute(
        'CREATE INDEX IF NOT EXISTS ix_posts_content_trgm '
        'ON "POSTS" USING GIN (content gin_trgm_ops)'
    )
    op.execute(
        'CREATE INDEX IF NOT EXISTS ix_users_username_trgm '
        'ON "USERS" USING GIN (username gin_trgm_ops)'
    )
    op.execute(
        'CREATE INDEX IF NOT EXISTS ix_users_expertise_trgm '
        'ON "USERS" USING GIN (expertise gin_trgm_ops)'
    )


def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS ix_users_expertise_trgm")
    op.execute("DROP INDEX IF EXISTS ix_users_username_trgm")
    op.execute("DROP INDEX IF EXISTS ix_posts_content_trgm")
    op.execute("DROP INDEX IF EXISTS ix_posts_content_fts")

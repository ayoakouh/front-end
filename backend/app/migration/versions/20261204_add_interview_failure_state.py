"""add interview failure and cooldown state columns to users

Revision ID: 20261204_interview_failure
Revises: 20261204_add_totp_2fa
Create Date: 2026-12-04

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261204_interview_failure"
down_revision: Union[str, Sequence[str], None] = "20261204_add_totp_2fa"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "USERS",
        sa.Column(
            "interview_status",
            sa.String(length=20),
            nullable=False,
            server_default=sa.text("'passed'"),
        ),
    )
    op.add_column(
        "USERS",
        sa.Column(
            "interview_fail_count",
            sa.Integer(),
            nullable=False,
            server_default=sa.text("0"),
        ),
    )
    op.add_column(
        "USERS",
        sa.Column("interview_retry_after", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column(
        "USERS",
        sa.Column("interview_last_score", sa.Integer(), nullable=True),
    )
    op.add_column(
        "USERS",
        sa.Column("interview_last_feedback", sa.JSON(), nullable=True),
    )
    op.add_column(
        "USERS",
        sa.Column("interview_last_reason", sa.Text(), nullable=True),
    )

    op.create_index(
        op.f("ix_USERS_interview_status"),
        "USERS",
        ["interview_status"],
        unique=False,
    )
    op.create_check_constraint(
        "ck_users_interview_status",
        "USERS",
        "interview_status IN ('passed', 'failed', 'pending', 'unverified')",
    )
    op.create_check_constraint(
        "ck_users_interview_fail_count_nonneg",
        "USERS",
        "interview_fail_count >= 0",
    )
    op.create_check_constraint(
        "ck_users_interview_score_range",
        "USERS",
        "interview_last_score IS NULL OR (interview_last_score >= 0 AND interview_last_score <= 100)",
    )


def downgrade() -> None:
    op.drop_constraint("ck_users_interview_score_range", "USERS", type_="check")
    op.drop_constraint("ck_users_interview_fail_count_nonneg", "USERS", type_="check")
    op.drop_constraint("ck_users_interview_status", "USERS", type_="check")
    op.drop_index(op.f("ix_USERS_interview_status"), table_name="USERS")

    op.drop_column("USERS", "interview_last_reason")
    op.drop_column("USERS", "interview_last_feedback")
    op.drop_column("USERS", "interview_last_score")
    op.drop_column("USERS", "interview_retry_after")
    op.drop_column("USERS", "interview_fail_count")
    op.drop_column("USERS", "interview_status")

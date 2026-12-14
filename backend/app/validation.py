from typing import Annotated
from fastapi import Path

# PostgreSQL 32-bit signed INTEGER upper bound (primary keys / foreign keys)
MAX_INT32 = 2_147_483_647
# Upper bounds for SQL OFFSET / page queries to prevent BIGINT overflow & huge scans
MAX_OFFSET = 1_000_000
MAX_PAGE = 100_000

POST_CONTENT_MIN_LENGTH = 10
POST_CONTENT_MAX_LENGTH = 5000

PositiveId = Annotated[int, Path(ge=1, le=MAX_INT32)]


def reject_nul_bytes(value: str, field_name: str = "Text") -> str:
    if "\x00" in value:
        raise ValueError(f"{field_name} must not contain NUL bytes")
    return value


def validate_post_content(value: str) -> str:
    reject_nul_bytes(value, "Post content")
    cleaned = value.strip()
    if len(cleaned) < POST_CONTENT_MIN_LENGTH:
        raise ValueError(f"Content must be at least {POST_CONTENT_MIN_LENGTH} characters")
    if len(cleaned) > POST_CONTENT_MAX_LENGTH:
        raise ValueError(f"Content must be at most {POST_CONTENT_MAX_LENGTH} characters")
    return cleaned

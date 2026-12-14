from pydantic import BaseModel, Field, field_validator
from datetime import datetime
from validation import (
    MAX_INT32,
    POST_CONTENT_MAX_LENGTH,
    POST_CONTENT_MIN_LENGTH,
    reject_nul_bytes,
    validate_post_content,
)


class post_content(BaseModel):
    content: str = Field(min_length=POST_CONTENT_MIN_LENGTH, max_length=POST_CONTENT_MAX_LENGTH)

    @field_validator("content")
    @classmethod
    def _strip_and_check(cls, v: str) -> str:
        return validate_post_content(v)


class author_public(BaseModel):
    id: int
    username: str
    expertise: str | None = None
    model_config = {"from_attributes": True}
    verified: bool = False


class post_response(BaseModel):
    id: int
    content: str
    created_at: datetime
    edited_at: datetime | None
    author: author_public
    like_count: int = 0
    comment_count: int = 0
    liked_by_me: bool = False
    model_config = {"from_attributes": True}


class like_response(BaseModel):
    liked: bool
    like_count: int


class comment_create(BaseModel):
    content: str = Field(min_length=1, max_length=2000)
    parent_id: int | None = Field(default=None, ge=1, le=MAX_INT32)

    @field_validator("content")
    @classmethod
    def __str_str(cls, v: str) -> str:
        reject_nul_bytes(v, "Comment content")
        v = v.strip()
        if not v:
            raise ValueError("It's an empty comment")
        return v


class comment_update(BaseModel):
    content: str = Field(min_length=1, max_length=2000)

    @field_validator("content")
    @classmethod
    def _strip(cls, v: str) -> str:
        reject_nul_bytes(v, "Comment content")
        v = v.strip()
        if not v:
            raise ValueError("It's an empty comment")
        return v


class comment_author(BaseModel):
    id: int
    username: str
    avatar_url: str | None = None
    expertise: str | None = None
    interview_status: str | None = None
    model_config = {"from_attributes": True}
    verified: bool = False


class comment_res(BaseModel):
    id: int
    content: str
    created_at: datetime
    edited_at: datetime | None = None
    parent_id: int | None = None
    author: comment_author
    like_count: int = 0
    liked_by_me: bool = False
    model_config = {"from_attributes": True}
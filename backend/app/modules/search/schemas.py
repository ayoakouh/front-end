from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict


class SearchAuthorItem(BaseModel):
    id: int
    username: str
    avatar_url: str | None = None
    expertise: str | None = None

    model_config = ConfigDict(from_attributes=True)


class SearchUserItem(BaseModel):
    id: int
    username: str
    avatar_url: str | None = None
    expertise: str | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SearchPostItem(BaseModel):
    id: int
    content: str
    snippet: str
    created_at: datetime
    edited_at: datetime | None = None
    author: SearchAuthorItem
    like_count: int = 0
    comment_count: int = 0

    model_config = ConfigDict(from_attributes=True)


class SearchSuggestResponse(BaseModel):
    query: str
    users: list[SearchUserItem]
    posts: list[SearchPostItem]


class PaginatedSearchResponse(BaseModel):
    query: str
    type: Literal["all", "posts", "users"]
    posts: list[SearchPostItem]
    users: list[SearchUserItem]
    total_posts: int
    total_users: int
    page: int
    limit: int
    total_pages: int

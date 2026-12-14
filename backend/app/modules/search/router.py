from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from rate_limit import limiter
from sqlalchemy.orm import Session

from databases import get_db
from modules.auth.models import user as User
from modules.auth.session import get_current_user
from modules.search.schemas import PaginatedSearchResponse, SearchSuggestResponse
from modules.search.service import SearchService, normalize_query
from validation import MAX_PAGE

router = APIRouter(prefix="/search", tags=["search"])


@router.get("/suggest", response_model=SearchSuggestResponse)
@limiter.limit("60/minute")
def search_suggest(
    request: Request,
    q: str = Query(..., min_length=1, max_length=100),
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if "\x00" in q:
        raise HTTPException(status_code=422, detail="Search query must not contain NUL bytes")
    cleaned = normalize_query(q)
    if not cleaned:
        raise HTTPException(status_code=422, detail="Search query cannot be blank")
    return SearchService.suggest(db, cleaned)


@router.get("", response_model=PaginatedSearchResponse)
@limiter.limit("60/minute")
def search_all(
    request: Request,
    q: str = Query(..., min_length=1, max_length=100),
    type: Literal["all", "posts", "users"] = Query("all"),
    sort: Literal["relevance", "recent", "popular"] = Query("relevance"),
    date_range: Literal["all", "24h", "7d", "30d"] = Query("all"),
    expertise: Literal["engineering", "product", "datascience", "business"] | None = Query(None),
    has_comments: bool = Query(False),
    page: int = Query(1, ge=1, le=MAX_PAGE),
    limit: int = Query(10, ge=1, le=50),
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if "\x00" in q or (expertise is not None and "\x00" in expertise):
        raise HTTPException(status_code=422, detail="Search parameters must not contain NUL bytes")
    cleaned = normalize_query(q)
    if not cleaned:
        raise HTTPException(status_code=422, detail="Search query cannot be blank")
    clean_expertise = normalize_query(expertise) if expertise else None
    return SearchService.search(
        db=db,
        raw_query=cleaned,
        search_type=type,
        sort=sort,
        date_range=date_range,
        expertise=clean_expertise or None,
        has_comments=has_comments,
        page=page,
        limit=limit,
    )

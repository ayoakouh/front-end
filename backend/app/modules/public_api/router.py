from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, Request, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from databases import get_db
from rate_limit import limiter
from modules.auth.models import user
from modules.auth.session import get_current_user
from modules.chat.service import create_notifications, push_notifications
from modules.friends.service import accepted_friend_ids
from modules.posts.model import Post
from modules.public_api.dependencies import (
    MAX_API_KEYS_PER_USER,
    generate_api_key,
    get_api_key_user,
    public_api_limiter,
    require_api_key_not_failed,
)
from modules.public_api.models import ApiKey
from modules.public_api.schemas import (
    ApiKeyCreate,
    ApiKeyCreatedResponse,
    ApiKeyInfo,
    PublicPostCreate,
    PublicPostListResponse,
    PublicPostResponse,
    PublicPostUpdate,
)
from validation import MAX_OFFSET, PositiveId

# 1) JWT-authenticated routes for users to manage their own API keys
keys_router = APIRouter(prefix="/api-keys", tags=["API Keys"])


@keys_router.post("", response_model=ApiKeyCreatedResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
def create_api_key(
    request: Request,
    payload: ApiKeyCreate,
    current_user: user = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    existing_count = (
        db.scalar(
            select(func.count(ApiKey.id)).where(
                ApiKey.user_id == current_user.id,
                ApiKey.is_active.is_(True),
            )
        )
        or 0
    )
    if existing_count >= MAX_API_KEYS_PER_USER:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Maximum number of API keys ({MAX_API_KEYS_PER_USER}) reached. Revoke an existing key first.",
        )

    raw_key, key_prefix, key_hash = generate_api_key()
    expires_at = (
        datetime.now(timezone.utc) + timedelta(days=payload.expires_in_days)
        if payload.expires_in_days
        else None
    )
    record = ApiKey(
        user_id=current_user.id,
        name=payload.name,
        key_prefix=key_prefix,
        key_hash=key_hash,
        expires_at=expires_at,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return ApiKeyCreatedResponse(
        id=record.id,
        name=record.name,
        key_prefix=record.key_prefix,
        api_key=raw_key,
        expires_at=record.expires_at,
        created_at=record.created_at,
    )


@keys_router.get("", response_model=list[ApiKeyInfo])
def list_api_keys(
    current_user: user = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.execute(
            select(ApiKey)
            .where(ApiKey.user_id == current_user.id)
            .order_by(ApiKey.created_at.desc())
        )
        .scalars()
        .all()
    )


@keys_router.delete("/{key_id}", status_code=status.HTTP_204_NO_CONTENT)
def revoke_api_key(
    key_id: PositiveId,
    current_user: user = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = db.execute(
        select(ApiKey).where(ApiKey.id == key_id, ApiKey.user_id == current_user.id)
    ).scalar_one_or_none()
    if record is None:
        raise HTTPException(status_code=404, detail="API key not found")
    db.delete(record)
    db.commit()


# 2) Public API routes (API-key authenticated + rate-limited)
public_router = APIRouter(prefix="/api/v1", tags=["Public API"])


def _get_post_or_404(db: Session, post_id: int) -> Post:
    post = db.execute(select(Post).where(Post.id == post_id)).scalar_one_or_none()
    if post is None:
        raise HTTPException(status_code=404, detail="Post not found")
    return post


def _notify_friends(db: Session, background: BackgroundTasks, author: user, content: str) -> None:
    """Same friend notifications as the REST /posts routes: save in one commit, push after the response."""
    payloads = create_notifications(db, accepted_friend_ids(db, author.id), content)
    background.add_task(push_notifications, payloads)


def _require_post_owner(post: Post, api_user: user, action: str) -> None:
    if post.author_id != api_user.id:
        raise HTTPException(
            status_code=403, detail=f"You can only {action} your own posts"
        )


@public_router.get(
    "/posts",
    response_model=PublicPostListResponse,
    summary="List posts",
    description="Retrieve paginated posts. Requires `X-API-Key` header. Rate limit: 60 requests/minute.",
)
@public_api_limiter.limit("60/minute")
def api_list_posts(
    request: Request,
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0, le=MAX_OFFSET),
    _api_user: user = Depends(get_api_key_user),
    db: Session = Depends(get_db),
):
    posts = (
        db.execute(
            select(Post).order_by(Post.created_at.desc()).offset(offset).limit(limit)
        )
        .scalars()
        .all()
    )
    return PublicPostListResponse(items=posts, limit=limit, offset=offset)


@public_router.get(
    "/posts/{post_id}",
    response_model=PublicPostResponse,
    summary="Get a single post",
    description="Retrieve a post by ID. Requires `X-API-Key` header. Rate limit: 60 requests/minute.",
)
@public_api_limiter.limit("60/minute")
def api_get_post(
    request: Request,
    post_id: PositiveId,
    _api_user: user = Depends(get_api_key_user),
    db: Session = Depends(get_db),
):
    return _get_post_or_404(db, post_id)


@public_router.post(
    "/posts",
    response_model=PublicPostResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a post",
    description="Create a new post authored by the API key owner. Rate limit: 30 requests/minute.",
)
@public_api_limiter.limit("30/minute")
def api_create_post(
    request: Request,
    payload: PublicPostCreate,
    background: BackgroundTasks,
    api_user: user = Depends(require_api_key_not_failed),
    db: Session = Depends(get_db),
):
    post = Post(content=payload.content, author_id=api_user.id)
    db.add(post)
    db.commit()
    db.refresh(post)
    _notify_friends(db, background, api_user, f"{api_user.username} created a new post")
    return post


@public_router.put(
    "/posts/{post_id}",
    response_model=PublicPostResponse,
    summary="Update a post",
    description="Update an existing post. Only the post author's API key can update it.",
)
@public_api_limiter.limit("30/minute")
def api_update_post(
    request: Request,
    post_id: PositiveId,
    payload: PublicPostUpdate,
    background: BackgroundTasks,
    api_user: user = Depends(require_api_key_not_failed),
    db: Session = Depends(get_db),
):
    post = _get_post_or_404(db, post_id)
    _require_post_owner(post, api_user, "edit")
    changed = payload.content != post.content
    post.content = payload.content
    post.edited_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(post)
    if changed:
        _notify_friends(db, background, api_user, f"{api_user.username} updated a post")
    return post


@public_router.delete(
    "/posts/{post_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a post",
    description="Delete an existing post. Only the post author's API key can delete it.",
)
@public_api_limiter.limit("30/minute")
def api_delete_post(
    request: Request,
    post_id: PositiveId,
    background: BackgroundTasks,
    api_user: user = Depends(require_api_key_not_failed),
    db: Session = Depends(get_db),
):
    post = _get_post_or_404(db, post_id)
    _require_post_owner(post, api_user, "delete")
    db.delete(post)
    db.commit()
    _notify_friends(db, background, api_user, f"{api_user.username} deleted a post")
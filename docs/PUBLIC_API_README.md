# Public API Module — Step-by-Step Implementation Guide

This guide walks you through implementing the **Major: Public API** module in `backend/app/modules/public_api/` using your existing **FastAPI + SQLAlchemy + PostgreSQL + SlowAPI** stack.

---

## Overview of What You Will Build

1. **API Key Model (`API_KEYS` table)** + Alembic migration.
2. **Security & Rate-Limiting Dependencies** (`X-API-Key` SHA-256 verification + per-key `slowapi` rate limiting).
3. **Pydantic Schemas** (with OpenAPI descriptions & examples for `/docs`).
4. **Routers**:
   - **Key Management (`/api-keys`)** — JWT-protected so logged-in users can create, list, and revoke their own keys.
   - **Public API (`/api/posts`)** — API-key-protected, rate-limited, with 5 endpoints (`GET` list, `GET` single, `POST`, `PUT`, `DELETE`).
5. **App Registration** in `backend/app/main.py`.

---

## Step 1: Create the Module Directory

```bash
mkdir -p backend/app/modules/public_api
touch backend/app/modules/public_api/__init__.py
```

---

## Step 2: Create the `ApiKey` Database Model

Create `backend/app/modules/public_api/models.py`:

```python
from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship
from databases import Base


class ApiKey(Base):
    __tablename__ = "API_KEYS"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("USERS.id", ondelete="CASCADE"), index=True, nullable=False
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    key_prefix: Mapped[str] = mapped_column(String(16), nullable=False)
    key_hash: Mapped[str] = mapped_column(
        String(64), unique=True, index=True, nullable=False
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    last_used_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    expires_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    owner = relationship("user")
```

> **Why hash with SHA-256?**
> Never store raw API keys in the database. If the DB leaks, attackers only see hashes. You show the raw key **once** when created, and hash incoming `X-API-Key` headers to look them up.

---

## Step 3: Register the Model in Alembic & Run Migration

1. Open `backend/app/migration/env.py` and import your new model at the top with the others:

```python
import modules.public_api.models
```

2. Generate and apply the migration:

```bash
cd backend/app
alembic revision --autogenerate -m "add_api_keys_table"
alembic upgrade head
```

---

## Step 4: Create Pydantic Schemas

Create `backend/app/modules/public_api/schemas.py`. Adding `Field(description=..., examples=[...])` makes `/docs` (Swagger UI) clean and well-documented:

```python
from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


# --- API Key Schemas ---

class ApiKeyCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100, examples=["My CLI Script"])
    expires_in_days: int | None = Field(
        default=None, ge=1, le=365, description="Optional expiration in days"
    )


class ApiKeyCreatedResponse(BaseModel):
    id: int
    name: str
    key_prefix: str
    api_key: str = Field(..., description="Shown only once. Store it securely.")
    expires_at: datetime | None
    created_at: datetime


class ApiKeyInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    key_prefix: str
    is_active: bool
    created_at: datetime
    last_used_at: datetime | None
    expires_at: datetime | None


# --- Public Post Schemas ---

class PublicPostCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=5000, examples=["Hello via Public API!"])


class PublicPostUpdate(BaseModel):
    content: str = Field(..., min_length=1, max_length=5000, examples=["Updated post content"])


class PublicPostResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    content: str
    author_id: int
    created_at: datetime
    edited_at: datetime | None


class PublicPostListResponse(BaseModel):
    items: list[PublicPostResponse]
    limit: int
    offset: int
```

---

## Step 5: Create Auth & Rate-Limiting Dependencies

Create `backend/app/modules/public_api/dependencies.py`:

```python
import hashlib
import secrets
from datetime import datetime, timezone
from fastapi import Depends, Header, HTTPException, Request
from slowapi import Limiter
from slowapi.util import get_remote_address
from sqlalchemy import select
from sqlalchemy.orm import Session

from databases import get_db
from modules.auth.models import user
from modules.public_api.models import ApiKey


def hash_api_key(raw_key: str) -> str:
    return hashlib.sha256(raw_key.encode("utf-8")).hexdigest()


def generate_api_key() -> tuple[str, str, str]:
    """Returns (raw_key, key_prefix, key_hash)."""
    raw_key = f"fdt_{secrets.token_urlsafe(32)}"
    return raw_key, raw_key[:12], hash_api_key(raw_key)


def rate_limit_by_api_key(request: Request) -> str:
    """Rate limit per API key if present, otherwise fall back to client IP."""
    api_key = request.headers.get("X-API-Key")
    if api_key:
        return f"apikey:{hash_api_key(api_key)}"
    return get_remote_address(request)


public_api_limiter = Limiter(key_func=rate_limit_by_api_key)


def get_api_key_user(
    x_api_key: str | None = Header(default=None, alias="X-API-Key"),
    db: Session = Depends(get_db),
) -> user:
    if not x_api_key:
        raise HTTPException(status_code=401, detail="Missing X-API-Key header")

    key_hash = hash_api_key(x_api_key)
    api_key_row = db.execute(
        select(ApiKey).where(ApiKey.key_hash == key_hash)
    ).scalar_one_or_none()

    if api_key_row is None or not api_key_row.is_active:
        raise HTTPException(status_code=401, detail="Invalid or revoked API key")

    now = datetime.now(timezone.utc)
    if api_key_row.expires_at is not None and api_key_row.expires_at <= now:
        raise HTTPException(status_code=401, detail="API key has expired")

    owner = db.execute(
        select(user).where(user.id == api_key_row.user_id)
    ).scalar_one_or_none()
    if owner is None:
        raise HTTPException(status_code=401, detail="API key owner not found")

    api_key_row.last_used_at = now
    db.commit()
    return owner
```

---

## Step 6: Build the Routers (Key Management + 5 Public API Endpoints)

Create `backend/app/modules/public_api/router.py`:

```python
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from databases import get_db
from modules.auth.models import user
from modules.auth.session import get_current_user
from modules.posts.model import Post
from modules.public_api.dependencies import (
    generate_api_key,
    get_api_key_user,
    public_api_limiter,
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

# 1) JWT-authenticated routes for users to manage their own API keys
keys_router = APIRouter(prefix="/api-keys", tags=["API Keys"])


@keys_router.post("", response_model=ApiKeyCreatedResponse, status_code=status.HTTP_201_CREATED)
def create_api_key(
    payload: ApiKeyCreate,
    current_user: user = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    raw_key, key_prefix, key_hash = generate_api_key()
    expires_at = (
        datetime.now(timezone.utc) + timedelta(days=payload.expires_in_days)
        if payload.expires_in_days
        else None
    )
    record = ApiKey(
        user_id=current_user.id,
        name=payload.name.strip(),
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
    key_id: int,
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
public_router = APIRouter(prefix="/api", tags=["Public API"])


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
    offset: int = Query(0, ge=0),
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
    post_id: int,
    _api_user: user = Depends(get_api_key_user),
    db: Session = Depends(get_db),
):
    post = db.execute(select(Post).where(Post.id == post_id)).scalar_one_or_none()
    if post is None:
        raise HTTPException(status_code=404, detail="Post not found")
    return post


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
    api_user: user = Depends(get_api_key_user),
    db: Session = Depends(get_db),
):
    content = payload.content.strip()
    if not content:
        raise HTTPException(status_code=422, detail="Post content cannot be empty")
    post = Post(content=content, author_id=api_user.id)
    db.add(post)
    db.commit()
    db.refresh(post)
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
    post_id: int,
    payload: PublicPostUpdate,
    api_user: user = Depends(get_api_key_user),
    db: Session = Depends(get_db),
):
    post = db.execute(select(Post).where(Post.id == post_id)).scalar_one_or_none()
    if post is None:
        raise HTTPException(status_code=404, detail="Post not found")
    if post.author_id != api_user.id:
        raise HTTPException(status_code=403, detail="You can only edit your own posts")

    content = payload.content.strip()
    if not content:
        raise HTTPException(status_code=422, detail="Post content cannot be empty")
    post.content = content
    post.edited_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(post)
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
    post_id: int,
    api_user: user = Depends(get_api_key_user),
    db: Session = Depends(get_db),
):
    post = db.execute(select(Post).where(Post.id == post_id)).scalar_one_or_none()
    if post is None:
        raise HTTPException(status_code=404, detail="Post not found")
    if post.author_id != api_user.id:
        raise HTTPException(status_code=403, detail="You can only delete your own posts")
    db.delete(post)
    db.commit()
```

---

## Step 7: Register Routers in `backend/app/main.py`

In `backend/app/main.py`:

1. Import the routers:
```python
from modules.public_api.router import keys_router, public_router
```

2. Add OpenAPI metadata to `FastAPI(...)` for cleaner documentation:
```python
app = FastAPI(
    title="FD Transcendence API",
    description="Includes a secured Public API under `/api/*` authenticated via `X-API-Key`.",
    version="1.0.0",
)
```

3. Include both routers:
```python
app.include_router(keys_router)
app.include_router(public_router)
```

*(Note: `slowapi` requires `request: Request` as the first parameter on rate-limited endpoints, and `app.state.limiter` + `RateLimitExceeded` handler are already configured in `main.py`.)*

---

## Step 8: Test Everything

Start your backend:
```bash
cd backend/app
uvicorn main:app --reload --port 8000
```

### 1. Check Documentation
Open `http://localhost:8000/docs` and verify the **API Keys** and **Public API** sections appear with all 5 `/api/posts` endpoints.

### 2. Generate an API Key (using your JWT from login)
```bash
curl -X POST http://localhost:8000/api-keys \
  -H "Authorization: Bearer <YOUR_JWT_ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"name": "test-key"}'
```
Copy the returned `api_key` (e.g. `fdt_...`).

### 3. Test All 5 Public Endpoints
```bash
API_KEY="fdt_your_copied_key"

# 1. Unauthorized check (should return 401)
curl -i http://localhost:8000/api/posts

# 2. POST /api/posts (should return 201)
curl -X POST http://localhost:8000/api/posts \
  -H "X-API-Key: $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"content": "Hello from the Public API!"}'

# 3. GET /api/posts (should return 200)
curl -H "X-API-Key: $API_KEY" http://localhost:8000/api/posts

# 4. GET /api/posts/1 (should return 200)
curl -H "X-API-Key: $API_KEY" http://localhost:8000/api/posts/1

# 5. PUT /api/posts/1 (should return 200 for your post, 403 for someone else's)
curl -X PUT http://localhost:8000/api/posts/1 \
  -H "X-API-Key: $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"content": "Edited via Public API"}'

# 6. DELETE /api/posts/1 (should return 204 for your post, 403 for someone else's)
curl -i -X DELETE -H "X-API-Key: $API_KEY" http://localhost:8000/api/posts/1
```

### 4. Test Rate Limiting & Key Revocation
- Hit `GET /api/posts` > 60 times in a minute → verify you receive `429 Too Many Requests`.
- Revoke the key with `DELETE /api-keys/{key_id}` (using JWT) → verify subsequent `curl` calls with that key return `401 Unauthorized`.

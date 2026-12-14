import hashlib
import secrets
from datetime import datetime, timezone
from fastapi import Depends, Header, HTTPException, Request, status
from slowapi import Limiter
from slowapi.util import get_remote_address
from sqlalchemy import select
from sqlalchemy.orm import Session

from databases import get_db
from modules.auth.models import user
from modules.interview.verification import assert_user_verified
from modules.public_api.models import ApiKey


MAX_API_KEYS_PER_USER = 5


def hash_api_key(raw_key: str) -> str:
    """Return the hex SHA-256 digest of a raw API key."""
    return hashlib.sha256(raw_key.encode("utf-8")).hexdigest()


def generate_api_key() -> tuple[str, str, str]:
    """Generate a new API key tuple: (raw_key, key_prefix, key_hash)."""
    raw_key = f"fdt_{secrets.token_urlsafe(32)}"
    return raw_key, raw_key[:12], hash_api_key(raw_key)


def _resolve_api_key_user_id(request: Request, raw_key: str) -> int | None:
    db_gen_fn = request.app.dependency_overrides.get(get_db, get_db)
    db_gen = db_gen_fn()
    try:
        db = next(db_gen)
        key_hash = hash_api_key(raw_key)
        row = db.execute(
            select(ApiKey.user_id, ApiKey.expires_at).where(
                ApiKey.key_hash == key_hash,
                ApiKey.is_active.is_(True),
            )
        ).first()
        if row is None:
            return None
        user_id, expires_at = row
        if expires_at is not None and _ensure_utc(expires_at) <= datetime.now(timezone.utc):
            return None
        return user_id
    except Exception:
        return None
    finally:
        try:
            next(db_gen)
        except StopIteration:
            pass


def rate_limit_by_api_key(request: Request) -> str:
    """Rate limit per API key owner (user_id) so multiple keys cannot multiply quota; fall back to client IP."""
    api_key = request.headers.get("X-API-Key")
    if api_key:
        user_id = _resolve_api_key_user_id(request, api_key)
        if user_id is not None:
            return f"apiuser:{user_id}"
    return get_remote_address(request)


public_api_limiter = Limiter(key_func=rate_limit_by_api_key)


def _ensure_utc(dt: datetime) -> datetime:
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt


def get_api_key_user(
    x_api_key: str | None = Header(default=None, alias="X-API-Key"),
    db: Session = Depends(get_db),
) -> user:
    """Authenticate a request via the X-API-Key header and return its owner."""
    if not x_api_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing X-API-Key header",
        )

    key_hash = hash_api_key(x_api_key)
    api_key_row = db.execute(
        select(ApiKey).where(ApiKey.key_hash == key_hash)
    ).scalar_one_or_none()

    if api_key_row is None or not api_key_row.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or revoked API key",
        )

    now = datetime.now(timezone.utc)
    if api_key_row.expires_at is not None and _ensure_utc(api_key_row.expires_at) <= now:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="API key has expired",
        )

    owner = db.execute(
        select(user).where(user.id == api_key_row.user_id)
    ).scalar_one_or_none()
    if owner is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="API key owner not found",
        )

    api_key_row.last_used_at = now
    db.commit()
    return owner


def require_api_key_not_failed(
    api_user: user = Depends(get_api_key_user),
) -> user:
    """Require a verified (passed interview) user to mutate posts via API key."""
    return assert_user_verified(api_user)

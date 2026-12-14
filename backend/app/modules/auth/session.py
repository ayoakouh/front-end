from fastapi import Response, Request, Depends, HTTPException, Header, status
from sqlalchemy.orm import Session
from modules.auth.models import user
from modules.interview.verification import assert_user_verified
from databases import get_db, session as SessionLocal
from l_env import COOKIE_SECURE
from modules.auth.tokens import decode_token, ac_token

def read_token(token: str) -> int | None:
    payload = decode_token(token, "access")
    if payload is None:
        return None
    uid = int(payload["sub"])
    tv = payload["tv"]
    db = SessionLocal()
    try:
        db_user = db.get(user, uid)
        if db_user is None or db_user.token != tv:
            return None
        return uid
    finally:
        db.close()

# def get_current_user(authorization: str | None = Header(None), db: Session = Depends(get_db)) -> user:
#     if not authorization or not authorization.startswith("Bearer "):
#         raise HTTPException(status_code=401, detail="Not authenticated")
#     token = authorization.removeprefix("Bearer ")
#     payload = decode_token(token, "access")
#     if payload is None:
#         raise HTTPException(status_code=401, detail="Invalid or expired token")
#     uid = int(payload["sub"])
#     tv = payload["tv"]
#     db_user = db.get(user, uid)
#     if db_user is None:
#         raise HTTPException(status_code=401, detail="User no longer exists")
#     if db_user.token != tv:
#         raise HTTPException(status_code=401, detail="Session revoked")
#     return db_user

def get_current_user(
    request: Request,
    authorization: str | None = Header(None),
    db: Session = Depends(get_db),
) -> user:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")

    token = authorization.removeprefix("Bearer ")
    payload = decode_token(token, "access")
    if payload is None:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    uid = int(payload["sub"])
    tv = payload["tv"]
    db_user = db.get(user, uid)
    if db_user is None:
        raise HTTPException(status_code=401, detail="User no longer exists")
    if db_user.token != tv:
        raise HTTPException(status_code=401, detail="Session revoked")

    request.state.authenticated_user_id = db_user.id
    return db_user
def get_optional_user(authorization: str | None = Header(None), db: Session = Depends(get_db)) -> user | None:
    """Like get_current_user, but returns None instead of 401 (for public endpoints)."""
    if not authorization or not authorization.startswith("Bearer "):
        return None
    payload = decode_token(authorization.removeprefix("Bearer "), "access")
    if payload is None:
        return None
    db_user = db.get(user, int(payload["sub"]))
    if db_user is None or db_user.token != payload["tv"]:
        return None
    return db_user


def require_not_failed(current_user: user = Depends(get_current_user)) -> user:
    return assert_user_verified(current_user)

def delete_session(response: Response) -> None:
   response.delete_cookie("refresh", path="/auth", secure=COOKIE_SECURE, httponly=True, samesite="lax")
   
def set_refresh_cookie_simple(resp, user_id: int, token_v: int) -> None:
    resp.set_cookie("refresh", ac_token(user_id, token_v, cr=False), max_age=60 * 60 * 12, httponly=True, secure=COOKIE_SECURE, samesite="lax", path="/auth")
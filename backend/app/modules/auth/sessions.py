import os
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from dotenv import load_dotenv
from fastapi import Response, Cookie, Response, Depends
from sqlalchemy.orm import Session
from fastapi import HTTPException
from fastapi import status
from ...database import User, get_db

load_dotenv()

SECRET_KEY = os.getenv("SESSION_SECRET")
if not SECRET_KEY:
    raise RuntimeError("SESSION_SECRET is not set -- check backend/.env")

TIME = 60*60*24*7 # 7d

_serializer = URLSafeTimedSerializer(SECRET_KEY, salt="Session") #it has a major faillure

def make_token(user_id:int) -> str:
    return _serializer.dumps({"uid": user_id})

def read_token(token: str) -> int | None:
    try:
        data = _serializer.loads(token, max_age=TIME)
    except (BadSignature, SignatureExpired):
        return None
    if not isinstance(data, dict):
        return None
    uid = data.get("uid")
    if isinstance(uid, int):
        return uid
    return None

def set_session_cookie(response: Response, user_id: int) -> None:
    response.set_cookie(
        key="Session",
        value=make_token(user_id),
        max_age=TIME,
        httponly=True,
        secure=False, #https only
        samesite="lax",
        path="/"
    )

def clear_cookie(response: Response) -> None:
    response.delete_cookie("Session", path="/")


def get_current_user(session: str | None = Cookie(default=None, alias="Session"), db: Session = Depends(get_db)) -> User:
    if not session:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated")
    uid = read_token(session)
    if uid is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid or expired session")
    user = db.get(User, uid)
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "User no longer exists")
    return user



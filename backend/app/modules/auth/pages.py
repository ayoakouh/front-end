# pages.py
from fastapi import Depends, HTTPException, Request, Response
from sqlalchemy.orm import Session
from sqlalchemy import select, or_
from sqlalchemy.exc import IntegrityError

from .sessions import get_current_user, get_db, set_session_cookie, clear_cookie
from .schemas import UserCreate, UserLogin
from .crypt import Envelope, open_envelope, hash_pass, verify_pass, parse_payload
from ...database import User

def get_users(_: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.execute(select(User)).scalars().all()

def me(user: User = Depends(get_current_user)):
    return user

def logout(response: Response):
    clear_cookie(response)

def login(
    request: Request,
    response: Response,
    env: Envelope,
    db: Session = Depends(get_db),
):
    data = open_envelope(env)
    payload: UserLogin = parse_payload(UserLogin, data)  # type: ignore[assignment]

    user = db.execute(
        select(User).where(User.email == payload.email)
    ).scalar_one_or_none()
    if user is None or not verify_pass(payload.password, user.password):
        raise HTTPException(401, "Invalid email or password")

    set_session_cookie(response, user.id)
    return user

def create_user(env: Envelope, db: Session = Depends(get_db)):
    data = open_envelope(env)
    payload: UserCreate = parse_payload(UserCreate, data)  # type: ignore[assignment]

    existing = db.execute(
        select(User).where(
            or_(User.email == payload.email, User.username == payload.username)
        )
    ).scalar_one_or_none()
    if existing:
        raise HTTPException(409, "Username or email already taken")

    user = User(
        username=payload.username,
        email=payload.email,
        password=hash_pass(payload.password),
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Username or email already taken")
    db.refresh(user)
    return user


def test():
    return "<h1> YOOO </h1>"
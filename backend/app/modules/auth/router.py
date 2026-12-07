from fastapi import APIRouter, Cookie, Response, Depends, HTTPException, UploadFile, File, BackgroundTasks, Request, Header
from databases import get_db
from modules.auth.schemas import (
    user_create,
    user_login,
    send_m,
    deletes,
    verify_one_code,
    reset,
    change_pass,
    update_username,
    update_bio,
    TwoFACodePayload,
    TwoFALoginPayload,
    TwoFADisablePayload,
)
from modules.auth.models import user, ResetPassword
from sqlalchemy.orm import Session
from sqlalchemy import select, or_
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from modules.auth.session import delete_session, get_current_user, set_refresh_cookie_simple
from modules.interview.failure_service import serialize_user_interview_fields
from modules.auth.functions import Checker, hash_pass, check_pass
from datetime import timezone, datetime, timedelta
import secrets
from modules.auth.email import mail_sender
from fastapi.responses import RedirectResponse
from modules.auth.tokens import ac_token, decode_token, make_2fa_token
from modules.auth.totp import (
    build_otpauth_uri,
    build_qr_data_uri,
    decrypt_totp_secret,
    encrypt_totp_secret,
    generate_totp_secret,
    verify_totp_code,
)
from modules.auth.oauth import build_aut_url, challenge_for, ex_code_for_token, fetch_user, new_verifier
from l_env import FRONTEND_URL, COOKIE_SECURE
from pathlib import Path
from uuid import uuid4
from slowapi import Limiter
from slowapi.util import get_remote_address
# from modules.interview.models import InterviewSession
from modules.interview.verification import has_passed_interview


router = APIRouter(prefix="/auth", tags=["auth"])

# main.py mounts this same folder at /uploads
UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads"
UPLOAD_AVATAR = UPLOAD_DIR / "avatars"
UPLOAD_AVATAR.mkdir(parents=True, exist_ok=True)

ALLOWED_EX = {".png", ".jpg", ".jpeg"}
MAX_FILE_SIZE = 5 * 1024 * 1024 # 5MB

MAGIC = {".png": b"\x89PNG", ".jpg": b"\xff\xd8\xff", ".jpeg":b"\xff\xd8\xff"}
limiter= Limiter(key_func=get_remote_address)
DUMMY_HASH = hash_pass(secrets.token_urlsafe(16))

@router.post("/login")
@limiter.limit("5/minute")
def login(request: Request, payload: user_login, response: Response, db:Session = Depends(get_db)):
    # pass
    # later add password in a secure way
    check = db.execute(select(user).where(user.email == payload.email)).scalar_one_or_none()
    stored = check.password if check else DUMMY_HASH
    ok = check_pass(payload.password, stored)
    if check is None or not ok:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if check.totp_enabled:
        return {
            "requires_2fa": True,
            "temp_token": make_2fa_token(check.id, check.token),
        }
    access = ac_token(check.id, check.token, cr=True)
    refresh = ac_token(check.id, check.token, cr=False)

    response.set_cookie("refresh", refresh, max_age= 60 * 60 * 12, httponly=True, secure=COOKIE_SECURE, samesite="lax", path="/auth") # why path
#    return True    
    return {"access_token":access, "token_type":"bearer"}

@router.post("/refresh")
def refresh(response: Response, refresh: str | None = Cookie(None), db: Session = Depends(get_db)):
    if not refresh:
        raise HTTPException(status_code=401, detail="No refresh token")
    payload = decode_token(refresh, "refresh")
    if payload is None:
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    uid = int(payload["sub"])
    tv = payload["tv"]
    db_user = db.get(user, uid)
    if db_user is None or db_user.token != tv:
        raise HTTPException(status_code=401, detail="Session revoked")
    set_refresh_cookie_simple(response, uid, tv)
    return {"access_token": ac_token(uid, tv, cr=True), "token_type":"bearer"}

@router.post("/register", status_code=201)
@limiter.limit("5/minute")
def register(request: Request,data: user_create, db: Session = Depends(get_db)):
        # pass
    # seeing = db.execute(select(user).where(or_(user.email == data.email, user.username == data.username))).scalar_one_or_none()
    seeing = db.execute(select(user).where(or_(user.email == data.email, user.username == data.username))).scalars().first()
    if seeing:
        raise HTTPException(status_code=409, detail="Username or email already taken")

    new_user = user(
        email=data.email,
        username=data.username,
        password=hash_pass(data.password),
        expertise=data.expertise,
    )

    db.add(new_user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Username or email already taken")
    
    db.refresh(new_user)
    return {
        "id": new_user.id,
        "username": new_user.username,
        "email": new_user.email,
        "expertise": new_user.expertise,
    }
    # return user


@router.post("/logout")
def logout(response: Response, refresh: str | None = Cookie(None), authorization: str | None = Header(None), db: Session = Depends(get_db)):
    payload = None
    if authorization and authorization.startswith("Bearer "):
        payload = decode_token(authorization.removeprefix("Bearer "), "access")
    if payload is None and refresh:
        payload = decode_token(refresh, "refresh")

    if payload is not None:
        db_user = db.get(user, int(payload["sub"]))
        if db_user is not None and db_user.token == payload["tv"]:
            db_user.token += 1
            db.commit()
    delete_session(response)
    return True

# def logout(response: Response, current_user: user = Depends(get_current_user), db:Session = Depends(get_db)):
#     current_user.token += 1
#     db.commit()
#     delete_session(response)
#     return True

@router.get("/users/{user_id:int}", status_code=200)
def public_user(user_id: int, current_user: user=Depends(get_current_user), db: Session = Depends(get_db)):
    person = db.get(user, user_id)
    if person is None:
        raise HTTPException(status_code=404, detail="User not found")
    return {"id": person.id, "username":person.username}


# def _has_passed_interview(db: Session, user_id: int) -> bool:
#     return (
#         db.query(InterviewSession.id).filter(
#             InterviewSession.user_id == user_id,
#             InterviewSession.status == "passed",
#             ).first() is not None
#     )



@router.get("/me", status_code=200)
def me(current_user: user = Depends(get_current_user), db: Session = Depends(get_db)):
    return {
        "id": current_user.id,
        "username": current_user.username,
        "email": current_user.email,
        "avatar_url": current_user.avatar_url,
        "expertise": current_user.expertise,
        "bio": current_user.bio,
        "totp_enabled": bool(current_user.totp_enabled),
        "has_password": current_user.google_id is None,
        **serialize_user_interview_fields(current_user),
        "interview_passed": has_passed_interview(db, current_user.id),
    }


# why not .delete ???
@router.post("/delete", status_code=200) 
def delete(data: deletes, response: Response, current_user: user = Depends(get_current_user), db: Session = Depends(get_db)):
    # pass
    # if not check_pass(data.password, current_user.password):
    #     raise HTTPException(status_code=401, detail="Current password is incorrect")
    if data.confirm != "Delete Account":
        raise HTTPException(status_code=400, detail='Type "Delete Account" and confirm')

    avatar_file = UPLOAD_AVATAR / Path(current_user.avatar_url).name if current_user.avatar_url else None
    try:
        db.delete(current_user)
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=500, detail="Couldn't delete account")
    if avatar_file is not None:
        try:
            avatar_file.unlink(missing_ok=True)
        except OSError as e:
            print(f"[WARN] could not delete avatar {avatar_file}: {e}")
    delete_session(response)
    return True

@router.post("/reset-password", status_code=200)
@limiter.limit("5/minute")
def reset_password(request: Request,data: reset, db: Session = Depends(get_db)):
    found , row = Checker(db, data.email, data.code)
    found.password = hash_pass(data.password)
    found.token += 1
    db.delete(row)
    db.commit()
    return True
    # pass
    # if not check_pass(data.current_password, current_user.password):
        # raise HTTPException(status_code=401, detail="Current password is incorrect")
    # seeing = db.execute(select(user).where((user.email == data.email))).scalar_one_or_none()
    # if not seeing:
        # raise HTTPException(status_code=404, detail="Email not found.")
    # seeing.password = hash_pass(data.password)
    # db.commit()
    # return True

@router.post("/verify", status_code=200)
@limiter.limit("5/minute")
def verify(request: Request, data: verify_one_code, db: Session = Depends(get_db)):
    Checker(db, data.email, data.code)
    return True

def send_code_safely(email: str, code: str) -> None:
    try:
        mail_sender(email, code)
    except Exception as e:
        print(f"[WARN] mail send failed for {email}: {e}")


@router.post("/send-password", status_code=200)
@limiter.limit("5/minute")
def send_pass(request: Request,data: send_m, background: BackgroundTasks, db: Session = Depends(get_db)):
    # pass
    check = db.execute(select(user).where(user.email == data.email)).scalar_one_or_none()
    # check = db.execute(select(ResetPassword).where(ResetPassword.user_id == check.id)).scalar_one_or_none()
    if check is None:
        return True
    code = f"{secrets.randbelow(1_000_000):06d}"
    x = datetime.now(timezone.utc)
    hashed = hash_pass(code)
    ex = datetime.now(timezone.utc) + timedelta(minutes=10)
        # sn = pg_insert(ResetPassword).values(user_id=check.id, hashed=hash_pass(code), expires_at=expires, attempte=0,).on_conflict_do_update(index_elements=["user_id"],set_={"hashed": hash_pass(code), "expires_at":expires, "attemps":0,})
    row = db.execute(select(ResetPassword).where(ResetPassword.user_id == check.id)).scalar_one_or_none()
    if row is not None:
            old = row.expires_at if row.expires_at.tzinfo else row.expires_at.replace(tzinfo=timezone.utc)
            if old - timedelta(minutes=9) > x:
                return True
            row.hashed = hashed
            row.expires_at = ex
            row.attempts = 0
    else:
        db.add(ResetPassword(user_id=check.id, hashed=hashed, expires_at=ex, attempts=0))
            
            # expires = x + timedelta(minutes=10)
            # row = ResetPassword(user_id=check.id)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        return True
    background.add_task(send_code_safely, check.email, code)
    return True


def oauth_fail(reason: str) -> RedirectResponse:
    resp = RedirectResponse(f"{FRONTEND_URL}/login?error={reason}")
    resp.delete_cookie("oauth_state")
    resp.delete_cookie("oauth_verifier")
    return resp


def oauth_success(user_id: int, token_v: int) -> RedirectResponse:
    resp = RedirectResponse(FRONTEND_URL)
    set_refresh_cookie_simple(resp, user_id, token_v)
    resp.delete_cookie("oauth_state")
    resp.delete_cookie("oauth_verifier")
    return resp


def make_user(
    email: str, username: str, password: str, google_id: str | None, expertise: str | None
) -> user:
    return user(
        email=email,
        username=username,
        password=password,
        google_id=google_id,
        expertise=expertise,
    )


@router.get("/google/login")
def oauth_login():
    state = secrets.token_urlsafe(32) # why 32
    verifier = new_verifier()
    resp = RedirectResponse(build_aut_url(state, challenge_for(verifier)))
    resp.set_cookie("oauth_state", state, max_age=600, httponly=True, secure=COOKIE_SECURE, samesite="lax")
    resp.set_cookie("oauth_verifier", verifier, max_age=600, httponly=True, secure=COOKIE_SECURE, samesite="lax")
    return resp

@router.get("/google/callback")
def oath_callback(code: str | None = None, state: str | None = None, oauth_state: str | None = Cookie(None), oauth_verifier: str | None = Cookie(None), error: str | None = None, db: Session = Depends(get_db)):
    if error or not code or not state:
        return oauth_fail("oauth_cancelled")
    if not oauth_state or oauth_state != state or not oauth_verifier:
        return oauth_fail("csrf")
    try:
        access_token = ex_code_for_token(code, oauth_verifier)
        info = fetch_user(access_token)
        if not info.get("email_verified"):
            return oauth_fail("email_not_verified")
    except Exception as e:
        print(f"[WARN] G OAUTH failed this is why : {e}")
        return oauth_fail("oauth_failed")
    search = db.execute(select(user).where(user.google_id == info["google_id"])).scalar_one_or_none()
    if search:
        if search.totp_enabled:
            temp_token = make_2fa_token(search.id, search.token)
            resp = RedirectResponse(f"{FRONTEND_URL}/login?2fa_token={temp_token}")
            resp.delete_cookie("oauth_state")
            resp.delete_cookie("oauth_verifier")
            return resp
        return oauth_success(search.id, search.token)

    email_taken = db.execute(select(user).where(user.email == info["email"])).scalar_one_or_none()
    if email_taken:
        return oauth_fail("email_in_use")
    
    base = info["name"].replace(" ", "_")[:17]
    username = base
    n = 1
    while db.execute(select(user).where(user.username == username)).scalar_one_or_none():
        n += 1
        username = f"{base}_{n}"[:20]
    
    new_user = make_user(
        email=info["email"],
        username=username,
        password=hash_pass(secrets.token_urlsafe(32)),
        google_id=info["google_id"],
        expertise=None,
    )
    db.add(new_user)
    
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        return oauth_fail("created_failed")
    db.refresh(new_user)

    return oauth_success(new_user.id, new_user.token)
        



@router.patch("/me", status_code=200)
def update_my_username(data: update_username, current_user: user = Depends(get_current_user), db: Session = Depends(get_db)):
    search = db.execute(select(user).where(user.username == data.username)).scalar_one_or_none()
    if search and search.id != current_user.id:
        raise HTTPException(status_code=409, detail="Username already taken")
    current_user.username = data.username
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Username already taken")
    db.refresh(current_user)
    return {
        "id": current_user.id,
        "username": current_user.username,
        "email": current_user.email,
        "avatar_url": current_user.avatar_url,
        "expertise": current_user.expertise,
        "bio": current_user.bio,
        "totp_enabled": bool(current_user.totp_enabled),
        "has_password": current_user.google_id is None,
        "interview_passed": has_passed_interview(db, current_user.id),
    }


@router.patch("/me/bio", status_code=200)
@limiter.limit("20/minute")
def update_my_bio(request: Request, data: update_bio, current_user: user = Depends(get_current_user), db: Session = Depends(get_db)):
    current_user.bio = data.bio
    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=500, detail="Could not update bio")
    db.refresh(current_user)
    return {
        "id": current_user.id,
        "username": current_user.username,
        "email": current_user.email,
        "avatar_url": current_user.avatar_url,
        "expertise": current_user.expertise,
        "bio": current_user.bio,
        "totp_enabled": bool(current_user.totp_enabled),
        "has_password": current_user.google_id is None,
        "interview_passed": has_passed_interview(db, current_user.id),
    }

@router.post("/change-password", status_code=200)
def chenge_pass(data: change_pass, response: Response, current_user: user = Depends(get_current_user), db: Session = Depends(get_db)):
    if not check_pass(data.c_password, current_user.password):
        raise HTTPException(status_code=401, detail="Invalid Password")
    current_user.password = hash_pass(data.n_password)
    current_user.token += 1
    db.commit()
    new_refresh = ac_token(current_user.id, current_user.token, cr=False)
    new_access = ac_token(current_user.id, current_user.token, cr=True)

    #return True
    response.set_cookie("refresh", new_refresh, max_age=60*60*12, httponly=True, secure=COOKIE_SECURE, samesite="lax", path="/auth")
    return {"access_token": new_access, "token_type": "bearer"}



@router.post("/avatar")
def add_avat(file: UploadFile = File(...), current_user: user = Depends(get_current_user), db: Session = Depends(get_db)):
    # pass
    extention = Path(file.filename or "").suffix.lower()

    if extention not in ALLOWED_EX:
        raise HTTPException(status_code=400, detail="File type isn't allowed")

    head = file.file.read(8); file.file.seek(0)
    if not head.startswith(MAGIC[extention]):
        raise HTTPException(status_code=400, detail="File isn't allowd")
        
    unique_filename = f"{uuid4().hex}{extention}"
    file_path = UPLOAD_AVATAR / unique_filename

    try:
        size = 0
        
        with file_path.open("wb") as buffer:
            while chunk := file.file.read(1024 * 1024):
                size += len(chunk)

                if size > MAX_FILE_SIZE:
                    raise HTTPException(status_code=413, detail="File exceed 5 MB")
                
                buffer.write(chunk)
    except Exception:
        file_path.unlink(missing_ok=True)
        raise
    if current_user.avatar_url:
        old_file = UPLOAD_AVATAR / Path(current_user.avatar_url).name
        old_file.unlink(missing_ok=True)

    current_user.avatar_url = f"/uploads/avatars/{unique_filename}"
    # db.commit()
    # db.refresh(current_user)
    try:
        db.commit()
        db.refresh(current_user)
    except Exception:
        db.rollback()
        file_path.unlink(missing_ok=True)
        raise HTTPException(status_code=500, detail="File aren't commited")


    return {"avatar_url": current_user.avatar_url, "size": size}


def oauth_fail(reason: str) -> RedirectResponse:
    resp = RedirectResponse(f"{FRONTEND_URL}/oauth-error?reason={reason}")
    resp.delete_cookie("oauth_state")
    resp.delete_cookie("oauth_verifier")
    return resp


@router.get("/users/{username}")
def get_public_profile(username: str, db: Session = Depends(get_db)):
    from sqlalchemy import func
    from modules.posts.model import Post
    from modules.chat.socket_handlers import is_user_online

    target = db.execute(select(user).where(user.username == username)).scalar_one_or_none()
    if target is None:
        raise HTTPException(status_code=404, detail="User not found")
    post_count = db.scalar(select(func.count(Post.id)).where(Post.author_id == target.id)) or 0
    return {
        "id": target.id,
        "username": target.username,
        "avatar_url": target.avatar_url,
        "expertise": target.expertise,
        "bio": target.bio,
        "created_at": target.created_at,
        "post_count": post_count,
        "is_online": is_user_online(target.id),
    }


@router.post("/2fa/setup", status_code=200)
@limiter.limit("10/minute")
def setup_2fa(
    request: Request,
    current_user: user = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.totp_enabled:
        raise HTTPException(status_code=400, detail="Two-factor authentication is already enabled")

    secret = generate_totp_secret()
    current_user.totp_secret = encrypt_totp_secret(secret)
    current_user.totp_enabled = False
    db.commit()

    otpauth_uri = build_otpauth_uri(secret, current_user.email)
    return {
        "secret": secret,
        "otpauth_uri": otpauth_uri,
        "qr_data_uri": build_qr_data_uri(otpauth_uri),
    }


@router.post("/2fa/verify-setup", status_code=200)
@limiter.limit("5/minute")
def verify_2fa_setup(
    request: Request,
    payload: TwoFACodePayload,
    current_user: user = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.totp_enabled:
        raise HTTPException(status_code=400, detail="Two-factor authentication is already enabled")
    if not current_user.totp_secret:
        raise HTTPException(status_code=400, detail="Two-factor setup has not been started")

    secret = decrypt_totp_secret(current_user.totp_secret)
    if not secret or not verify_totp_code(secret, payload.code):
        raise HTTPException(status_code=401, detail="Invalid verification code")

    current_user.totp_enabled = True
    db.commit()
    return {"totp_enabled": True}


@router.post("/2fa/login", status_code=200)
@limiter.limit("5/minute")
def login_2fa(
    request: Request,
    payload: TwoFALoginPayload,
    response: Response,
    db: Session = Depends(get_db),
):
    token_data = decode_token(payload.temp_token, "2fa_pending")
    if token_data is None:
        raise HTTPException(status_code=401, detail="2FA session expired. Please log in again.")

    uid = int(token_data["sub"])
    tv = token_data["tv"]
    db_user = db.get(user, uid)
    if db_user is None or db_user.token != tv or not db_user.totp_enabled or not db_user.totp_secret:
        raise HTTPException(status_code=401, detail="Invalid 2FA session")

    secret = decrypt_totp_secret(db_user.totp_secret)
    if not secret or not verify_totp_code(secret, payload.code):
        raise HTTPException(status_code=401, detail="Invalid verification code")

    access = ac_token(db_user.id, db_user.token, cr=True)
    refresh = ac_token(db_user.id, db_user.token, cr=False)
    response.set_cookie(
        "refresh",
        refresh,
        max_age=60 * 60 * 12,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="lax",
        path="/auth",
    )
    return {"access_token": access, "token_type": "bearer"}


@router.post("/2fa/disable", status_code=200)
@limiter.limit("5/minute")
def disable_2fa(
    request: Request,
    payload: TwoFADisablePayload,
    response: Response,
    current_user: user = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not current_user.totp_enabled or not current_user.totp_secret:
        raise HTTPException(status_code=400, detail="Two-factor authentication is not enabled")

    if current_user.google_id is None:
        if not payload.password or not check_pass(payload.password, current_user.password):
            raise HTTPException(status_code=401, detail="Current password is incorrect")

    secret = decrypt_totp_secret(current_user.totp_secret)
    if not secret or not verify_totp_code(secret, payload.code):
        raise HTTPException(status_code=401, detail="Invalid verification code")

    current_user.totp_enabled = False
    current_user.totp_secret = None
    current_user.token += 1
    db.commit()

    new_access = ac_token(current_user.id, current_user.token, cr=True)
    new_refresh = ac_token(current_user.id, current_user.token, cr=False)
    response.set_cookie(
        "refresh",
        new_refresh,
        max_age=60 * 60 * 12,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="lax",
        path="/auth",
    )
    return {
        "totp_enabled": False,
        "access_token": new_access,
        "token_type": "bearer",
    }
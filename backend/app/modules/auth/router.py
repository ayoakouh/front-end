from fastapi import APIRouter, Cookie, Response, Depends, HTTPException, UploadFile, File, BackgroundTasks, Request, Header, Query, Path as ApiPath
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
from modules.auth.models import user, ResetPassword, AccountDeletionCode
from sqlalchemy.orm import Session
from sqlalchemy import select, or_
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from modules.auth.session import delete_session, get_current_user, get_optional_user, set_refresh_cookie_simple
from modules.interview.failure_service import serialize_user_interview_fields
from modules.auth.functions import Checker, hash_pass, check_pass
from datetime import timezone, datetime, timedelta
import secrets
from modules.auth.email import mail_sender, send_delete_code_email
from modules.chat.socket_handlers import revoke_user_sockets
from fastapi.responses import RedirectResponse
from modules.auth.tokens import ac_token, decode_token, make_2fa_token, REFRESH_MAX_AGE
from modules.auth.totp import (
    build_otpauth_uri,
    build_qr_data_uri,
    check_totp_lockout,
    decrypt_totp_secret,
    encrypt_totp_secret,
    generate_totp_secret,
    record_totp_failure,
    reset_totp_failures,
    verify_and_consume_totp_code,
)
from modules.auth.oauth import build_aut_url, challenge_for, ex_code_for_token, fetch_user, new_verifier
from l_env import FRONTEND_URL, COOKIE_SECURE
from pathlib import Path
from PIL import Image, UnidentifiedImageError, ImageOps
from uuid import uuid4
from slowapi import Limiter
from slowapi.util import get_remote_address
from modules.interview.verification import is_user_verified
from rate_limit import limiter
from io import BytesIO
import re

router = APIRouter(prefix="/auth", tags=["auth"])

MAX_PIXELS = 25_000_000
# main.py mounts this same folder at /uploads
UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads"
# UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
UPLOAD_AVATAR = UPLOAD_DIR / "avatars"
UPLOAD_AVATAR.mkdir(parents=True, exist_ok=True)

ALLOWED_EX = {".png", ".jpg", ".jpeg"}
MAX_FILE_SIZE = 5 * 1024 * 1024 # 5MB

MAGIC = {".png": b"\x89PNG", ".jpg": b"\xff\xd8\xff", ".jpeg":b"\xff\xd8\xff"}
DUMMY_HASH = hash_pass(secrets.token_urlsafe(16))
REGISTRATION_FAILED = "Registration failed. Please try again."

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

    response.set_cookie("refresh", refresh, max_age=REFRESH_MAX_AGE, httponly=True, secure=COOKIE_SECURE, samesite="lax", path="/auth") # why path
#    return True    
    return {"access_token":access, "token_type":"bearer"}

@router.post("/refresh")
@limiter.limit("30/minute")
def refresh(request: Request, response: Response, refresh: str | None = Cookie(None), db: Session = Depends(get_db)):
    if not refresh:
        return {"authenticated": False, "access_token": None}
    payload = decode_token(refresh, "refresh")
    if payload is None:
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    uid = int(payload["sub"])
    tv = payload["tv"]
    db_user = db.get(user, uid)
    if db_user is None or db_user.token != tv:
        raise HTTPException(status_code=401, detail="Session revoked")
    db_user.token += 1
    db.commit()
    set_refresh_cookie_simple(response, uid, db_user.token)
    return {"access_token": ac_token(uid, db_user.token, cr=True), "token_type":"bearer"}

@router.post("/register", status_code=201)
@limiter.limit("5/minute")
def register(request: Request,data: user_create, db: Session = Depends(get_db)):
        # pass
    hashed = hash_pass(data.password)  # before the lookup, so a taken account doesn't answer measurably faster
    # seeing = db.execute(select(user).where(or_(user.email == data.email, user.username == data.username))).scalar_one_or_none()
    seeing = db.execute(select(user).where(or_(user.email == data.email, user.username == data.username))).scalars().first()
    if seeing:
        raise HTTPException(status_code=409, detail=REGISTRATION_FAILED)

    new_user = user(
        email=data.email,
        username=data.username,
        password=hashed,
        expertise=data.expertise,
    )

    db.add(new_user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail=REGISTRATION_FAILED)
    
    db.refresh(new_user)
    return {
        "id": new_user.id,
        "username": new_user.username,
        "email": new_user.email,
        "expertise": new_user.expertise,
    }
    # return user


@router.post("/logout")
def logout(response: Response, background: BackgroundTasks, refresh: str | None = Cookie(None), authorization: str | None = Header(None), db: Session = Depends(get_db)):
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
            # The token-version bump kills every token of this user, so their open
            # sockets must go too (they were authenticated with the old version).
            background.add_task(revoke_user_sockets, db_user.id)
    delete_session(response)
    return True

# def logout(response: Response, current_user: user = Depends(get_current_user), db:Session = Depends(get_db)):
#     current_user.token += 1
#     db.commit()
#     delete_session(response)
#     return True

# @router.get("/users/{user_id:int}", status_code=200)
# def public_user(user_id: int, current_user: user=Depends(get_current_user), db: Session = Depends(get_db)):
#     person = db.get(user, user_id)
#     if person is None:
#         raise HTTPException(status_code=404, detail="User not found")
#     return {"id": person.id, "username":person.username}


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
        "interview_passed": is_user_verified(current_user),
    }


DELETE_CODE_EXPIRY_MINUTES = 10
DELETE_CODE_COOLDOWN_SECONDS = 60
DELETE_CODE_MAX_ATTEMPTS = 5


def send_delete_code_safely(email: str, code: str) -> None:
    try:
        send_delete_code_email(email, code)
    except Exception as e:
        print(f"[WARN] delete verification mail send failed for {email}: {e}")


@router.post("/delete/send-code", status_code=200)
@limiter.limit("3/minute")
def send_delete_code(
    request: Request,
    background: BackgroundTasks,
    current_user: user = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.totp_enabled and current_user.totp_secret:
        raise HTTPException(
            status_code=400,
            detail="Two-factor authentication is enabled. Use your 6-digit authenticator code instead.",
        )

    now = datetime.now(timezone.utc)
    row = db.execute(
        select(AccountDeletionCode).where(AccountDeletionCode.user_id == current_user.id)
    ).scalar_one_or_none()
    if row is not None:
        old_exp = row.expires_at if row.expires_at.tzinfo else row.expires_at.replace(tzinfo=timezone.utc)
        sent_at = old_exp - timedelta(minutes=DELETE_CODE_EXPIRY_MINUTES)
        elapsed = (now - sent_at).total_seconds()
        if elapsed < DELETE_CODE_COOLDOWN_SECONDS:
            retry_after = max(1, int(DELETE_CODE_COOLDOWN_SECONDS - elapsed))
            raise HTTPException(
                status_code=429,
                detail="Please wait before requesting another verification code.",
                headers={"Retry-After": str(retry_after)},
            )

    code = f"{secrets.randbelow(1_000_000):06d}"
    hashed = hash_pass(code)
    expires_at = now + timedelta(minutes=DELETE_CODE_EXPIRY_MINUTES)

    if row is not None:
        row.hashed = hashed
        row.expires_at = expires_at
        row.attempts = 0
    else:
        db.add(
            AccountDeletionCode(
                user_id=current_user.id,
                hashed=hashed,
                expires_at=expires_at,
                attempts=0,
            )
        )

    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=500, detail="Couldn't generate verification code")

    background.add_task(send_delete_code_safely, current_user.email, code)
    return {"sent": True, "expires_in": DELETE_CODE_EXPIRY_MINUTES * 60}


@router.post("/delete", status_code=200)
@limiter.limit("3/minute")
async def delete(
    request: Request,
    data: deletes,
    response: Response,
    current_user: user = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if data.confirm != "Delete Account":
        raise HTTPException(status_code=400, detail='Type "Delete Account" and confirm')

    if current_user.totp_enabled and current_user.totp_secret:
        check_totp_lockout(current_user)
        secret = decrypt_totp_secret(current_user.totp_secret)
        if not secret or not verify_and_consume_totp_code(current_user, secret, data.code):
            record_totp_failure(db, current_user)
        reset_totp_failures(current_user)
    else:
        row = db.execute(
            select(AccountDeletionCode).where(AccountDeletionCode.user_id == current_user.id)
        ).scalar_one_or_none()
        if row is None or row.attempts >= DELETE_CODE_MAX_ATTEMPTS:
            raise HTTPException(status_code=401, detail="Invalid or expired verification code")
        expires_at = row.expires_at if row.expires_at.tzinfo else row.expires_at.replace(tzinfo=timezone.utc)
        if expires_at < datetime.now(timezone.utc):
            db.delete(row)
            db.commit()
            raise HTTPException(status_code=401, detail="Verification code has expired. Request a new code.")
        if not check_pass(data.code, row.hashed):
            row.attempts += 1
            db.commit()
            raise HTTPException(status_code=401, detail="Invalid verification code")
        db.delete(row)

    from modules.friends.service import get_friend_ids

    deleted_user_id = current_user.id
    try:
        friend_ids = get_friend_ids(db, deleted_user_id)
    except SQLAlchemyError:
        friend_ids = set()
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
    await revoke_user_sockets(deleted_user_id, friend_ids=friend_ids)
    delete_session(response)
    return True

@router.post("/reset-password", status_code=200)
@limiter.limit("5/minute")
def reset_password(request: Request,data: reset, background: BackgroundTasks, db: Session = Depends(get_db)):
    found , row = Checker(db, data.email, data.code)
    found.password = hash_pass(data.password)
    found.token += 1
    db.delete(row)
    db.commit()
    background.add_task(revoke_user_sockets, found.id)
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
    resp = RedirectResponse(f"{FRONTEND_URL}/oauth-error?reason={reason}")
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
def oath_callback(code: str | None = Query(None, max_length=512), state: str | None = Query(None, max_length=512), oauth_state: str | None = Cookie(None), oauth_verifier: str | None = Cookie(None), error: str | None = None, db: Session = Depends(get_db)):
    if error or not code or not state:
        return oauth_fail("oauth_cancelled")
    if not oauth_state or not secrets.compare_digest(oauth_state, state) or not oauth_verifier:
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
            resp = RedirectResponse(f"{FRONTEND_URL}/login?2fa=1")
            resp.set_cookie(
                "2fa_pending",
                temp_token,
                max_age=300,
                httponly=True,
                secure=COOKIE_SECURE,
                samesite="lax",
                path="/auth",
            )
            resp.delete_cookie("oauth_state")
            resp.delete_cookie("oauth_verifier")
            return resp
        return oauth_success(search.id, search.token)

    email_taken = db.execute(select(user).where(user.email == info["email"])).scalar_one_or_none()
    if email_taken:
        return oauth_fail("email_in_use")
    
    # base = info["name"].replace(" ", "_")[:17]
    base = re.sub(r"[^A-Za-z0-9_]", "", info["name"].replace(" ", "_"))[:17] or "user"
    username = base
    n = 1
    while db.execute(select(user).where(user.username == username)).scalar_one_or_none():
        n += 1
        suffix = f"_{n}"
        username = base[: 20 - len(suffix)] + suffix
        # username = f"{base}_{n}"[:20]
    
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
@limiter.limit("10/minute")
def update_my_username(request: Request, data: update_username, current_user: user = Depends(get_current_user), db: Session = Depends(get_db)):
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
        "interview_passed": is_user_verified(current_user),
    }


@router.patch("/me/bio", status_code=200)
@limiter.limit("20/minute")
def update_my_bio(request: Request, data: update_bio, current_user: user = Depends(get_current_user), db: Session = Depends(get_db)):
    if not is_user_verified(current_user):
        raise HTTPException(status_code=403, detail="Read-only mode: pass the verification interview to update your bio.")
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
        "interview_passed": is_user_verified(current_user),
    }

@router.post("/change-password", status_code=200)
@limiter.limit("5/minute")
def chenge_pass(request: Request, data: change_pass, response: Response, background: BackgroundTasks, current_user: user = Depends(get_current_user), db: Session = Depends(get_db)):
    if not check_pass(data.c_password, current_user.password):
        raise HTTPException(status_code=401, detail="Invalid Password")
    current_user.password = hash_pass(data.n_password)
    current_user.token += 1
    db.commit()
    new_refresh = ac_token(current_user.id, current_user.token, cr=False)
    new_access = ac_token(current_user.id, current_user.token, cr=True)

    #return True
    # response.set_cookie("refresh", new_refresh, max_age=60*60*12, httponly=True, secure=COOKIE_SECURE, samesite="lax", path="/auth")
    # Runs after the response is sent: other devices lose their sockets; this tab
    # reconnects with the new access token it just received.
    response.set_cookie("refresh", new_refresh, max_age=REFRESH_MAX_AGE, httponly=True, secure=COOKIE_SECURE, samesite="lax", path="/auth")
    background.add_task(revoke_user_sockets, current_user.id)
    return {"access_token": new_access, "token_type": "bearer"}


def normalize_image(raw: bytes) -> tuple[bytes, str]:
    try:
        with Image.open(BytesIO(raw)) as img:
            fmt = img.format
            if fmt not in ("PNG", "JPEG"):
                raise ValueError("unsupported format")
            if img.width * img.height > MAX_PIXELS:
                raise ValueError("image too large")

            img = ImageOps.exif_transpose(img)
            mode = "RGBA" if fmt == "PNG" else "RGB"
            img = img.convert(mode)
            clean = Image.frombytes(mode, img.size, img.tobytes())
    except (UnidentifiedImageError, ValueError, OSError, Image.DecompressionBombError) as exc:
        raise HTTPException(status_code=400, detail="Invalid image file") from exc

    out = BytesIO()
    if fmt == "PNG":
        clean.save(out, format="PNG")
        return out.getvalue(), ".png"
    clean.save(out, format="JPEG", quality=90)
    return out.getvalue(), ".jpg"

@router.post("/avatar")
@limiter.limit("10/minute")
def add_avat(request: Request, file: UploadFile = File(...), current_user: user = Depends(get_current_user), db: Session = Depends(get_db)):
    # pass
    extention = Path(file.filename or "").suffix.lower()
    if extention not in ALLOWED_EX:
        raise HTTPException(status_code=400, detail="File type isn't allowed")

    head = file.file.read(8); file.file.seek(0)
    if not head.startswith(MAGIC[extention]):
        raise HTTPException(status_code=400, detail="File isn't allowed")

    raw = file.file.read(MAX_FILE_SIZE + 1)
    if len(raw) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File exceeds 5 MB")

    data, ext = normalize_image(raw)

    unique_filename = f"{uuid4().hex}{ext}"
    file_path = UPLOAD_AVATAR / unique_filename
    file_path.write_bytes(data)

    old_avatar = current_user.avatar_url
    current_user.avatar_url = f"/uploads/avatars/{unique_filename}"
    try:
        db.commit()
        db.refresh(current_user)
    except Exception:
        db.rollback()
        file_path.unlink(missing_ok=True)
        raise HTTPException(status_code=500, detail="Could not save avatar")

    if old_avatar:
        (UPLOAD_AVATAR / Path(old_avatar).name).unlink(missing_ok=True)

    return {"avatar_url": current_user.avatar_url, "size": len(data)}


@router.get("/users/{username}")
def get_public_profile(
    username: str = ApiPath(..., max_length=20, pattern=r"^[A-Za-z0-9_-]+$") ,
    current_user: user | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    from sqlalchemy import func
    from modules.posts.model import Post
    from modules.chat.socket_handlers import is_user_online
    from modules.friends.service import are_friends

    target = db.execute(select(user).where(user.username == username)).scalar_one_or_none()
    if target is None:
        raise HTTPException(status_code=404, detail="User not found")
    post_count = db.scalar(select(func.count(Post.id)).where(Post.author_id == target.id)) or 0
    can_see_online = (
        current_user is not None
        and (current_user.id == target.id or are_friends(db, current_user.id, target.id))
    )
    return {
        "id": target.id,
        "username": target.username,
        "avatar_url": target.avatar_url,
        "expertise": target.expertise,
        "bio": target.bio,
        "created_at": target.created_at,
        "post_count": post_count,
        "is_online": is_user_online(target.id) if can_see_online else False,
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
    current_user.totp_last_used_step = None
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
    response: Response,
    background: BackgroundTasks,
    current_user: user = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.totp_enabled:
        raise HTTPException(status_code=400, detail="Two-factor authentication is already enabled")
    if not current_user.totp_secret:
        raise HTTPException(status_code=400, detail="Two-factor setup has not been started")

    check_totp_lockout(current_user)
    secret = decrypt_totp_secret(current_user.totp_secret)
    if not secret or not verify_and_consume_totp_code(current_user, secret, payload.code):
        record_totp_failure(db, current_user)

    reset_totp_failures(current_user)
    current_user.totp_enabled = True
    # Turning 2FA on ends every other session (they never passed the second factor):
    # bump the token version, give this tab fresh tokens, and drop all open sockets.
    current_user.token += 1
    db.commit()

    set_refresh_cookie_simple(response, current_user.id, current_user.token)
    background.add_task(revoke_user_sockets, current_user.id)
    return {
        "totp_enabled": True,
        "access_token": ac_token(current_user.id, current_user.token, cr=True),
        "token_type": "bearer",
    }


@router.post("/2fa/login", status_code=200)
@limiter.limit("5/minute")
def login_2fa(
    request: Request,
    payload: TwoFALoginPayload,
    response: Response,
    two_fa_cookie: str | None = Cookie(None, alias="2fa_pending"),
    db: Session = Depends(get_db),
):
    raw_temp_token = payload.temp_token or two_fa_cookie
    if not raw_temp_token:
        raise HTTPException(status_code=401, detail="2FA session expired. Please log in again.")

    token_data = decode_token(raw_temp_token, "2fa_pending")
    if token_data is None:
        raise HTTPException(status_code=401, detail="2FA session expired. Please log in again.")

    uid = int(token_data["sub"])
    tv = token_data["tv"]
    db_user = db.get(user, uid)
    if db_user is None or db_user.token != tv or not db_user.totp_enabled or not db_user.totp_secret:
        raise HTTPException(status_code=401, detail="Invalid 2FA session")

    check_totp_lockout(db_user)
    secret = decrypt_totp_secret(db_user.totp_secret)
    if not secret or not verify_and_consume_totp_code(db_user, secret, payload.code):
        record_totp_failure(db, db_user)

    reset_totp_failures(db_user)
    db.commit()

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
    response.delete_cookie(
        "2fa_pending",
        path="/auth",
        secure=COOKIE_SECURE,
        httponly=True,
        samesite="lax",
    )
    return {"access_token": access, "token_type": "bearer"}


@router.post("/2fa/disable", status_code=200)
@limiter.limit("5/minute")
def disable_2fa(
    request: Request,
    payload: TwoFADisablePayload,
    response: Response,
    background: BackgroundTasks,
    current_user: user = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not current_user.totp_enabled or not current_user.totp_secret:
        raise HTTPException(status_code=400, detail="Two-factor authentication is not enabled")

    check_totp_lockout(current_user)

    if current_user.google_id is None:
        if not payload.password or not check_pass(payload.password, current_user.password):
            raise HTTPException(status_code=401, detail="Current password is incorrect")

    secret = decrypt_totp_secret(current_user.totp_secret)
    if not secret or not verify_and_consume_totp_code(current_user, secret, payload.code):
        record_totp_failure(db, current_user)

    reset_totp_failures(current_user)
    current_user.totp_enabled = False
    current_user.totp_secret = None
    current_user.totp_last_used_step = None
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
    background.add_task(revoke_user_sockets, current_user.id)
    return {
        "totp_enabled": False,
        "access_token": new_access,
        "token_type": "bearer",
    }
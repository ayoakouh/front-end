from fastapi import APIRouter, Cookie, Response, Depends, HTTPException
from app.databases import get_db
from app.schemas import user , user_create, ResetPassword, user_login, reset, check_pass, hash_pass, deletes, send_m, verify_one_code, update_username, change_pass
from sqlalchemy.orm import Session
from sqlalchemy import select, or_
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
#from modules.auth.session import set_session_cookie, get_current_user,  delete_session
from app.modules.auth.session import delete_session, get_current_user
from app.modules.auth.functions import Checker
from datetime import timezone, datetime, timedelta
import secrets
from app.modules.auth.email import mail_sender
from fastapi.responses import RedirectResponse
from app.modules.auth.tokens import ac_token, decode_token

# from modules.auth.oauth import build_aut_url, ex_code_for_token, fetch_user
# from l_env import FRONTEND_URL

router = APIRouter(prefix="/auth", tags=["auth"])

@router.post("/login")
def login( payload: user_login, response: Response, db:Session = Depends(get_db)):
    # pass
    # later add password in a secure way
    check = db.execute(select(user).where(user.email == payload.email, )).scalar_one_or_none()
    # lo =  check_pass(payload.password, check.password if check else "ssssssssssssss")
    # if check is None or not lo:
    if check is None or not check_pass(payload.password,check.password):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    #set_session_cookie(response, check.id, check.token)
    access = ac_token(check.id, check.token, cr=True)
    refresh = ac_token(check.id, check.token, cr=False)

    response.set_cookie("refresh", refresh, max_age= 60 * 60 * 24 * 2, httponly=True, secure=True, samesite="lax", path="/auth/refresh") # why path
#    return True    
    return {"access_token":access, "token_type":"bearer"}

@router.post("/refresh")
def refresh(refresh: str | None = Cookie(None), db: Session = Depends(get_db)):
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
    return {"access_token": ac_token(uid, tv, cr=True), "token_type":"bearer"}

@router.post("/register", status_code=201)
def register(data: user_create, db: Session = Depends(get_db)):
    # pass
    # seeing = db.execute(select(user).where(or_(user.email == data.email, user.username == data.username))).scalar_one_or_none()
    seeing = db.execute(select(user).where(or_(user.email == data.email, user.username == data.username))).scalars().first()
    if seeing:
        raise HTTPException(status_code=409, detail="Username or email already taken")

    new_user = user( email=data.email, username=data.username,password=hash_pass(data.password),)

    db.add(new_user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Username or email already taken")
    
    db.refresh(new_user)
    # return { "id": new_user.id, "username": new_user.username, "email": new_user.email, "created_at": new_user.created_at,}
    return True
    # return user


@router.post("/logout")
def logout(response: Response):
    delete_session(response)
    return True

    
@router.get("/me", status_code=200)
def me(current_user: user = Depends(get_current_user)):
    return {"id": current_user.id, "username": current_user.username, "email":current_user.email}


# why not .delete ???
@router.post("/delete", status_code=200) 
def delete(data: deletes, response: Response, current_user: user = Depends(get_current_user), db: Session = Depends(get_db)):
    # pass
    if not check_pass(data.password, current_user.password):
        raise HTTPException(status_code=403, detail="Current password is incorrect")
    try:
        db.delete(current_user)
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=500, detail="Couldn't delete account")
    delete_session(response)
    return True

@router.post("/reset-password", status_code=200)
def reset_password(data: reset, db: Session = Depends(get_db)):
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
def verify(data: verify_one_code, db: Session = Depends(get_db)):
    Checker(db, data.email, data.code)
    return True

# @router.post("/send-password", status_code=200)
# def send_pass(data: send_m, db: Session = Depends(get_db)):
#     # pass
#     check = db.execute(select(user).where(user.email == data.email)).scalar_one_or_none()
#     # check = db.execute(select(ResetPassword).where(ResetPassword.user_id == check.id)).scalar_one_or_none()
#     if check:
#         code = f"{secrets.randbelow(1_000_000):06d}"
#         expires = datetime.now(timezone.utc) + timedelta(minutes=10)
#         # sn = pg_insert(ResetPassword).values(user_id=check.id, hashed=hash_pass(code), expires_at=expires, attempte=0,).on_conflict_do_update(index_elements=["user_id"],set_={"hashed": hash_pass(code), "expires_at":expires, "attemps":0,})
#         row = db.execute(select(ResetPassword).where(ResetPassword.user_id == check.id)).scalar_one_or_none()
#         if row is None:
#             db.add(ResetPassword(user_id=check.id, hashed=hash_pass(code), expires_at=expires, attempts=0))
#             # row = ResetPassword(user_id=check.id)
#             try:
#                 db.commit()
#             except SQLAlchemyError:
#                 db.rollback()
#                 row = db.execute(select(ResetPassword).where(ResetPassword.user_id == check.id)).scalar_one()
#                 row.hashed = hash_pass(code)
#                 row.expires_at = datetime.now(timezone.utc) + timedelta(minutes=10)
#                 row.attempts = 0
#                 # db.execute()
#                 db.commit()
#         else:
#             row.hashed = hash_pass(code)
#             row.expires_at = datetime.now(timezone.utc) + timedelta(minutes=10)
#             row.attempts = 0
#             # db.execute()
#             db.commit()
#         print(f"[DEV ONLY] reset code for {check.email}: {code}")
#     else:
#         check_pass("sssssss", hash_pass("wdssssss")) #dummy for sec
#     return True

@router.post("/send-password", status_code=200)
def send_pass(data: send_m, db: Session = Depends(get_db)):
    # pass
    check = db.execute(select(user).where(user.email == data.email)).scalar_one_or_none()
    # check = db.execute(select(ResetPassword).where(ResetPassword.user_id == check.id)).scalar_one_or_none()
    if check is None:
        hash_pass("ssssssssssss")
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
    try:
        mail_sender(check.email, code)
    except Exception as e:
        print(f"[WARN] mail send failed for {check.email}: {e}")
    # send_mail(check.email, code)
    # background_tasks.add_task(send_code_safely, check.email, code)
                # row = db.execute(select(ResetPassword).where(ResetPassword.user_id == check.id)).scalar_one()
                # row.hashed = hash_pass(code)
                # row.expires_at = datetime.now(timezone.utc) + timedelta(minutes=10)
                # row.attempts = 0
                # db.execute()
                # db.commit()
        # else:
            # row.hashed = hash_pass(code)
            # row.expires_at = datetime.now(timezone.utc) + timedelta(minutes=10)
            # row.attempts = 0
            # db.execute()
            # db.commit()
    print(f"[DEV ONLY] reset code for {check.email}: {code}")
    # else:
        # check_pass("sssssss", hash_pass("wdssssss")) #dummy for sec
    print(f"reset code for {check.email}: {code}")
    return True


# @router.get("/42/login")
# def oauth_login(response:Response):
#     state = secrets.token_urlsafe(32) #why 32
#     response = RedirectResponse(build_aut_url(state))
#     response.set_cookie("oauth_state", state, nax_age=600, httponly=True, secure=True, smesite="lax")
#     return response

# @router.get("/42/callback")
# def oath_callback(code: str, state: str, oath_state: str | None = Cookie(None), response: Response = None, db: Session = Depends(get_db)):
#     pass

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
    return {"id": current_user.id, "username": current_user.username, "email":current_user.email, }

@router.post("/change-password", status_code=200)
def chenge_pass(data: change_pass, response: Response, current_user: user = Depends(get_current_user), db: Session = Depends(get_db)):
    if not check_pass(data.c_password, current_user.password):
        raise HTTPException(status_code=403, detail="Invalid Password")
    current_user.password = hash_pass(data.n_password)
    current_user.token += 1
    db.commit()
    new_refresh = ac_token(current_user.id, current_user.token, cr=False)
    new_access = ac_token(current_user.id, current_user.token, cr=True)

    #set_session_cookie(response, current_user.id, current_user.token)
    #return True
    response.set_cookie("refresh", new_refresh, max_age=60*60*24*2, httponly=True, secure=True, samesite="lax", path="/auth/refresh")
    return {"access_token": new_access, "token_type": "bearer"}




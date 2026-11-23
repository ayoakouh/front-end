from sqlalchemy.orm import Session
from fastapi import HTTPException
from sqlalchemy import select
from app.schemas import user , ResetPassword, check_pass
from datetime import timezone, datetime



# this is a checker for codes
def Checker(db: Session, email: str, code: str):
    bad = HTTPException(status_code=400, detail="Invalid")
    found = db.execute(select(user).where(user.email == email)).scalar_one_or_none()
    if found is None:
        raise bad
    row = db.execute(select(ResetPassword).where(ResetPassword.user_id == found.id)).scalar_one_or_none()
    if row is None or row.attempts >= 10:
        raise bad
    expires_at = row.expires_at if row.expires_at.tzinfo else row.expires_at.replace(tzinfo=timezone.utc)

    if expires_at < datetime.now(timezone.utc):
        raise bad
    if not check_pass(code, row.hashed):
        row.attempts += 1
        db.commit()
        raise bad
    return found, row


import hmac
import os
from datetime import datetime, timedelta, timezone

import pyotp
import segno
from cryptography.fernet import Fernet, InvalidToken
from fastapi import HTTPException
from sqlalchemy.orm import Session

from l_env import TOTP_ENCRYPTION_KEY

TOTP_ISSUER = "Verity"
TOTP_MAX_FAILED_ATTEMPTS = 5
TOTP_LOCKOUT_SECONDS = 15 * 60


def _get_fernet() -> Fernet:
    key = TOTP_ENCRYPTION_KEY
    if not key:
        raise RuntimeError("TOTP_ENCRYPTION_KEY is not configured")
    try:
        return Fernet(key.encode())
    except (ValueError, TypeError) as exc:
        raise RuntimeError("TOTP_ENCRYPTION_KEY must be a valid 32-byte url-safe base64 Fernet key") from exc


def generate_totp_secret() -> str:
    return pyotp.random_base32()


def encrypt_totp_secret(secret: str) -> str:
    return _get_fernet().encrypt(secret.encode()).decode()


def decrypt_totp_secret(encrypted: str) -> str | None:
    try:
        return _get_fernet().decrypt(encrypted.encode()).decode()
    except InvalidToken:
        return None


def build_otpauth_uri(secret: str, email: str) -> str:
    return pyotp.TOTP(secret).provisioning_uri(name=email, issuer_name=TOTP_ISSUER)


def build_qr_data_uri(otpauth_uri: str) -> str:
    qr = segno.make(otpauth_uri, error="m")
    return qr.svg_data_uri(scale=6, border=2, dark="#0E0F13", light="#FFFFFF")


def match_totp_step(
    secret: str,
    code: str,
    *,
    now: datetime | None = None,
    valid_window: int = 1,
) -> int | None:
    cleaned = code.strip()
    if len(cleaned) != 6 or not cleaned.isdigit():
        return None
    totp = pyotp.TOTP(secret)
    current = _ensure_utc(now) if now is not None else datetime.now(timezone.utc)
    current_step = int(current.timestamp()) // totp.interval
    for offset in range(-valid_window, valid_window + 1):
        step = current_step + offset
        if step < 0:
            continue
        expected = totp.at(step * totp.interval)
        if hmac.compare_digest(expected, cleaned):
            return step
    return None


def verify_totp_code(secret: str, code: str, *, now: datetime | None = None) -> bool:
    return match_totp_step(secret, code, now=now) is not None


def verify_and_consume_totp_code(
    db_user,
    secret: str,
    code: str,
    *,
    now: datetime | None = None,
) -> bool:
    """Verify a TOTP code and reject replays of the same or earlier time step (RFC 6238 §5.2)."""
    matched_step = match_totp_step(secret, code, now=now)
    if matched_step is None:
        return False
    last_used = getattr(db_user, "totp_last_used_step", None)
    if last_used is not None and matched_step <= last_used:
        return False
    db_user.totp_last_used_step = matched_step
    return True


def _ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def check_totp_lockout(db_user, now: datetime | None = None) -> None:
    current = now or datetime.now(timezone.utc)
    locked_until = getattr(db_user, "totp_locked_until", None)
    if locked_until is None:
        return
    locked_utc = _ensure_utc(locked_until)
    if locked_utc > current:
        remaining = max(1, int((locked_utc - current).total_seconds()))
        raise HTTPException(
            status_code=429,
            detail="Too many failed 2FA attempts. Please try again later.",
            headers={"Retry-After": str(remaining)},
        )
    db_user.totp_failed_attempts = 0
    db_user.totp_locked_until = None


def record_totp_failure(db: Session, db_user, now: datetime | None = None) -> None:
    current = now or datetime.now(timezone.utc)
    attempts = int(getattr(db_user, "totp_failed_attempts", 0) or 0) + 1
    db_user.totp_failed_attempts = attempts
    if attempts >= TOTP_MAX_FAILED_ATTEMPTS:
        db_user.totp_locked_until = current + timedelta(seconds=TOTP_LOCKOUT_SECONDS)
        db.commit()
        raise HTTPException(
            status_code=429,
            detail="Too many failed 2FA attempts. Please try again later.",
            headers={"Retry-After": str(TOTP_LOCKOUT_SECONDS)},
        )
    db.commit()
    raise HTTPException(status_code=401, detail="Invalid verification code")


def reset_totp_failures(db_user) -> None:
    db_user.totp_failed_attempts = 0
    db_user.totp_locked_until = None

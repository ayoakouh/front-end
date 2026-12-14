import math
from datetime import datetime, timedelta, timezone
from fastapi import HTTPException, status
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session
from modules.auth.models import InterviewStatus, user as User
from modules.interview.verification import is_user_verified


BASE_COOLDOWN_HOURS = 1
MAX_DOUBLING_EXPONENT = 10  # Caps single wait calculation against integer/timedelta overflow

FIELD_TO_EXPERTISE: dict[str, str] = {
    "engineering": "engineering",
    "engineering & technology": "engineering",
    "software engineering": "engineering",
    "product": "product",
    "product & design": "product",
    "datascience": "datascience",
    "data science & ai": "datascience",
    "business": "business",
    "business & strategy": "business",
}


def normalize_expertise_key(field: str | None) -> str | None:
    if not field or not isinstance(field, str):
        return None
    cleaned = field.strip()
    if not cleaned:
        return None
    return FIELD_TO_EXPERTISE.get(cleaned.lower())


def normalize_utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def compute_cooldown_hours(fail_count: int) -> int:
    """Return cooldown duration in hours: 24h on 1st failure, doubling each subsequent failure."""
    normalized = max(1, int(fail_count))
    exponent = min(normalized - 1, MAX_DOUBLING_EXPONENT)
    return BASE_COOLDOWN_HOURS * (1 << exponent)


def normalize_feedback_list(raw: list[str] | None) -> list[str]:
    if not raw or not isinstance(raw, list):
        return []
    return [item.strip() for item in raw if isinstance(item, str) and item.strip()]


def record_failure(
    db: Session,
    user_id: int,
    *,
    score: int | None = None,
    feedback: list[str] | None = None,
    reason: str | None = None,
    now: datetime | None = None,
) -> User:
    """Mark a user as failed, increment fail_count, and set exponentially doubling retry_after."""
    try:
        db_user = (
            db.query(User)
            .filter(User.id == user_id)
            .with_for_update()
            .first()
        )
        if db_user is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

        current_now = normalize_utc(now) or datetime.now(timezone.utc)
        next_fail_count = max(0, int(db_user.interview_fail_count or 0)) + 1
        cooldown_hours = compute_cooldown_hours(next_fail_count)
        cleaned_feedback = normalize_feedback_list(feedback)

        db_user.interview_status = InterviewStatus.FAILED.value
        db_user.interview_fail_count = next_fail_count
        # db_user.interview_retry_after = current_now + timedelta(hours=cooldown_hours)
        db_user.interview_retry_after = current_now + timedelta(minutes=cooldown_hours)
        db_user.interview_last_score = (
            max(0, min(100, int(score))) if score is not None else None
        )
        db_user.interview_last_feedback = cleaned_feedback or None
        db_user.interview_last_reason = (
            reason.strip() if isinstance(reason, str) and reason.strip() else None
        )

        db.commit()
        db.refresh(db_user)
        return db_user
    except SQLAlchemyError:
        db.rollback()
        raise


def record_pass(db: Session, user_id: int, *, expertise: str | None = None) -> User:
    """Mark a user as passed, persist their verified expertise, and clear failure restrictions."""
    try:
        db_user = (
            db.query(User)
            .filter(User.id == user_id)
            .with_for_update()
            .first()
        )
        if db_user is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

        normalized_expertise = normalize_expertise_key(expertise)
        if normalized_expertise:
            db_user.expertise = normalized_expertise
        db_user.interview_status = InterviewStatus.PASSED.value
        db_user.interview_fail_count = 0
        db_user.interview_retry_after = None
        db_user.interview_last_score = None
        db_user.interview_last_feedback = None
        db_user.interview_last_reason = None

        db.commit()
        db.refresh(db_user)
        return db_user
    except SQLAlchemyError:
        db.rollback()
        raise


def get_remaining_cooldown_seconds(current_user: User, *, now: datetime | None = None) -> int:
    if current_user.interview_status != InterviewStatus.FAILED.value:
        return 0
    retry_after = normalize_utc(current_user.interview_retry_after)
    if retry_after is None:
        return 0
    current_now = normalize_utc(now) or datetime.now(timezone.utc)
    delta = (retry_after - current_now).total_seconds()
    return max(0, math.ceil(delta))


def assert_can_retake(current_user: User, *, now: datetime | None = None) -> None:
    """Raise RFC-compliant 429 with Retry-After header if still inside cooldown window."""
    remaining = get_remaining_cooldown_seconds(current_user, now=now)
    if remaining > 0:
        retry_after = normalize_utc(current_user.interview_retry_after)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail={
                "message": "Interview retake cooldown is still active.",
                "retry_after": retry_after.isoformat() if retry_after else None,
                "remaining_seconds": remaining,
            },
            headers={"Retry-After": str(remaining)},
        )


def serialize_user_interview_fields(current_user: User) -> dict:
    fail_count = int(current_user.interview_fail_count or 0)
    retry_after = normalize_utc(current_user.interview_retry_after)
    return {
        "interview_status": current_user.interview_status or InterviewStatus.PASSED.value,
        "interview_fail_count": fail_count,
        "interview_retry_after": retry_after.isoformat() if retry_after else None,
        "interview_current_cooldown_hours": compute_cooldown_hours(fail_count) if fail_count > 0 else 0,
        "interview_next_cooldown_hours": compute_cooldown_hours(fail_count + 1),
        "interview_last_score": current_user.interview_last_score,
        "interview_last_feedback": normalize_feedback_list(current_user.interview_last_feedback),
        "interview_last_reason": current_user.interview_last_reason,
    }


def get_interview_status(current_user: User, *, now: datetime | None = None) -> dict:
    fail_count = int(current_user.interview_fail_count or 0)
    retry_after = normalize_utc(current_user.interview_retry_after)
    remaining_seconds = get_remaining_cooldown_seconds(current_user, now=now)
    is_failed = current_user.interview_status == InterviewStatus.FAILED.value

    return {
        "status": current_user.interview_status or InterviewStatus.PASSED.value,
        "fail_count": fail_count,
        "retry_after": retry_after.isoformat() if retry_after else None,
        "remaining_seconds": remaining_seconds,
        "can_retake": not (is_failed and remaining_seconds > 0),
        "can_interact": is_user_verified(current_user),
        "current_cooldown_hours": compute_cooldown_hours(fail_count) if fail_count > 0 else 0,
        "next_cooldown_hours": compute_cooldown_hours(fail_count + 1),
        "score": current_user.interview_last_score,
        "feedback": normalize_feedback_list(current_user.interview_last_feedback),
        "reason": current_user.interview_last_reason,
    }

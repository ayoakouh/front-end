
from sqlalchemy.orm import Session

from modules.auth.models import InterviewStatus, user as User
from modules.interview.models import InterviewSession


def has_passed_interview(db: Session, user_id: int) -> bool:
    return (
        db.query(InterviewSession.id)
        .join(User, User.id == InterviewSession.user_id)
        .filter(
            InterviewSession.user_id == user_id,
            InterviewSession.status == "passed",
            User.interview_status != InterviewStatus.FAILED.value,
        )
        .first()
        is not None
    )

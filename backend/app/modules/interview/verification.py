
from fastapi import HTTPException, status
from modules.auth.models import InterviewStatus, user as User


def is_user_verified(current_user: User) -> bool:
    return current_user.interview_status == InterviewStatus.PASSED.value


def assert_user_verified(current_user: User) -> User:
    if not is_user_verified(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Read-only mode: pass the verification interview to post or interact.",
        )
    return current_user


# def is_user_verified(db: Session, user_id: int) -> bool:
#     return (
#         db.query(InterviewSession.id)
#         .join(User, User.id == InterviewSession.user_id)
#         .filter(
#             InterviewSession.user_id == user_id,
#             InterviewSession.status == "passed",
#             User.interview_status != InterviewStatus.FAILED.value,
#         )
#         .first()
#         is not None
#     )

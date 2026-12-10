from fastapi import APIRouter, Depends, Request, status
from rate_limit import limiter
from sqlalchemy.orm import Session
from modules.auth.session import get_current_user
from databases import get_db
from modules.auth.models import user as User
from modules.interview.schemas import (
   InterviewStatusOut,
   SessionOut,
   StartSessionRequest,
   SubmitAnswerRequest,
   SessionResultOut,
)
from modules.interview import service
from modules.interview.failure_service import get_interview_status


router = APIRouter(prefix="/interview", tags=["Interview"])


@router.get("/status", response_model=InterviewStatusOut)
def read_interview_status(current_user: User = Depends(get_current_user)):
   return get_interview_status(current_user)


@router.post("/sessions", response_model=SessionOut, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
def create_session(
   request: Request,
   payload: StartSessionRequest,
   db:Session = Depends(get_db),
   current_user: User = Depends(get_current_user),
):
   return service.start_session(db, current_user.id, payload.field)

@router.get("/sessions/{session_id}", response_model=SessionOut)
def read_session(
   session_id: int,
   db: Session = Depends(get_db),
   current_user: User = Depends(get_current_user),
):
   return service.get_session(db, current_user.id, session_id)

@router.post("/sessions/{session_id}/answers", response_model=SessionResultOut)
@limiter.limit("10/minute")
def save_answer(
   request: Request,
   session_id: int,
   payload: SubmitAnswerRequest,
   db: Session = Depends(get_db),
   current_user: User = Depends(get_current_user),
):
   return service.submit_answer(
      db=db,
      user_id=current_user.id,
      session_id=session_id,
      question_id=payload.question_id,
      answer_text=payload.answer_text,
   )
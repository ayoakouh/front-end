from fastapi import APIRouter, Depends, Request, status
from rate_limit import limiter, interview_user_key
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
from modules.interview.failure_service import get_interview_status, assert_can_retake
import asyncio
import json
from contextlib import aclosing
from starlette.concurrency import run_in_threadpool
from modules.interview.ai_service import stream_question_text, _validate_question
from fastapi import HTTPException
from fastapi.responses import StreamingResponse
from l_env import ACCOUNT_ID, TOKEN
from modules.interview.failure_service import get_interview_status
from validation import PositiveId


router = APIRouter(prefix="/interview", tags=["Interview"])
async def question_events(
   field: str,
   question_number: int,
   previous_questions: list[str],
   session_id: int | None,
   user_id: int,
):
   yield 'event: started\ndata: {}\n\n'
   fragments = []
   total_chars = 0
   try:
      async with asyncio.timeout(30), aclosing(
         stream_question_text(field, question_number, previous_questions)
      ) as stream:
         async for text in stream:
            total_chars += len(text)
            if total_chars > 2000:
               raise ValueError("Question output is too long.")
            fragments.append(text)
            yield f"event: delta\ndata: {json.dumps({'text': text})}\n\n"
      question_text = _validate_question("".join(fragments))
      if question_number == 1:
         saved = await run_in_threadpool(
            service.save_first_streamed_questions,
            user_id,
            field,
            question_text,
         )
         saved_session_id = saved.id
         saved_question_id = saved.questions[0].id
      else:
         if session_id is None:
            raise HTTPException(
               status_code=422,
               detail="An interview ID is required for question 2 or 3.",
            )
         saved_question = await run_in_threadpool(
            service.save_next_streamed_question,
            user_id,
            session_id,
            question_number,
            question_text,
         )
         saved_session_id = session_id
         saved_question_id = saved_question.id
      result = {
         "question_number": question_number,
         "question_text": question_text,
         "session_id": saved_session_id,
         "question_id": saved_question_id,
      }
   except Exception:
      yield 'event: error\ndata: {"message":"Could not prepare this question."}\n\n'
      return
   yield f"event: completed\ndata: {json.dumps(result)}\n\n"


@router.get("/status", response_model=InterviewStatusOut)
def read_interview_status(current_user: User = Depends(get_current_user)):
   return get_interview_status(current_user)


@router.post("/sessions/stream", response_class=StreamingResponse)
@limiter.limit("5/minute", key_func=interview_user_key)
def create_session_stream(
   request: Request,
   payload: StartSessionRequest,
   # db: Session = Depends(get_db),
   current_user: User = Depends(get_current_user),   
):
   assert_can_retake(current_user)
   if not ACCOUNT_ID or not TOKEN:
      raise HTTPException(status_code=503, detail="Question generation is not configured.")
   if len(payload.previous_questions) != payload.question_number - 1:
      raise HTTPException(
         status_code=422,
         detail="Send one previous question for each earlier interview step.",
      )
   return StreamingResponse(
      question_events(
         payload.field,
         payload.question_number,
         payload.previous_questions,
         payload.session_id,
         current_user.id,
      ),
      media_type="text/event-stream",
      headers={"Cache-control": "no-store", "X-Accel-Buffering": "no"},
   )
@router.get("/sessions/{session_id}", response_model=SessionOut)
def read_session(
   session_id: PositiveId,
   db: Session = Depends(get_db),
   current_user: User = Depends(get_current_user),
):
   return service.get_session(db, current_user.id, session_id)

@router.post("/sessions/{session_id}/answers", response_model=SessionResultOut)
@limiter.limit("10/minute")
def save_answer(
   request: Request,
   session_id: PositiveId,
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

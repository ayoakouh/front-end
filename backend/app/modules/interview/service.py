from sqlalchemy.orm import Session
from .models import InterviewSession, Question, Answer
from sqlalchemy.exc import SQLAlchemyError
from fastapi import HTTPException
from datetime import datetime, timezone
from .ai_service import generate_questions

# InterviewSession.user_id = user_id assigns to the class. Calling InterviewSession(...)
#  creates one interview object. Inside the parentheses, field=field means “set this object’s 
#  field to the value of the function parameter field.” That’s different from 
# the standalone field=field, which just assigns the local variable to itself.

def start_session(db: Session, user_id: int, field: str) -> InterviewSession:
    try:
        # generate three questions
        question_texts = generate_questions(field)
        # create the interview
        interview = InterviewSession(user_id=user_id, field=field, status="in_progress")
        db.add(interview)
        db.flush()
        # save those three questions
        for position, text in enumerate(question_texts, start=1):
            question = Question(
                session_id=interview.id,
                question_text=text,
                order=position,
            )
            db.add(question)
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise
    db.refresh(interview)
    return interview


def get_session(db: Session, user_id: int,  session_id: int) -> InterviewSession:
    interview = (
        db.query(InterviewSession)
        .filter(
            InterviewSession.id == session_id,
            InterviewSession.user_id == user_id
            )
        .first()
    )
    if interview is None:
        raise HTTPException(status_code=404, detail="Interview session not found")
    return interview


def submit_answer(
    db: Session,
    user_id: int,
    session_id: int,
    question_id: int,
    answer_text: str,
    ):
    try:
        interview = db.query(InterviewSession).filter(
            InterviewSession.user_id == user_id,
            InterviewSession.id == session_id
        ).with_for_update().first()
        if interview is None:
            raise HTTPException(status_code=404, detail="Interview session not found")
        if interview.status != "in_progress":
            raise HTTPException(status_code=400, detail="Interview session is already closed")
        
        question = db.query(Question).filter(
            Question.id == question_id,
            Question.session_id == interview.id,
        ).first()
        if question is None:
            raise HTTPException(status_code=400, detail="Question does not belong to this interview")
        answer = question.answer
        if answer is None:
            answer = Answer(question_id=question_id, answer_text=answer_text)
            db.add(answer)
        else:
            answer.answer_text = answer_text
            answer.submitted_at = datetime.now(timezone.utc)
        db.flush()
        answer_count = db.query(Answer).join(Question).filter(
            Question.session_id == interview.id
        ).count()
        if answer_count == 3:
            interview.status = "passed"
            interview.finished_at = datetime.now(timezone.utc)
        session_status = interview.status
        db.commit()
    except(SQLAlchemyError, HTTPException):
        db.rollback()
        raise
    db.refresh(answer)
    return {
        "message": "Answer saved",
        "session_status": session_status,
        "answer": answer,
    }



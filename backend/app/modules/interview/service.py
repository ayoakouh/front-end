from sqlalchemy.orm import Session
from modules.interview.models import InterviewSession, Question, Answer
from sqlalchemy.exc import SQLAlchemyError
from fastapi import HTTPException
from datetime import datetime, timezone
from modules.auth.models import user as User
from modules.interview.failure_service import (
    assert_can_retake,
    normalize_utc,
    record_failure,
    record_pass,
)
# EDIT: import evaluate_answers
from modules.interview.ai_service import generate_questions, evaluate_answers


def start_session(db: Session, user_id: int, field: str) -> InterviewSession:
    db_user = db.get(User, user_id)
    if db_user is None:
        raise HTTPException(status_code=404, detail="User not found")
    assert_can_retake(db_user)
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


def get_session(db: Session, user_id: int, session_id: int) -> InterviewSession:
    interview = (
        db.query(InterviewSession)
        .filter(
            InterviewSession.id == session_id,
            InterviewSession.user_id == user_id,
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
            InterviewSession.id == session_id,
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
        failure_payload: dict = {}
        if answer_count == 3:
            questions = (
                db.query(Question)
                .filter(Question.session_id == interview.id)
                .order_by(Question.order)
                .all()
            )
            qa_pairs = [(q.question_text, q.answer.answer_text) for q in questions if q.answer is not None]
            evaluation = evaluate_answers(interview.field, qa_pairs)
            passed = bool(evaluation["passed"]) if isinstance(evaluation, dict) else bool(evaluation)
            interview.status = "passed" if passed else "failed"
            interview.finished_at = datetime.now(timezone.utc)
            session_status = interview.status
            if passed:
                record_pass(db, user_id)
            else:
                updated_user = record_failure(
                    db,
                    user_id,
                    feedback=evaluation.get("feedback") if isinstance(evaluation, dict) else None,
                    reason=evaluation.get("reason") if isinstance(evaluation, dict) else None,
                )
                retry_after = normalize_utc(updated_user.interview_retry_after)
                failure_payload = {
                    "retry_after": retry_after.isoformat() if retry_after else None,
                    "fail_count": int(updated_user.interview_fail_count or 0),
                    "feedback": updated_user.interview_last_feedback or [],
                    "reason": updated_user.interview_last_reason,
                }
        else:
            session_status = interview.status
            db.commit()
    except (SQLAlchemyError, HTTPException):
        db.rollback()
        raise
    db.refresh(answer)
    return {
        "message": "Answer saved",
        "session_status": session_status,
        "answer": answer,
        **failure_payload,
    }
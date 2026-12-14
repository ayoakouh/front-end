from sqlalchemy.orm import Session
from modules.interview.models import InterviewSession, Question, Answer
from sqlalchemy.exc import SQLAlchemyError
from fastapi import HTTPException
from datetime import datetime, timezone
from modules.auth.models import user as User
from modules.interview.failure_service import (
    assert_can_retake,
    normalize_expertise_key,
    record_failure,
    # normalize_utc,
    record_pass,
)
from modules.interview.ai_service import evaluate_answers, _validate_question
from databases import session as open_db_session
from modules.interview.schemas import SessionOut, AnswerOut, QuestionOut


def save_session_questions(
    db: Session, db_user: User, field: str, question_texts: list[str]
) -> InterviewSession:
    user_id = db_user.id
    try:
        normalize_expertise = normalize_expertise_key(field)
        if normalize_expertise:
            db_user.expertise = normalize_expertise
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

def save_first_streamed_questions(user_id: int, field: str, full_text: str) ->SessionOut:
    question = _validate_question(full_text)

    with open_db_session() as db:
        db_user = db.get(User, user_id)
        if db_user is None:
            raise HTTPException(status_code=404, detail="User not found")
        assert_can_retake(db_user)

        interview = save_session_questions(db, db_user, field, [question])
        return SessionOut.model_validate(interview)
def save_next_streamed_question(
    user_id: int,
    session_id: int,
    question_number: int,
    full_text: str, 
) -> QuestionOut:
    if question_number not in (2, 3):
        raise HTTPException(status_code=422, detail="Expected question 2 or 3.")
    with open_db_session.begin() as db:
        interview = (
            db.query(InterviewSession)
            .filter(
                InterviewSession.id == session_id,
                InterviewSession.user_id == user_id,
            ).with_for_update().first()
        )
        if interview is None:
            raise HTTPException(status_code=404, detail="Interview not found.")
        if interview.status != "in_progress":
            raise HTTPException(status_code=409, detail="Interview is already closed.")
        questions = {q.order: q for q in interview.questions}
        for position in range(1, question_number):
            previous = questions.get(position)
            if previous is None or previous.answer is None:
                raise HTTPException(
                    status_code=409,
                    detail="Submit the previous answer first.",
                )
        existing = questions.get(question_number)
        if existing is not None:
            return QuestionOut.model_validate(existing)
        text = _validate_question(full_text)
        if any(
            q.question_text.casefold() == text.casefold()
            for q in questions.values()):
                raise HTTPException(
                    status_code=422,
                    detail="The generated question repeats an earlier question.",
                )
        question = Question(
            session_id=interview.id,
            order=question_number,
            question_text=text,
        )
        db.add(question)
        db.flush()
        return QuestionOut.model_validate(question)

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
        question.answer = answer
        db.flush()
        answer_count = db.query(Answer).join(Question).filter(
            Question.session_id == interview.id
        ).count()
        field = interview.field
        qa_pairs = []
        if answer_count == 3:
            interview.status = "completed"
            interview.finished_at = datetime.now(timezone.utc)
            qa_pairs = [
                (q.question_text, q.answer.answer_text)
                for q in interview.questions
            ]

        session_status = interview.status
        saved_answer = AnswerOut.model_validate(answer)
        db.commit()
    except (SQLAlchemyError, HTTPException):
        db.rollback()
        raise
    passed = None
    message = "Answer saved"
    if session_status == "completed":
        try:
            passed = evaluate_answers(field, qa_pairs)
        except HTTPException:
            message = "Your answers are saved, but the Ai grade is unvailable."
    if passed is True:
        session_status = interview.status = "passed"
        record_pass(db, user_id, expertise=field)
    elif passed is False:
        session_status = interview.status = "failed"
        record_failure(db, user_id)
    return {
        "message": message,
        "session_status": session_status,
        "answer": saved_answer,
        "passed": passed,
    }
        # **failure_payload,
        #     questions = (
        #         db.query(Question)
        #         .filter(Question.session_id == interview.id)
        #         .order_by(Question.order)
        #         .all()
        #     )
        #     qa_pairs = [(q.question_text, q.answer.answer_text) for q in questions if q.answer is not None]
        #     evaluation = evaluate_answers(interview.field, qa_pairs)
        #     passed = bool(evaluation["passed"]) if isinstance(evaluation, dict) else bool(evaluation)
        #     interview.status = "passed" if passed else "failed"
        #     interview.finished_at = datetime.now(timezone.utc)
        #     session_status = interview.status
        #     if passed:
        #         record_pass(db, user_id)
        #     else:
        #         updated_user = record_failure(
        #             db,
        #             user_id,
        #             feedback=evaluation.get("feedback") if isinstance(evaluation, dict) else None,
        #             reason=evaluation.get("reason") if isinstance(evaluation, dict) else None,
        #         )
        #         retry_after = normalize_utc(updated_user.interview_retry_after)
        #         failure_payload = {
        #             "retry_after": retry_after.isoformat() if retry_after else None,
        #             "fail_count": int(updated_user.interview_fail_count or 0),
        #             "feedback": updated_user.interview_last_feedback or [],
        #             "reason": updated_user.interview_last_reason,
        #         }
        # else:
        #     session_status = interview.status
        #     db.commit()

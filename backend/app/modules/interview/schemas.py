from pydantic import BaseModel, ConfigDict, Field
from datetime import datetime

class OrderLine(BaseModel):
    quantity: int 
# to know the number of question that responde by user 

class StartSessionRequest(BaseModel):
    field: str

class SubmitAnswerRequest(BaseModel):
    question_id: int
    answer_text: str

class AnswerOut(BaseModel):
    id: int
    question_id: int
    answer_text: str
    submitted_at: datetime
    model_config = ConfigDict(from_attributes=True)

class QuestionOut(BaseModel):
    id: int
    question_text: str
    order: int
    answer: AnswerOut | None = None
    model_config = ConfigDict(from_attributes=True)

class SessionOut(BaseModel):
    id: int
    user_id: int
    field: str
    status: str
    started_at: datetime
    finished_at: datetime | None = None
    questions: list[QuestionOut] = Field(default_factory=list)
    model_config = ConfigDict(from_attributes=True)

    # Interview ID
    # Owner’s user ID
    # Selected field, such as "Python"
    # "in_progress" or "passed"
    # When the interview started
    # Defaults to None while the interview is open
    # Questions in display order
class SessionResultOut(BaseModel):
    message: str
    session_status: str
    answer: AnswerOut
    retry_after: str | None = None
    fail_count: int | None = None
    feedback: list[str] = Field(default_factory=list)
    reason: str | None = None
    model_config = ConfigDict(from_attributes=True)


class InterviewStatusOut(BaseModel):
    status: str
    fail_count: int
    retry_after: str | None = None
    remaining_seconds: int
    can_retake: bool
    can_interact: bool
    current_cooldown_hours: int
    next_cooldown_hours: int
    score: int | None = None
    feedback: list[str] = Field(default_factory=list)
    reason: str | None = None
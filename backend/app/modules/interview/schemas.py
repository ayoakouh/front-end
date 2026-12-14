from pydantic import BaseModel, ConfigDict, Field, field_validator
from datetime import datetime
from typing import Annotated, Literal
from validation import MAX_INT32, reject_nul_bytes

class OrderLine(BaseModel):
    quantity: int 
# to know the number of question that responde by user 

class StartSessionRequest(BaseModel):
    field: Literal[
        "Engineering & Technology",
        "Product & Design",
        "Data Science & AI",
        "Business & Strategy",
    ]
    question_number: int = Field(default=1, ge=1, le=3)
    previous_questions: list[Annotated[str, Field(max_length=500)]] = Field(default_factory=list, max_length=2)

    @field_validator("previous_questions")
    @classmethod
    def _no_nul(cls, v: list[str]) -> list[str]:
        for item in v:
            reject_nul_bytes(item, "Previous question")
        return v
    session_id: int | None = Field(default=None, gt=0)

class SubmitAnswerRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    question_id: int = Field(ge=1, le=MAX_INT32)
    answer_text: str = Field(min_length=1, max_length=4000)

    @field_validator("answer_text")
    @classmethod
    def _no_nul(cls, v: str) -> str:
        return reject_nul_bytes(v, "Answer")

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
    passed: bool | None = None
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
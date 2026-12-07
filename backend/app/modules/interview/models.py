from sqlalchemy.orm import Mapped, mapped_column, relationship
from databases import Base
from sqlalchemy import ForeignKey, DateTime, Text
from datetime import datetime, timezone

# - Mapped[int] gives user_id the Python type int.
# - ForeignKey("USERS.id") points to the id column of the existing USERS table. Use uppercase USERS exactly as declared in your project.
# - nullable=False makes an owner mandatory for every saved interview.
class  InterviewSession(Base):
    __tablename__ = "interview_sessions"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("USERS.id", ondelete="CASCADE"), nullable=False)
    field: Mapped[str] = mapped_column(nullable=False)
    status: Mapped[str] = mapped_column(default="in_progress", nullable=False)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    questions: Mapped[list["Question"]] = relationship(back_populates="session", order_by="Question.order")

class Question(Base):
    __tablename__= "interview_questions"
    id: Mapped[int] = mapped_column(primary_key=True)
    session_id: Mapped[int] = mapped_column(ForeignKey("interview_sessions.id", ondelete="CASCADE"), nullable=False)
    question_text: Mapped[str] = mapped_column(Text, nullable=False)
    order: Mapped[int] = mapped_column(nullable=False)
    session: Mapped["InterviewSession"] = relationship(back_populates="questions")
    answer: Mapped["Answer | None"] = relationship(back_populates="question")


class Answer(Base):
    __tablename__ = "interview_answers"
    id: Mapped[int] = mapped_column(primary_key=True)
    question_id: Mapped[int] = mapped_column(ForeignKey("interview_questions.id", ondelete="CASCADE"), nullable=False, unique=True)
    answer_text: Mapped[str] = mapped_column(Text, nullable=False)
    submitted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    question: Mapped[Question] = relationship(back_populates="answer")


from sqlalchemy import ForeignKey, false
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Mapped, Session, mapped_column

from app.databases import Base


class Profile(Base):
    __tablename__ = "profiles"

    user_id: Mapped[int] = mapped_column(ForeignKey("USERS.id", ondelete="CASCADE"), primary_key=True)
    verified: Mapped[bool] = mapped_column(server_default=false())


def is_verified(db: Session, user_id: int) -> bool:
    profile = db.get(Profile, user_id)
    return bool(profile and profile.verified)


def verify_profile(db: Session, user_id: int) -> None:
    db.execute(insert(Profile).values(user_id=user_id, verified=True).on_conflict_do_update(
        index_elements=[Profile.user_id], set_={"verified": True}
    ))

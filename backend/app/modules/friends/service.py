from collections.abc import Iterator
from contextlib import contextmanager
from typing import Literal
from fastapi import HTTPException, status
from sqlalchemy import and_, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from sqlalchemy.sql.elements import ColumnElement
from modules.auth.models import user as User
from modules.friends.models import Friendships
from modules.friends.schemas import FriendshipListItem
from modules.interview.verification import is_user_verified


def _pair_condition(user_a_id: int, user_b_id: int) -> ColumnElement[bool]:
    return or_(
        and_(
        Friendships.requester_id == user_a_id,
        Friendships.receiver_id == user_b_id,
        ),
        and_(
            Friendships.requester_id == user_b_id,
            Friendships.receiver_id == user_a_id,
        ),
    )


def get_friend_ids(db: Session, user_id: int) -> set[int]:
    rows = db.execute(
        select(Friendships.requester_id, Friendships.receiver_id).where(
            Friendships.status == "accepted",
            or_(
                Friendships.requester_id == user_id,
                Friendships.receiver_id == user_id,
            ),
        )
    ).all()
    return {
        receiver_id if requester_id == user_id else requester_id
        for requester_id, receiver_id in rows
    }


def are_friends(db: Session, user_a_id: int, user_b_id: int) -> bool:
    return (
        db.execute(
            select(Friendships.id).where(
                Friendships.status == "accepted",
                _pair_condition(user_a_id, user_b_id),
            )
        ).first()
        is not None
    )

def _is_duplicate_pair(error: IntegrityError) -> bool:
    """Recognize only our PostgreSQL unique index, for psycopg or psycopg2."""
    original = error.orig
    sqlstate = getattr(original, "sqlstate", None) or getattr(original, "pgcode", None)
    diagnostic = getattr(original, "diag", None)
    return (
        sqlstate == "23505"
        and getattr(diagnostic, "constraint_name", None) == "uq_friendships_user_pair"
    )

@contextmanager
def _mutation(db: Session) -> Iterator[None]:
    """Also release row locks when validation raises an HTTPException."""
    try:
        yield
        db.commit()
    except IntegrityError as error:
        db.rollback()
        if _is_duplicate_pair(error):
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                "A friendship or request already exists",
            ) from error
        raise
    except Exception:
        db.rollback()
        raise

def _locked_request(db: Session, request_id: int) -> Friendships:
    statement = (
        select(Friendships)
        .where(Friendships.id == request_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    row = db.scalars(statement).one_or_none()
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Friend request not found")
    return row

def _locked_pair(db: Session, user_a_id: int, user_b_id: int) -> Friendships | None:
    statement = (
        select(Friendships)
        .where(_pair_condition(user_a_id, user_b_id))
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    return db.scalars(statement).one_or_none()

def _require_pending(row: Friendships) -> None:
    if row.status != "pending":
        raise HTTPException(status.HTTP_409_CONFLICT, "Friend request is not pending")

def _saved_response(db: Session, row: Friendships) -> None:
    """Load defaults under the lock, retaining the response across commit.

    Detaching avoids a second read after commit: another request could delete
    the row immediately after our successful transaction releases its lock.
    Flush has already persisted the changes inside the current transaction.
    """
    db.flush()
    db.refresh(row)
    db.expunge(row)

def send_request(db: Session, requester_id: int, receiver_id: int) -> Friendships:
    """Create a request, or reuse a declined pair with its new direction."""
    with _mutation(db):
        if requester_id == receiver_id:
            raise HTTPException(status.HTTP_400_BAD_REQUEST,
                "You cannot send a friend request to yourself",
            )
        if db.get(User, receiver_id) is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
        
        row = _locked_pair(db, requester_id, receiver_id)
        if row is None:
            row = Friendships(
                requester_id=requester_id, receiver_id=receiver_id, status="pending"
            )
            db.add(row)
        elif row.status == "pending":
            raise HTTPException(
                status.HTTP_409_CONFLICT, "A friend request is already pending"
            )
        elif row.status == "accepted":
            raise HTTPException(status.HTTP_409_CONFLICT, "You are already friends")
        elif row.status == "declined":
            row.receiver_id = receiver_id
            row.requester_id = requester_id
            row.status = "pending"
        else:
            raise HTTPException(status.HTTP_409_CONFLICT, "unsupported friendship state")
        _saved_response(db, row)    
    return row

def _respond_to_request(
    db: Session,
    current_user_id: int,
    request_id: int,
    new_status: Literal["accepted", "declined"],
) ->Friendships:
    with _mutation(db):
        row = _locked_request(db, request_id)
        if row.receiver_id != current_user_id:
            raise HTTPException(
                status.HTTP_403_FORBIDDEN, "Only the reciever may response to this request"
            )
        _require_pending(row)
        row.status = new_status
        _saved_response(db, row)
    return row

def accept_request(db: Session, current_user_id: int, request_id: int) -> Friendships:
    """Only the receiver can accept a pending request"""
    return _respond_to_request(db, current_user_id, request_id, "accepted")

def decline_request(db: Session, current_user_id: int, request_id: int) -> Friendships:
    """Only the receiver can decline a pending request"""
    return _respond_to_request(db, current_user_id, request_id, "declined")

def cancel_request(db: Session, current_user_id: int, request_id: int) -> int:
    """Delete a pending request belonging to its sender; return the receiver's id"""
    with _mutation(db):
        row = _locked_request(db, request_id)
        if row.requester_id != current_user_id:
            raise HTTPException(
                status.HTTP_403_FORBIDDEN, "Only the requester may cancel this request"
            )
        _require_pending(row)
        receiver_id = row.receiver_id
        db.delete(row)
    return receiver_id

def remove_friend(db: Session, current_user_id: int, other_user_id: int) -> None:
    """Either member can delete an accepted friendship"""
    with _mutation(db):
        if current_user_id == other_user_id:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST, "You cannot removeyourself as a friend"
            )
        row = _locked_pair(db, current_user_id, other_user_id)
        if row is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Friendship not found")
        if row.status != "accepted":
            raise HTTPException(status.HTTP_409_CONFLICT, "You are not friends")
        db.delete(row)

def accepted_friend_ids(db: Session, user_id: int) -> set[int]:
    """Return IDs of users with an accepted friendship with user_id (one query)."""
    rows = db.scalars(
        select(Friendships).where(
            Friendships.status == "accepted",
            or_(
                Friendships.requester_id == user_id,
                Friendships.receiver_id == user_id,
            ),
        )
    ).all()
    return {
        row.receiver_id if row.requester_id == user_id else row.requester_id
        for row in rows
    }


def _to_list_item(
    db: Session,
    friendship: Friendships,
    current_user_id: int,
    caller_friend_ids: set[int] | None = None,
    ) -> FriendshipListItem:
    if friendship.requester_id == current_user_id:
        other_user_id = friendship.receiver_id
    else:
        other_user_id = friendship.requester_id
    person = db.get(User, other_user_id)
    if person is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Related user not found",)
    if caller_friend_ids is None:
        caller_friend_ids = accepted_friend_ids(db, current_user_id)
    other_friend_ids = accepted_friend_ids(db, other_user_id)
    mutual_count = len((caller_friend_ids & other_friend_ids) - {current_user_id, other_user_id})
    return FriendshipListItem (id=friendship.id,
        requester_id=friendship.requester_id,
        receiver_id=friendship.receiver_id,
        status=friendship.status,
        created_at=friendship.created_at,
        updated_at=friendship.updated_at,
        other_user={
            "id": person.id,
            "username": person.username,
            "expertise": person.expertise,
            "avatar_url": person.avatar_url,
            "verified": is_user_verified(person),
            "bio": person.bio,
        },
        mutual_connections=mutual_count,
    )

def list_incoming(db:Session, current_user_id: int) ->list[FriendshipListItem]:
    """Return only the caller's pending incoming requests, newest first."""
    statement = (
        select(Friendships).where(
            Friendships.receiver_id == current_user_id,
            Friendships.status == "pending",
        )
        .order_by(Friendships.created_at.desc(), Friendships.id.desc())
    )
    friendships = db.scalars(statement).all()
    caller_friend_ids = accepted_friend_ids(db, current_user_id)
    return [
        _to_list_item(db, friendship, current_user_id, caller_friend_ids)
        for friendship in friendships
    ]

def list_outgoing(db: Session, current_user_id: int) -> list[FriendshipListItem]:
    """Return only the caller's pending outgoing requests, newest first"""
    statement = (
        select(Friendships).where(
            Friendships.requester_id == current_user_id,
            Friendships.status == "pending",
        )
        .order_by(Friendships.created_at.desc(), Friendships.id.desc())
    )
    friendships = db.scalars(statement).all()
    caller_friend_ids = accepted_friend_ids(db, current_user_id)
    return [
        _to_list_item(db, friendship, current_user_id, caller_friend_ids)
        for friendship in friendships
    ]

def list_friends(db: Session, current_user_id: int) -> list[FriendshipListItem]:
    """Return accepted friendship records in either direction."""
    statement = (
        select(Friendships).where(
            Friendships.status == "accepted",
            or_(
                Friendships.requester_id == current_user_id,
                Friendships.receiver_id == current_user_id,
            ),
        )
        .order_by(Friendships.created_at.desc(), Friendships.id.desc())
    )
    friendships = db.scalars(statement).all()
    caller_friend_ids = accepted_friend_ids(db, current_user_id)
    return [
        _to_list_item(db, friendship, current_user_id, caller_friend_ids)
        for friendship in friendships
    ]

def are_friends(db: Session, user_a_id: int, user_b_id: int) -> bool:
    """Chat authorization helper: only an accepted pair counts as friends."""
    if user_a_id == user_b_id:
        return False
    statement = select(Friendships).where(
        _pair_condition(user_a_id, user_b_id), Friendships.status == "accepted"
    )
    return db.scalar(statement) is not None


#     """Friendship rules for synchronous, request-scoped SQLAlchemy sessions.

# Mutation functions commit on success and roll back on failure. The caller
# owns the session and supplies IDs obtained from authentication. Do not mix
# unrelated pending changes into this session. Verification and notifications
# require the interfaces from Auth and Chat before they can be integrated.
# Returned mutation records are detached snapshots, ready for serialization.
# """

# from collections.abc import Iterator
# from contextlib import contextmanager
# from typing import Literal

# from fastapi import HTTPException, status
# from sqlalchemy import and_, or_, select
# from sqlalchemy.exc import IntegrityError
# from sqlalchemy.orm import Session
# from sqlalchemy.sql.elements import ColumnElement

# from app.database import User
# from app.modules.friends.models import Friendships


# def _pair_condition(user_a_id: int, user_b_id: int) -> ColumnElement[bool]:
#     return or_(
#         and_(
#             Friendships.requester_id == user_a_id,
#             Friendships.receiver_id == user_b_id,
#         ),
#         and_(
#             Friendships.requester_id == user_b_id,
#             Friendships.receiver_id == user_a_id,
#         ),
#     )


# def _is_duplicate_pair(error: IntegrityError) -> bool:
#     """Recognize only our PostgreSQL unique index, for psycopg or psycopg2."""
#     original = error.orig
#     sqlstate = getattr(original, "sqlstate", None) or getattr(original, "pgcode", None)
#     diagnostic = getattr(original, "diag", None)
#     return (
#         sqlstate == "23505"
#         and getattr(diagnostic, "constraint_name", None) == "uq_friendships_user_pair"
#     )


# @contextmanager
# def _mutation(db: Session) -> Iterator[None]:
#     """Also release row locks when validation raises an HTTPException."""
#     try:
#         yield
#         db.commit()
#     except IntegrityError as error:
#         db.rollback()
#         if _is_duplicate_pair(error):
#             raise HTTPException(
#                 status.HTTP_409_CONFLICT,
#                 "A friendship or request already exists",
#             ) from error
#         raise
#     except Exception:
#         db.rollback()
#         raise


# def _locked_request(db: Session, request_id: int) -> Friendships:
#     statement = (
#         select(Friendships)
#         .where(Friendships.id == request_id)
#         .with_for_update()
#         .execution_options(populate_existing=True)
#     )
#     row = db.scalars(statement).one_or_none()
#     if row is None:
#         raise HTTPException(status.HTTP_404_NOT_FOUND, "Friend request not found")
#     return row


# def _locked_pair(db: Session, user_a_id: int, user_b_id: int) -> Friendships | None:
#     statement = (
#         select(Friendships)
#         .where(_pair_condition(user_a_id, user_b_id))
#         .with_for_update()
#         .execution_options(populate_existing=True)
#     )
#     return db.scalars(statement).one_or_none()


# def _require_pending(row: Friendships) -> None:
#     if row.status != "pending":
#         raise HTTPException(status.HTTP_409_CONFLICT, "Friend request is not pending")


# def _saved_response(db: Session, row: Friendships) -> None:
#     """Load defaults under the lock, retaining the response across commit.

#     Detaching avoids a second read after commit: another request could delete
#     the row immediately after our successful transaction releases its lock.
#     Flush has already persisted the changes inside the current transaction.
#     """
#     db.flush()
#     db.refresh(row)
#     db.expunge(row)


# def send_request(db: Session, requester_id: int, receiver_id: int) -> Friendships:
#     """Create a request, or reuse a declined pair with its new direction."""
#     with _mutation(db):
#         if requester_id == receiver_id:
#             raise HTTPException(
#                 status.HTTP_400_BAD_REQUEST,
#                 "You cannot send a friend request to yourself",
#             )
#         if db.get(User, receiver_id) is None:
#             raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")

#         row = _locked_pair(db, requester_id, receiver_id)
#         if row is None:
#             row = Friendships(
#                 requester_id=requester_id, receiver_id=receiver_id, status="pending"
#             )
#             db.add(row)
#         elif row.status == "pending":
#             raise HTTPException(
#                 status.HTTP_409_CONFLICT, "A friend request is already pending"
#             )
#         elif row.status == "accepted":
#             raise HTTPException(status.HTTP_409_CONFLICT, "You are already friends")
#         elif row.status == "declined":
#             row.requester_id = requester_id
#             row.receiver_id = receiver_id
#             row.status = "pending"
#         else:
#             raise HTTPException(status.HTTP_409_CONFLICT, "Unsupported friendship state")
#         _saved_response(db, row)

#     return row


# def _respond_to_request(
#     db: Session,
#     current_user_id: int,
#     request_id: int,
#     new_status: Literal["accepted", "declined"],
# ) -> Friendships:
#     with _mutation(db):
#         row = _locked_request(db, request_id)
#         if row.receiver_id != current_user_id:
#             raise HTTPException(
#                 status.HTTP_403_FORBIDDEN, "Only the receiver may respond to this request"
#             )
#         _require_pending(row)
#         row.status = new_status
#         _saved_response(db, row)

#     return row


# def accept_request(db: Session, current_user_id: int, request_id: int) -> Friendships:
#     """Only the receiver can accept a pending request."""
#     return _respond_to_request(db, current_user_id, request_id, "accepted")


# def decline_request(db: Session, current_user_id: int, request_id: int) -> Friendships:
#     """Only the receiver can decline a pending request."""
#     return _respond_to_request(db, current_user_id, request_id, "declined")


# def cancel_request(db: Session, current_user_id: int, request_id: int) -> None:
#     """Delete a pending request belonging to its sender."""
#     with _mutation(db):
#         row = _locked_request(db, request_id)
#         if row.requester_id != current_user_id:
#             raise HTTPException(
#                 status.HTTP_403_FORBIDDEN, "Only the requester may cancel this request"
#             )
#         _require_pending(row)
#         db.delete(row)


# def remove_friend(db: Session, current_user_id: int, other_user_id: int) -> None:
#     """Either member can delete an accepted friendship."""
#     with _mutation(db):
#         if current_user_id == other_user_id:
#             raise HTTPException(
#                 status.HTTP_400_BAD_REQUEST, "You cannot remove yourself as a friend"
#             )
#         row = _locked_pair(db, current_user_id, other_user_id)
#         if row is None:
#             raise HTTPException(status.HTTP_404_NOT_FOUND, "Friendship not found")
#         if row.status != "accepted":
#             raise HTTPException(status.HTTP_409_CONFLICT, "You are not friends")
#         db.delete(row)


# def list_incoming(db: Session, current_user_id: int) -> list[Friendships]:
#     """Return only the caller's pending incoming requests, newest first."""
#     statement = (
#         select(Friendships)
#         .where(
#             Friendships.receiver_id == current_user_id,
#             Friendships.status == "pending",
#         )
#         .order_by(Friendships.created_at.desc(), Friendships.id.desc())
#     )
#     return list(db.scalars(statement).all())


# def list_outgoing(db: Session, current_user_id: int) -> list[Friendships]:
#     """Return only the caller's pending outgoing requests, newest first."""
#     statement = (
#         select(Friendships)
#         .where(
#             Friendships.requester_id == current_user_id,
#             Friendships.status == "pending",
#         )
#         .order_by(Friendships.created_at.desc(), Friendships.id.desc())
#     )
#     return list(db.scalars(statement).all())


# def list_friends(db: Session, current_user_id: int) -> list[Friendships]:
#     """Return accepted friendship records in either direction."""
#     statement = (
#         select(Friendships)
#         .where(
#             Friendships.status == "accepted",
#             or_(
#                 Friendships.requester_id == current_user_id,
#                 Friendships.receiver_id == current_user_id,
#             ),
#         )
#         .order_by(Friendships.created_at.desc(), Friendships.id.desc())
#     )
#     return list(db.scalars(statement).all())


# def are_friends(db: Session, user_a_id: int, user_b_id: int) -> bool:
#     """Chat authorization helper: only an accepted pair counts as friends."""
#     if user_a_id == user_b_id:
#         return False
#     statement = select(Friendships.id).where(
#         _pair_condition(user_a_id, user_b_id), Friendships.status == "accepted"
#     )
#     return db.scalar(statement) is not None
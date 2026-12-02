from fastapi import APIRouter, Depends, Path, Response, status
from sqlalchemy.orm import Session

from app.databases import get_db
from app.modules.auth.session import get_current_user
from app.schemas import user as User
from app.modules.friends import service
from app.modules.friends.schemas import FriendRequestCreate, FriendshipRead, FriendshipListItem

router = APIRouter(prefix="/friends", tags=["Friends"])


@router.post("/requests", response_model=FriendshipRead, status_code=status.HTTP_201_CREATED)
def create_request(
    payload: FriendRequestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return service.send_request(db, current_user.id, payload.receiver_id)


@router.get("/requests/incoming", response_model=list[FriendshipListItem])
def incoming_requests(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return service.list_incoming(db, current_user.id)


@router.get("/requests/outgoing", response_model=list[FriendshipListItem])
def outgoing_requests(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return service.list_outgoing(db, current_user.id)


@router.post("/requests/{id}/accept", response_model=FriendshipRead)
def accept_request(
    id: int = Path(gt=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return service.accept_request(db, current_user.id, id)


@router.post("/requests/{id}/decline", response_model=FriendshipRead)
def decline_request(
    id: int = Path(gt=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return service.decline_request(db, current_user.id, id)


@router.delete("/requests/{id}", status_code=status.HTTP_204_NO_CONTENT)
def cancel_request(
    id: int = Path(gt=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service.cancel_request(db, current_user.id, id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("", response_model=list[FriendshipListItem])
def list_friends(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return service.list_friends(db, current_user.id)


@router.delete("/{other_user_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_friend(
    other_user_id: int = Path(gt=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service.remove_friend(db, current_user.id, other_user_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
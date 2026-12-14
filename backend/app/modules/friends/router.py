from fastapi import APIRouter, BackgroundTasks, Depends, Path, Request, Response, status
from rate_limit import limiter
from sqlalchemy.orm import Session
from modules.chat.service import create_notifications, notify_user, push_notifications
from modules.chat.socket_handlers import is_user_online
from socket_manager import sio
from databases import get_db
from modules.auth.session import get_current_user, require_not_failed
from modules.auth.models import user as User
from modules.friends import service
from modules.friends.schemas import FriendRequestCreate, FriendshipRead, FriendshipListItem
from validation import PositiveId

router = APIRouter(prefix="/friends", tags=["Friends"])


@router.post("/requests", response_model=FriendshipRead, status_code=status.HTTP_201_CREATED)
@limiter.limit("20/minute")
async def create_request(
    request: Request,
    payload: FriendRequestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_not_failed),
):
    friendship = service.send_request(db, current_user.id, payload.receiver_id)
    await notify_user(db, payload.receiver_id, f"{current_user.username} sent you a friend request")
    return friendship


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
@limiter.limit("30/minute")
async def accept_request(
    request: Request,
    id: PositiveId,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_not_failed),
):
    friendship = service.accept_request(db, current_user.id, id)
    await notify_user(db, friendship.requester_id, f"{current_user.username} accepted your friend request")
    await sio.emit(
        "presence:update",
        {"user_id": current_user.id, "online": is_user_online(current_user.id)},
        room=f"user_{friendship.requester_id}",
    )
    await sio.emit(
        "presence:update",
        {"user_id": friendship.requester_id, "online": is_user_online(friendship.requester_id)},
        room=f"user_{current_user.id}",
    )
    return friendship


@router.post("/requests/{id}/decline", response_model=FriendshipRead)
@limiter.limit("30/minute")
def decline_request(
    request: Request,
    background: BackgroundTasks,
    id: PositiveId,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_not_failed),
):
    friendship = service.decline_request(db, current_user.id, id)
    payloads = create_notifications(
        db, [friendship.requester_id], f"{current_user.username} declined your friend request"
    )
    background.add_task(push_notifications, payloads)
    return friendship


@router.delete("/requests/{id}", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("30/minute")
def cancel_request(
    request: Request,
    background: BackgroundTasks,
    id: PositiveId,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_not_failed),
):
    receiver_id = service.cancel_request(db, current_user.id, id)
    payloads = create_notifications(
        db, [receiver_id], f"{current_user.username} canceled their friend request"
    )
    background.add_task(push_notifications, payloads)
    return Response(status_code=status.HTTP_204_NO_CONTENT, background=background)


@router.get("", response_model=list[FriendshipListItem])
def list_friends(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return service.list_friends(db, current_user.id)


@router.delete("/{other_user_id}", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("30/minute")
async def remove_friend(
    request: Request,
    background: BackgroundTasks,
    other_user_id: PositiveId,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_not_failed),
):
    service.remove_friend(db, current_user.id, other_user_id)
    payloads = create_notifications(
        db, [other_user_id], f"{current_user.username} removed you from their friends"
    )
    background.add_task(push_notifications, payloads)
    await sio.emit(
        "presence:update",
        {"user_id": current_user.id, "online": False},
        room=f"user_{other_user_id}",
    )
    await sio.emit(
        "presence:update",
        {"user_id": other_user_id, "online": False},
        room=f"user_{current_user.id}",
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT, background=background)

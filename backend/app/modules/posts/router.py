from fastapi import APIRouter, Depends, HTTPException, Query, Request
from rate_limit import limiter
from modules.posts.schemas import post_response, post_content , like_response, comment_create, comment_update, comment_res
from modules.auth.session import get_current_user, get_optional_user, require_not_failed
from databases import get_db
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import select, func
from sqlalchemy.exc import IntegrityError
from modules.posts.model import Post, PostLike, Comment, CommentLike
from modules.auth.models import user
from datetime import datetime, timezone
from modules.chat.service import notify_user
from modules.friends.service import list_friends
from modules.interview.verification import has_passed_interview

router = APIRouter(prefix="/posts", tags=["posts"])

def serialize_post(db: Session, post: Post) -> post_response:
    response = post_response.model_validate(post)
    response.author.verified = has_passed_interview(db, post.author_id)
    return response

def serialize_comment(db: Session, comment: Comment) -> comment_res:
    response = comment_res.model_validate(comment)
    response.author.verified = has_passed_interview(db, comment.author_id)
    return response
    

@router.post("", response_model=post_response, status_code=201)
@limiter.limit("10/minute")
async def create_post(request: Request, payload: post_content, current_user: user = Depends(require_not_failed), db: Session = Depends(get_db)):
    # pass
    post = Post(content=payload.content.strip(), author_id=current_user.id)
    db.add(post)
    db.commit()
    db.refresh(post, attribute_names=["author"])
    for friend in list_friends(db, current_user.id):
        await notify_user(db, friend.other_user.id, f"{current_user.username} created a new post")
    return serialize_post(db, post)

@router.get("", response_model=list[post_response])
def list_posts(db: Session = Depends(get_db), limit: int = Query(50, ge=1, le=100), offset: int = Query(0, ge=0)):
    posts = db.execute(select(Post).options(joinedload(Post.author)).order_by(Post.created_at.desc()).offset(offset).limit(limit)).scalars().all()
    return [serialize_post(db, p) for p in posts]
    # pass
    # return(db.execute(select(Post).options(joinedload(Post.author), selectinload(Post.likes), selectinload(Post.comment))).order_by(Post.created_at.desc()).offset(offset).limit(limit)).scalars().all())

@router.get("/{post_id}", response_model=post_response)
def get_post(post_id: int, db: Session = Depends(get_db)):
    post = db.execute(select(Post).where(Post.id == post_id).options(joinedload(Post.author))).scalar_one_or_none()
    if post is None:
        raise HTTPException(status_code=404, detail="Post not found")
    response = post_response.model_validate(post)
    response.author.verified = has_passed_interview(db, post.author_id)
    return serialize_post(db, post)

@router.get("/user/{username}", response_model=list[post_response])
def list_own_posts(username: str, db: Session = Depends(get_db) ,limit: int = Query(50, ge=1, le=100),  offset: int = Query(0, ge=0)):
    author = db.execute(select(user).where(user.username == username)).scalar_one_or_none()
    if author is None:
        raise HTTPException(status_code=404, detail="User no found")
    posts = db.execute(select(Post).where(Post.author_id == author.id).options(joinedload(Post.author)).order_by(Post.created_at.desc()).offset(offset).limit(limit)).scalars().all()
    return [serialize_post(db, p) for p in posts]
    # return(db.execute(select(Post).where(Post.author_id == author.id).options(joinedload(Post.author), selectinload(Post.likes), selectinload(Post.comment))).order_by(Post.created_at.desc()).offset(offset).limit(limit)).scalars().all())

@router.delete("/{post_id}", status_code=204)
@limiter.limit("20/minute")
async def delete_posts(request: Request, post_id: int, current_user: user = Depends(require_not_failed), db: Session = Depends(get_db)):
    # pass
    post = db.get(Post, post_id)
    if post is None:
        raise HTTPException(status_code=404, detail="Post no found")
    if post.author_id != current_user.id:
        raise HTTPException(status_code=403, detail="Error")
    db.delete(post)
    db.commit()
    for friend in list_friends(db, current_user.id):
        await notify_user(db, friend.other_user.id, f"{current_user.username} deleted a post")

@router.patch("/{post_id}", response_model=post_response)
@limiter.limit("20/minute")
async def edit_post(request: Request, payload: post_content, post_id: int, current_user: user = Depends(require_not_failed), db: Session = Depends(get_db)):
    post = db.get(Post, post_id)
    if post is None:
        raise HTTPException(status_code=404, detail="Post not found")

    if post.author_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can't edit this post (isn't yours)")

    new_content = payload.content.strip()
    if new_content == post.content:
        db.refresh(post, attribute_names=["author", "edited_at"])
        return serialize_post(db, post)

    post.content = new_content
    post.edited_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(post, attribute_names=["author", "edited_at"])
    for friend in list_friends(db, current_user.id):
        await notify_user(db, friend.other_user.id, f"{current_user.username} updated a post")
    return serialize_post(db, post)


@router.get("/{post_id}/like", response_model=like_response)
def like_status(post_id: int, current_user: user = Depends(get_current_user), db: Session = Depends(get_db)):
    if db.get(Post, post_id) is None:
        raise HTTPException(status_code=404, detail="Post no found")
    like = db.execute(select(PostLike).where(PostLike.post_id == post_id, PostLike.user_id == current_user.id)).scalar_one_or_none()
    count = db.scalar(select(func.count(PostLike.id)).where(PostLike.post_id == post_id)) or 0
    return {"liked": like is not None, "like_count": count}

@router.post("/{post_id}/like", response_model=like_response)
@limiter.limit("60/minute")
async def toggle_like(request: Request, post_id: int, current_user: user = Depends(require_not_failed), db: Session = Depends(get_db)):
    post = db.get(Post, post_id)
    if post is None:
        raise HTTPException(status_code=404, detail="Post no found")
    like = db.execute(select(PostLike).where(PostLike.post_id == post_id, PostLike.user_id == current_user.id)).scalar_one_or_none()
    if like is None:
        db.add(PostLike(post_id=post_id, user_id=current_user.id))
        liked = True
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            liked = False

    else:
        db.delete(like)
        db.commit()
        liked = False
    if liked and post.author_id != current_user.id:
        await notify_user(db, post.author_id, f"{current_user.username} liked your post")
    count = db.scalar(select(func.count(PostLike.id)).where(PostLike.post_id == post_id)) or 0
    return {"liked": liked, "like_count": count}



@router.get("/{post_id}/comments", response_model=list[comment_res])
def list_comm(post_id: int, current_user: user | None = Depends(get_optional_user), db: Session = Depends(get_db), limit: int = Query(100, ge=1, le=200), offset: int = Query(0, ge=0)):
    if db.get(Post, post_id) is None:
        raise HTTPException(status_code=404, detail="Post no found")
    comments = db.execute(
        select(Comment)
        .where(Comment.post_id == post_id)
        .options(joinedload(Comment.author))
        .order_by(Comment.created_at.asc())
        .offset(offset)
        .limit(limit)
    ).scalars().all()
    liked_ids: set[int] = set()
    if current_user is not None and comments:
        liked_ids = set(db.scalars(
            select(CommentLike.comment_id).where(
                CommentLike.user_id == current_user.id,
                CommentLike.comment_id.in_([c.id for c in comments]),
            )
        ).all())
    for c in comments:
        c.liked_by_me = c.id in liked_ids  # plain attribute read by comment_res
    return [serialize_comment(db, c) for c in comments]


@router.post("/{post_id}/comments", response_model=comment_res, status_code=201)
@limiter.limit("30/minute")
async def creat_comm(request: Request, payload: comment_create, post_id: int, current_user: user = Depends(require_not_failed), db: Session = Depends(get_db)):
    post = db.get(Post, post_id)
    if post is None:
        raise HTTPException(status_code=404, detail="Post no found")
    parent = None
    if payload.parent_id is not None:
        parent = db.get(Comment, payload.parent_id)
        if parent is None or parent.post_id != post_id:
            raise HTTPException(status_code=404, detail="Parent comment not found")
    comment = Comment(
        post_id=post_id,
        author_id=current_user.id,
        parent_id=payload.parent_id,
        content=payload.content,
    )
    db.add(comment)
    db.commit()
    db.refresh(comment, attribute_names=["author"])
    if parent is not None:
        if parent.author_id != current_user.id:
            await notify_user(db, parent.author_id, f"{current_user.username} replied to your comment")
    elif post.author_id != current_user.id:
        await notify_user(db, post.author_id, f"{current_user.username} commented on your post")
    return serialize_comment(db, comment)


@router.patch("/{post_id}/comments/{comment_id}", response_model=comment_res)
@limiter.limit("30/minute")
def edit_comm(request: Request, post_id: int, comment_id: int, payload: comment_update, current_user: user = Depends(require_not_failed), db: Session = Depends(get_db)):
    comment = db.get(Comment, comment_id)
    if comment is None or comment.post_id != post_id:
        raise HTTPException(status_code=404, detail="Comment no found")
    if comment.author_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can't edit this comment")
    comment.content = payload.content
    comment.edited_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(comment, attribute_names=["author", "edited_at", "like_count"])
    comment.liked_by_me = db.execute(
        select(CommentLike.id).where(CommentLike.comment_id == comment.id, CommentLike.user_id == current_user.id)
    ).first() is not None
    return serialize_comment(db, comment)


@router.delete("/{post_id}/comments/{comment_id}", status_code=204)
@limiter.limit("30/minute")
def del_comm(request: Request, post_id: int, comment_id: int, current_user: user = Depends(require_not_failed), db: Session = Depends(get_db)):
    comment = db.get(Comment, comment_id)
    if comment is None or comment.post_id != post_id:
        raise HTTPException(status_code=404, detail="Comment no found")
    if comment.author_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can't delete this comment")
    db.delete(comment)
    db.commit()


@router.post("/{post_id}/comments/{comment_id}/like", response_model=like_response)
@limiter.limit("60/minute")
async def toggle_comment_like(request: Request, post_id: int, comment_id: int, current_user: user = Depends(require_not_failed), db: Session = Depends(get_db)):
    comment = db.get(Comment, comment_id)
    if comment is None or comment.post_id != post_id:
        raise HTTPException(status_code=404, detail="Comment no found")
    like = db.execute(select(CommentLike).where(CommentLike.comment_id == comment_id, CommentLike.user_id == current_user.id)).scalar_one_or_none()
    if like is None:
        db.add(CommentLike(comment_id=comment_id, user_id=current_user.id))
        liked = True
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            liked = False

    else:
        db.delete(like)
        db.commit()
        liked = False
    count = db.scalar(select(func.count(CommentLike.id)).where(CommentLike.comment_id == comment_id)) or 0

    if liked and comment.author_id != current_user.id:
        await notify_user(db, comment.author_id, f"{current_user.username} liked your comment")
    return {"liked": liked, "like_count": count}

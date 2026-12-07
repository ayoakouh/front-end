from sqlalchemy.orm import mapped_column, Mapped, relationship, column_property
from databases import Base
from datetime import datetime, timezone
from sqlalchemy import Index, String, DateTime, ForeignKey, UniqueConstraint, func, select, text


class Post(Base):
    __tablename__ = "POSTS"
    __table_args__ = (
        Index(
            "ix_posts_content_fts",
            text("to_tsvector('simple'::regconfig, content::text)"),
            postgresql_using="gin",
        ),
        Index(
            "ix_posts_content_trgm",
            "content",
            postgresql_using="gin",
            postgresql_ops={"content": "gin_trgm_ops"},
        ),
    )
    id: Mapped[int] = mapped_column(primary_key=True)
    content: Mapped[str] = mapped_column(String(5000), nullable=False)
    author_id: Mapped[int] = mapped_column(ForeignKey("USERS.id", ondelete="CASCADE"), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False, index=True)
    edited_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), onupdate=lambda: datetime.now(timezone.utc), nullable=True)
    likes: Mapped[list["PostLike"]] = relationship(back_populates="post", cascade="all, delete-orphan")
    comments: Mapped[list["Comment"]] = relationship(back_populates="post", cascade="all, delete-orphan")
    author: Mapped["user"] = relationship(back_populates="posts")


class PostLike(Base):
    __tablename__ = "POST_LIKES"
    __table_args__ = (UniqueConstraint("post_id", "user_id", name="uq_post_likes_post_user"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    post_id: Mapped[int] = mapped_column(ForeignKey("POSTS.id", ondelete="CASCADE"), index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("USERS.id", ondelete="CASCADE"), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False, index=True)
    post: Mapped["Post"] = relationship(back_populates="likes")


class Comment(Base):
    __tablename__ = "COMMENTS"

    id: Mapped[int] = mapped_column(primary_key=True)
    post_id: Mapped[int] = mapped_column(ForeignKey("POSTS.id", ondelete="CASCADE"), index=True)
    author_id: Mapped[int] = mapped_column(ForeignKey("USERS.id", ondelete="CASCADE"), index=True)
    parent_id: Mapped[int | None] = mapped_column(ForeignKey("COMMENTS.id", ondelete="CASCADE"), nullable=True, index=True)
    content: Mapped[str] = mapped_column(String(2000), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False, index=True)
    edited_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    post: Mapped["Post"] = relationship(back_populates="comments")
    author: Mapped["user"] = relationship()


class CommentLike(Base):
    __tablename__ = "COMMENT_LIKES"
    __table_args__ = (UniqueConstraint("comment_id", "user_id", name="uq_comment_likes_comment_user"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    comment_id: Mapped[int] = mapped_column(ForeignKey("COMMENTS.id", ondelete="CASCADE"), index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("USERS.id", ondelete="CASCADE"), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)


Post.like_count = column_property(select(func.count(PostLike.id)).where(PostLike.post_id == Post.id).correlate_except(PostLike).scalar_subquery())
Post.comment_count = column_property(select(func.count(Comment.id)).where(Comment.post_id == Post.id).correlate_except(Comment).scalar_subquery())
Comment.like_count = column_property(select(func.count(CommentLike.id)).where(CommentLike.comment_id == Comment.id).correlate_except(CommentLike).scalar_subquery())

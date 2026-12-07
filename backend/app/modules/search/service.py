import math
import re
from datetime import datetime, timedelta, timezone
from typing import Literal

from sqlalchemy import case, func, or_, select
from sqlalchemy.orm import Session, joinedload

from modules.auth.models import user as User
from modules.posts.model import Post

SearchType = Literal["all", "posts", "users"]
SearchSort = Literal["relevance", "recent", "popular"]
DateRange = Literal["all", "24h", "7d", "30d"]

DATE_RANGE_DELTAS: dict[str, timedelta] = {
    "24h": timedelta(hours=24),
    "7d": timedelta(days=7),
    "30d": timedelta(days=30),
}


def normalize_query(raw: str) -> str:
    cleaned = re.sub(r"[\x00-\x1f\x7f]", " ", raw)
    return re.sub(r"\s+", " ", cleaned).strip()


def escape_like(value: str) -> str:
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def build_snippet(content: str, query: str, max_len: int = 180) -> str:
    clean = re.sub(r"\s+", " ", content).strip()
    if len(clean) <= max_len:
        return clean

    lower_clean = clean.lower()
    terms = [t for t in query.lower().split() if t]
    match_idx = -1
    for term in terms:
        idx = lower_clean.find(term)
        if idx != -1 and (match_idx == -1 or idx < match_idx):
            match_idx = idx

    if match_idx <= 40:
        return clean[:max_len].rstrip() + "..."

    start = max(0, match_idx - 50)
    end = min(len(clean), start + max_len)
    prefix = "..." if start > 0 else ""
    suffix = "..." if end < len(clean) else ""
    return f"{prefix}{clean[start:end].strip()}{suffix}"


def _serialize_post(post: Post, query: str) -> dict:
    return {
        "id": post.id,
        "content": post.content,
        "snippet": build_snippet(post.content, query),
        "created_at": post.created_at,
        "edited_at": post.edited_at,
        "author": post.author,
        "like_count": post.like_count or 0,
        "comment_count": post.comment_count or 0,
    }


class SearchService:
    @staticmethod
    def _post_conditions(
        query: str,
        expertise: str | None = None,
        date_range: DateRange = "all",
        has_comments: bool = False,
    ):
        escaped = escape_like(query)
        ts_vector = func.to_tsvector("simple", Post.content)
        ts_query = func.websearch_to_tsquery("simple", query)
        fts_match = ts_vector.op("@@")(ts_query)
        ilike_match = Post.content.ilike(f"%{escaped}%", escape="\\")

        conditions = [or_(fts_match, ilike_match)]

        if expertise:
            conditions.append(User.expertise == expertise)

        delta = DATE_RANGE_DELTAS.get(date_range)
        if delta is not None:
            cutoff = datetime.now(timezone.utc) - delta
            conditions.append(Post.created_at >= cutoff)

        if has_comments:
            conditions.append(Post.comment_count > 0)

        rank = func.ts_rank(ts_vector, ts_query)
        return conditions, rank

    @staticmethod
    def _user_conditions(query: str, expertise: str | None = None):
        escaped = escape_like(query)
        sim = func.similarity(User.username, query)
        conditions = [
            or_(
                User.username.ilike(f"%{escaped}%", escape="\\"),
                User.expertise.ilike(f"%{escaped}%", escape="\\"),
                sim > 0.25,
            )
        ]
        if expertise:
            conditions.append(User.expertise == expertise)

        prefix_rank = case(
            (User.username.ilike(f"{escaped}%", escape="\\"), 1),
            else_=0,
        )
        return conditions, prefix_rank, sim

    @staticmethod
    def suggest(
        db: Session,
        raw_query: str,
        limit_users: int = 5,
        limit_posts: int = 5,
    ) -> dict:
        query = normalize_query(raw_query)
        if not query:
            return {"query": "", "users": [], "posts": []}

        user_conditions, prefix_rank, sim = SearchService._user_conditions(query)
        users = (
            db.scalars(
                select(User)
                .where(*user_conditions)
                .order_by(prefix_rank.desc(), sim.desc(), User.id.desc())
                .limit(limit_users)
            ).all()
        )

        post_conditions, rank = SearchService._post_conditions(query)
        posts = (
            db.execute(
                select(Post)
                .join(Post.author)
                .options(joinedload(Post.author))
                .where(*post_conditions)
                .order_by(rank.desc(), Post.created_at.desc(), Post.id.desc())
                .limit(limit_posts)
            )
            .scalars()
            .all()
        )

        return {
            "query": query,
            "users": users,
            "posts": [_serialize_post(post, query) for post in posts],
        }

    @staticmethod
    def search(
        db: Session,
        raw_query: str,
        search_type: SearchType = "all",
        sort: SearchSort = "relevance",
        date_range: DateRange = "all",
        expertise: str | None = None,
        has_comments: bool = False,
        page: int = 1,
        limit: int = 10,
    ) -> dict:
        query = normalize_query(raw_query)
        if not query:
            return {
                "query": "",
                "type": search_type,
                "posts": [],
                "users": [],
                "total_posts": 0,
                "total_users": 0,
                "page": 1,
                "limit": limit,
                "total_pages": 1,
            }

        post_conditions, post_rank = SearchService._post_conditions(
            query,
            expertise=expertise,
            date_range=date_range,
            has_comments=has_comments,
        )
        user_conditions, prefix_rank, user_sim = SearchService._user_conditions(
            query,
            expertise=expertise,
        )

        total_posts = (
            db.scalar(
                select(func.count(Post.id)).join(Post.author).where(*post_conditions)
            )
            or 0
        )
        total_users = (
            db.scalar(select(func.count(User.id)).where(*user_conditions)) or 0
        )

        if search_type == "users":
            active_total = total_users
        else:
            # In "all" mode, top users are shown on page 1 while posts are paginated.
            active_total = total_posts

        total_pages = max(1, math.ceil(active_total / limit))
        safe_page = max(1, min(page, total_pages))
        offset = (safe_page - 1) * limit

        posts: list[dict] = []
        if search_type in ("all", "posts") and total_posts > 0:
            if sort == "recent":
                order_clause = (Post.created_at.desc(), Post.id.desc())
            elif sort == "popular":
                order_clause = (
                    Post.like_count.desc(),
                    Post.comment_count.desc(),
                    Post.created_at.desc(),
                    Post.id.desc(),
                )
            else:
                order_clause = (post_rank.desc(), Post.created_at.desc(), Post.id.desc())

            post_rows = (
                db.execute(
                    select(Post)
                    .join(Post.author)
                    .options(joinedload(Post.author))
                    .where(*post_conditions)
                    .order_by(*order_clause)
                    .offset(offset)
                    .limit(limit)
                )
                .scalars()
                .all()
            )
            posts = [_serialize_post(post, query) for post in post_rows]

        users: list[User] = []
        if search_type == "users" and total_users > 0:
            users = (
                db.scalars(
                    select(User)
                    .where(*user_conditions)
                    .order_by(prefix_rank.desc(), user_sim.desc(), User.id.desc())
                    .offset(offset)
                    .limit(limit)
                ).all()
            )
        elif search_type == "all" and safe_page == 1 and total_users > 0:
            users = (
                db.scalars(
                    select(User)
                    .where(*user_conditions)
                    .order_by(prefix_rank.desc(), user_sim.desc(), User.id.desc())
                    .limit(4)
                ).all()
            )

        return {
            "query": query,
            "type": search_type,
            "posts": posts,
            "users": users,
            "total_posts": total_posts,
            "total_users": total_users,
            "page": safe_page,
            "limit": limit,
            "total_pages": total_pages,
        }

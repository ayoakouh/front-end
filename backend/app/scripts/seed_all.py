#!/usr/bin/env python3
"""Seed the entire Verity database with realistic, interconnected sample data.

Populates:
  - USERS (diverse profiles across engineering, product, datascience, business)
  - POSTS, COMMENTS, POST_LIKES
  - conversations, conversation_participants, messages
  - notifications (mix of read and unread)

Idempotent and safe to run multiple times without duplicating records.

Usage:
  SEED_PASSWORD='your-dev-password' python backend/app/scripts/seed_all.py

Required env vars:
  SEED_PASSWORD    Password for seeded dev accounts (must be at least 8 characters; no default)

Optional env vars:
  NOTIFS_PER_USER  Notifications to seed per user (default: 35)
"""

from __future__ import annotations

import os
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

# Allow running from repository root or /app/app without installing as a package.
APP_DIR = Path(__file__).resolve().parents[1]
if str(APP_DIR) not in sys.path:
    sys.path.insert(0, str(APP_DIR))

from sqlalchemy import func, or_, select  # noqa: E402

from databases import session as SessionDB  # noqa: E402
from modules.auth.functions import hash_pass  # noqa: E402
from modules.auth.models import user as User  # noqa: E402
from modules.chat.models import (  # noqa: E402
    Conversation,
    ConversationParticipant,
    Message,
    MessageRead,
    Notification,
)
from modules.posts.model import Comment, Post, PostLike  # noqa: E402
from modules.interview.models import InterviewSession  # noqa: E402
from modules.interview.verification import is_user_verified  # noqa: E402


NOW_UTC = datetime.now(timezone.utc)
NOW_NAIVE = NOW_UTC.replace(tzinfo=None)


def ago_utc(*, days: int = 0, hours: int = 0, minutes: int = 0) -> datetime:
    return NOW_UTC - timedelta(days=days, hours=hours, minutes=minutes)


def ago_naive(*, days: int = 0, hours: int = 0, minutes: int = 0) -> datetime:
    return NOW_NAIVE - timedelta(days=days, hours=hours, minutes=minutes)


def parse_int(value: str | None, default: int) -> int:
    try:
        return int(value) if value is not None else default
    except ValueError:
        return default


def seed_users(db, default_password: str) -> dict[str, User]:
    specs = [
        ("alice", "alice@test.com", "engineering", 18),
        ("bob", "bob@test.com", "product", 16),
        ("claire", "claire@verity.dev", "datascience", 15),
        ("david", "david@verity.dev", "engineering", 14),
        ("elena", "elena@verity.dev", "business", 12),
        ("farid", "farid@verity.dev", "engineering", 10),
        ("grace", "grace@verity.dev", "product", 8),
        ("hassan", "hassan@verity.dev", "datascience", 6),
    ]

    users_by_name: dict[str, User] = {}
    newly_created: set[str] = set()
    created = 0

    for username, email, expertise, days_old in specs:
        existing = db.scalars(
            select(User).where(or_(User.email == email, User.username == username))
        ).first()
        if existing is not None:
            if existing.username != username or existing.email.lower() != email.lower():
                print(
                    f"[users] skipping '{username}': username or email already belongs to another account"
                )
                continue
            if not existing.expertise:
                existing.expertise = expertise
            users_by_name[username] = existing
            continue

        new_user = User(
            username=username,
            email=email,
            password=hash_pass(default_password),
            expertise=expertise,
            created_at=ago_utc(days=days_old),
        )
        db.add(new_user)
        db.flush()
        users_by_name[username] = new_user
        newly_created.add(username)
        created += 1

    for username, email, expertise, _ in specs:
        person = users_by_name.get(username)
        if person is None:
            continue
        # Do not override accounts explicitly placed into failed/pending state for testing
        if username not in newly_created and person.interview_status in ("failed", "pending"):
            continue

        passed_session_id = db.scalar(
            select(InterviewSession.id)
            .where(
                InterviewSession.user_id == person.id,
                InterviewSession.status == "passed",
            )
            .limit(1)
        )

        if passed_session_id is None:
            db.add(
                InterviewSession(
                    user_id=person.id,
                    field=expertise,
                    status="passed",
                    started_at=NOW_UTC,
                    finished_at=NOW_UTC,
                )
            )

        person.interview_status = "passed"
    db.commit()
    print(f"[users] total={len(users_by_name)} created={created}")
    return users_by_name


def seed_posts(db, users: dict[str, User]) -> None:
    post_specs = [
        {
            "author": "alice",
            "hours_ago": 96,
            "content": (
                "Just wrapped up a System Design mock interview on Verity. "
                "Breaking down read/write ratios and cache invalidation upfront made the whole 45 minutes flow so much better."
            ),
            "likes": ["bob", "claire", "david", "farid"],
            "comments": [
                ("bob", 94, "Totally agree—capacity estimation in the first 5 minutes always sets the tone."),
                ("david", 90, "Did you go with write-through or write-aside caching for that scenario?"),
                ("alice", 88, "Write-aside with short TTLs + event-driven invalidation on updates."),
            ],
        },
        {
            "author": "claire",
            "hours_ago": 72,
            "content": (
                "Tip for anyone prepping Data Science interviews: be ready to explain why you chose precision vs recall "
                "in business terms, not just formulas. Product sense matters just as much as modeling."
            ),
            "likes": ["alice", "hassan", "elena", "grace"],
            "comments": [
                ("hassan", 70, "100%. Framing false positives vs false negatives in revenue or user trust terms is huge."),
                ("grace", 65, "This is what we look for when partnering with DS on product launches too."),
            ],
        },
        {
            "author": "bob",
            "hours_ago": 54,
            "content": (
                "For PM case interviews, I stopped using rigid 5-step frameworks and started anchoring on one core user pain point. "
                "My answers immediately sounded less rehearsed."
            ),
            "likes": ["alice", "grace", "elena"],
            "comments": [
                ("grace", 50, "Same! Frameworks are training wheels—great for structure, bad if they sound robotic."),
            ],
        },
        {
            "author": "david",
            "hours_ago": 36,
            "content": (
                "Debugging tip of the day: before optimizing a slow SQL query, run EXPLAIN ANALYZE. "
                "Nine times out of ten it's a missing composite index or an accidental sequential scan."
            ),
            "likes": ["alice", "farid", "claire", "hassan"],
            "comments": [
                ("farid", 33, "Found an N+1 query hiding behind an ORM relationship just yesterday using this."),
                ("alice", 30, "Adding pg_stat_statements in staging also catches these early."),
            ],
        },
        {
            "author": "elena",
            "hours_ago": 20,
            "content": (
                "Reviewing behavioral stories this week using the STAR method, but keeping 'Situation' to 2 sentences max. "
                "Spending 70% of the time on Actions and measurable Results makes a massive difference."
            ),
            "likes": ["bob", "alice", "grace"],
            "comments": [
                ("bob", 18, "Keeping Situation concise is the hardest part, especially on complex cross-team projects."),
            ],
        },
        {
            "author": "farid",
            "hours_ago": 8,
            "content": (
                "Anyone up for a quick peer mock interview on backend concurrency & async patterns later this week? "
                "Happy to return the favor for Python or Go!"
            ),
            "likes": ["alice", "david"],
            "comments": [
                ("david", 6, "Count me in—let's sync in chat for Thursday afternoon."),
            ],
        },
    ]

    extra_posts = [
        ("alice", 310, "How do you structure rate limiting in a multi-region API? Leaning toward local token buckets backed by Redis.", ["bob", "david"], [("david", 305, "Local in-memory burst + async Redis sync works well if slight drift is acceptable.")]),
        ("bob", 295, "Ran a product teardown on onboarding flows today—cutting 3 optional fields boosted activation by 14%.", ["alice", "elena", "grace"], [("grace", 290, "Progressive profiling after the first 'aha' moment almost always wins.")]),
        ("claire", 280, "Feature importance plots can mislead when features are collinear. Permutation importance + SHAP gave us much cleaner insights.", ["hassan", "alice"], [("hassan", 275, "SHAP interaction values also saved us during a recent churn model review.")]),
        ("david", 268, "Switched our background workers from polling to LISTEN/NOTIFY in Postgres for low-volume jobs. Zero extra infra.", ["alice", "farid"], []),
        ("elena", 256, "When prepping executive summaries, lead with the decision needed, not the backstory.", ["bob", "grace"], [("bob", 250, "BLUF (Bottom Line Up Front) is undefeated.")]),
        ("farid", 244, "Benchmarking Pydantic v2 vs dataclasses for hot-path serialization—the Rust core makes a huge difference.", ["alice", "david"], []),
        ("grace", 232, "Good discovery interviews feel like a conversation, not a checklist. Ask 'walk me through the last time...' instead of hypotheticals.", ["bob", "elena"], []),
        ("hassan", 220, "Reminder: always check for temporal leakage when splitting time-series data for validation.", ["claire", "david"], [("claire", 215, "TimeSeriesSplit + embargo windows are a must.")]),
        ("alice", 208, "Practicing whiteboard architecture without an IDE forces you to think clearly about interfaces and failure modes.", ["bob", "claire", "farid"], []),
        ("bob", 196, "What's your favorite way to say 'no' to a stakeholder feature request without losing alignment?", ["elena", "grace"], [("elena", 190, "Show the opportunity cost against the agreed quarterly goal.")]),
        ("claire", 184, "Clean SQL beats clever Python every time when aggregating millions of rows before model training.", ["david", "hassan"], []),
        ("david", 172, "Zero-downtime migrations tip: add the column nullable first, backfill in batches, then add the NOT NULL constraint.", ["alice", "farid"], [("alice", 168, "Expand-and-contract pattern saves so many production incidents.")]),
        ("elena", 160, "Mocked a tough stakeholder negotiation scenario today—mirroring and labeling emotions really de-escalates tension.", ["bob", "grace"], []),
        ("farid", 148, "Circuit breakers + exponential backoff with jitter should be the default for every outbound HTTP client.", ["alice", "david"], []),
        ("grace", 136, "User-facing latency under 100ms feels instant; anything over 1s breaks flow. Performance is a product feature.", ["alice", "bob"], []),
        ("hassan", 124, "A/B test sanity check: always verify sample ratio mismatch (SRM) before looking at conversion lifts.", ["claire", "bob"], [("claire", 120, "An SRM check catches instrumentation bugs before anyone celebrates false wins.")]),
        ("alice", 112, "Documenting 'why' in ADRs (Architecture Decision Records) has saved our team hours of rehashing old debates.", ["david", "bob"], []),
        ("bob", 104, "Writing a one-pager before opening Figma forces clarity on the problem statement.", ["grace", "elena"], []),
        ("claire", 88, "Calibration matters! A model with 0.90 AUC can still output terrible probabilities if it's uncalibrated.", ["hassan"], []),
        ("david", 80, "Keep Docker images slim: multi-stage builds + non-root users should be table stakes.", ["farid", "alice"], []),
        ("elena", 68, "Quantifying impact in interviews: even internal tools have metrics—hours saved, tickets deflected, or error rate drops.", ["alice", "bob"], []),
        ("farid", 60, "AsyncIO gotcha: one blocking `requests.get()` inside an `async def` stalls the whole event loop.", ["alice", "david"], [("alice", 58, "Use `httpx.AsyncClient` or offload to a threadpool.")]),
        ("grace", 48, "Shipping a smaller v1 this week beats polishing a v2 that lands next quarter.", ["bob", "elena", "alice"], []),
        ("hassan", 42, "Synthetic data is great for unit tests, terrible as your sole signal for model generalization.", ["claire"], []),
        ("alice", 32, "Code review etiquette: distinguish between 'blocking bug' and 'nit / personal preference' so PRs move fast.", ["david", "farid", "bob"], []),
        ("bob", 28, "Retention curves flatten when users experience core value within their first session.", ["grace", "elena"], []),
        ("claire", 24, "Just finished reviewing 3 ML system design prompts—feature stores and online/offline skew came up in all three.", ["hassan", "alice"], []),
        ("david", 16, "Connection pooling with PgBouncer or SQLAlchemy's QueuePool—know your limits before scaling workers.", ["farid"], []),
        ("elena", 12, "Peer feedback tip: be specific about what worked and give one concrete suggestion for what to try next.", ["bob", "alice"], []),
        ("grace", 4, "Happy to review PM portfolios or case decks this weekend—drop me a message if you want a second pair of eyes!", ["bob", "elena", "alice"], []),
    ]

    for author, hours_ago, content, likes, comments in extra_posts:
        post_specs.append(
            {
                "author": author,
                "hours_ago": hours_ago,
                "content": content,
                "likes": likes,
                "comments": comments,
            }
        )

    verified_user_ids = {
        u.id for u in users.values() if is_user_verified(u)
    }

    # Clean up any seeded posts previously attached to unverified accounts.
    seeded_contents = [spec["content"] for spec in post_specs]
    stale_unverified_posts = db.scalars(
        select(Post).where(Post.content.in_(seeded_contents))
    ).all()
    removed_unverified = 0
    for existing_post in stale_unverified_posts:
        if not is_user_verified(existing_post.author):
            db.delete(existing_post)
            removed_unverified += 1
    if removed_unverified:
        db.flush()

    posts_created = 0
    comments_created = 0
    likes_created = 0

    for spec in post_specs:
        author = users.get(spec["author"])
        if author is None or author.id not in verified_user_ids:
            continue
        post = db.scalars(
            select(Post).where(Post.author_id == author.id, Post.content == spec["content"])
        ).first()
        if post is None:
            post = Post(
                author_id=author.id,
                content=spec["content"],
                created_at=ago_utc(hours=spec["hours_ago"]),
            )
            db.add(post)
            db.flush()
            posts_created += 1

        for liker_name in spec["likes"]:
            liker = users.get(liker_name)
            if liker is None or liker.id not in verified_user_ids:
                continue
            existing_like = db.scalars(
                select(PostLike).where(
                    PostLike.post_id == post.id,
                    PostLike.user_id == liker.id,
                )
            ).first()
            if existing_like is None:
                db.add(
                    PostLike(
                        post_id=post.id,
                        user_id=liker.id,
                        created_at=ago_utc(hours=max(1, spec["hours_ago"] - 1)),
                    )
                )
                likes_created += 1

        for commenter_name, hours_ago, comment_text in spec["comments"]:
            commenter = users.get(commenter_name)
            if commenter is None or commenter.id not in verified_user_ids:
                continue
            existing_comment = db.scalars(
                select(Comment).where(
                    Comment.post_id == post.id,
                    Comment.author_id == commenter.id,
                    Comment.content == comment_text,
                )
            ).first()
            if existing_comment is None:
                db.add(
                    Comment(
                        post_id=post.id,
                        author_id=commenter.id,
                        content=comment_text,
                        created_at=ago_utc(hours=hours_ago),
                    )
                )
                comments_created += 1

    db.commit()
    print(
        f"[posts] posts={posts_created} comments={comments_created} "
        f"likes={likes_created} removed_unverified={removed_unverified}"
    )


def _get_or_create_conversation(db, user_a_id: int, user_b_id: int) -> Conversation:
    existing_id = db.scalar(
        select(ConversationParticipant.conversation_id)
        .where(ConversationParticipant.user_id.in_([user_a_id, user_b_id]))
        .group_by(ConversationParticipant.conversation_id)
        .having(func.count(ConversationParticipant.conversation_id) == 2)
    )
    if existing_id is not None:
        return db.get(Conversation, existing_id)

    conv = Conversation(created_at=ago_naive(days=5), updated_at=ago_naive(days=5))
    db.add(conv)
    db.flush()
    db.add_all(
        [
            ConversationParticipant(conversation_id=conv.id, user_id=user_a_id),
            ConversationParticipant(conversation_id=conv.id, user_id=user_b_id),
        ]
    )
    db.flush()
    return conv


def seed_chats(db, users: dict[str, User]) -> None:
    threads = [
        (
            "alice",
            "bob",
            [
                ("alice", 180, True, "Hey Bob! Saw your post on PM frameworks—really liked the point about anchoring on one user pain."),
                ("bob", 170, True, "Thanks Alice! Happy to walk through a sample prompt together if you're prepping product sense."),
                ("alice", 160, True, "That would be awesome. How does tomorrow at 4pm look?"),
                ("bob", 45, False, "4pm works great for me. I'll bring two B2B SaaS prompts."),
            ],
        ),
        (
            "alice",
            "claire",
            [
                ("claire", 300, True, "Hi Alice, congrats on finishing the System Design mock!"),
                ("alice", 290, True, "Thank you! Still brushing up on sharding strategies though."),
                ("claire", 25, False, "If you want, I can share my notes on consistent hashing."),
            ],
        ),
        (
            "alice",
            "david",
            [
                ("david", 420, True, "Are you using SQLAlchemy 2.0 style selects in your backend project?"),
                ("alice", 400, True, "Yep, `db.scalars(select(...))` everywhere—way cleaner than legacy Query."),
                ("david", 380, True, "Agreed, and type inference is much nicer."),
            ],
        ),
        (
            "bob",
            "elena",
            [
                ("elena", 240, True, "Hey Bob, do you have a template for structuring metrics questions?"),
                ("bob", 220, True, "Sure—start with North Star, then guardrail metrics, then counter-metrics."),
                ("elena", 15, False, "Got it, thank you! Gonna practice that tonight."),
            ],
        ),
        (
            "claire",
            "hassan",
            [
                ("hassan", 120, True, "Did you try the Data Science interview module yet?"),
                ("claire", 110, True, "Yes! The A/B testing questions were surprisingly realistic."),
            ],
        ),
    ]

    convs_touched = 0
    msgs_created = 0

    verified_user_ids = {
        u.id for u in users.values() if is_user_verified(u)
    }

    for u1_name, u2_name, messages in threads:
        u1 = users.get(u1_name)
        u2 = users.get(u2_name)
        if u1 is None or u2 is None:
            continue
        if u1.id not in verified_user_ids or u2.id not in verified_user_ids:
            continue
        conv = _get_or_create_conversation(db, u1.id, u2.id)
        convs_touched += 1
        latest_ts = conv.updated_at

        for sender_name, mins_ago, is_read, text in messages:
            sender_id = users[sender_name].id
            existing_msg = db.scalars(
                select(Message).where(
                    Message.conversation_id == conv.id,
                    Message.sender_id == sender_id,
                    Message.content == text,
                )
            ).first()
            if existing_msg is not None:
                continue

            ts = ago_naive(minutes=mins_ago)
            msg = Message(
                conversation_id=conv.id,
                sender_id=sender_id,
                content=text,
                is_read=is_read,
                created_at=ts,
            )
            db.add(msg)
            if is_read:
                # Read state lives in message_reads (one row per reader).
                db.flush()
                reader_name = u2_name if sender_name == u1_name else u1_name
                db.add(MessageRead(message_id=msg.id, user_id=users[reader_name].id, read_at=ts))
            if latest_ts is None or ts > latest_ts:
                latest_ts = ts
            msgs_created += 1

        if latest_ts is not None:
            conv.updated_at = latest_ts

    db.commit()
    print(f"[chat] conversations={convs_touched} messages_created={msgs_created}")


def seed_notifications(db, users: dict[str, User], notifs_per_user: int) -> None:
    alice_specific = [
        ("bob liked your post about System Design mock interviews.", True, 240),
        ("david commented on your post: \"Did you go with write-through or write-aside caching?\"", True, 200),
        ("claire sent you a new message in Chat.", False, 25),
        ("bob sent you a new message: \"4pm works great for me...\"", False, 45),
        ("farid sent you a friend request.", False, 120),
        ("grace sent you a friend request.", False, 60),
        ("You passed your Python Backend interview session!", True, 500),
        ("Your SQL & Data Modeling interview is still in progress.", False, 15),
    ]

    bob_specific = [
        ("alice liked your post on PM case interviews.", True, 180),
        ("grace commented on your post.", True, 150),
        ("elena sent you a new message.", False, 15),
        ("hassan sent you a friend request.", False, 70),
        ("alice accepted your friend request.", True, 600),
        ("You passed your Product Strategy interview session!", True, 400),
    ]

    shared_pool = [
        ("Welcome to Verity! Complete your profile to get better peer matches.", True, 2880),
        ("Someone liked your recent post.", True, 2700),
        ("You have a new comment on your post.", True, 2500),
        ("Your friend network grew—say hi in Messages!", True, 2300),
        ("Try a new mock interview session to sharpen your skills.", True, 2100),
        ("New community posts are trending in your expertise.", True, 1950),
        ("david liked your comment on SQL query optimization.", True, 1800),
        ("claire shared a new Data Science interview tip.", True, 1650),
        ("elena posted a new STAR method guide in the feed.", True, 1500),
        ("farid is looking for a peer mock interview partner.", True, 1380),
        ("grace liked your recent discussion thread.", True, 1260),
        ("hassan commented on a post you follow.", True, 1140),
        ("Weekly recap: 12 new posts in Engineering & Product.", True, 1020),
        ("Reminder: finish your in-progress mock interview session.", False, 900),
        ("bob mentioned you in a comment.", False, 820),
        ("alice reacted to your post.", False, 740),
        ("New peer match available in your expertise area.", False, 660),
        ("david posted: \"Zero-downtime migrations tip...\"", False, 580),
        ("claire posted: \"Feature importance plots can mislead...\"", False, 510),
        ("elena posted: \"Quantifying impact in interviews...\"", False, 440),
        ("grace posted: \"User-facing latency under 100ms feels instant...\"", False, 380),
        ("hassan posted: \"A/B test sanity check: always verify SRM...\"", False, 320),
        ("Your post reached 3+ likes from peers.", False, 270),
        ("You have unread messages waiting in your inbox.", False, 220),
        ("New interview questions were added for System Design.", False, 175),
        ("New interview questions were added for Product Strategy.", False, 135),
        ("farid liked your comment.", False, 95),
        ("bob posted a new Product Management insight.", False, 75),
        ("alice posted: \"Code review etiquette...\"", False, 55),
        ("claire posted: \"Just finished reviewing 3 ML system design prompts...\"", False, 35),
        ("Your profile was viewed by a peer in your field.", False, 20),
        ("Check out today's top-liked posts in the community feed.", False, 10),
        ("Stay consistent: 1 mock interview a week boosts confidence.", False, 5),
        ("You're all caught up on your recent thread replies.", False, 3),
        ("New activity in your Verity network.", False, 1),
    ]

    per_user_templates: dict[str, list[tuple[str, bool, int]]] = {
        "alice": alice_specific + shared_pool,
        "bob": bob_specific + shared_pool,
    }

    created = 0
    for username, u in users.items():
        if not is_user_verified(u):
            continue
        base_items = per_user_templates.get(username, shared_pool)
        items: list[tuple[str, bool, int]] = []
        for idx in range(notifs_per_user):
            content, is_read, mins_ago = base_items[idx % len(base_items)]
            if idx >= len(base_items):
                content = f"{content} ({idx // len(base_items) + 1})"
                mins_ago = max(1, mins_ago - idx)
            items.append((content, is_read, mins_ago))

        for content, is_read, mins_ago in items:
            existing = db.scalars(
                select(Notification).where(
                    Notification.user_id == u.id,
                    Notification.content == content,
                )
            ).first()
            if existing is not None:
                continue

            db.add(
                Notification(
                    user_id=u.id,
                    content=content,
                    is_read=is_read,
                    created_at=ago_naive(minutes=mins_ago),
                )
            )
            created += 1

    db.commit()
    print(f"[notifications] created={created}")


def main() -> int:
    password = os.getenv("SEED_PASSWORD", "").strip()
    if len(password) < 8:
        print(
            "Refusing to seed without an explicit SEED_PASSWORD (minimum 8 characters).",
            file=sys.stderr,
        )
        return 1
    notifs_per_user = max(1, parse_int(os.getenv("NOTIFS_PER_USER"), 35))

    db = SessionDB()
    try:
        users = seed_users(db, password)
        seed_posts(db, users)
        seed_chats(db, users)
        seed_notifications(db, users, notifs_per_user)
        print("Database seeding complete.")
        return 0
    finally:
        db.close()


if __name__ == "__main__":
    raise SystemExit(main())

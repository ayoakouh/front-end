#!/usr/bin/env bash
set -euo pipefail

username="${1:?Usage: ./mark-interview-failed.sh <username> <passed|failed|reset>}"
status="${2:?Usage: ./mark-interview-failed.sh <username> <passed|failed|reset>}"

case "$status" in
    passed|failed|reset) ;;
    *)
        echo "Status must be 'passed', 'failed', or 'reset'." >&2
        exit 2
        ;;
esac

docker compose -f docker-compose.yml exec -T backend python -c '
import sys
from datetime import datetime, timezone

from databases import session
from modules.posts.model import Post
from modules.auth.models import user as User
from modules.interview.models import Answer, InterviewSession, Question
from modules.interview.failure_service import record_failure, record_pass

username, status = sys.argv[1], sys.argv[2]
db = session()

try:
    target = db.query(User).filter(User.username == username).one_or_none()
    if target is None:
        raise SystemExit(f"No user found with username: {username}")

    if status == "reset":
        passed_ids = [
            row[0]
            for row in db.query(InterviewSession.id)
            .filter(
                InterviewSession.user_id == target.id,
                InterviewSession.status == "passed",
            )
            .all()
        ]

        if passed_ids:
            question_ids = [
                row[0]
                for row in db.query(Question.id)
                .filter(Question.session_id.in_(passed_ids))
                .all()
            ]
            if question_ids:
                db.query(Answer).filter(
                    Answer.question_id.in_(question_ids)
                ).delete(synchronize_session=False)

            db.query(Question).filter(
                Question.session_id.in_(passed_ids)
            ).delete(synchronize_session=False)
            db.query(InterviewSession).filter(
                InterviewSession.id.in_(passed_ids)
            ).delete(synchronize_session=False)

        target.interview_status = "pending"
        target.interview_fail_count = 0
        target.interview_retry_after = None
        target.interview_last_score = None
        target.interview_last_feedback = None
        target.interview_last_reason = None
        db.commit()
        print(f"Reset {username} to pending; removed {len(passed_ids)} passed session(s).")
    else:
        now = datetime.now(timezone.utc)
        active = (
            db.query(InterviewSession)
            .filter(
                InterviewSession.user_id == target.id,
                InterviewSession.status == "in_progress",
            )
            .order_by(InterviewSession.started_at.desc())
            .first()
        )
        if active is None and status == "passed":
            if not target.expertise:
                target.expertise = "engineering"
            db.add(
                InterviewSession(
                    user_id=target.id,
                    field=target.expertise,
                    status="passed",
                    started_at=now,
                    finished_at=now,
                )
            )
        elif active is not None:
            active.status = status
            active.finished_at = now

        if status == "passed":
            updated = record_pass(
                db,
                target.id,
                expertise=active.field if active is not None else (target.expertise or "engineering"),
            )
        else:
            updated = record_failure(
                db,
                target.id,
                reason="Manually marked failed for local testing",
                now=now,
            )
        print(f"Marked {username} {status}; failure count: {updated.interview_fail_count}.")
except Exception:
    db.rollback()
    raise
finally:
    db.close()
' "$username" "$status"

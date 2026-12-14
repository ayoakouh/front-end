"""Live checks for the bug fixes, run INSIDE the backend container against the running app.

Started by scripts/check_fixes.sh (do not run it on your host). It creates three throwaway
users (qa<random>a/b/c), exercises the real HTTP API and Socket.IO server, then deletes
everything it created. Your own accounts and data are not touched.

Prints one line per check:  PASS|FAIL|SKIP <name> -- <detail>
Exit code: 0 if nothing failed, 1 otherwise.
"""
import os
import secrets
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor

import httpx

BASE = os.getenv("QA_BASE", "http://127.0.0.1:8000")
PASSWORD = "QaCheck#2026-first"
NEW_PASSWORD = "QaCheck#2026-second"

results = []


def report(status, name, detail=""):
    results.append(status)
    print(f"{status} {name}" + (f" -- {detail}" if detail else ""), flush=True)


def check(name, ok, detail=""):
    report("PASS" if ok else "FAIL", name, "" if ok else detail)
    return ok


# ---------------------------------------------------------------------------
# setup / cleanup straight in the database (the app's own models and session)
# ---------------------------------------------------------------------------
sys.path.insert(0, "/app")
import main  # noqa: E402,F401  (loads every model)
from sqlalchemy import delete, or_, select  # noqa: E402
from databases import session as SessionLocal  # noqa: E402
from modules.auth.functions import hash_pass  # noqa: E402
from modules.auth.models import user as User  # noqa: E402
from modules.auth.tokens import ac_token  # noqa: E402
from modules.chat.models import Conversation, ConversationParticipant, Notification  # noqa: E402

TAG = "qa" + secrets.token_hex(3)
created_ids: list[int] = []


def create_users():
    db = SessionLocal()
    try:
        users = []
        for suffix in ("a", "b", "c"):
            u = User(
                username=f"{TAG}{suffix}",
                email=f"{TAG}{suffix}@example.com",
                password=hash_pass(PASSWORD),
                interview_status="passed",
            )
            db.add(u)
            users.append(u)
        db.commit()
        for u in users:
            db.refresh(u)
            created_ids.append(u.id)
        return [(u.id, u.email) for u in users]
    finally:
        db.close()


def cleanup():
    if not created_ids:
        return
    db = SessionLocal()
    try:
        conv_ids = db.scalars(
            select(ConversationParticipant.conversation_id).where(ConversationParticipant.user_id.in_(created_ids))
        ).all()
        conv_ids = set(conv_ids) | set(db.scalars(select(Conversation.id).where(or_(
            Conversation.user_low_id.in_(created_ids), Conversation.user_high_id.in_(created_ids)))).all())
        if conv_ids:
            db.execute(delete(Conversation).where(Conversation.id.in_(conv_ids)))
        db.execute(delete(User).where(User.id.in_(created_ids)))
        db.commit()
        print(f"INFO cleanup -- removed test users {TAG}a/b/c and {len(conv_ids)} conversation(s)")
    except Exception as exc:  # never hide the real results because cleanup failed
        db.rollback()
        print(f"WARN cleanup failed: {exc!r} -- delete users named {TAG}* by hand")
    finally:
        db.close()


def token_for(user_id):
    """Mint an access token like /auth/login does (avoids the 5/minute login limit)."""
    db = SessionLocal()
    try:
        u = db.get(User, user_id)
        return ac_token(u.id, u.token, cr=True)
    finally:
        db.close()


def http(token=None):
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    return httpx.Client(base_url=BASE, headers=headers, timeout=10)


def unread_notifications(token):
    r = http(token).get("/chat/notifications", params={"limit": 50})
    return [n["content"] for n in r.json()["items"]] if r.status_code == 200 else None


# ---------------------------------------------------------------------------
# socket helper
# ---------------------------------------------------------------------------
try:
    import socketio  # python-socketio; its client needs `requests` (installed by the .sh into /tmp)
    import requests  # noqa: F401
    HAVE_SOCKET_CLIENT = True
except ImportError:
    HAVE_SOCKET_CLIENT = False


class LiveSocket:
    def __init__(self, token):
        self.kicked = threading.Event()
        self.events = []
        self.client = socketio.Client(reconnection=False)
        self.client.on("disconnect", lambda *a: self.kicked.set())
        self.client.on("*", lambda event, *data: self.events.append((event, data)))
        self.client.connect(BASE, socketio_path="sockets", auth={"token": token},
                            transports=["polling"], wait_timeout=10)

    def close(self):
        try:
            self.client.disconnect()
        except Exception:
            pass


def socket_connects(token):
    try:
        s = LiveSocket(token)
    except Exception:
        return False
    s.close()
    return True


# ---------------------------------------------------------------------------
# the checks
# ---------------------------------------------------------------------------
def run():
    (a_id, a_email), (b_id, b_email), (c_id, _) = create_users()
    print(f"INFO created test users {TAG}a (id {a_id}), {TAG}b (id {b_id}), {TAG}c (id {c_id})")

    # real login once (proves login still works); later tokens are minted to dodge the rate limit
    r = httpx.post(f"{BASE}/auth/login", json={"email": a_email, "password": PASSWORD}, timeout=10)
    if r.status_code == 429:
        report("SKIP", "login", "rate limited (5/minute) - wait a minute and run again")
        a_tok = token_for(a_id)
    else:
        check("login works", r.status_code == 200 and "access_token" in r.json(), f"{r.status_code} {r.text[:200]}")
        a_tok = r.json().get("access_token") or token_for(a_id)
    b_tok, c_tok = token_for(b_id), token_for(c_id)
    A, B = http(a_tok), http(b_tok)

    # --- POST /chat/conversations: 400 / 404 / 422 instead of 500 ----------------
    r = A.post("/chat/conversations", json={"recipient_id": a_id})
    check("chat: conversation with yourself -> 400", r.status_code == 400, f"got {r.status_code}")
    r = A.post("/chat/conversations", json={"recipient_id": 2_000_000_000})
    check("chat: unknown recipient -> 404", r.status_code == 404, f"got {r.status_code}")
    r = A.post("/chat/conversations", json={"recipient_id": 2**40})
    check("chat: huge recipient id -> 422", r.status_code == 422, f"got {r.status_code}")

    # --- duplicate conversations under concurrency ------------------------------
    def start(_):
        client = http(a_tok if _ % 2 else b_tok)
        return client.post("/chat/conversations", json={"recipient_id": b_id if _ % 2 else a_id})

    with ThreadPoolExecutor(max_workers=6) as pool:
        responses = list(pool.map(start, range(6)))
    codes = [x.status_code for x in responses]
    if 429 in codes:
        report("SKIP", "chat: concurrent create gives one conversation", "rate limited - wait a minute")
        conv_id = None
    else:
        ids = {x.json()["id"] for x in responses if x.status_code == 200}
        check("chat: 6 concurrent creates -> all 200", codes == [200] * 6, f"codes {codes}")
        check("chat: 6 concurrent creates -> one conversation id", len(ids) == 1, f"ids {ids}")
        db = SessionLocal()
        try:
            lo, hi = sorted((a_id, b_id))
            n = len(db.scalars(select(Conversation.id).where(
                Conversation.user_low_id == lo, Conversation.user_high_id == hi)).all())
        finally:
            db.close()
        check("chat: exactly one row in the database for the pair", n == 1, f"{n} rows")
        conv_id = next(iter(ids), None)

    # --- inbox paging + unread endpoint -----------------------------------------
    r = A.get("/chat/conversations", params={"limit": 1, "offset": 0})
    check("chat: inbox ?limit=1 returns at most 1 row", r.status_code == 200 and len(r.json()) <= 1,
          f"{r.status_code} {r.text[:200]}")
    r = A.get("/chat/conversations", params={"limit": 101})
    check("chat: inbox ?limit=101 -> 422", r.status_code == 422, f"got {r.status_code}")
    r = A.get("/chat/unread-count")
    check("chat: GET /chat/unread-count works", r.status_code == 200 and "unread_count" in r.json(),
          f"{r.status_code} {r.text[:200]}")
    r = A.get(f"/chat/conversations/{2**40}")
    check("chat: GET /chat/conversations/<huge id> -> 422 (not 500)", r.status_code == 422, f"got {r.status_code}")

    # --- sockets ----------------------------------------------------------------
    if not HAVE_SOCKET_CLIENT:
        report("SKIP", "socket checks", "socket client libraries missing (see message above)")
    else:
        sa = LiveSocket(a_tok)
        # message:send with no payload must answer at once, not time out
        t0 = time.time()
        try:
            ack = sa.client.call("message:send", timeout=5)
            check("socket: message:send with no payload gets an answer",
                  isinstance(ack, dict) and ack.get("ok") is False, f"ack {ack!r}")
        except socketio.exceptions.TimeoutError:
            check("socket: message:send with no payload gets an answer", False,
                  f"no ack after {time.time() - t0:.1f}s (the old bug)")
        try:
            ack = sa.client.call("message:read", timeout=5)
            check("socket: message:read with no payload gets an answer", isinstance(ack, dict), f"ack {ack!r}")
        except socketio.exceptions.TimeoutError:
            check("socket: message:read with no payload gets an answer", False, "timed out")

        # a real message B -> A updates A's unread count
        if conv_id is not None:
            before = A.get("/chat/unread-count").json().get("unread_count", 0)
            sb = LiveSocket(b_tok)
            ack = sb.client.call("message:send", {"conversation_id": conv_id, "content": "qa hello",
                                                  "client_id": TAG + "-1"}, timeout=5)
            sb.close()
            check("socket: sending a real message works", isinstance(ack, dict) and ack.get("ok") is True,
                  f"ack {ack!r}")
            after = A.get("/chat/unread-count").json().get("unread_count", 0)
            check("chat: unread-count goes up after a new message", after == before + 1, f"{before} -> {after}")
            rows = A.get("/chat/conversations").json()
            row = next((x for x in rows if x["id"] == conv_id), None)
            check("chat: inbox shows last message + unread count",
                  row is not None and row["last_message"] == "qa hello" and row["unread_count"] >= 1, f"row {row}")

        # --- auth changes disconnect live sockets -------------------------------
        r = A.post("/auth/change-password", json={"c_password": PASSWORD, "n_password": NEW_PASSWORD})
        if r.status_code == 429:
            report("SKIP", "password change kicks sockets", "rate limited - wait a minute")
        else:
            check("auth: change-password -> 200 with new token", r.status_code == 200 and "access_token" in r.json(),
                  f"{r.status_code} {r.text[:200]}")
            check("socket: password change disconnects the open socket", sa.kicked.wait(5), "still connected after 5s")
            check("auth: old token rejected after password change",
                  A.get("/chat/unread-count").status_code == 401, "old token still works")
            a_tok = r.json().get("access_token", a_tok)
            A = http(a_tok)
            check("socket: new token can connect again", socket_connects(a_tok), "connect refused")
        sa.close()

        # 2FA enable / disable
        sa = LiveSocket(a_tok)
        r = A.post("/auth/2fa/setup")
        if r.status_code != 200:
            report("SKIP" if r.status_code == 429 else "FAIL", "2fa setup", f"{r.status_code} {r.text[:200]}")
        else:
            import pyotp
            secret = r.json()["secret"]
            r = A.post("/auth/2fa/verify-setup", json={"code": pyotp.TOTP(secret).now()})
            ok = r.status_code == 200 and "access_token" in r.json()
            check("auth: enabling 2FA returns a new access token", ok, f"{r.status_code} {r.text[:200]}")
            check("socket: enabling 2FA disconnects the open socket", sa.kicked.wait(5), "still connected after 5s")
            if ok:
                a_tok = r.json()["access_token"]
                A = http(a_tok)
                sa.close()
                sa = LiveSocket(a_tok)
                time.sleep(1)
                r = A.post("/auth/2fa/disable", json={"code": pyotp.TOTP(secret).now(), "password": NEW_PASSWORD})
                check("auth: disabling 2FA -> 200", r.status_code == 200, f"{r.status_code} {r.text[:200]}")
                check("socket: disabling 2FA disconnects the open socket", sa.kicked.wait(5), "still connected after 5s")
                a_tok = r.json().get("access_token", a_tok)
                A = http(a_tok)
        sa.close()

        # logout
        sb = LiveSocket(b_tok)
        r = B.post("/auth/logout")
        check("auth: logout -> 200", r.status_code == 200, f"got {r.status_code}")
        check("socket: logout disconnects the open socket", sb.kicked.wait(5), "still connected after 5s")
        check("socket: logged-out token cannot reconnect", not socket_connects(b_tok), "connect accepted")
        sb.close()
        b_tok = token_for(b_id)  # new session for the friend checks below
        B = http(b_tok)

    # --- notifications for update/delete actions (friends) ----------------------
    def notified(token, text):
        items = unread_notifications(token) or []
        return any(text in content for content in items)

    r = A.post("/friends/requests", json={"receiver_id": b_id})
    if r.status_code == 429:
        report("SKIP", "friend notifications", "rate limited - wait a minute")
    elif check("friends: send request -> 201", r.status_code == 201, f"{r.status_code} {r.text[:200]}"):
        req_id = r.json()["id"]
        r = B.post(f"/friends/requests/{req_id}/decline")
        check("friends: decline -> 200", r.status_code == 200, f"{r.status_code} {r.text[:200]}")
        time.sleep(0.5)
        check("notify: requester is told the request was declined",
              notified(a_tok, f"{TAG}b declined your friend request"), "no notification")

        r = A.post("/friends/requests", json={"receiver_id": b_id})
        if r.status_code == 201:
            r2 = A.delete(f"/friends/requests/{r.json()['id']}")
            check("friends: cancel -> 204", r2.status_code == 204, f"got {r2.status_code}")
            time.sleep(0.5)
            check("notify: receiver is told the request was canceled",
                  notified(b_tok, f"{TAG}a canceled their friend request"), "no notification")

        r = A.post("/friends/requests", json={"receiver_id": b_id})
        if r.status_code == 201:
            B.post(f"/friends/requests/{r.json()['id']}/accept")
            r2 = A.delete(f"/friends/{b_id}")
            check("friends: remove friend -> 204", r2.status_code == 204, f"got {r2.status_code}")
            time.sleep(0.5)
            check("notify: removed friend is told",
                  notified(b_tok, f"{TAG}a removed you from their friends"), "no notification")

    # --- nothing returned a 500 on the way --------------------------------------
    r = http(c_tok).get("/chat/conversations")
    check("chat: user with no conversations gets an empty inbox", r.status_code == 200 and r.json() == [],
          f"{r.status_code} {r.text[:200]}")


if __name__ == "__main__":
    try:
        run()
    except Exception as exc:
        import traceback
        traceback.print_exc()
        report("FAIL", "live checks crashed", repr(exc))
    finally:
        cleanup()
    sys.exit(1 if "FAIL" in results else 0)

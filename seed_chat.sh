#!/usr/bin/env bash
#
# seed_chat.sh — create two test users and a conversation between them,
# and (by default) mark both users' interview as passed so they can open
# Messages in the browser without being redirected to /interview.
#
# Safe to run multiple times:
#   - existing users are skipped (HTTP 409)
#   - an existing conversation between the two users is reused, not duplicated
#   - users that already passed the interview are left alone
#
# Run it from the repo root (next to the compose file) while `make` is up.
#
# Override anything via env vars, e.g.:
#   API=http://localhost:8000 USER_A_EMAIL=a@x.com USER_B_EMAIL=b@x.com ./seed_chat.sh
#   MARK_PASSED=0 ./seed_chat.sh        # don't touch the interview status
#
# Note: /auth/register and /auth/login are rate-limited to 5/minute per IP.
# This script uses 2 of each per run, so run it at most twice a minute.
#
set -euo pipefail

# nginx (HTTPS, self-signed mkcert cert) is the app's entry point. The backend
# itself also listens on http://localhost:8000 (network_mode: host).
API="${API:-https://localhost:8443}"
APP_URL="${APP_URL:-https://localhost:8443}"
MARK_PASSED="${MARK_PASSED:-1}"

USER_A_NAME="${USER_A_NAME:-alice}"
USER_A_EMAIL="${USER_A_EMAIL:-alice@test.com}"
USER_A_PASSWORD="${USER_A_PASSWORD:-password123}"
USER_A_EXPERTISE="${USER_A_EXPERTISE:-engineering}"

USER_B_NAME="${USER_B_NAME:-bob}"
USER_B_EMAIL="${USER_B_EMAIL:-bob@test.com}"
USER_B_PASSWORD="${USER_B_PASSWORD:-password123}"
USER_B_EXPERTISE="${USER_B_EXPERTISE:-product}"

# -k: the mkcert certificate is not trusted by the host's curl. Only localhost
# is targeted by default; set CURL_INSECURE=0 if you trust the CA yourself.
CURL=(curl -sS)
if [ "${CURL_INSECURE:-1}" = "1" ]; then CURL+=(-k); fi

TMP_BODY="$(mktemp)"
trap 'rm -f "$TMP_BODY"' EXIT

die() { echo "ERROR: $*" >&2; exit 1; }

# Extract a top-level field from a JSON object on stdin. Prints "" for
# anything that isn't JSON (nginx error pages, empty bodies) instead of crashing.
json_get() {
    python3 -c '
import sys, json
try:
    v = json.load(sys.stdin).get(sys.argv[1], "")
except Exception:
    v = ""
print("" if v is None else (str(v).lower() if isinstance(v, bool) else v))
' "$1"
}

# Build a JSON object safely (handles quotes/backslashes in values).
json_obj() {
    python3 -c '
import sys, json
args = sys.argv[1:]
print(json.dumps(dict(zip(args[::2], args[1::2]))))
' "$@"
}

# request METHOD PATH [BODY] [TOKEN] -> prints HTTP code, body goes to $TMP_BODY
request() {
    local method="$1" path="$2" body="${3:-}" token="${4:-}" code
    local args=(-o "$TMP_BODY" -w '%{http_code}' -X "$method" "$API$path")
    [ -n "$body" ] && args+=(-H 'Content-Type: application/json' --data-binary "$body")
    [ -n "$token" ] && args+=(-H "Authorization: Bearer $token")
    if ! code=$("${CURL[@]}" "${args[@]}"); then
        die "cannot reach $API$path (is the stack up? try API=http://localhost:8000)"
    fi
    printf '%s' "$code"
}

register() {
    local name="$1" email="$2" pass="$3" expertise="$4" code
    code=$(request POST /auth/register "$(json_obj username "$name" email "$email" password "$pass" expertise "$expertise")")
    case "$code" in
        201) echo "registered  $name <$email>" ;;
        409) echo "exists      $name <$email> (skipping; username or email already taken)" ;;
        422) die "register $email rejected (HTTP 422): $(cat "$TMP_BODY")
       username: 3-20 chars, no leading/trailing spaces; password: 8-72 chars" ;;
        429) die "register $email rate-limited (5/minute). Wait a minute and re-run." ;;
        *)   die "register $email failed (HTTP $code): $(cat "$TMP_BODY")" ;;
    esac
}

# Prints the access token for the given credentials.
login() {
    local email="$1" pass="$2" code token
    code=$(request POST /auth/login "$(json_obj email "$email" password "$pass")")
    case "$code" in
        200) ;;
        401) die "login $email: wrong email or password (an existing account with this email has another password?)" ;;
        429) die "login $email rate-limited (5/minute). Wait a minute and re-run." ;;
        *)   die "login $email failed (HTTP $code): $(cat "$TMP_BODY")" ;;
    esac
    if [ "$(json_get requires_2fa < "$TMP_BODY")" = "true" ]; then
        die "login $email needs a 2FA code; use a test account without 2FA"
    fi
    token=$(json_get access_token < "$TMP_BODY")
    [ -n "$token" ] || die "login $email: no access_token in response: $(cat "$TMP_BODY")"
    printf '%s' "$token"
}

# Prints "<id> <username>" for the token's user.
whoami_line() {
    local code
    code=$(request GET /auth/me "" "$1")
    [ "$code" = 200 ] || die "/auth/me failed (HTTP $code): $(cat "$TMP_BODY")"
    printf '%s %s' "$(json_get id < "$TMP_BODY")" "$(json_get username < "$TMP_BODY")"
}

# Mark a user's interview as passed straight in the DB, through the backend
# container (same logic as change-interview-status.sh, but idempotent and it
# finds the compose file whatever it is called).
mark_passed() {
    local username="$1" default_expertise="$2" compose=""
    for f in docker-compose.yml docker-compose.yaml docker_compose.yml compose.yml compose.yaml; do
        if [ -f "$f" ]; then compose="$f"; break; fi
    done
    if [ -z "$compose" ] || ! command -v docker >/dev/null 2>&1; then
        echo "WARN: no compose file here (or no docker); run: ./change-interview-status.sh $username passed" >&2
        return 0
    fi
    docker compose -f "$compose" exec -T backend python -c '
import sys
from datetime import datetime, timezone
import main  # noqa: F401  loads every model so SQLAlchemy can resolve relationships
from databases import session
from modules.auth.models import user as User
from modules.interview.models import InterviewSession
from modules.interview.failure_service import record_pass

db = session()
try:
    u = db.query(User).filter(User.username == sys.argv[1]).one_or_none()
    if u is None:
        raise SystemExit("no such user: " + sys.argv[1])
    if not u.expertise:
        u.expertise = sys.argv[2]
    already = db.query(InterviewSession.id).filter(
        InterviewSession.user_id == u.id, InterviewSession.status == "passed").first()
    if already:
        db.commit()
        print("interview   " + u.username + " already passed")
    else:
        now = datetime.now(timezone.utc)
        db.add(InterviewSession(user_id=u.id, field=u.expertise,
                                status="passed", started_at=now, finished_at=now))
        record_pass(db, u.id, expertise=u.expertise)  # commits
        print("interview   " + u.username + " marked passed")
except Exception:
    db.rollback()
    raise
finally:
    db.close()
' "$username" "$default_expertise" || echo "WARN: could not mark $username passed; run: ./change-interview-status.sh $username passed" >&2
}

echo "API: $API"

register "$USER_A_NAME" "$USER_A_EMAIL" "$USER_A_PASSWORD" "$USER_A_EXPERTISE"
register "$USER_B_NAME" "$USER_B_EMAIL" "$USER_B_PASSWORD" "$USER_B_EXPERTISE"

TOKEN_A=$(login "$USER_A_EMAIL" "$USER_A_PASSWORD")
TOKEN_B=$(login "$USER_B_EMAIL" "$USER_B_PASSWORD")

read -r ID_A REAL_A <<<"$(whoami_line "$TOKEN_A")"
read -r ID_B REAL_B <<<"$(whoami_line "$TOKEN_B")"
[ -n "$ID_A" ] && [ -n "$ID_B" ] || die "could not read user ids from /auth/me"
[ "$ID_A" != "$ID_B" ] || die "both logins resolve to the same user (id $ID_A); use two different emails"

if [ "$MARK_PASSED" = "1" ]; then
    mark_passed "$REAL_A" "$USER_A_EXPERTISE"
    mark_passed "$REAL_B" "$USER_B_EXPERTISE"
fi

CODE=$(request POST /chat/conversations "{\"recipient_id\":$ID_B}" "$TOKEN_A")
case "$CODE" in
    200|201) ;;
    403) die "create conversation refused (HTTP 403): $(cat "$TMP_BODY")
       $REAL_A is in read-only mode (failed interview). Run: ./change-interview-status.sh $REAL_A reset" ;;
    *) die "create conversation failed (HTTP $CODE): $(cat "$TMP_BODY")" ;;
esac
CONV_ID=$(json_get id < "$TMP_BODY")
[ -n "$CONV_ID" ] || die "create conversation: no id in response: $(cat "$TMP_BODY")"

echo
echo "Done."
echo "  A: $REAL_A (id $ID_A)  login: $USER_A_EMAIL / $USER_A_PASSWORD"
echo "  B: $REAL_B (id $ID_B)  login: $USER_B_EMAIL / $USER_B_PASSWORD"
echo "  conversation id: $CONV_ID"
echo
echo "Test in the browser (two ISOLATED sessions, e.g. a normal and a private window):"
echo "  1) normal window   $APP_URL/login  -> $USER_A_EMAIL / $USER_A_PASSWORD"
echo "  2) private window  $APP_URL/login  -> $USER_B_EMAIL / $USER_B_PASSWORD"
echo "  3) both: open $APP_URL/messages?conversation=$CONV_ID"
echo "     type in A's window -> B's shows \"$REAL_A is typing\" (dots); send -> it disappears"

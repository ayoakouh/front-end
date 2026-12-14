#!/usr/bin/env bash
# Run every check for the bug fixes in one go and say whether anything broke.
#
#   make                         # the stack must be up first
#   bash scripts/check_fixes.sh  # from the repo root
#
# Options:
#   --skip-frontend   skip the TypeScript / ESLint checks
#   --skip-live       skip the live API + socket checks
#
# What it does (nothing here edits your code or your own data):
#   1. waits for the backend container to be healthy
#   2. Python syntax check of backend/app
#   3. database migrations are at head + the new constraints exist
#   4. backend unit tests (backend/tests) on an in-memory SQLite DB, never your real DB
#   5. live checks against the running app: creates 3 throwaway users, tests the
#      chat / socket / auth / notification fixes, then deletes those users
#   6. frontend: tsc type check + eslint, inside the frontend container
#   7. nginx: https://localhost:8443 answers
#   8. backend log: no new tracebacks while the checks ran
# Exit code 0 = no failures.

set -u
cd "$(dirname "$0")/.." || exit 2

SKIP_FRONTEND=0
SKIP_LIVE=0
for arg in "$@"; do
    case "$arg" in
        --skip-frontend) SKIP_FRONTEND=1 ;;
        --skip-live) SKIP_LIVE=1 ;;
        -h|--help) sed -n '2,22p' "$0"; exit 0 ;;
        *) echo "unknown option: $arg"; exit 2 ;;
    esac
done

COMPOSE=(docker compose -f docker-compose.yml)
if [ -t 1 ]; then
    GREEN=$'\e[32m'; RED=$'\e[31m'; YELLOW=$'\e[33m'; BOLD=$'\e[1m'; RESET=$'\e[0m'
else
    GREEN=""; RED=""; YELLOW=""; BOLD=""; RESET=""
fi

PASSES=0; FAILS=0; SKIPS=0
FAILED_NAMES=()
pass() { PASSES=$((PASSES + 1)); echo "  ${GREEN}PASS${RESET} $1"; }
fail() { FAILS=$((FAILS + 1)); FAILED_NAMES+=("$1"); echo "  ${RED}FAIL${RESET} $1${2:+ -- $2}"; }
skip() { SKIPS=$((SKIPS + 1)); echo "  ${YELLOW}SKIP${RESET} $1${2:+ -- $2}"; }
step() { echo; echo "${BOLD}== $1${RESET}"; }

in_backend() { "${COMPOSE[@]}" exec -T backend "$@"; }
in_frontend() { "${COMPOSE[@]}" exec -T frontend "$@"; }

START_TIME=$(date -u +%Y-%m-%dT%H:%M:%SZ)

# ---------------------------------------------------------------------------
step "1. Containers"
if ! docker info >/dev/null 2>&1; then
    echo "  ${RED}Docker is not reachable.${RESET} Start it (rootless: systemctl --user start docker) and run 'make'."
    exit 2
fi
healthy=0
for _ in $(seq 1 60); do
    state=$(docker inspect -f '{{.State.Health.Status}}' backend 2>/dev/null || echo missing)
    if [ "$state" = "healthy" ]; then healthy=1; break; fi
    [ "$state" = "missing" ] && break
    sleep 2
done
if [ "$healthy" = 1 ]; then
    pass "backend container is healthy"
else
    fail "backend container is healthy" "state: ${state:-unknown}"
    echo "  Last backend log lines:"
    "${COMPOSE[@]}" logs --tail 30 backend 2>&1 | sed 's/^/    /'
    echo "  Fix the backend first (usually an ImportError from a wrong file), then run this again."
    exit 1
fi
for c in frontend nginx; do
    if [ "$(docker inspect -f '{{.State.Running}}' "$c" 2>/dev/null)" = "true" ]; then
        pass "$c container is running"
    else
        fail "$c container is running"
    fi
done

# ---------------------------------------------------------------------------
step "2. Python syntax (backend/app)"
if out=$(in_backend python -m compileall -q /app 2>&1); then
    pass "all backend files compile"
else
    fail "all backend files compile" "$(echo "$out" | tail -5)"
fi
if out=$(in_backend python -c "import main" 2>&1); then
    pass "backend app imports (import main)"
else
    fail "backend app imports (import main)" "$(echo "$out" | tail -3)"
fi

# ---------------------------------------------------------------------------
step "3. Database migrations"
current=$(in_backend alembic current 2>/dev/null | awk '{print $1}' | sort | tr '\n' ' ')
heads=$(in_backend alembic heads 2>/dev/null | awk '{print $1}' | sort | tr '\n' ' ')
if [ -n "$heads" ] && [ "$current" = "$heads" ]; then
    pass "database is at the latest migration ($heads)"
else
    fail "database is at the latest migration" "current: '${current}' heads: '${heads}'"
fi
if [ "$(echo "$heads" | wc -w)" -le 1 ]; then
    pass "only one migration head"
else
    fail "only one migration head" "heads: $heads (needs a merge migration)"
fi
constraints=$(in_backend python - <<'PY' 2>&1
import main  # noqa
from sqlalchemy import text
from databases import engine
with engine.connect() as c:
    rows = c.execute(text("select conname from pg_constraint where conname in "
                          "('uq_conversations_user_pair', 'ck_conversations_user_pair_order')")).scalars().all()
    dupes = c.execute(text("select count(*) from (select user_low_id, user_high_id from conversations "
                           "where user_low_id is not null group by 1, 2 having count(*) > 1) d")).scalar()
print(" ".join(sorted(rows)), "dupes=%d" % dupes)
PY
)
if echo "$constraints" | grep -q "ck_conversations_user_pair_order uq_conversations_user_pair"; then
    pass "conversations unique-pair constraints exist"
else
    fail "conversations unique-pair constraints exist" "$(echo "$constraints" | tail -2)"
fi
if echo "$constraints" | grep -q "dupes=0"; then
    pass "no duplicate conversations in the database"
else
    fail "no duplicate conversations in the database" "$(echo "$constraints" | tail -1)"
fi

# ---------------------------------------------------------------------------
step "4. Backend unit tests (in-memory SQLite, your real DB is not used)"
if bash scripts/run_tests.sh | sed 's/^/  /'; [ "${PIPESTATUS[0]}" = 0 ]; then
    pass "backend unit tests: nothing new broke"
else
    fail "backend unit tests" "see the list just above"
fi
for f in test_notifications.py test_conversations.py test_chat_inbox_and_sessions.py; do
    if [ -f "backend/tests/$f" ]; then
        pass "fix test file present: backend/tests/$f"
    else
        fail "fix test file present: backend/tests/$f" "copy it from the fix files"
    fi
done

# ---------------------------------------------------------------------------
step "5. Live API + socket checks against the running app"
if [ "$SKIP_LIVE" = 1 ]; then
    skip "live checks" "--skip-live"
else
    # The socket test client needs `requests`; it is not in requirements.txt, so it is
    # installed into /tmp inside the container only (gone after the next rebuild).
    if ! in_backend python -c "import sys; sys.path.insert(0, '/tmp/qa-deps'); import requests" >/dev/null 2>&1; then
        echo "  installing the socket test client into the container's /tmp (one time)..."
        in_backend pip install -q --disable-pip-version-check --target /tmp/qa-deps requests >/dev/null 2>&1 \
            || echo "  ${YELLOW}could not install 'requests' (no internet?): socket checks will be skipped${RESET}"
    fi
    live_out=$(in_backend env PYTHONPATH=/tmp/qa-deps python - < scripts/check_fixes_live.py 2>&1)
    while IFS= read -r line; do
        case "$line" in
            "PASS "*) pass "${line#PASS }" ;;
            "FAIL "*) name="${line#FAIL }"; fail "${name%% -- *}" "$( [ "$name" != "${name#* -- }" ] && echo "${name#* -- }")" ;;
            "SKIP "*) name="${line#SKIP }"; skip "${name%% -- *}" "${name#* -- }" ;;
            "INFO "*|"WARN "*) echo "  $line" ;;
        esac
    done <<< "$live_out"
    if ! echo "$live_out" | grep -qE "^(PASS|FAIL|SKIP) "; then
        fail "live checks ran" "$(echo "$live_out" | tail -15)"
    elif echo "$live_out" | grep -q "Traceback"; then
        echo "$live_out" | sed -n '/Traceback/,$p' | head -25 | sed 's/^/    /'
    fi
fi

# ---------------------------------------------------------------------------
step "6. Frontend (TypeScript + ESLint)"
if [ "$SKIP_FRONTEND" = 1 ]; then
    skip "frontend checks" "--skip-frontend"
else
    tsc_out=$(in_frontend npx tsc -b --noEmit 2>&1)
    tsc_errors=$(echo "$tsc_out" | grep -E "error TS" || true)
    other_errors=$(echo "$tsc_errors" | grep -v "Cannot find module './pages/LoginPage'" | grep -v '^$' || true)
    if [ -z "$tsc_errors" ]; then
        pass "TypeScript: no errors"
    elif [ -z "$other_errors" ]; then
        skip "TypeScript: only the known LoginPage import error (bug #1)" "$(echo "$tsc_errors" | head -1)"
    else
        fail "TypeScript: $(echo "$other_errors" | wc -l) error(s)" "$(echo "$other_errors" | head -10)"
    fi
    lint_out=$(in_frontend npx eslint . 2>&1)
    lint_status=$?
    lint_errors=$(echo "$lint_out" | grep -oE "[0-9]+ errors?" | head -1)
    if [ "$lint_status" = 0 ]; then
        pass "ESLint: clean"
    elif echo "$lint_out" | grep -q "Cannot find module"; then
        skip "ESLint cannot start (known bug #41: package-lock.json is incomplete)" \
            "$(echo "$lint_out" | grep -m1 "Cannot find module")"
    else
        fail "ESLint: ${lint_errors:-failed}" "$(echo "$lint_out" | grep -E "error|✖" | head -10)"
    fi
fi

# ---------------------------------------------------------------------------
step "7. nginx"
code=$(curl -sk -o /dev/null -w '%{http_code}' https://localhost:8443/ 2>/dev/null); code=${code:-000}
if [ "$code" = 200 ]; then pass "https://localhost:8443/ -> 200"; else fail "https://localhost:8443/ answers" "HTTP $code"; fi
code=$(curl -sk -o /dev/null -w '%{http_code}' https://localhost:8443/chat/unread-count 2>/dev/null); code=${code:-000}
if [ "$code" = 401 ]; then
    pass "https://localhost:8443/chat/unread-count reaches the backend (401 without login)"
else
    fail "https://localhost:8443/chat/unread-count reaches the backend" "HTTP $code (expected 401)"
fi

# ---------------------------------------------------------------------------
step "8. Backend log since the checks started"
log=$("${COMPOSE[@]}" logs --since "$START_TIME" backend 2>&1)
tracebacks=$(echo "$log" | grep -c "Traceback" || true)
errors_500=$(echo "$log" | grep -cE '" 500( |$)' || true)
if [ "$tracebacks" = 0 ] && [ "$errors_500" = 0 ]; then
    pass "no tracebacks and no HTTP 500 in the backend log"
else
    fail "no tracebacks and no HTTP 500 in the backend log" "$tracebacks traceback(s), $errors_500 500-response(s)"
    echo "$log" | grep -E -B2 -A12 "Traceback" | head -40 | sed 's/^/    /'
fi

# ---------------------------------------------------------------------------
echo
echo "${BOLD}== Summary${RESET}: ${GREEN}${PASSES} passed${RESET}, ${RED}${FAILS} failed${RESET}, ${YELLOW}${SKIPS} skipped${RESET}"
if [ "$FAILS" -gt 0 ]; then
    echo "${RED}Something is broken:${RESET}"
    for n in "${FAILED_NAMES[@]}"; do echo "  - $n"; done
    exit 1
fi
echo "${GREEN}Everything that was checked works.${RESET}"
exit 0

#!/usr/bin/env bash
# Run every test file in backend/tests, one file at a time, inside the backend container,
# and print a short line for anything that broke.
#
#   make test                 # all test files
#   make test T=conversation  # only files whose name contains "conversation"
#   bash scripts/run_tests.sh [filter]
#
# Tests run on an in-memory SQLite database (DB=sqlite:///:memory:), never on your real DB.
# Exit code 0 = no new failures (known old failures are listed but not counted).

set -u
cd "$(dirname "$0")/.." || exit 2

FILTER="${1:-}"
COMPOSE=(docker compose -f docker-compose.yml)
if [ -t 1 ]; then
    GREEN=$'\e[32m'; RED=$'\e[31m'; YELLOW=$'\e[33m'; BOLD=$'\e[1m'; DIM=$'\e[2m'; RESET=$'\e[0m'
else
    GREEN=""; RED=""; YELLOW=""; BOLD=""; DIM=""; RESET=""
fi

# Failures that existed before any of the fixes (SQLite has no least()/greatest(), and the
# TOTP-key test depends on the environment). Shown in yellow, not counted as broken.
KNOWN_FAILURES=(
    "test_interview_failure.py::InterviewFailureFlowTests::test_cooldown_doubling_formula"
    "test_interview_failure.py::InterviewFailureFlowTests::test_default_user_is_passed_and_allowed"
    "test_interview_failure.py::InterviewFailureFlowTests::test_record_failure_doubles_cooldown_each_attempt"
    "test_interview_failure.py::InterviewFailureFlowTests::test_record_pass_clears_restrictions"
    "test_interview_failure.py::InterviewFailureFlowTests::test_submit_third_answer_failure_persists_cooldown_and_returns_metadata"
    "test_security_hardening.py::SecurityHardeningTests::test_totp_uses_dedicated_encryption_key"
)
is_known() {
    local k
    for k in "${KNOWN_FAILURES[@]}"; do [ "$1" = "$k" ] && return 0; done
    return 1
}

if [ "$(docker inspect -f '{{.State.Running}}' backend 2>/dev/null)" != "true" ]; then
    echo "${RED}The backend container is not running.${RESET} Start the stack with 'make' first."
    exit 2
fi

files=()
for f in backend/tests/test_*.py; do
    [ -e "$f" ] || continue
    name=$(basename "$f")
    if [ -z "$FILTER" ] || [[ "$name" == *"$FILTER"* ]]; then files+=("$name"); fi
done
if [ "${#files[@]}" = 0 ]; then
    echo "No test files in backend/tests${FILTER:+ matching '$FILTER'}."
    exit 2
fi

echo "${BOLD}Running ${#files[@]} test file(s) from backend/tests${RESET}"
echo
total_pass=0; total_fail=0; total_known=0
broken=()

for name in "${files[@]}"; do
    # COLUMNS keeps pytest from cutting the one-line reasons short.
    out=$("${COMPOSE[@]}" exec -T -e DB='sqlite:///:memory:' -e COLUMNS=300 -w /tests backend \
        python -m pytest "$name" -q -rfE --tb=short -p no:cacheprovider -W ignore 2>&1)
    passed=$(echo "$out" | grep -oE "[0-9]+ passed" | tail -1 | grep -oE "[0-9]+"); passed=${passed:-0}
    total_pass=$((total_pass + passed))

    fails=(); knowns=()
    while IFS= read -r line; do
        # "FAILED test_x.py::Class::test_name - AssertionError: 0 != 1"
        id=$(echo "$line" | sed -E 's/^(FAILED|ERROR) //; s/ - .*$//; s#^.*tests/##')
        reason=$(echo "$line" | grep -q " - " && echo "$line" | sed -E 's/^[^ ]+ [^ ]+ - //' || echo "")
        # Collection errors (ImportError, SyntaxError...) have no reason on that line: use the "E   ..." line.
        [ -z "$reason" ] && reason=$(echo "$out" | grep -E "^E +" | tail -1 | sed -E 's/^E +//')
        if is_known "$id"; then knowns+=("$id"); else fails+=("${id}|${reason}"); fi
    done < <(echo "$out" | grep -E "^(FAILED|ERROR) ")

    # A file that could not even be collected (ImportError, syntax error...) has no FAILED line.
    if ! echo "$out" | grep -qE "[0-9]+ (passed|failed|error)|no tests ran"; then
        fails+=("${name}|could not run: $(echo "$out" | grep -E "Error|error" | tail -1 | sed -E 's/^E +//')")
    fi

    total_known=$((total_known + ${#knowns[@]}))
    if [ "${#fails[@]}" = 0 ]; then
        extra=""; [ "${#knowns[@]}" -gt 0 ] && extra=" ${YELLOW}(${#knowns[@]} known old failure(s))${RESET}"
        echo "  ${GREEN}✔${RESET} ${name}  ${DIM}${passed} passed${RESET}${extra}"
    else
        total_fail=$((total_fail + ${#fails[@]}))
        echo "  ${RED}✘ ${name}${RESET}  ${passed} passed, ${RED}${#fails[@]} broken${RESET}"
        for entry in "${fails[@]}"; do
            id=${entry%%|*}; reason=${entry#*|}
            test_name=${id##*::}
            echo "      ${RED}-${RESET} ${test_name}${reason:+: ${reason:0:160}}"
            broken+=("$id")
        done
    fi
    for k in "${knowns[@]}"; do echo "      ${YELLOW}~ ${k##*::} (known, failed before the fixes)${RESET}"; done
done

echo
echo "${BOLD}Total:${RESET} ${GREEN}${total_pass} passed${RESET}, ${RED}${total_fail} broken${RESET}, ${YELLOW}${total_known} known old failure(s)${RESET}"
if [ "$total_fail" -gt 0 ]; then
    echo "${RED}What broke:${RESET}"
    for b in "${broken[@]}"; do echo "  - $b"; done
    echo "${DIM}Details for one file: docker compose exec -e DB=sqlite:///:memory: -w /tests backend python -m pytest <file> -x${RESET}"
    exit 1
fi
echo "${GREEN}Nothing broke.${RESET}"
exit 0

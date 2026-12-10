#!/usr/bin/env bash
#
# seed_chat.sh — create two test users and a conversation between them.
#
# Safe to run multiple times:
#   - existing users are skipped (HTTP 409)
#   - an existing conversation between the two users is reused, not duplicated
#
# Override anything via env vars, e.g.:
#   API=http://localhost:8000 USER_A_EMAIL=a@x.com USER_B_EMAIL=b@x.com ./seed_chat.sh
#
set -euo pipefail

API="${API:-https://localhost:8443}"

USER_A_NAME="${USER_A_NAME:-alice}"
USER_A_EMAIL="${USER_A_EMAIL:-alice@test.com}"
USER_A_PASSWORD="${USER_A_PASSWORD:-password123}"

USER_B_NAME="${USER_B_NAME:-bob}"
USER_B_EMAIL="${USER_B_EMAIL:-bob@test.com}"
USER_B_PASSWORD="${USER_B_PASSWORD:-password123}"

TMP_BODY="$(mktemp)"
trap 'rm -f "$TMP_BODY"' EXIT

# Extract a top-level field from a JSON object on stdin.
json_get() {
    python3 -c 'import sys, json; print(json.load(sys.stdin).get(sys.argv[1], ""))' "$1"
}

register() {
    local name="$1" email="$2" pass="$3" code
    code=$(curl -s -o "$TMP_BODY" -w '%{http_code}' -X POST "$API/auth/register" \
        -H 'Content-Type: application/json' \
        -d "{\"username\":\"$name\",\"email\":\"$email\",\"password\":\"$pass\"}")
    case "$code" in
        201) echo "registered  $name <$email>" ;;
        409) echo "exists      <$email> (skipping)" ;;
        *)   echo "ERROR: register $email failed (HTTP $code): $(cat "$TMP_BODY")" >&2; exit 1 ;;
    esac
}

# Prints the access token for the given credentials.
login() {
    local email="$1" pass="$2" token
    token=$(curl -s -X POST "$API/auth/login" \
        -H 'Content-Type: application/json' \
        -d "{\"email\":\"$email\",\"password\":\"$pass\"}" | json_get access_token)
    if [ -z "$token" ]; then
        echo "ERROR: login $email failed (wrong password or rate-limited 5/min)" >&2
        exit 1
    fi
    printf '%s' "$token"
}

user_id() {
    curl -s "$API/auth/me" -H "Authorization: Bearer $1" | json_get id
}

echo "API: $API"

register "$USER_A_NAME" "$USER_A_EMAIL" "$USER_A_PASSWORD"
register "$USER_B_NAME" "$USER_B_EMAIL" "$USER_B_PASSWORD"

TOKEN_A=$(login "$USER_A_EMAIL" "$USER_A_PASSWORD")
TOKEN_B=$(login "$USER_B_EMAIL" "$USER_B_PASSWORD")

ID_A=$(user_id "$TOKEN_A")
ID_B=$(user_id "$TOKEN_B")

CONV_RESP=$(curl -s -X POST "$API/chat/conversations" \
    -H "Authorization: Bearer $TOKEN_A" \
    -H 'Content-Type: application/json' \
    -d "{\"recipient_id\":$ID_B}")
CONV_ID=$(printf '%s' "$CONV_RESP" | json_get id)

if [ -z "$CONV_ID" ]; then
    echo "ERROR: create conversation failed: $CONV_RESP" >&2
    exit 1
fi

echo
echo "Done."
echo "  A: $USER_A_NAME (id $ID_A)  login: $USER_A_EMAIL / $USER_A_PASSWORD"
echo "  B: $USER_B_NAME (id $ID_B)  login: $USER_B_EMAIL / $USER_B_PASSWORD"
echo "  conversation id: $CONV_ID"
echo
echo "Test in the browser (two ISOLATED sessions):"
echo "  1) normal window   http://localhost:5173  -> login $USER_A_EMAIL / $USER_A_PASSWORD"
echo "  2) private window  http://localhost:5173  -> login $USER_B_EMAIL / $USER_B_PASSWORD"
echo "  3) both: sidebar -> Messages -> open the conversation -> send a message"
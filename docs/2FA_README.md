# Two-Factor Authentication (2FA) — Architecture & Testing Guide

Verity implements **RFC 6238 TOTP (Time-based One-Time Password)** 2FA, compatible with Google Authenticator, Authy, 1Password, Bitwarden, Microsoft Authenticator, and `pyotp`.

---

## How It Works

### 1. Secret Storage & Security
- Each user has two columns on `"USERS"` (added by migration `20261204_add_totp_2fa`):
  - `totp_secret` (`VARCHAR(255)`, nullable) — **Fernet-encrypted** at rest using `cryptography.fernet.Fernet` (key derived via SHA-256 from `SESSION_SECRET`, or overridden via `TOTP_ENCRYPTION_KEY`).
  - `totp_enabled` (`BOOLEAN NOT NULL DEFAULT FALSE`).
- During setup (`POST /auth/2fa/setup`), a Base32 secret is generated with `pyotp.random_base32()`, encrypted and stored while `totp_enabled` remains `False`. The endpoint returns:
  - `secret` (manual setup key)
  - `otpauth_uri` (`otpauth://totp/Verity:<email>?secret=...&issuer=Verity`)
  - `qr_data_uri` (inline SVG data URI generated server-side with `segno`)
- 2FA only becomes active after the user proves they have the authenticator configured by submitting a valid 6-digit code to `POST /auth/2fa/verify-setup`.

### 2. Two-Step Login Flow (Password & Google OAuth)
- **Password login (`POST /auth/login`)**:
  - If `totp_enabled` is `False`: issues `access_token` + `refresh` cookie as usual.
  - If `totp_enabled` is `True`: does **not** set the `refresh` cookie or return an `access_token`. Instead returns:
    ```json
    {
      "requires_2fa": true,
      "temp_token": "<5-minute JWT with type='2fa_pending'>"
    }
    ```
- **Google OAuth (`GET /auth/google/callback`)**:
  - If an existing user has `totp_enabled == True`, redirects to `${FRONTEND_URL}/login?2fa_token=<temp_token>` instead of issuing a session cookie.
  - The frontend immediately reads `2fa_token` into React state and strips it from the URL bar.
- **Completing login (`POST /auth/2fa/login`)**:
  - Validates `temp_token` strictly as `type="2fa_pending"` (cannot be used as an `access` or `refresh` token, expires in 5 minutes, invalidated if `user.token` changes).
  - Verifies the 6-digit TOTP code (`valid_window=1`, allowing ±30s clock skew).
  - Issues the real `access_token` and sets the `HttpOnly` `refresh` cookie.

### 3. Disabling 2FA (`POST /auth/2fa/disable`)
- Requires authentication + a valid 6-digit TOTP code + the user's current password (skipped only for Google OAuth-only accounts where `google_id` is set).
- Clears `totp_secret`, sets `totp_enabled = False`, increments `user.token` (revoking other active sessions), and issues a fresh access/refresh token pair for the current session.

### 4. Rate Limiting
- `POST /auth/2fa/setup`: `10/minute`
- `POST /auth/2fa/verify-setup`: `5/minute`
- `POST /auth/2fa/login`: `5/minute`
- `POST /auth/2fa/disable`: `5/minute`

---

## API Reference

| Method & Path | Auth | Request Body | Success Response |
|---|---|---|---|
| `GET /auth/me` | Bearer | — | Includes `"totp_enabled": bool`, `"has_password": bool` |
| `POST /auth/2fa/setup` | Bearer | — | `{ "secret", "otpauth_uri", "qr_data_uri" }` |
| `POST /auth/2fa/verify-setup` | Bearer | `{ "code": "123456" }` | `{ "totp_enabled": true }` |
| `POST /auth/2fa/login` | Public | `{ "temp_token": "...", "code": "123456" }` | `{ "access_token", "token_type": "bearer" }` + `refresh` cookie |
| `POST /auth/2fa/disable` | Bearer | `{ "password": "...", "code": "123456" }` | `{ "totp_enabled": false, "access_token", "token_type": "bearer" }` |

---

## Setup Before Testing

1. **Install updated backend dependencies** (`pyotp`, `segno`):
   ```bash
   # If running with Docker:
   docker compose up --build -d

   # Or locally inside backend virtualenv:
   pip install -r backend/requirements.txt
   ```
2. **Apply the Alembic migration**:
   ```bash
   cd backend/app && alembic upgrade head
   ```
   *(Or via Docker: `docker compose exec backend alembic upgrade head`)*

---

## How to Test

### A. Browser End-to-End Test (Recommended)

1. **Log in** to Verity and go to **Settings** (`/settings`).
2. Find the **Two-Factor Authentication (2FA)** card — status should show **Disabled**.
3. Click **Enable 2FA**:
   - A QR code and a manual Base32 secret key appear.
   - Scan the QR code with **Google Authenticator / Authy / 1Password** (or copy the secret key to generate codes with Python below).
4. **Test invalid code rejection**: enter `000000` and click **Verify & Activate** → should show an error (`Invalid verification code`) and keep 2FA disabled.
5. **Activate 2FA**: enter the real 6-digit code from your app and click **Verify & Activate** → status badge changes to **Enabled**.
6. **Log out** and go to `/login`.
7. **Test 2FA login challenge**:
   - Enter your email and password and click **Log In**.
   - Instead of entering the app, the form switches to **Two-Factor Verification**.
   - Enter a wrong 6-digit code → rejected with `401` (stays on the 2FA screen).
   - Enter the current 6-digit code from your authenticator app → logs in and redirects to `/profile`.
8. **Test disabling 2FA**:
   - Return to `/settings`, click **Disable 2FA**.
   - Enter your current password + current 6-digit code → click **Confirm Disable**.
   - Status returns to **Disabled**. Log out and log back in to confirm no 2FA prompt appears.

---

### B. CLI / Automated Test (Without a Phone)

You can generate live 6-digit TOTP codes from the `secret` returned by `/auth/2fa/setup` using `pyotp`:

```bash
python3 -c 'import pyotp, sys; print(pyotp.TOTP(sys.argv[1]).now())' "<YOUR_SECRET>"
```

#### Full `curl` walkthrough

```bash
BASE="http://localhost:8000"

# 1. Login (2FA disabled)
TOKEN=$(curl -s -X POST "$BASE/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"Password123!"}' | jq -r .access_token)

# 2. Start 2FA setup
SETUP=$(curl -s -X POST "$BASE/auth/2fa/setup" \
  -H "Authorization: Bearer $TOKEN")
SECRET=$(echo "$SETUP" | jq -r .secret)
echo "Secret: $SECRET"

# 3. Generate current 6-digit TOTP code and activate 2FA
CODE=$(python3 -c "import pyotp; print(pyotp.TOTP('$SECRET').now())")
curl -s -X POST "$BASE/auth/2fa/verify-setup" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"code\":\"$CODE\"}"
# Expected: {"totp_enabled":true}

# 4. Login again -> must require 2FA and return temp_token (NOT access_token)
LOGIN_RESP=$(curl -s -X POST "$BASE/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@example.com","password":"Password123!"}')
echo "$LOGIN_RESP"
TEMP_TOKEN=$(echo "$LOGIN_RESP" | jq -r .temp_token)

# 5. Security check: temp_token MUST NOT work on protected endpoints
curl -i -s "$BASE/auth/me" -H "Authorization: Bearer $TEMP_TOKEN" | head -n 1
# Expected: HTTP/1.1 401 Unauthorized

# 6. Complete 2FA login with fresh code
CODE=$(python3 -c "import pyotp; print(pyotp.TOTP('$SECRET').now())")
FINAL_TOKEN=$(curl -s -c cookies.txt -X POST "$BASE/auth/2fa/login" \
  -H "Content-Type: application/json" \
  -d "{\"temp_token\":\"$TEMP_TOKEN\",\"code\":\"$CODE\"}" | jq -r .access_token)

# 7. Confirm authenticated session works
curl -s "$BASE/auth/me" -H "Authorization: Bearer $FINAL_TOKEN"
# Expected: user JSON with "totp_enabled": true

# 8. Disable 2FA
CODE=$(python3 -c "import pyotp; print(pyotp.TOTP('$SECRET').now())")
curl -s -X POST "$BASE/auth/2fa/disable" \
  -H "Authorization: Bearer $FINAL_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"password\":\"Password123!\",\"code\":\"$CODE\"}"
# Expected: {"totp_enabled":false,"access_token":"...","token_type":"bearer"}
```

---

## Troubleshooting

| Issue | Cause | Fix |
|---|---|---|
| `Invalid verification code` even with the right app | Host/container clock drift > 30s | Sync system clock (NTP) and ensure Docker container time matches host |
| `429 Too Many Requests` during testing | Rate limit (`5/minute`) hit on `/auth/2fa/*` | Wait 60 seconds before retrying |
| `column "totp_enabled" does not exist` | Migration not applied yet | Run `alembic upgrade head` in `backend/app` |
| `ModuleNotFoundError: No module named 'pyotp'` or `'segno'` | New requirements not installed | Rebuild Docker image (`docker compose up --build`) or run `pip install -r backend/requirements.txt` |

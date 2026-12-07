# ft_transcendence — Must-fix issue catalogue (the short list)

**Purpose.** One issue per item in the **"Must-fix or the project fails"** section of
`docs/to-do-from-review.md`, each with a ready-to-paste **Title** and **Description**. These are the
code bugs and red flags that decide pass/fail — the items worth doing before anything else.

**Conventions.** The heading carries the short-list id and the full to-do task id (e.g.
`A1 · P0-1`). `Priority` copies the effort tag (`S` ≤ 1 h · `M` half-day · `L` ≥ 1 day). `Sources`
lists the ids from `docs/review.md`.

---

## Tier A — instant fail / explicit rejection clause

### A1 · P0-1
**Title:** Purge and rotate all committed secrets (auth-bypass exposure)
**Description:** `.env.example` is tracked and contains live credentials: `SESSION_SECRET`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `EMAIL_PASSWORD` and `GOOGLE_CLIENT_SECRET`. `l_env.py` loads `SESSION_SECRET` as the JWT signing key and `auth/totp.py` derives the TOTP encryption key from it, so anyone with repository access can forge access/refresh tokens and decrypt every stored 2FA seed; the remaining credentials are directly usable against the providers. The values are in git history, so deleting the file is not enough. **Fix:** replace every real value in `.env.example` with placeholders, purge the values from history (`git filter-repo`/BFG), and rotate each credential in its provider console (Google Cloud, Cloudflare, Gmail app password) plus a new `SESSION_SECRET`. **Done when:** no real value appears in the tracked tree or history and every rotated credential is live.
**Priority:** M · **Sources:** SEC C1, EVAL B1, BP Security

### A2 · P0-2
**Title:** Un-track the TLS server key and root CA private key
**Description:** `nginx/ssl/we.key` and `nginx/ssl/rootCA-key.pem` are tracked (`git ls-files` lists them). The server private key allows traffic decryption/injection for the site and the CA private key can sign certificates the deployment would trust — together a complete MITM position for anyone with the repo. `.gitignore` lists `nginx/ssl/` but the files were committed before the rule existed, so the ignore has no effect. The nginx image already regenerates certificates at runtime via `nginx/conf/ssl.sh`, so the committed files are unnecessary. **Fix:** `git rm --cached nginx/ssl/we.key nginx/ssl/rootCA-key.pem nginx/ssl/we.crt nginx/ssl/rootCA.pem`, confirm `nginx/ssl/` stays ignored, and regenerate/invalidate the exposed CA. **Done when:** `git ls-files nginx/ssl` is empty and certificates regenerate on container start.
**Priority:** S · **Sources:** SEC C2, EVAL B1, BP Security

### A3 · P0-3
**Title:** Add Privacy Policy and Terms of Service pages (footer links currently 404)
**Description:** The footer links to `/privacy` and `/terms`, but the routes are commented out (`frontend/src/App.tsx:12-13,115-116`) and no page components exist, so both links land on "Page Not Found". The subject states that missing or inadequate legal pages result in project rejection, and the pages must be reachable and must not be placeholders. **Fix:** create `frontend/src/pages/Privacy.tsx` and `frontend/src/pages/Terms.tsx` with real, non-placeholder content, uncomment the imports and `<Route>` entries, and confirm the footer links (`frontend/src/components/footer.tsx:18-19`) resolve. **Done when:** both URLs render real content and the footer links work.
**Priority:** S · **Sources:** SEC C3, QA cross-ref, EVAL B3, PRD #3

### A4 · P0-4
**Title:** Rewrite README to claim the verified ~15 points and remove false "not implemented" claims
**Description:** `README.md:308-310` claims only 4 of the required 14 points and states that friends, search, the AI interview and the verified badge are "not implemented" — all of them are shipped and working. Because the evaluation reads the README's point count before testing, the README alone risks an "incomplete work" verdict, arguably the single most damaging self-inflicted red flag in the repository. It also has incorrect run steps and a broken `con/PROJECT_EXPLAINED.md` link. **Fix:** rewrite the Modules/point table to the verified ~15 points (framework 2, ORM 1, OAuth 1, WebSockets 2, users-interact 2, std-user-mgmt 2, notifications 1, advanced-search 1, i18n 1, RTL 1, design-system 1), remove the false "not implemented" claims, and fix the run steps and the link. **Done when:** the README's claims match exactly what the demo can show — nothing more, nothing less.
**Priority:** M · **Sources:** SEC C4, EVAL B4, PRD #1, EVAL §5

### A5 · P7-1
**Title:** Ship a real one-command deploy and a root env template
**Description:** The subject requires a single-command containerised deployment, but the README instructs `cp backend/.env.example backend/.env` and that file does not exist (the only template is the root `.env.example`); there is also no single command that brings up db+backend+frontend+nginx, so `docker compose up` alone cannot start the application. **Fix:** add `env`/`up` Make targets that copy the root `.env.example` → `.env` and start the whole stack, and reconcile the README with the actual `docker_compose.yml`. **Done when:** one command starts the whole app unattended, following the README verbatim.
**Priority:** M · **Sources:** ENG §7, ENG §3, EVAL B2, PRD #2

### A6 · P0-6
**Title:** Point the OAuth redirect and frontend URL at HTTPS, not the plain-HTTP backend
**Description:** `.env.example:20-21` sets `GOOGLE_REDIRECT_URI=http://localhost:8000/auth/google/callback` and `FRONTEND_URL=http://localhost:5173`, so the OAuth callback is sent over plain HTTP directly at the backend port, bypassing nginx TLS and the requirement that browser↔backend traffic use HTTPS. **Fix:** set `GOOGLE_REDIRECT_URI=https://localhost:8443/auth/google/callback` and `FRONTEND_URL=https://localhost:8443`. **Done when:** the full OAuth flow goes through nginx over HTTPS.
**Priority:** S · **Sources:** SEC H5

---

## Tier B — the app, the demo or the build visibly breaks

### B1 · P1-1
**Title:** Fix the interview cooldown unit bug (minutes used where hours intended)
**Description:** `backend/app/modules/interview/failure_service.py:62` builds the retry time with `timedelta(minutes=cooldown_hours)`, so a cooldown labelled "1 h" actually lasts about one minute and the on-screen countdown contradicts its own label. The repository's only test (`backend/tests/test_interview_failure.py`) asserts a 24-hour cooldown, so the suite cannot pass against this code by construction. `BASE_COOLDOWN_HOURS` (`:9`) is also `1`, out of line with the documented 24 h base. **Fix:** change to `timedelta(hours=cooldown_hours)` and set `BASE_COOLDOWN_HOURS` to match the documented behaviour. **Done when:** the cooldown lasts hours and the existing test passes.
**Priority:** S · **Sources:** QA B2, ENG §4, ENG #2, EVAL B8, BP Testing

### B2 · P1-2
**Title:** Make the interview gate and the "Verified" badge use one source of truth
**Description:** New and seeded users receive `USERS.interview_status='passed'` (the column default), so the UI renders a "Verified" badge, but `_has_passed_interview` (`backend/app/modules/auth/router.py:160`) computes `interview_passed` from the presence of a passed `InterviewSession`, which seeded users do not have. The route guard (`frontend/src/App.tsx:70`) therefore redirects them to `/interview` while the badge says they are verified — the two disagree for every seeded/new account, so every demo account is bounced out of the app on first load. **Fix:** choose one source of truth — either seed a passed `InterviewSession` for demo users, or stop defaulting the column and derive the badge from the same `interview_passed` computation the guard uses. **Done when:** the gate and the badge agree for every account.
**Priority:** M · **Sources:** QA B1, EVAL B6

### B3 · P1-3
**Title:** Mount the 2FA settings UI (TwoFactorSection is never rendered)
**Description:** `frontend/src/components/setting/TwoFactorSection.tsx` contains full setup/verify/disable logic calling `/auth/2fa/*` and the backend works end-to-end (`auth/router.py:509-590`), but the component is never imported or mounted anywhere (`grep -rn TwoFactorSection frontend/src` returns only its own definition). The entire 2FA feature is therefore unreachable through the product and cannot be demonstrated, and it is also the cheapest module point to recover. **Fix:** import and render the section in `frontend/src/pages/setting.tsx`, passing `enabled`, `hasPassword` and `onStatusChange`. **Done when:** a user can enable and disable 2FA from Settings.
**Priority:** S · **Sources:** QA B3, EVAL B7, PRD #6

### B4 · P1-7
**Title:** Clean the browser console and fix the socket 401 auth race
**Description:** On a normal logged-in load the console logs `Socket error:` (empty message) and the app makes two 401 responses (`/api/chat/conversations`, `/api/chat/notifications`) before the socket auth resolves; roughly 17 `console.*` sites remain across the app, including `console.log('Socket connectd')`. The subject explicitly requires no warnings or errors in the browser console. **Fix:** authenticate the socket before the first fetch (or await auth-ready), retry once, only log `connect_error` when the message is non-empty, and gate/remove the debug logs (e.g. behind `import.meta.env.DEV`). **Done when:** a normal browse produces a clean console with no 401s.
**Priority:** S–M · **Sources:** SEC L3, QA B8, EVAL B5, ENG §5, PRD #5, BP Frontend

### B5 · P7-4
**Title:** Give the frontend a production build path and run the type-check
**Description:** `frontend/Dockerfile` runs `npm run dev` (the Vite dev server, with no type-check) and nginx proxies `location /` to it, so the "containerised" stack is really a dev server — which does not satisfy the containerised-deployment requirement. `tsc -b` is never exercised by the build either. **Fix:** use a multi-stage Dockerfile (`npm run build` → serve `dist/`), run as a non-root user, and point nginx `location /` at the static root (keep Vite for dev via an override file). **Done when:** the frontend image serves a production build.
**Priority:** M · **Sources:** ENG §5, ENG §7, ENG #4, BP Docker, PRD

### B6 · P7-6
**Title:** Fix nginx routing and forwarded headers (/api, /search, X-Forwarded-Proto)
**Description:** `nginx/conf/default.conf:34` proxies a regex that omits `/search` and `/api` entirely, and sets only `X-Forwarded-For`/`X-Real-IP`. Because `frontend/src/api/client.ts:18` prefixes every call with `/api`, those requests fall through to the Vite dev proxy and break as soon as the frontend is a static build (i.e. exactly at evaluation); the backend also cannot see the original scheme. **Fix:** add `X-Forwarded-Proto`/`Host`, add `/search` (and `/notifications`) to the proxied regex, and add a `location /api/` block (or drop the `/api` prefix). **Done when:** the API works identically with and without the Vite proxy.
**Priority:** M · **Sources:** SEC L4, ENG §2, ENG §5, BP Docker

### B7 · P0-5
**Title:** Stop seeding default-password demo accounts on container start
**Description:** `docker_compose.yml:27` runs `python scripts/seed_all.py` on every boot, and `seed_all.py` creates accounts (`alice@test.com`, `bob@test.com`, …) with the password `password123` unless `SEED_PASSWORD` is overridden. Every deployment therefore ships working known-credential accounts — an immediate red flag and a real auth exposure. **Fix:** gate seeding behind `SEED_DEMO_DATA` and require an explicit `SEED_PASSWORD`, and remove the seed call from the default compose command. **Done when:** a normal boot creates no demo accounts and seeding only runs when explicitly enabled with a strong password.
**Priority:** S · **Sources:** SEC C5, EVAL, ENG §7

---

## Tier C — code red flags a strict reviewer will use to fail the defence

### C1 · P1-6
**Title:** Fix the like-race response returning liked=True after a rollback
**Description:** In `backend/app/modules/posts/router.py:100-103`, when two concurrent likes race, the loser hits the unique constraint and rolls back but `liked` stays `True`, so the API response disagrees with the database — a client can be told the like succeeded when it did not. **Fix:** set `liked = False` in the `except IntegrityError` branch. **Done when:** the returned state always matches the persisted state.
**Priority:** S · **Sources:** SEC M8

### C2 · P1-10
**Title:** Delete the duplicate oauth_fail definition (dead first copy)
**Description:** `oauth_fail` is defined twice in `backend/app/modules/auth/router.py` (`:277-281` and `:480-484`). The second definition shadows the first, so the first is dead code, and the two definitions redirect to different targets (`/login?error=` vs `/oauth-error?reason=`), so which behaviour is live is ambiguous. **Fix:** remove the first definition (`:277-281`). **Done when:** only one `oauth_fail` exists.
**Priority:** S · **Sources:** SEC L1, ENG §4

### C3 · P1-11
**Title:** Make registration enumeration-safe
**Description:** `backend/app/modules/auth/router.py:102-104` returns a distinct `409` with `"Username or email already taken"`, allowing an attacker to enumerate existing accounts. Login is already enumeration-safe (constant `DUMMY_HASH` timing defense), so registration is the weak link and the inconsistency itself is noticeable. **Fix:** return a generic message (or a constant 201-shaped response) that does not reveal whether the account exists. **Done when:** valid and taken inputs are indistinguishable to the client.
**Priority:** S · **Sources:** SEC L2

### C4 · P2-1
**Title:** Add the is_participant guard to socket typing/read events
**Description:** `conversation:join` and `message:send` call `ConversationService.is_participant`, but `typing:start`, `typing:stop` and `message:read` (`backend/app/modules/chat/socket_handlers.py:161-196`) do not. A Socket.IO server can emit into any room name, so any authenticated socket can broadcast spoofed "user X is typing"/"user X read this" events into a conversation they are not part of. **Fix:** add the same participant check (plus the interview-status gate) before each emit in the three events. **Done when:** a non-participant's typing/read emits produce no event.
**Priority:** S · **Sources:** SEC H1, ENG §2, ENG #4

### C5 · P2-2
**Title:** Require re-authentication (password or TOTP) for account deletion
**Description:** `backend/app/modules/auth/router.py:187-208` has the password check commented out — only the literal confirmation string `"Delete Account"` is required. A stolen access token is therefore enough to irreversibly delete the account, and Google-only accounts have no password path at all. **Fix:** re-enable the password check, require a TOTP code for accounts without a password, add `password`/`code` back to the `deletes` schema, and revoke the socket session list on delete. **Done when:** deletion requires a second factor.
**Priority:** M · **Sources:** SEC H2, ENG §4

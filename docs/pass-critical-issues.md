# ft_transcendence — Pass-critical issue catalogue (the 33 "Before push" tasks)

**Purpose.** One issue per pass-critical task — the items that decide whether the project passes.
Each has a ready-to-paste **Title** and **Description**. These are the "Before push" lane of
`docs/issues-by-owner.md`; do all of them before pushing.

**Sources.** `docs/review.md` → `docs/to-do-from-review.md` → `docs/issues-by-owner.md` /
`docs/must-fix-issues.md`.

**Conventions.** Heading = task id. **Priority** = effort (`S` ≤ 1 h · `M` half-day · `L` ≥ 1 day).
**Owner** = the member who should fix it. `🔗` = already filed on GitHub. **Sources** = ids from
`docs/review.md`.

**Counts:** abrami 13 · anel-men 10 · ayoakouh 4 · melkess 3 · Deploy 3 = **33**.

---

## abrami — Auth, Profiles, Posts & Feed (BE); Auth, Profiles, i18n & RTL (FE)

### P0-1
**Title:** Purge and rotate all committed secrets (auth-bypass exposure)
**Description:** `.env.example` is tracked and contains live credentials — `SESSION_SECRET`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `EMAIL_PASSWORD` and `GOOGLE_CLIENT_SECRET`. `l_env.py` loads `SESSION_SECRET` as the JWT signing key and `auth/totp.py` derives the TOTP encryption key from it, so anyone with repository access can forge access/refresh tokens and decrypt every stored 2FA seed; the other credentials are directly abusable. The values are in git history, so deleting the file is not enough. **Fix:** replace every real value in `.env.example` with placeholders, purge the values from history (`git filter-repo`/BFG), and rotate each credential in its provider console plus a new `SESSION_SECRET`. **Done when:** no real value appears in the tracked tree or history and every rotated credential is live.
**Owner:** abrami (lead; Cloudflare → ayoakouh, email → melkess) · **Priority:** M · **Sources:** SEC C1, EVAL B1, BP Security

### P0-2
**Title:** Un-track the TLS server key and root CA private key (MITM exposure)
**Description:** `nginx/ssl/we.key` and `nginx/ssl/rootCA-key.pem` are tracked (`git ls-files` lists them). The server private key allows traffic decryption/injection for the site and the CA private key can sign certificates the deployment would trust — together a complete MITM position for anyone with the repo. `.gitignore` lists `nginx/ssl/` but the files were committed before the rule existed, so the ignore has no effect. **Fix:** `git rm --cached nginx/ssl/we.key nginx/ssl/rootCA-key.pem nginx/ssl/we.crt nginx/ssl/rootCA.pem`, confirm `nginx/ssl/` stays ignored, and regenerate/invalidate the exposed CA. **Done when:** `git ls-files nginx/ssl` is empty and certificates regenerate on container start.
**Owner:** abrami · **Priority:** S · **Sources:** SEC C2, EVAL B1, BP Security

### P0-3
**Title:** Add Privacy Policy and Terms of Service pages (currently 404)
**Description:** The footer links to `/privacy` and `/terms`, but the routes are commented out (`frontend/src/App.tsx:12-13,115-116`) and no page components exist, so both land on "Page Not Found". The subject states that missing or inadequate legal pages result in project rejection, and the pages must be reachable and must not be placeholders. **Fix:** create `frontend/src/pages/Privacy.tsx` and `frontend/src/pages/Terms.tsx` with real content, uncomment the imports and `<Route>` entries, and confirm the footer links (`frontend/src/components/footer.tsx:18-19`) resolve. **Done when:** both URLs render real content and the footer links work.
**Owner:** abrami · 🔗 GitHub — **Assignee: abrami** · **Priority:** S · **Sources:** SEC C3, QA cross-ref, EVAL B3, PRD #3

### P0-4
**Title:** Rewrite README to claim the verified ~15 points and drop false "not implemented" claims
**Description:** `README.md:308-310` claims only 4 of the required 14 points and states that friends, search, the AI interview and the verified badge are "not implemented" — all are shipped and working. The evaluation reads the README's point count before testing, so the README alone risks an "incomplete work" verdict. It also has incorrect run steps and a broken `con/PROJECT_EXPLAINED.md` link. **Fix:** rewrite the Modules/point table to the verified ~15 points (framework 2, ORM 1, OAuth 1, WebSockets 2, users-interact 2, std-user-mgmt 2, notifications 1, advanced-search 1, i18n 1, RTL 1, design-system 1), remove the false claims, and fix the run steps and link. **Done when:** the README's claims match exactly what the demo can show.
**Owner:** abrami · **Priority:** M · **Sources:** SEC C4, EVAL B4, PRD #1, EVAL §5

### P0-6
**Title:** Point the OAuth redirect and frontend URL at HTTPS, not the plain-HTTP backend
**Description:** `.env.example:20-21` sets `GOOGLE_REDIRECT_URI=http://localhost:8000/auth/google/callback` and `FRONTEND_URL=http://localhost:5173`, so the OAuth callback is sent over plain HTTP directly at the backend port, bypassing nginx TLS and the requirement that browser↔backend traffic use HTTPS. **Fix:** set `GOOGLE_REDIRECT_URI=https://localhost:8443/auth/google/callback` and `FRONTEND_URL=https://localhost:8443`. **Done when:** the full OAuth flow goes through nginx over HTTPS.
**Owner:** abrami · **Priority:** S · **Sources:** SEC H5

### P1-6
**Title:** Fix the like-race response returning liked=True after a rollback
**Description:** In `backend/app/modules/posts/router.py:100-103`, when two concurrent likes race, the loser hits the unique constraint and rolls back but `liked` stays `True`, so the API response disagrees with the database — a client can be told the like succeeded when it did not. **Fix:** set `liked = False` in the `except IntegrityError` branch. **Done when:** the returned state always matches the persisted state.
**Owner:** abrami · 🔗 GitHub — **Assignee: abrami** · **Priority:** S · **Sources:** SEC M8

### P1-9
**Title:** Remove the "GU" avatar flash before auth resolves
**Description:** On a hard reload while logged in, the header briefly renders the fallback initials "GU" before the real avatar loads, which looks broken during a demo. **Fix:** render a skeleton/blank until the user is known. **Done when:** no literal fallback initials flash on load.
**Owner:** abrami · **Priority:** S · **Sources:** QA B9

### P1-10
**Title:** Delete the duplicate oauth_fail definition (dead first copy)
**Description:** `oauth_fail` is defined twice in `backend/app/modules/auth/router.py` (`:277-281` and `:480-484`). The second definition shadows the first, so the first is dead code, and the two redirect to different targets (`/login?error=` vs `/oauth-error?reason=`), so which behaviour is live is ambiguous. **Fix:** remove the first definition (`:277-281`). **Done when:** only one `oauth_fail` exists.
**Owner:** abrami · 🔗 GitHub — **Assignee: abrami** · **Priority:** S · **Sources:** SEC L1, ENG §4

### P1-11
**Title:** Make registration enumeration-safe
**Description:** `backend/app/modules/auth/router.py:102-104` returns a distinct `409` with `"Username or email already taken"`, allowing an attacker to enumerate existing accounts. Login is already enumeration-safe (constant `DUMMY_HASH` timing defense), so registration is the weak link and the inconsistency is itself noticeable. **Fix:** return a generic message (or a constant 201-shaped response) that does not reveal whether the account exists. **Done when:** valid and taken inputs are indistinguishable to the client.
**Owner:** abrami · 🔗 GitHub — **Assignee: abrami** · **Priority:** S · **Sources:** SEC L2

### P2-2
**Title:** Require re-authentication (password or TOTP) for account deletion
**Description:** `backend/app/modules/auth/router.py:187-208` has the password check commented out — only the literal confirmation string `"Delete Account"` is required. A stolen access token is therefore enough to irreversibly delete the account, and Google-only accounts have no password path at all. **Fix:** re-enable the password check, require a TOTP code for accounts without a password, add `password`/`code` back to the `deletes` schema, and revoke the socket session list on delete. **Done when:** deletion requires a second factor.
**Owner:** abrami · 🔗 GitHub — **Assignee: abrami** · **Priority:** M · **Sources:** SEC H2, ENG §4

### P2-5
**Title:** Make rate limiting see the real client via proxy headers
**Description:** `get_remote_address` reads `request.client.host`, but uvicorn is started without `--proxy-headers`, so behind nginx every request arrives from `127.0.0.1`. The 5/minute auth limits then become a **global** 5/minute for the whole site (a trivial DoS), while a distributed attacker is not slowed. **Fix:** start uvicorn with `--proxy-headers --forwarded-allow-ips='*'` (safe only because nginx is the sole ingress) and verify by logging `get_remote_address`. **Done when:** the limiter keys on the real client IP.
**Owner:** abrami · 🔗 GitHub — **Assignee: abrami** · **Priority:** S · **Sources:** SEC H4, ENG §7

### P2-7
**Title:** Re-encode uploaded avatars to strip polyglot/EXIF payloads
**Description:** The upload path checks the extension whitelist and magic bytes and streams with a 5 MB cap, but stores the file as-is. A file that starts with valid image bytes but contains an embedded script/EXIF payload could still be served from `/uploads`. **Fix:** after the magic-byte check, decode and re-encode the image with Pillow before storing, which also strips EXIF. **Done when:** only real, normalized images are stored.
**Owner:** abrami · 🔗 GitHub — **Assignee: abrami** · **Priority:** S · **Sources:** SEC clean check, BP Security, ENG #10

### P2-9
**Title:** Centralize config in Pydantic BaseSettings and drop the os.environ rewrite
**Description:** `l_env.py:8-14` mutates `os.environ` at import to work around `.env` keys with spaces, and `interview/ai_service.py:26-27` reads `os.getenv("CLOUDFLARE_*")` directly, bypassing `l_env`. There is no single component that owns configuration. **Fix:** introduce one typed Pydantic `BaseSettings` object, read it once, and inject it everywhere; remove the `os.environ` surgery and direct `getenv` reads. **Done when:** config is parsed/validated in one place and missing values fail at startup.
**Owner:** abrami (coordinate ayoakouh) · 🔗 GitHub — **Assignee: abrami** · **Priority:** M · **Sources:** BP Backend config

---

## anel-men — Chat & Notifications (BE + FE); Posts & Feed and AI Interview (FE)

### P1-4
**Title:** Add feed pagination / load-more (feed is hard-capped at 20 posts)
**Description:** `FeedPage.tsx` requests the default page of 20 posts and never requests another, so with more than 20 posts the rest are unreachable from `/feed`. The backend already supports `?limit=&offset=` (`backend/app/modules/posts/router.py:28`). **Fix:** add an offset-based "Load more" (or an IntersectionObserver infinite scroll) using the existing parameters. **Done when:** the feed can reach all posts.
**Owner:** anel-men · 🔗 GitHub — **Assignee: anel-men** · **Priority:** S · **Sources:** QA B4, PRD #7

### P1-5
**Title:** Unify PostCard and show edit/delete on feed, explore and detail
**Description:** There are two divergent `PostCard` components — `components/post/PostCard.tsx` (feed/explore, no actions) and `components/posts/PostCard.tsx` (profile, has edit/delete). As a result an author cannot edit or delete their own post from `/post/:id` or the feed, only from the profile. **Fix:** collapse to one `PostCard` and pass an `isOwner` prop so every surface exposes the author controls. **Done when:** edit/delete are available on feed, explore and detail for the post owner.
**Owner:** anel-men · 🔗 GitHub — **Assignee: anel-men** · **Priority:** M · **Sources:** QA B5, ENG §1, PRD #1

### P1-7
**Title:** Clean the browser console and fix the socket 401 auth race
**Description:** On a normal logged-in load the console logs `Socket error:` (empty message) and the app makes two 401 responses (`/api/chat/conversations`, `/api/chat/notifications`) before the socket auth resolves; roughly 17 `console.*` sites remain, including `console.log('Socket connectd')`. The subject explicitly requires no warnings or errors in the console. **Fix:** authenticate the socket before the first fetch (or await auth-ready), retry once, only log `connect_error` when the message is non-empty, and gate/remove the debug logs (e.g. behind `import.meta.env.DEV`). **Done when:** a normal browse produces a clean console with no 401s.
**Owner:** anel-men · 🔗 GitHub — **Assignee: anel-men** · **Priority:** S–M · **Sources:** SEC L3, QA B8, EVAL B5, ENG §5, PRD #5, BP Frontend

### P1-8
**Title:** Update the chat conversation row (preview + unread) live on a new message
**Description:** When a message arrives in a conversation that is not currently open, only the global sidebar badge updates live; the affected conversation row keeps its old preview text and unread count until a page reload. **Fix:** patch the affected conversation's preview and per-item unread on `message:new`. **Done when:** a new message updates the correct row without a reload.
**Owner:** anel-men · 🔗 GitHub — **Assignee: anel-men** · **Priority:** M · **Sources:** QA B7, ENG §5

### P1-12
**Title:** Persist message read state (message:read never writes is_read)
**Description:** The `message:read` socket event emits `unread:update` but never writes `is_read` to the database, so read state is lost on reload. The single `Message.is_read` boolean also cannot represent per-user read state for any non-two-party case. **Fix:** add a durable read receipt (`MessageRead(message_id, user_id, read_at)` table) or remove the event honestly. **Done when:** read state survives a reload (or the feature is gone).
**Owner:** anel-men · 🔗 GitHub — **Assignee: anel-men** · **Priority:** M · **Sources:** ENG §2, §3

### P1-13
**Title:** Handle message send during a network drop (no ack, silent loss)
**Description:** `message:send` has no delivery ack, no queue and no optimistic/rollback path, so a send during a connection drop is silently lost with no feedback. Feedback is also inconsistent: the non-participant path silently `return`s while the failed-interview gate emits `message:error`. **Fix:** add delivery feedback (ack/optimistic state/rollback) and make the failure paths consistently emit `message:error`. **Done when:** a send that cannot be delivered tells the user.
**Owner:** anel-men · 🔗 GitHub — **Assignee: anel-men** · **Priority:** M · **Sources:** ENG §2, §4

### P1-14
**Title:** Validate chat message content length and type
**Description:** `MessageCreate` (`backend/app/modules/chat/schemas.py:4-5`) is unconstrained, and the socket handler (`socket_handlers.py:114-135`) stores `data["content"]` straight into a `Text` column with no bound. Unlike posts/comments, messages are unrestricted, so a client can write multi-megabyte messages (storage bloat / cheap DoS). **Fix:** constrain the schema (`Field(min_length=1, max_length=4000)` + strip validator) and enforce the same server-side in the socket handler. **Done when:** over-long/empty messages are rejected on both paths.
**Owner:** anel-men · 🔗 GitHub — **Assignee: anel-men** · **Priority:** S · **Sources:** SEC M3, BP Security

### P1-15
**Title:** Validate message-history pagination parameters
**Description:** `get_conversation_messages` (`backend/app/modules/chat/router.py:72-73`) accepts any integer `limit`/`offset`, so `limit=-1` or a huge `offset` raises at the DB layer or forces expensive scans. **Fix:** use `Query(50, ge=1, le=200)` and `Query(0, ge=0)`. **Done when:** out-of-range values are rejected with 422.
**Owner:** anel-men · 🔗 GitHub — **Assignee: anel-men** · **Priority:** S · **Sources:** SEC M6

### P2-1
**Title:** Add the is_participant guard to socket typing/read events
**Description:** `conversation:join` and `message:send` call `ConversationService.is_participant`, but `typing:start`, `typing:stop` and `message:read` (`backend/app/modules/chat/socket_handlers.py:161-196`) do not. A Socket.IO server can emit into any room name, so any authenticated socket can broadcast spoofed "user X is typing"/"user X read this" events into a conversation they are not part of. **Fix:** add the same participant check (plus the interview-status gate) before each emit in the three events. **Done when:** a non-participant's typing/read emits produce no event.
**Owner:** anel-men · 🔗 GitHub — **Assignee: anel-men** · **Priority:** S · **Sources:** SEC H1, ENG §2, ENG #4

### P2-4
**Title:** Remove the JWT query-string fallback on socket connect
**Description:** `backend/app/modules/chat/socket_handlers.py:31-35` accepts the access token from `?token=` in addition to the handshake `auth` payload. Query strings are logged by nginx, proxies and browsers, leaking the credential; the frontend already sends the token in `auth` (`frontend/src/api/socket.ts:17-18`). **Fix:** remove the query fallback and require `auth["token"]`. **Done when:** tokens never appear in the socket URL.
**Owner:** anel-men · 🔗 GitHub — **Assignee: anel-men** · **Priority:** S · **Sources:** SEC M7, BP Real-time

---

## ayoakouh — Friends (BE + FE); AI Interview (backend)

### P0-5
**Title:** Stop seeding default-password demo accounts on container start
**Description:** `docker_compose.yml:27` runs `python scripts/seed_all.py` on every boot, and `seed_all.py` creates accounts (`alice@test.com`, `bob@test.com`, …) with the password `password123` unless `SEED_PASSWORD` is overridden. Every deployment therefore ships working known-credential accounts. **Fix:** gate seeding behind `SEED_DEMO_DATA` and require an explicit `SEED_PASSWORD`, and remove the seed call from the default compose command. **Done when:** a normal boot creates no demo accounts and seeding only runs when explicitly enabled with a strong password.
**Owner:** ayoakouh · **Priority:** S · **Sources:** SEC C5, EVAL, ENG §7

### P1-2
**Title:** Make the interview gate and the "Verified" badge use one source of truth
**Description:** New and seeded users get `USERS.interview_status='passed'` (column default), so the UI renders a "Verified" badge, but `_has_passed_interview` (`backend/app/modules/auth/router.py:160`) computes `interview_passed` from the presence of a passed `InterviewSession`, which seeded users don't have. The route guard (`frontend/src/App.tsx:70`) therefore redirects them to `/interview` while the badge says they're verified — every seeded/new account is bounced out of the app on first load. **Fix:** pick one source of truth — seed a passed `InterviewSession` for demo users, or stop defaulting the column and derive the badge from the same `interview_passed` computation the guard uses. **Done when:** the gate and the badge agree for every account.
**Owner:** ayoakouh (with abrami) · **Priority:** M · **Sources:** QA B1, EVAL B6

### P1-1
**Title:** Fix the interview cooldown unit bug (minutes used where hours intended)
**Description:** `backend/app/modules/interview/failure_service.py:62` builds the retry time with `timedelta(minutes=cooldown_hours)`, so a cooldown labelled "1h" actually lasts ~1 minute, and the on-screen countdown contradicts its own label. The repository's only test (`backend/tests/test_interview_failure.py`) expects a 24-hour cooldown, so the suite cannot pass against this code. `BASE_COOLDOWN_HOURS` (`:9`) is also `1`, out of line with the documented 24 h base. **Fix:** change to `timedelta(hours=cooldown_hours)` and set `BASE_COOLDOWN_HOURS` to match the documented behaviour. **Done when:** the cooldown is hours long and the existing test passes.
**Owner:** ayoakouh (countdown UI: melkess) · **Priority:** S · **Sources:** QA B2, ENG §4, ENG #2, EVAL B8, BP Testing

### P2-8
**Title:** Harden the AI interview path (timeouts, retry, no LLM-decided auth gate)
**Description:** `evaluate_answers` calls Cloudflare over raw `urllib` with no timeout, no retry and no circuit breaker, so a hung request holds the worker. Worse, the LLM decides pass/fail from user-authored text, making the verification gate prompt-injectable — a user can pass by injecting instructions. **Fix:** add timeouts, a retry/circuit-breaker and a deterministic fallback, and treat the LLM as advisory rather than the authorization decision. **Done when:** a slow/failing LLM cannot hang the app, and passing the gate cannot be forced by prompt injection.
**Owner:** ayoakouh · 🔗 GitHub — **Assignee: ayoakouh** · **Priority:** M · **Sources:** ENG §4, ENG #10

---

## melkess — Advanced search, 2FA, online status; AI Interview failure page

### P1-3
**Title:** Mount the 2FA settings UI (TwoFactorSection is never rendered)
**Description:** `frontend/src/components/setting/TwoFactorSection.tsx` contains full setup/verify/disable logic calling `/auth/2fa/*` and the backend works end-to-end (`auth/router.py:509-590`), but the component is never imported or mounted (`grep -rn TwoFactorSection frontend/src` returns only its own definition). The entire 2FA feature is unreachable through the product, and it is also the cheapest module point to recover. **Fix:** import and render the section in `frontend/src/pages/setting.tsx`, passing `enabled`, `hasPassword` and `onStatusChange`. **Done when:** a user can enable/disable 2FA from Settings.
**Owner:** melkess · 🔗 GitHub — **Assignee: melkess** · **Priority:** S · **Sources:** QA B3, EVAL B7, PRD #6

### P2-3
**Title:** Give TOTP a dedicated encryption key instead of deriving it from the JWT secret
**Description:** `backend/app/modules/auth/totp.py:14-19` falls back to `SHA256("verity-totp:" + SESSION_SECRET)` when `TOTP_ENCRYPTION_KEY` is unset, coupling 2FA secret confidentiality to the JWT signing key. Rotating the JWT secret would make existing TOTP enrolments undecryptable, and the leaked `SESSION_SECRET` (P0-1) decrypts every stored seed. **Fix:** fail closed when `TOTP_ENCRYPTION_KEY` is unset; add the key to `.env`/`.env.example`. **Done when:** TOTP encryption no longer depends on `SESSION_SECRET`.
**Owner:** melkess · 🔗 GitHub — **Assignee: melkess** · **Priority:** S · **Sources:** SEC M4, BP Security

### P2-6
**Title:** Extend rate limiting to mutating/expensive endpoints and add a 2FA lockout counter
**Description:** Only the auth and search routes are rate-limited. Posts/comments, chat sends, friend requests and especially `POST /interview/sessions` (which triggers a **paid** external LLM call) are unbounded, so one script can spam notifications or burn the Cloudflare quota. The 2FA challenge also has no explicit "too many attempts" counter. **Fix:** add `@limiter.limit(...)` to the mutating/expensive endpoints and add a lockout counter to the 2FA challenge. **Done when:** abusive rates are throttled and the LLM endpoint has a budget.
**Owner:** melkess (coordinate endpoint owners) · 🔗 GitHub — **Assignee: melkess** · **Priority:** M · **Sources:** BP Security, ENG §4

---

## Deploy — shared

### P7-1
**Title:** Ship a real one-command deploy and a root env template
**Description:** The subject requires a single-command containerised deployment, but the README's `cp backend/.env.example backend/.env` points at a file that does not exist (the only template is the root `.env.example`), and there is no single command that brings up db+backend+frontend+nginx, so `docker compose up` alone cannot start the app. **Fix:** add `env`/`up` Make targets that copy the root `.env.example` → `.env` and start the whole stack, and reconcile the README with the actual compose file. **Done when:** one command starts the whole app unattended.
**Owner:** deploy (lead nominated in standup) · **Priority:** M · **Sources:** ENG §7, ENG §3, EVAL B2, PRD #2

### P7-4
**Title:** Give the frontend a production build path and run the type-check
**Description:** `frontend/Dockerfile` runs `npm run dev` (the Vite dev server, no type-check) and nginx proxies `location /` to it, so the "containerised" stack is really a dev server, and `tsc -b` is never exercised. This does not satisfy the containerised-deployment requirement. **Fix:** use a multi-stage Dockerfile (`npm run build` → serve `dist/`), run as a non-root user, and point nginx `location /` at the static root (keep Vite for dev via an override). **Done when:** the frontend image serves a production build.
**Owner:** deploy (frontend lead abrami) · **Priority:** M · **Sources:** ENG §5, §7, ENG #4, BP Docker, PRD

### P7-6
**Title:** Fix nginx routing and forwarded headers (/api, /search, X-Forwarded-Proto)
**Description:** `nginx/conf/default.conf:34` proxies a regex that omits `/search` and `/api` entirely, and sets only `X-Forwarded-For`/`X-Real-IP`. Because `frontend/src/api/client.ts:18` prefixes every call with `/api`, those requests fall through to the Vite dev proxy and break as soon as the frontend is a static build (i.e. exactly at evaluation); the backend also can't see the original scheme. **Fix:** add `X-Forwarded-Proto`/`Host`, add `/search` (and `/notifications`) to the proxied regex, and add a `location /api/` block (or drop the `/api` prefix). **Done when:** the API works identically with and without the Vite proxy.
**Owner:** deploy (melkess `/search`, anel-men `/api`) · **Priority:** M · **Sources:** SEC L4, ENG §2, ENG §5, BP Docker

# ft_transcendence — Issue catalogue (derived from `docs/to-do-from-review.md`)

**Purpose.** One issue per task in `docs/to-do-from-review.md`, each with a ready-to-paste
**Title** and **Description**. Copy them into your tracker (GitHub/GitLab/Jira) as-is.

**Conventions.** The heading id matches the to-do task id. `Priority` copies the effort tag
(`S` ≤ 1 h · `M` half-day · `L` ≥ 1 day). `Sources` lists the ids from `docs/review.md`.

---

## Phase 0 — Evaluation blockers & security incidents

### P0-1
**Title:** Purge and rotate all committed secrets
**Description:** `.env.example` is tracked and contains **live** values — `SESSION_SECRET`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `EMAIL_PASSWORD` and `GOOGLE_CLIENT_SECRET`. Because `l_env.py` loads `SESSION_SECRET` as the JWT signing key and derives the TOTP key from it, anyone with repo access can forge access/refresh tokens and decrypt stored 2FA secrets; the other credentials are directly abusable. This is a full auth bypass and it is in git history.
**Task:** Replace every real value in `.env.example` with placeholders, purge the values from history (`git filter-repo`/BFG), and rotate each credential in its provider console (Google Cloud, Cloudflare, Gmail app password) plus a new `SESSION_SECRET`.
**Done when:** no real value appears in the tracked tree or history, and all rotated credentials are live.
**Priority:** M · **Sources:** SEC C1, EVAL B1, BP Security

### P0-2
**Title:** Un-track the TLS server key and root CA private key
**Description:** `nginx/ssl/we.key` and `nginx/ssl/rootCA-key.pem` are tracked (`git ls-files` lists them). The server key allows traffic decryption/injection for the site, and the CA key can sign trusted certificates — a complete MITM position. `.gitignore` lists `nginx/ssl/` but the files were committed before the rule existed, so the ignore does nothing. The nginx image already regenerates certs at runtime (`nginx/conf/ssl.sh`), so the committed files are unnecessary.
**Task:** `git rm --cached nginx/ssl/we.key nginx/ssl/rootCA-key.pem nginx/ssl/we.crt nginx/ssl/rootCA.pem`; confirm `nginx/ssl/` stays ignored; regenerate/invalidate the exposed CA.
**Done when:** `git ls-files nginx/ssl` is empty and certs regenerate on container start.
**Priority:** S · **Sources:** SEC C2, EVAL B1, BP Security

### P0-3
**Title:** Add Privacy Policy and Terms of Service pages (currently 404)
**Description:** The footer links resolve to `/privacy` and `/terms`, but the routes are commented out (`frontend/src/App.tsx:12-13,115-116`) and no page components exist, so both land on "Page Not Found". The subject states that missing or inadequate legal pages **result in project rejection**, and the pages must be reachable and must not be placeholders.
**Task:** Create `frontend/src/pages/Privacy.tsx` and `Terms.tsx` with real content, uncomment the imports and `<Route>` entries, and confirm the footer links (`frontend/src/components/footer.tsx:18-19`) resolve.
**Done when:** both URLs render real content and the footer links work.
**Priority:** S · **Sources:** SEC C3, QA cross-ref, EVAL B3, PRD #3

### P0-4
**Title:** Rewrite README to claim the verified ~15 points and remove false "not implemented" claims
**Description:** `README.md:308-310` claims only **4 of the required 14 points** and says friends, search, the AI interview and the verified badge are "not implemented" — all are shipped and working. The evaluation reads the README's point count before testing, so the README alone risks an "incomplete work" flag. It also has wrong run steps and a broken `con/PROJECT_EXPLAINED.md` link.
**Task:** Rewrite the Modules/point table to the verified ~15 (framework 2, ORM 1, OAuth 1, WebSockets 2, users-interact 2, std-user-mgmt 2, notifications 1, advanced-search 1, i18n 1, RTL 1, design-system 1), remove the false "not implemented" claims, fix the run steps and the link.
**Done when:** the README's claims match what the demo can show, nothing more.
**Priority:** M · **Sources:** SEC C4, EVAL B4, PRD #1

### P0-5
**Title:** Stop seeding default-password demo accounts on container start
**Description:** `docker_compose.yml:27` runs `python scripts/seed_all.py` on every boot, and `seed_all.py` creates accounts (`alice@test.com`, `bob@test.com`, …) with the password `password123` unless `SEED_PASSWORD` is overridden. Every deployment therefore ships working known-credential accounts.
**Task:** Gate seeding behind `SEED_DEMO_DATA` and require an explicit `SEED_PASSWORD`; remove the seed call from the default compose command.
**Done when:** a normal boot creates no demo accounts, and seeding only runs when explicitly enabled with a strong password.
**Priority:** S · **Sources:** SEC C5, EVAL, ENG §7

### P0-6
**Title:** Point OAuth redirect and frontend URL at HTTPS, not the plain-HTTP backend
**Description:** `.env.example:20-21` sets `GOOGLE_REDIRECT_URI=http://localhost:8000/auth/google/callback` and `FRONTEND_URL=http://localhost:5173`, so the OAuth callback is sent over plain HTTP straight at the backend port and bypasses nginx TLS. The subject requires browser↔backend traffic to use HTTPS.
**Task:** Set `GOOGLE_REDIRECT_URI=https://localhost:8443/auth/google/callback` and `FRONTEND_URL=https://localhost:8443`.
**Done when:** the OAuth flow goes through nginx over HTTPS.
**Priority:** S · **Sources:** SEC H5

---

## Phase 1 — Correctness bugs

### P1-1
**Title:** Fix the interview cooldown unit bug (minutes used where hours intended)
**Description:** `backend/app/modules/interview/failure_service.py:62` builds the retry time with `timedelta(minutes=cooldown_hours)`, so a cooldown labelled "1h" actually lasts ~1 minute, and the on-screen countdown contradicts its own label. The repository's only test expects **hours**, so the suite cannot pass against this code. `BASE_COOLDOWN_HOURS` (`:9`) is also `1`, out of line with the documented 24 h base.
**Task:** Change to `timedelta(hours=cooldown_hours)` and set `BASE_COOLDOWN_HOURS` to match the documented behaviour.
**Done when:** the cooldown is hours long and `backend/tests/test_interview_failure.py` passes.
**Priority:** S · **Sources:** QA B2, ENG §4/#2, EVAL B8, BP Testing

### P1-2
**Title:** Make the interview gate and the "Verified" badge use one source of truth
**Description:** New and seeded users get `USERS.interview_status='passed'` (column default), so the UI renders a "Verified" badge, but `_has_passed_interview` (`auth/router.py:160`) computes `interview_passed` from the presence of a passed `InterviewSession`, which seeded users don't have. The route guard (`App.tsx:70`) therefore redirects them to `/interview` while the badge says they're verified — the two disagree for every seeded/new account.
**Task:** Pick one source of truth — either seed a passed `InterviewSession` for demo users, or stop defaulting the column and derive the badge from the same `interview_passed` computation the guard uses.
**Done when:** the gate and the badge agree for every account.
**Priority:** M · **Sources:** QA B1, EVAL B6

### P1-3
**Title:** Mount the 2FA settings UI (TwoFactorSection is never rendered)
**Description:** `frontend/src/components/setting/TwoFactorSection.tsx` contains full setup/verify/disable logic calling `/auth/2fa/*`, and the backend works end-to-end, but the component is never imported or mounted (`grep -rn TwoFactorSection frontend/src` returns only its own definition). The entire 2FA feature is therefore unreachable through the product, and it is also the cheapest +1 module.
**Task:** Import and render the section in `frontend/src/pages/setting.tsx`, passing `enabled`, `hasPassword` and `onStatusChange`.
**Done when:** a user can enable/disable 2FA from Settings.
**Priority:** S · **Sources:** QA B3, EVAL B7, PRD #6

### P1-4
**Title:** Add feed pagination / load-more (feed is hard-capped at 20 posts)
**Description:** `FeedPage.tsx` requests the default page of 20 posts and never requests another, so with more than 20 posts the rest are unreachable from `/feed`. The backend already supports `?limit=&offset=` (`backend/app/modules/posts/router.py:28`).
**Task:** Add an offset-based "Load more" (or an IntersectionObserver infinite scroll) using the existing parameters.
**Done when:** the feed can reach all posts.
**Priority:** S · **Sources:** QA B4, PRD #7

### P1-5
**Title:** Unify PostCard and show edit/delete on feed, explore and detail
**Description:** There are two divergent `PostCard` components — `components/post/PostCard.tsx` (feed/explore, no actions) and `components/posts/PostCard.tsx` (profile, has edit/delete). As a result, an author cannot edit or delete their own post from `/post/:id` or the feed, only from the profile.
**Task:** Collapse to one `PostCard` and pass an `isOwner` prop so every surface exposes the author controls.
**Done when:** edit/delete are available on feed, explore and detail for the post owner.
**Priority:** M · **Sources:** QA B5, ENG §1, PRD #1

### P1-6
**Title:** Fix like-race response returning liked=True after a rollback
**Description:** In `backend/app/modules/posts/router.py:100-103`, when two concurrent likes race, the loser hits the unique constraint and rolls back but `liked` stays `True`, so the response disagrees with the database.
**Task:** Set `liked = False` in the `except IntegrityError` branch.
**Done when:** the returned state always matches the persisted state.
**Priority:** S · **Sources:** SEC M8

### P1-7
**Title:** Clean the browser console and fix the socket 401 auth race
**Description:** On a normal logged-in load the console logs `Socket error:` (empty message) and the app makes two 401s (`/api/chat/conversations`, `/api/chat/notifications`) before the socket auth resolves. There are ~17 `console.*` sites across the app, including `console.log('Socket connectd')`. The subject explicitly requires no warnings or errors in the console.
**Task:** Authenticate the socket before the first fetch (or await auth-ready), retry once, only log `connect_error` when the message is non-empty, and gate/remove the debug logs (e.g. behind `import.meta.env.DEV`).
**Done when:** a normal browse produces a clean console with no 401s.
**Priority:** S–M · **Sources:** SEC L3, QA B8, EVAL B5, ENG §5, PRD #5

### P1-8
**Title:** Update the chat conversation row (preview + unread) live on a new message
**Description:** When a message arrives in a conversation that is not currently open, only the global sidebar badge updates live; the affected conversation row keeps its old preview text and unread count until a page reload.
**Task:** Patch the affected conversation's preview and per-item unread on `message:new`.
**Done when:** a new message updates the correct row without a reload.
**Priority:** M · **Sources:** QA B7, ENG §5

### P1-9
**Title:** Remove the "GU" avatar flash before auth resolves
**Description:** On a hard reload while logged in, the header avatar briefly renders the fallback initials "GU" before swapping to the real avatar.
**Task:** Render a skeleton/blank until the user is known.
**Done when:** no literal fallback initials flash on load.
**Priority:** S · **Sources:** QA B9

### P1-10
**Title:** Delete the duplicate oauth_fail definition (dead first copy)
**Description:** `oauth_fail` is defined twice in `backend/app/modules/auth/router.py` (`:277-281` and `:480-484`). The second shadows the first, so the first is dead code and the two definitions redirect to different targets (`/login?error=` vs `/oauth-error?reason=`).
**Task:** Remove the first definition (`:277-281`).
**Done when:** only one `oauth_fail` exists.
**Priority:** S · **Sources:** SEC L1, ENG §4

### P1-11
**Title:** Make registration enumeration-safe
**Description:** `backend/app/modules/auth/router.py:102-104` returns a distinct `409` with `"Username or email already taken"`, letting an attacker enumerate existing accounts. Login is already enumeration-safe (constant `DUMMY_HASH`), so registration is the weak link.
**Task:** Return a generic message (or a constant 201-shaped response) that does not reveal whether the account exists.
**Done when:** valid vs. taken inputs are indistinguishable to the client.
**Priority:** S · **Sources:** SEC L2

### P1-12
**Title:** Persist message read state (message:read never writes is_read)
**Description:** The `message:read` socket event emits `unread:update` but never writes `is_read` to the database, so read state is lost on reload. The single `Message.is_read` boolean also can't represent per-user read state for any non-two-party case.
**Task:** Add a durable read receipt (`MessageRead(message_id, user_id, read_at)` table) or remove the event honestly.
**Done when:** read state survives a reload (or the feature is gone).
**Priority:** M · **Sources:** ENG §2, ENG §3

### P1-13
**Title:** Handle message send during a network drop (no ack, silent loss)
**Description:** `message:send` has no delivery ack, no queue, and no optimistic/rollback path, so a send during a connection drop is silently lost with no feedback. Feedback is also inconsistent: the non-participant path silently `return`s while the failed-interview gate emits `message:error`.
**Task:** Add delivery feedback (ack/optimistic state/rollback) and make the failure paths consistently emit `message:error`.
**Done when:** a send that cannot be delivered tells the user.
**Priority:** M · **Sources:** ENG §2, ENG §4

### P1-14
**Title:** Validate chat message content length and type
**Description:** `MessageCreate` (`backend/app/modules/chat/schemas.py:4-5`) is unconstrained, and the socket handler (`socket_handlers.py:114-135`) stores `data["content"]` straight into a `Text` column with no bound. Unlike posts/comments, messages are unrestricted, so a client can write multi-megabyte messages (storage bloat / cheap DoS).
**Task:** Constrain the schema (`Field(min_length=1, max_length=4000)` + strip validator) and enforce the same server-side in the socket handler.
**Done when:** over-long/empty messages are rejected on both paths.
**Priority:** S · **Sources:** SEC M3, BP Security

### P1-15
**Title:** Validate message-history pagination parameters
**Description:** `get_conversation_messages` (`backend/app/modules/chat/router.py:72-73`) accepts any integer `limit`/`offset`, so `limit=-1` or a huge `offset` raises at the DB layer or forces expensive scans.
**Task:** Use `Query(50, ge=1, le=200)` and `Query(0, ge=0)`.
**Done when:** out-of-range values are rejected with 422.
**Priority:** S · **Sources:** SEC M6

---

## Phase 2 — Security hardening

### P2-1
**Title:** Add the is_participant guard to socket typing/read events
**Description:** `conversation:join` and `message:send` call `ConversationService.is_participant`, but `typing:start`, `typing:stop` and `message:read` (`backend/app/modules/chat/socket_handlers.py:161-196`) do not. A Socket.IO server can emit into any room name, so any authenticated socket can broadcast spoofed "user X is typing"/"user X read this" events into a conversation they are not part of.
**Task:** Add the same participant check (plus the interview-status gate) before each emit in the three events.
**Done when:** a non-participant's typing/read emits produce no event.
**Priority:** S · **Sources:** SEC H1, ENG §2, ENG #4

### P2-2
**Title:** Require re-authentication (password or TOTP) for account deletion
**Description:** `backend/app/modules/auth/router.py:187-208` has the password check commented out — only the literal `"Delete Account"` confirmation string is required. A stolen access token is therefore enough to irreversibly delete the account. Google-only accounts cannot use a password, so they need a TOTP code instead.
**Task:** Re-enable the password check, require a TOTP code for accounts without a password, add `password`/`code` back to the `deletes` schema, and revoke the socket session list on delete.
**Done when:** deletion requires a second factor.
**Priority:** M · **Sources:** SEC H2, ENG §4

### P2-3
**Title:** Give TOTP a dedicated encryption key instead of deriving it from the JWT secret
**Description:** `backend/app/modules/auth/totp.py:14-19` falls back to `SHA256("verity-totp:" + SESSION_SECRET)` when `TOTP_ENCRYPTION_KEY` is unset, coupling 2FA secret confidentiality to the JWT signing key. Rotating the JWT secret would make existing TOTP enrolments undecryptable, and the leaked `SESSION_SECRET` (P0-1) decrypts every stored seed.
**Task:** Fail closed when `TOTP_ENCRYPTION_KEY` is unset; add the key to `.env`/`.env.example`.
**Done when:** TOTP encryption no longer depends on `SESSION_SECRET`.
**Priority:** S · **Sources:** SEC M4, BP Security

### P2-4
**Title:** Remove the JWT query-string fallback on socket connect
**Description:** `backend/app/modules/chat/socket_handlers.py:31-35` accepts the access token from `?token=` in addition to the handshake `auth` payload. Query strings are logged by nginx, proxies and browsers, leaking the credential. The frontend already sends the token in `auth` (`frontend/src/api/socket.ts:17-18`).
**Task:** Remove the query fallback and require `auth["token"]`.
**Done when:** tokens never appear in the socket URL.
**Priority:** S · **Sources:** SEC M7, BP Real-time

### P2-5
**Title:** Make rate limiting see the real client via proxy headers
**Description:** `get_remote_address` reads `request.client.host`, but uvicorn is started without `--proxy-headers`, so behind nginx every request arrives from `127.0.0.1`. The 5/minute auth limits then become a **global** 5/minute for the whole site (a trivial DoS), while a distributed attacker is not slowed.
**Task:** Start uvicorn with `--proxy-headers --forwarded-allow-ips='*'` (safe only because nginx is the sole ingress), and verify by logging `get_remote_address`.
**Done when:** the limiter keys on the real client IP.
**Priority:** S · **Sources:** SEC H4, ENG §7

### P2-6
**Title:** Extend rate limiting to mutating/expensive endpoints and add a 2FA lockout counter
**Description:** Only the auth and search routes are rate-limited. Posts/comments, chat sends, friend requests and especially `POST /interview/sessions` (which triggers a **paid** external LLM call) are unbounded, so one script can spam notifications or burn the Cloudflare quota. The 2FA challenge also has no explicit "too many attempts" counter.
**Task:** Add `@limiter.limit(...)` to the mutating/expensive endpoints, and add a lockout counter to the 2FA challenge.
**Done when:** abusive rates are throttled and the LLM endpoint has a budget.
**Priority:** M · **Sources:** BP Security, ENG §4

### P2-7
**Title:** Re-encode uploaded avatars to strip polyglot/EXIF payloads
**Description:** The upload path checks the extension whitelist and magic bytes and streams with a 5 MB cap, but stores the file as-is. A file that starts with PNG bytes but contains a script could still be served from `/uploads` if coaxed.
**Task:** After the magic-byte check, decode and re-encode the image with Pillow before storing (this also strips EXIF/embedded payloads).
**Done when:** only real, normalized images are stored.
**Priority:** S · **Sources:** SEC clean check, BP Security, ENG #10

### P2-8
**Title:** Harden the AI interview path (timeouts, retry, no LLM-decided auth gate)
**Description:** `evaluate_answers` calls Cloudflare over raw `urllib` with **no timeout, no retry and no circuit breaker**, so a hung request holds the worker. Worse, the LLM decides pass/fail from user-authored text, making the verification gate prompt-injectable.
**Task:** Add timeouts, a retry/circuit-breaker, and a deterministic fallback; treat the LLM as advisory rather than the authorization decision.
**Done when:** a slow/failing LLM cannot hang the app, and passing the gate cannot be forced by prompt injection.
**Priority:** M · **Sources:** ENG §4, ENG #10

### P2-9
**Title:** Centralize config in Pydantic BaseSettings and drop the os.environ rewrite
**Description:** `l_env.py:8-14` mutates `os.environ` at import to work around `.env` keys with spaces, and `interview/ai_service.py:26-27` reads `os.getenv("CLOUDFLARE_*")` directly, bypassing `l_env`. There is no single place that owns configuration.
**Task:** Introduce one typed Pydantic `BaseSettings` object, read it once, and inject it everywhere; remove the `os.environ` surgery and direct `getenv` reads.
**Done when:** config is parsed/validated in one place and None values fail at startup.
**Priority:** M · **Sources:** BP Backend config

---

## Phase 3 — Performance & database

### P3-1
**Title:** Fix N+1 queries when listing conversations
**Description:** `get_all` plus `chat/router.py:29-45` issue roughly 3N queries: participants are lazy-loaded per conversation, `conversation.last_message` loads the **entire** message history just to read the last item (`chat/models.py:18-20`), and `unread_count` runs once per conversation. The inbox is the first screen a user opens.
**Task:** Eager-load participants/messages with `selectinload`/`joinedload` and aggregate unread counts in one grouped query.
**Done when:** the inbox runs a constant number of queries regardless of conversation count.
**Priority:** M · **Sources:** SEC M1, ENG, BP Database

### P3-2
**Title:** Fix N+1 queries in the friends listings
**Description:** `_to_list_item` runs a `db.get(User, ...)` and an `_accepted_friend_ids` query **per row** (`backend/app/modules/friends/service.py:198-203`), so `list_friends`/`list_incoming`/`list_outgoing` each issue ~2N+2 queries.
**Task:** Batch both lookups once per page and pass the maps into the row builder.
**Done when:** the connections page runs a constant number of queries.
**Priority:** M · **Sources:** SEC M2, BP Database

### P3-3
**Title:** Replace per-row column_property count subqueries
**Description:** `Post.like_count`, `Post.comment_count` and `Comment.like_count` are `column_property(...)` correlated subqueries (`backend/app/modules/posts/model.py:65-67`), so every select of posts/comments executes a per-row `COUNT(*)` — even endpoints (e.g. search) that don't need the counts.
**Task:** Compute counts only where needed, or keep denormalized counter columns updated on like/unlike.
**Done when:** list queries no longer run per-row aggregates.
**Priority:** M · **Sources:** BP Database

### P3-4
**Title:** Standardize timezone-aware UTC timestamps in chat and interview
**Description:** `backend/app/modules/chat/models.py:13-14,50,61` writes naive `datetime.utcnow` into plain `DateTime` columns (conversations, messages, notifications), while posts/auth/friends correctly use `DateTime(timezone=True)` with `datetime.now(timezone.utc)`. Mixed aware/naive values make cross-module comparisons and serialization drift, and `utcnow` is deprecated.
**Task:** Move chat/interview to `DateTime(timezone=True)` + `datetime.now(timezone.utc)` and add an `ALTER ... TYPE timestamptz` migration.
**Done when:** all timestamps are stored UTC-aware.
**Priority:** M · **Sources:** SEC, ENG §3, BP Database

### P3-5
**Title:** Model read receipts per user instead of a single Message.is_read boolean
**Description:** Read state is a property of *(message, reader)*, not of the message. The single `Message.is_read` boolean can only represent "the recipient read it" for exactly two-party chats and is never written today, so any group chat or per-user receipt breaks.
**Task:** Add a `MessageRead(message_id, user_id, read_at)` table (ties into P1-12), or remove read receipts.
**Done when:** read state is representable per user.
**Priority:** M · **Sources:** ENG §3

### P3-6
**Title:** Protect the GIN search indexes from Alembic autogenerate and add a drift gate
**Description:** The full-text/trigram indexes are declared with `text()`/`postgresql_using="gin"`, which reflection does not round-trip. `backend/app/migration/env.py:10,19` sets no `include_object` filter, so `alembic revision --autogenerate` emits `op.drop_index(...)` for them — it already happened once (re-created defensively in `20261205_add_comment_likes`). Autogenerated constraints are also left unnamed, which makes `downgrade()` fail.
**Task:** Add an `include_object` filter ignoring the search indexes, name autogenerated constraints, and add `alembic check` to the workflow.
**Done when:** autogenerate cannot drop the indexes and `alembic check` reports no drift.
**Priority:** M · **Sources:** SEC M5, ENG §3, ENG #9

### P3-7
**Title:** Standardize on select() and remove legacy db.query
**Description:** The codebase mixes 8 legacy `db.query(...)` calls (e.g. `interview/failure_service.py:45-50,82-87`, `interview/service.py:47-53`) with 73 modern `select()`, giving two mental models for the same task.
**Task:** Migrate the legacy calls to SQLAlchemy 2 `select()`.
**Done when:** one query idiom is used everywhere.
**Priority:** S · **Sources:** BP Code quality

### P3-8
**Title:** Squash the migration churn (three add_user_bio revisions, two merge-heads)
**Description:** There are three separate `add_user_bio` revisions, two of which are no-op `pass` bodies (`9ca3aff1986b`, `53ff3da3f9ee`), plus two `merge_heads` migrations — the signature of repeated unreviewed autogenerate churn.
**Task:** Collapse to one linear migration history.
**Done when:** the chain is clean and auditable.
**Priority:** S · **Sources:** ENG §3, BP Database

### P3-9
**Title:** Document or fix the single-worker presence assumption
**Description:** Online state lives in module-level dicts `active_connections`/`sid_to_user_id` (`backend/app/modules/chat/socket_handlers.py:10-12`). With more than one uvicorn worker or replica these split-brain: a user connected to worker A appears offline to worker B, and rooms/notifications fragment.
**Task:** Either document the single-worker constraint clearly, or move presence to a shared store (`AsyncRedisManager` + Redis).
**Done when:** multi-worker behaviour is either correct or explicitly documented.
**Priority:** M · **Sources:** ENG §2, BP Real-time

### P3-10
**Title:** (Optional) Add optimistic concurrency for post/comment edits
**Description:** Edits have no version check (`If-Match`/version) — last write wins. Acceptable for the project scope, but worth noting.
**Task:** If desired, add a version column and reject stale writes.
**Done when:** concurrent-edit behaviour is documented or guarded.
**Priority:** L · **Sources:** ENG §4

### P3-11
**Title:** Fix ConversationParticipant.__table_args__ shape and normalize table casing
**Description:** `backend/app/modules/chat/models.py:27` assigns a bare `UniqueConstraint` to `__table_args__` instead of a tuple, which is the wrong shape and can silently fail to create the constraint. Table naming is also mixed (`USERS` uppercase vs `friendships`/`conversations` lowercase).
**Task:** Wrap `__table_args__` in a tuple and normalize table/class casing.
**Done when:** constraints are created reliably and naming is consistent.
**Priority:** S · **Sources:** BP Database

### P3-12
**Title:** Define socket event and room names as shared constants
**Description:** The realtime protocol uses ad-hoc f-strings for rooms (`f"conversation_{id}"`, `f"user_{id}"`) and an asymmetric event pair (`typing:start`/`typing:stop` in, `typing` out with an `is_typing` flag), so a typo can silently create an unjoined room.
**Task:** Centralize event names and `user_room()`/`conversation_room()` helpers in one place (Python and TS).
**Done when:** events/rooms are defined once and referenced by name.
**Priority:** S · **Sources:** BP Real-time

---

## Phase 4 — Architecture & frontend

### P4-1
**Title:** Break the auth ↔ interview import cycle
**Description:** `auth/router.py:22` imports `modules.interview.failure_service.serialize_user_interview_fields` and `:43` imports `modules.interview.models`, while `interview/router.py`, `interview/service.py` and `interview/failure_service.py` all import from `modules.auth`. Login therefore transitively depends on the interview feature, so the two cannot be tested or refactored independently.
**Task:** Move the borrowed profile fields/serialization (`INTERVIEW_PROFILE_FIELDS`) into `auth`, and let `interview` import `auth` one-way only.
**Done when:** there is no import cycle.
**Priority:** M · **Sources:** ENG §1, ENG #5

### P4-2
**Title:** Lift notify_user out of chat.service into a notifications module
**Description:** `friends/router.py:3` and `posts/router.py:11` import `modules.chat.service` just to create a notification, so `posts` depends on `chat` and (via `list_friends`) on `friends`. Feature modules are chained instead of sharing a thin layer.
**Task:** Move `notify_user` (and the `Notification` model if appropriate) into `modules/notifications/` and update the importers.
**Done when:** friends/posts no longer import chat internals.
**Priority:** M · **Sources:** ENG §1

### P4-3
**Title:** Delete duplicate and dead frontend files/components
**Description:** The frontend ships two `PostCard`s and two `Avatar`s, plus dead page twins (`LoginPage.tsx`, `RegisterPage.tsx`, `ResetPassPage.tsx`, `SettingsPage.tsx`, and misspelled `Resgister.tsx`/`reset_pass.tsx`) and several never-imported components. Only one of each pair is routed (`App.tsx`), so the rest drift and bloat the bundle.
**Task:** Keep one canonical implementation per concept (wire `TwoFactorSection` per P1-3 rather than deleting it) and remove the losing copies.
**Done when:** each UI concept has exactly one implementation.
**Priority:** M · **Sources:** SEC, ENG §1, ENG #7, BP Structure, PRD

### P4-4
**Title:** Consolidate the three frontend transport layers onto client.ts
**Description:** `api/client.ts` (prefixes `/api`), `api/api.ts` (does not) and `friends/api.ts` (raw `fetch`) all reach the same backend three different ways, so half the traffic routes through the Vite dev proxy and half does not.
**Task:** Make `client.ts` the single transport and delete the raw `api()`/`friends/api.ts` call sites.
**Done when:** all HTTP goes through one client.
**Priority:** M · **Sources:** ENG §5, ENG #7, BP Frontend

### P4-5
**Title:** Finish the chat page's real-time half (typing, read, send failures)
**Description:** `MessagesPage.tsx` never emits `typing:start`/`typing:stop`/`message:read` (the backend events exist but are unused), and it has no loading/error UI and no send-failure handling.
**Task:** Wire the typing/read events and add loading/error/send-failure states.
**Done when:** the chat UI exercises the realtime features the backend supports.
**Priority:** M · **Sources:** ENG §5, PRD #3

### P4-6
**Title:** Add a React error boundary around the app
**Description:** There is no error boundary, so any render throw blanks the whole app to a white screen.
**Task:** Wrap `<App/>` in an error boundary in `frontend/src/main.tsx` that renders a fallback page.
**Done when:** a component error shows a fallback instead of a blank app.
**Priority:** S · **Sources:** ENG §5

### P4-7
**Title:** Enable TypeScript strict mode
**Description:** `frontend/tsconfig.app.json` enables some checks but not `"strict"`, so `strictNullChecks` and `noImplicitAny` are off and null/undefined bugs compile cleanly.
**Task:** Add `"strict": true` (and `noUncheckedIndexedAccess`) and fix the fallout, module by module if needed.
**Done when:** `tsc -b` passes with strict on.
**Priority:** M · **Sources:** BP Frontend

### P4-8
**Title:** Remove any and boxed Boolean/Number types
**Description:** There are 14 `any` sites (e.g. `client.ts:7`, `api.ts:69`, `socket.ts:69-80`) and boxed-primitive return types `{ liked: Boolean; like_count: Number }` (`postApi.ts:167,169`). `any` disables checking exactly at the network boundary, and boxed `Boolean`/`Number` are objects — `x ? …` and `=== true` behave unexpectedly.
**Task:** Replace `any` with `unknown`/proper types and boxed with primitive `boolean`/`number`.
**Done when:** no `any` or boxed primitives remain at the boundaries.
**Priority:** S · **Sources:** BP Frontend

### P4-9
**Title:** Extract and reuse a fetch hook (AbortController + loading/error)
**Description:** `SearchPage` has the correct pattern (AbortController, stale-response guard, loading/error state), but `MessagesPage`, `FriendsPage` and `NotificationSection` use `.catch(console.error)` with no loading state and no abort.
**Task:** Extract a `useApi`/query hook that owns start/abort/error/cleanup and use it across those pages.
**Done when:** fetch lifecycle is consistent everywhere.
**Priority:** M · **Sources:** BP Frontend, ENG §5

### P4-10
**Title:** Split oversized files and move i18n to stable keys per language
**Description:** `i18n.tsx` is 1236 lines and keyed by the **English source string**, so editing any English word silently orphans every translation (and the fallback hides it). Other large files: `SearchPage.tsx` (438), `CommentItem.tsx` (408), `NotificationSection.tsx` (380).
**Task:** Move i18n to stable keys with one file per language and a type-safe `t()`, and split the large page/component files.
**Done when:** translations survive copy edits and files are a manageable size.
**Priority:** M · **Sources:** BP Frontend, PRD

### P4-11
**Title:** Use design tokens instead of inline hex colors
**Description:** Components hard-code hex values in class strings (`bg-[#6c63FF]`, `text-[#F4F4F7]`, …) while a theme with tokens already exists in `tailwind.config.js`. Near-duplicate hexes (`#6c63FF`/`#6C63FF`/`#6663FD`) drift, and a rebrand means a repo-wide search-and-replace.
**Task:** Replace inline hexes with the existing tokens.
**Done when:** color is defined once.
**Priority:** M · **Sources:** BP Frontend

### P4-12
**Title:** Fix naming inconsistencies and typos
**Description:** The ORM class is lowercase `class user`, tables mix `USERS` with `friendships`/`conversations`, and functions/strings contain typos (`creat_comm`, `chenge_pass`, `add_avat`, `oath_callback`, `Reciever`, `frinedship`, `reciever`, `"Pleas try again"`).
**Task:** Standardize on `PascalCase` classes, `snake_case` functions, lowercase tables, and correct spelling.
**Done when:** names are consistent and greppable.
**Priority:** M · **Sources:** SEC, ENG §1, BP Structure

### P4-13
**Title:** Rename/remove stray files (posts/model.py, migration/env.ex.py, router.ts)
**Description:** `posts` uses `model.py` while other modules use `models.py`; `migration/env.ex.py` is a stale duplicate of `env.py`; and `frontend/src/router.ts` is an unused second router.
**Task:** Rename `posts/model.py` → `models.py` (update importers), delete `migration/env.ex.py` and the unused `router.ts`.
**Done when:** naming is consistent and no stray duplicates remain.
**Priority:** S · **Sources:** ENG §1, ENG §3

### P4-14
**Title:** Remove the duplicate import in friends/router.py
**Description:** `backend/app/modules/friends/router.py:6` and `:9` both import `user as User` — harmless, but a signal that files were merged without a cleanup pass.
**Task:** Keep one import.
**Done when:** the duplicate is gone.
**Priority:** S · **Sources:** ENG §1

### P4-15
**Title:** (Optional) Add a test reset hook for the auth store
**Description:** Auth state lives in module-level singletons in `api.ts`, which leak between tests and are hard to reset.
**Task:** Export a `__resetAuthStoreForTests()` helper that clears state and notifies listeners.
**Done when:** tests can start from a clean auth state.
**Priority:** S · **Sources:** BP Frontend

---

## Phase 5 — Code quality

### P5-1
**Title:** Delete dead and commented-out code
**Description:** Large dead blocks remain: `friends/service.py:282-527` (half the file is the old implementation), `chat/router.py:134-172` (a tutorial block), `ai_service.py:77-109` (dead prompt/body), and commented handlers in `auth/router.py:146-150,219-227`.
**Task:** Remove them; git preserves history.
**Done when:** no dead implementation blocks remain.
**Priority:** S · **Sources:** BP Code quality, ENG

### P5-2
**Title:** Remove noise comments and fix user-facing typos
**Description:** Placeholder comments (`# pass`, `# why path`, `# why 32`) remain in shipped code (`auth/router.py:63,78,186,306`), and API `detail` strings contain typos (`"Post no found"`, `"User no found"`, `"unsupported frinedship state"`, `"Only the reciever may response"`, `"Pleas try again"`).
**Task:** Remove placeholders and fix the copy; keep only comments that explain *why*.
**Done when:** no `# why …`/`# pass` markers and no typos in user-facing messages.
**Priority:** S · **Sources:** BP Code quality

### P5-3
**Title:** Replace print() with the logging module
**Description:** The backend logs with `print()` (18 occurrences, e.g. `auth/router.py`, `socket_handlers.py`, `chat/service.py`, `ai_service.py`) and never imports `logging`. There are no levels, timestamps, request ids or sink routing, and debug chatter can't be turned off in production.
**Task:** Use `logging.getLogger(__name__)` with levels and `exc_info`, plus a one-time config.
**Done when:** no `print()` remains in application code.
**Priority:** S · **Sources:** BP Backend, ENG §4

### P5-4
**Title:** Tighten error handling (no blanket except, actionable details)
**Description:** Blanket `except Exception` blocks swallow programming errors (`auth/router.py:458-460`), several handlers `print()` and continue, and the delete-post 403 detail is literally `"Error"` (`posts/router.py:57`), which the client cannot act on.
**Task:** Narrow the caught exceptions, log with context, and return actionable `detail` strings.
**Done when:** failures surface in logs and clients get usable messages.
**Priority:** S · **Sources:** BP Backend

### P5-5
**Title:** De-duplicate the AI service HTTP setup
**Description:** `evaluate_answers` and `generate_questions` each re-read the same env vars, rebuild the same model/URL/headers and call `urlopen`, so the two copies can drift.
**Task:** Extract one shared `_cf_run(payload)` client.
**Done when:** the provider call is defined once.
**Priority:** S · **Sources:** BP Backend

### P5-6
**Title:** Add backend linting/formatting (ruff + pre-commit)
**Description:** The frontend has ESLint, but the backend has no linter/formatter (no ruff/black/flake8) and no pre-commit hook, so unused imports, import ordering and typos are never caught automatically.
**Task:** Add `ruff` config and a `.pre-commit-config.yaml`, and run both linters in CI.
**Done when:** backend style/quality is enforced by tooling.
**Priority:** M · **Sources:** BP Code quality, ENG

### P5-7
**Title:** Break up the 629-line auth god router
**Description:** `backend/app/modules/auth/router.py` (629 lines) implements login, register, logout, refresh, password reset, OAuth, profile/bio update, password change, avatar upload and all 2FA flows with DB logic inline. It even defines `oauth_fail` twice and uses function-local imports to dodge cycles.
**Task:** Split into services (login/register/refresh/reset, OAuth, avatar, 2FA) with a thin router.
**Done when:** the router only handles transport.
**Priority:** M · **Sources:** BP Backend, ENG §1

### P5-8
**Title:** Stop blocking the event loop (async routes calling sync DB / urlopen)
**Description:** Many `async def` routes call the synchronous SQLAlchemy `Session`, and the interview path makes a blocking `urlopen` LLM call (~15 s) on the event loop. A blocking call in an `async def` stalls every other concurrent request on that worker.
**Task:** Make blocking routes plain `def` (FastAPI threadpool) or move to an async DB stack; offload long LLM jobs.
**Done when:** no blocking I/O runs on the event loop.
**Priority:** M · **Sources:** BP Backend, ENG §4

### P5-9
**Title:** Fix the DI outlier where read_token opens its own DB session
**Description:** `backend/app/modules/auth/session.py:14` opens its own `SessionLocal()` inside `read_token()` while the same request already holds an injected session — two sessions per request, with stale-read and pool-pressure risk.
**Task:** Pass the request's `db` session into `read_token` instead of opening a new one.
**Done when:** one session per request.
**Priority:** S · **Sources:** BP Backend

### P5-10
**Title:** Clean the schema layer (remove DB imports, type /auth/me)
**Description:** `auth/schemas.py:2-8` imports SQLAlchemy and bcrypt leftovers, so a schema file depends on the DB layer; and `/auth/me` returns a hand-rolled dict (`auth/router.py:172-183`) that is neither validated nor documented.
**Task:** Remove the DB imports from the schema module and give `/auth/me` a real `response_model`.
**Done when:** schemas are pure and responses are typed.
**Priority:** S · **Sources:** BP Backend

---

## Phase 6 — Testing & CI

### P6-1
**Title:** Add a real test runner and Postgres-backed fixtures
**Description:** There is exactly one test using stdlib `unittest` with in-memory SQLite and a `sys.path` hack; there is no `pytest` config, no `conftest.py`, no CI, and no `make test`. SQLite does not exercise the GIN indexes, `with_for_update()` or JSON columns that production relies on.
**Task:** Add `backend/pyproject.toml` with `[tool.pytest.ini_options]`, a `conftest.py`, and Postgres-backed fixtures.
**Done when:** tests run with `pytest` against a representative database.
**Priority:** M · **Sources:** ENG §6, BP Testing, EVAL

### P6-2
**Title:** Add the 5 highest-value regression tests
**Description:** Nothing covers auth, authorization, chat, posts/comments, friends, search or migrations. The five most valuable additions: (1) auth session lifecycle incl. revocation; (2) object-level authorization (B cannot edit/read A's post/comment/interview); (3) socket authorization for non-participants (the H1 regression); (4) the interview gate + cooldown in **hours**; (5) search correctness + `escape_like` injection safety.
**Task:** Implement these five tests.
**Done when:** each guards a specific security/correctness property.
**Priority:** L · **Sources:** ENG §6, ENG #9

### P6-3
**Title:** Add an Alembic migration drift test
**Description:** Nothing prevents the next `--autogenerate` from dropping the search indexes again (it already happened once).
**Task:** In CI/tests, run `alembic upgrade head` against a throwaway PostgreSQL and assert `alembic check` reports no drift.
**Done when:** model/migration drift fails the build.
**Priority:** M · **Sources:** ENG §6, ENG #9, SEC M5

### P6-4
**Title:** Add a make test target
**Description:** There is no `make test`; the only test is never run automatically.
**Task:** Add `test: cd backend && python -m pytest -q` to the Makefile.
**Done when:** `make test` runs the suite.
**Priority:** S · **Sources:** ENG §6

### P6-5
**Title:** Add a CI workflow
**Description:** There is no CI (no GitHub Actions), so neither the test nor the migration drift check runs on push/PR.
**Task:** Add `.github/workflows/ci.yml` that installs deps and runs `pytest` (later also `alembic check` and `tsc`).
**Done when:** pushes/PRs are validated automatically.
**Priority:** S · **Sources:** ENG §7, ENG #9, BP Code quality

---

## Phase 7 — Deployment & configuration

### P7-1
**Title:** Ship a real one-command deploy and a root env template
**Description:** The subject requires a single-command containerised deployment, but the README's `cp backend/.env.example backend/.env` points at a file that **does not exist** (the only template is the root `.env.example`), and there is no single command that brings up db+backend+frontend+nginx. `docker compose up` alone cannot start the app.
**Task:** Add `env`/`up` Make targets that copy `.env.example` → `.env` and start the whole stack, and reconcile the README with the actual compose file.
**Done when:** one command starts the whole app unattended.
**Priority:** M · **Sources:** ENG §7, ENG #3, EVAL B2, PRD #2

### P7-2
**Title:** Remove dev flags (--reload, on-boot seed) from the default compose
**Description:** The default `docker_compose.yml:27` runs `uvicorn ... --reload` and seeds demo data, and services bind-mount source — a dev stack shipped as the deploy path.
**Task:** Drop `--reload` and the seed from the default command; move `--reload`, bind-mounts and seeding into `docker-compose.override.yml`.
**Done when:** the default compose is production-shaped.
**Priority:** M · **Sources:** SEC H3, SEC C5, ENG §7, ENG #6

### P7-3
**Title:** Fix the container topology (dependency health, host networking)
**Description:** `backend.depends_on.postgresql.condition: service_healthy` is commented out, all services use `network_mode: host` (exposing 8000/5432 directly and breaking Docker Desktop), and the backend oddly depends on nginx.
**Task:** Un-comment the Postgres health dependency, replace host networking with a compose network exposing only nginx (8443/8080), and fix the backwards `backend → nginx` edge.
**Done when:** boot order is deterministic and only nginx is exposed.
**Priority:** M · **Sources:** SEC H3, ENG §4, ENG §7, ENG #3, BP Docker

### P7-4
**Title:** Give the frontend a production build path and run the type-check
**Description:** `frontend/Dockerfile` runs `npm run dev` (the Vite dev server, no type-check), and nginx proxies `location /` to it, so the "containerised" stack is really a dev server. `tsc -b` is never exercised.
**Task:** Use a multi-stage Dockerfile (`npm run build` → serve `dist/`), run as a non-root user, and point nginx `location /` at the static root (keep Vite for dev via an override).
**Done when:** the frontend image serves a production build.
**Priority:** M · **Sources:** ENG §5, ENG §7, ENG #4, BP Docker, PRD

### P7-5
**Title:** Run the backend container as non-root
**Description:** `backend/Dockerfile` has no `USER`, so the app (and its migrations) run as root.
**Task:** Create a non-root user and `USER` it before the entrypoint.
**Done when:** the backend image runs unprivileged.
**Priority:** S · **Sources:** BP Docker

### P7-6
**Title:** Fix nginx routing and forwarded headers (/api, /search, X-Forwarded-Proto)
**Description:** `nginx/conf/default.conf:34` proxies a regex that omits `/search` (and `/api` entirely) and sets only `X-Forwarded-For`/`X-Real-IP`. Because `client.ts` prefixes every call with `/api`, those requests fall through to the Vite dev proxy and break as soon as the frontend is a static build; the backend also can't see the original scheme.
**Task:** Add `X-Forwarded-Proto`/`Host`, add `/search` (+`/notifications`) to the proxied regex, and add a `location /api/` block (or drop the `/api` prefix).
**Done when:** the API works identically with and without the Vite proxy.
**Priority:** M · **Sources:** SEC L4, ENG §2, ENG §5, BP Docker

### P7-7
**Title:** Clean requirements.txt (dotenv collision, unused deps, direct vs transitive)
**Description:** `requirements.txt` pins both `dotenv==0.9.9` (an unrelated/abandoned package) and `python-dotenv==1.2.4`, plus a suspicious `setuptools==3.3` and unused deps (`pypdf`, `netifaces`). A flat freeze makes intentional vs transitive deps indistinguishable, and the `dotenv` collision risks importing the wrong module.
**Task:** Remove the collision and unused pins, and separate direct deps (`requirements.in` + `pip-compile`).
**Done when:** the manifest declares only real direct dependencies.
**Priority:** S · **Sources:** BP Docker

### P7-8
**Title:** Fix the Makefile targets and fclean
**Description:** `all:db` is missing a space, `.PHONY` declares non-existent `front`/`back` targets, and `fclean` doesn't actually remove the DB volume despite its comment.
**Task:** Fix `.PHONY`/`all`, make `fclean` remove the volume, and add the missing targets (`up`, `back`, `front`, `test`).
**Done when:** every declared target exists and does what it says.
**Priority:** S · **Sources:** BP Config, ENG §7

### P7-9
**Title:** Add healthchecks to the backend and frontend images
**Description:** The backend and frontend images define no `HEALTHCHECK` (compose has some for Postgres/backend but not the images themselves).
**Task:** Add a `HEALTHCHECK` to each Dockerfile.
**Done when:** orchestration can gate on container health.
**Priority:** S · **Sources:** BP Docker

### P7-10
**Title:** Reconcile README run steps with main:socket_app and the real .env path
**Description:** The README's run instructions are stale and inconsistent with the code — including running `main:app` instead of `main:socket_app`, which means `/sockets` is not mounted and chat is broken.
**Task:** Document the correct entrypoint (`main:socket_app`) and the real `.env` location.
**Done when:** following the README verbatim starts the app with working chat.
**Priority:** S · **Sources:** ENG §7, EVAL §2, PRD #1

---

## Phase 8 — Product, UX, subject & demo readiness

### P8-1
**Title:** Flip the interview gate to browse-read-only-first
**Description:** A brand-new or seeded user is redirected to `/interview` before seeing a single post, which is the biggest drop-off and demo risk. The read-only browsing mode already exists but is wired to the *failure* state instead of the default.
**Task:** Let everyone browse read-only immediately and require verification only for **write** actions (post/comment/message/like).
**Done when:** a new user can explore before verifying.
**Priority:** M · **Sources:** PRD §2, PRD #4, EVAL B6

### P8-2
**Title:** Auto-login after registration
**Description:** Registration redirects to `/login` with no auto-login, forcing the user to immediately re-type credentials.
**Task:** Issue the session tokens on registration (or auto-authenticate) and route the user into the app.
**Done when:** registering lands the user logged in.
**Priority:** S · **Sources:** PRD §2

### P8-3
**Title:** Show real profile data and make expertise editable
**Description:** The profile shows hard-coded `0` connection/follower counts and a generic fixed bio even when the user has friends and a real bio, making the app look empty. Expertise is set only at registration and cannot be changed.
**Task:** Wire real counts/bio and add an expertise control in Settings.
**Done when:** the profile reflects reality and expertise is editable.
**Priority:** M · **Sources:** QA B6, PRD #8

### P8-4
**Title:** Use one brand name everywhere
**Description:** The product is called four different things: `FD Transcendence` (README/footer), `Verity` (TOTP issuer / AI framing), `@42` (landing mark) and `Dream Team` (browser tab).
**Task:** Pick one name and apply it consistently.
**Done when:** a single brand appears across the app and docs.
**Priority:** S · **Sources:** PRD §1

### P8-5
**Title:** Resolve the follower-count tagline contradiction
**Description:** The hero says "Not your follower count", but the profile card shows a `followers` stat (hard-coded `0`), so the app argues with its own thesis on the screen meant to sell it.
**Task:** Show a real, different signal (verification/expertise/contribution) or remove the follower stat.
**Done when:** the profile supports the tagline.
**Priority:** S · **Sources:** PRD §1

### P8-6
**Title:** Add guided empty states and an expertise discovery rail
**Description:** Empty feed/network panels show nothing actionable, and there is no way to discover relevant people beyond search.
**Task:** Add empty states that suggest people/posts, and an expertise-based "people like you" rail on Explore (reusing the existing search).
**Done when:** a small network feels alive.
**Priority:** M · **Sources:** PRD #5, PRD #6

### P8-7
**Title:** Deep-link every notification type
**Description:** Seeded chat notifications don't match the client `parseNotification` pattern, so they don't deep-link when clicked.
**Task:** Align the notification content/format so every type parses and navigates.
**Done when:** every notification click navigates to the right place.
**Priority:** S · **Sources:** QA cross-ref, PRD #3, PRD #7

### P8-8
**Title:** Document the design system and claim the already-built modules
**Description:** Advanced search, notifications, i18n, RTL and the 16-component design system are all built and working, but the README doesn't claim them — points the team has already earned.
**Task:** Add them to the README module table with a one-line "how to demo" each.
**Done when:** every built module is claimed and demonstrable.
**Priority:** S · **Sources:** PRD §5, EVAL §4

### P8-9
**Title:** Finish advanced chat (+1 module)
**Description:** Advanced chat is partially implemented — typing/read/history exist — but block-users and click-profile-from-chat do not.
**Task:** Add block-users and profile-from-chat on top of the existing chat.
**Done when:** the advanced-chat module is fully demonstrable.
**Priority:** M · **Sources:** PRD §3, PRD §5, EVAL §4

### P8-10
**Title:** Generalize file upload for +1 module
**Description:** File upload is avatar-only; there is no support for documents/PDFs, preview, progress or delete.
**Task:** Accept multiple file types with preview, upload progress and deletion.
**Done when:** the file-upload module is fully demonstrable.
**Priority:** M · **Sources:** PRD §3, PRD §5, EVAL §4

### P8-11
**Title:** (Stretch) Pitch the AI interview as a module-of-choice Major (+2)
**Description:** The AI verification interview is the most original piece and is currently unclaimed; as a straight AI Major it is risky because it lacks streaming and a router rate-limit.
**Task:** Harden it first (P2-8) and document it as a *Modules of choice* Major.
**Done when:** it can be presented as a claimed Major with its limitations stated.
**Priority:** L · **Sources:** PRD §3, PRD §5

### P8-12
**Title:** Harden the demo (pre-passed account, two-user script, rehearsal)
**Description:** Live risks: the interview gate bounces seeded accounts, the two-user chat demo needs two cookie jars, and the walkthrough isn't rehearsed.
**Task:** Seed a pre-passed account, ship a two-user chat script/instructions, and rehearse the 5-minute demo, verifying each claimed module live.
**Done when:** the demo runs end-to-end without surprises.
**Priority:** M · **Sources:** PRD §6, PRD #10, EVAL §7

### P8-13
**Title:** Decide the unclaimed modules (Public API, PWA/SSR, permissions, devops)
**Description:** Public API, PWA/SSR, advanced permissions/org system and devops are not built; the README should not imply otherwise.
**Task:** Either build them, or explicitly list them as not claimed.
**Done when:** the README's claim list contains no module that can't be shown.
**Priority:** S · **Sources:** PRD §5, EVAL §4

### P8-14
**Title:** Enforce claim discipline in the README
**Description:** ~15 points are within reach, but overclaiming without demonstrating each module is worse than an honest 15.
**Task:** Do not raise the README total (e.g. to 16) until every row has been demonstrated in the demo.
**Done when:** each claimed row has a working demo.
**Priority:** S · **Sources:** PRD §5, EVAL §4

### P8-15
**Title:** Rehearse the evaluator Q&A per member
**Description:** Evaluators ask each member to explain the project and one feature they wrote, and probe weak spots ("why no streaming/rate-limit?", the cooldown bug).
**Task:** Have each member name one file/feature they wrote (auth/bcrypt/JWT for abrami; design system/i18n/RTL for anel-men; socket/presence/notifications for ayoakouh; AI interview for Theo) and prepare answers.
**Done when:** everyone can walk through their part and the known weak spots.
**Priority:** M · **Sources:** EVAL §1, EVAL §7

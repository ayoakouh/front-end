# ft_transcendence — Action To-Do (derived from `docs/review.md`)

**Purpose.** Every red flag, bug and problem recorded in `docs/review.md` is turned into a
checkable task here. When every box below is ticked, the repository has no remaining finding
from that review: no evaluation blocker, no security issue, no correctness bug, no major
maintainability/architecture debt, and the product/UX issues it named are resolved.

**How this was built.** `docs/review.md` contains six stacked reviews (Security & Code,
Engineering, QA, Product, Evaluation readiness, Best-practices) plus a "checks that came back
clean" list. This file **de-duplicates** them: the same defect reported by several reviews is a
single task, with every source id listed so nothing is lost.

**Source-id legend** (the ids used inside `docs/review.md`):

- `SEC` = Security & Code review (`C1–C5`, `H1–H5`, `M1–M8`, `L1–L4`)
- `ENG` = Engineering review (sections §1–§7 and its top-10)
- `QA` = QA report (`B1–B9`)
- `PRD` = Product review (sections §1–§7 + top-10)
- `EVAL` = Evaluation readiness (`B1–B9` blockers + scale items)
- `BP` = Best-practices review (area + practice name)

**Effort tags:** `[S]` ≤ 1 h · `[M]` half-day · `[L]` ≥ 1 day.

**Order.** Phases are ordered by risk. Do **Phase 0** first — it is the difference between a 0
and a defended project. Phase 0–2 are the "must fix"; Phase 3–7 are quality/perf/hygiene; Phase 8
is product/subject/demo.

> ⏱️ **Short on time?** Read **"Must-fix or the project fails"** immediately below. That section is
> the curated subset — the code bugs and red flags that decide pass/fail. Work it top-to-bottom
> first; treat the phased checklist below as the "after you survive" backlog.

> ⚠️ Several items touch the same files. Do them in the order given within a phase to avoid
> re-editing, and re-run the test suite / `alembic check` after Phase 1 and Phase 3.

---

## 🧾 Unfinished-work register (what is literally not finished)

This section answers "what is not finished?" directly. It is the curated subset of the phased
checklist below that corresponds to **half-wired features, dead/orphaned files and stale
scaffolding** — the items that read as "abandoned" to a reviewer. The full table with `file:line`
lives in `docs/review.md` → *"Unfinished-work register"* and in `docs/unfinished-work.md`; each row
names the task in this file that closes it. Nothing here is new work — it is a pointer set.

| Unfinished thing | Where | Task that closes it |
|---|---|---|
| Privacy & Terms pages 404 | `App.tsx:12-13,115-116` | **P0-3** |
| 2FA UI built but never mounted | `components/setting/TwoFactorSection.tsx` | **P1-3** |
| Interview gate ≠ "Verified" badge | `auth/models.py:61`, `App.tsx:70` | **P1-2** |
| Cooldown minutes vs hours | `interview/failure_service.py:9,62` | **P1-1** |
| Duplicate page set + unused `router.ts` | `frontend/src/router.ts`, `pages/*Page.tsx` | **P4-3, P4-13** |
| Never-imported components/modules | `components/**`, `api/commentTree.ts`, `api/is-react-component.ts` | **P4-3** |
| ~240 commented lines (old friends impl) | `friends/service.py:282-527` | **P5-1** |
| Commented handlers / `# pass` markers | `auth/router.py`, `chat/router.py:134-172`, `ai_service.py:77-109` | **P5-1, P5-2** |
| No-op migrations (2× bio, 3× merge) | `migration/versions/*_add_user_bio.py`, `*_merge_heads.py` | **P3-8** |
| Frontend container runs the dev server | `frontend/Dockerfile` | **P7-4** |
| Default-password demo accounts on boot | `docker_compose.yml:27`, `seed_all.py:505` | **P0-5** |
| Stale `migration/env.ex.py` duplicate | `backend/app/migration/env.ex.py` | **P4-13** |
| Bare `pass` stub in DB base class | `backend/app/databases.py:8` | **P5-2** |

> **Not unfinished:** posts, comments, likes, friends, search, chat, notifications, i18n/RTL,
> OAuth (PKCE), TOTP backend and avatar upload are all implemented and wired. The only *unbuilt*
> modules are the **Public API** and a **complete LLM/streaming interface** (guide only) — see P8-8
> / P8-11 and `docs/review.md` §4.

---

## 🚨 Must-fix or the project fails — the short list (do these first)

> **Why this exists.** With limited time, *only* the items in this section decide pass/fail.
> Everything below in Phases 1–8 that is **not** repeated here is quality, performance, hygiene or
> extra module points — worth doing, but **not fatal if skipped**. Each item here is a **code bug**
> or a **red flag** an evaluator meets in the first five minutes; skipping one can cost the whole
> defence. The ids match the tasks below — this is a curated, ordered **subset**, not new work.
> Fix them **in the order shown**, then return to the phased list.

### Tier A — instant fail / explicit rejection clause (before anything else)

- [ ] **A1 · `P0-1` — Committed live secrets (auth bypass).** `.env.example` ships a real
  `SESSION_SECRET`, Cloudflare token, Gmail password and Google client secret. `SESSION_SECRET` is
  the JWT signing key *and* the TOTP seed key, so anyone with the repo can forge tokens and decrypt
  2FA. **Placeholder them, purge history (`git filter-repo`/BFG), rotate every credential.**
- [ ] **A2 · `P0-2` — Committed TLS + CA private keys (MITM).** `nginx/ssl/we.key` and
  `rootCA-key.pem` are tracked. `git rm --cached` all four files; certs already regenerate at
  runtime via `nginx/conf/ssl.sh`.
- [ ] **A3 · `P0-3` — Privacy & Terms pages are 404 (explicit rejection clause).** Routes are
  commented out (`frontend/src/App.tsx:12-13,115-116`) and no pages exist. Add
  `pages/Privacy.tsx` + `pages/Terms.tsx`, uncomment routes, confirm the footer links resolve.
- [ ] **A4 · `P0-4` — README claims the project is barely done.** It claims 4/14 points and calls
  working features (friends/search/interview/verified badge) "not implemented". The evaluator reads
  the point count **first** → "incomplete work". Rewrite to the real ~15 points, fix run steps and
  the broken `con/PROJECT_EXPLAINED.md` link; claim only what the demo shows. *(`SEC C4, EVAL B4`)*
- [ ] **A5 · `P7-1` — No single-command deploy (subject requirement).** The README's
  `cp backend/.env.example` points at a file that does **not exist**, and `docker compose up` alone
  cannot start db+backend+frontend+nginx. Add `make env && make up` copying the root `.env.example`
  → `.env`, and reconcile the README with the real compose file. *(`ENG §7, EVAL B2`)*
- [ ] **A6 · `P0-6` — OAuth callback runs over plain HTTP.** `.env.example:20-21` sends the Google
  callback to `http://localhost:8000` (backend port, bypassing nginx TLS) with
  `FRONTEND_URL=http://localhost:5173`. Set the HTTPS `:8443` URLs. The subject requires
  browser↔backend HTTPS. *(`SEC H5`)*

### Tier B — the app, the demo or the build visibly breaks

- [ ] **B1 · `P1-1` — Cooldown uses minutes where hours are meant (and the only test can't pass).**
  `backend/app/modules/interview/failure_service.py:62` builds the retry time with
  `timedelta(minutes=cooldown_hours)` — a "1 h" cooldown lasts ~1 minute and the on-screen countdown
  contradicts its own label. The repository's **only test** expects hours, so the suite cannot pass
  against this code. Change to `hours` and fix `BASE_COOLDOWN_HOURS` (`:9`). *(`QA B2, EVAL B8`)*
- [ ] **B2 · `P1-2` — "Verified" badge and the interview gate disagree → every demo account is
  bounced.** New/seeded users get `USERS.interview_status='passed'` (badge renders) but have no
  passed `InterviewSession`, so `_has_passed_interview` (`auth/router.py:160`) returns false and the
  guard (`App.tsx:70`) redirects to `/interview`. Pick one source of truth. *(`QA B1, EVAL B6`)*
- [ ] **B3 · `P1-3` — 2FA settings UI is never mounted (feature unreachable).**
  `frontend/src/components/setting/TwoFactorSection.tsx` has working setup/verify/disable logic and
  the backend works end-to-end, but nothing imports it. Render it in `pages/setting.tsx`. It is also
  the cheapest +1 module. *(`QA B3, EVAL B7`)*
- [ ] **B4 · `P1-7` — Console errors + two 401s on load (subject requires a clean console).** A
  normal logged-in load logs `Socket error:` and 401s `/chat/conversations` and
  `/chat/notifications` before socket auth resolves (~17 debug `console.*` sites remain). Fix the
  auth race (or await auth-ready + one retry), gate the logs behind `import.meta.env.DEV`.
  *(`SEC L3, QA B8, EVAL B5`)*
- [ ] **B5 · `P7-4` — The "containerised" frontend runs the Vite dev server.** `frontend/Dockerfile`
  runs `npm run dev` (no type-check) and nginx proxies to it. The subject requires a containerised
  deploy → multi-stage build serving `dist/`. *(`ENG §5/§7`)*
- [ ] **B6 · `P7-6` — nginx can't route `/api` (or `/search`) → the app breaks in a static build.**
  `frontend/src/api/client.ts:18` prefixes every call with `/api`, but `nginx/conf/default.conf:34`
  proxies a regex that omits `/api` and `/search`, so those calls fall through to the Vite dev proxy
  and **fail exactly at evaluation**. Add the `/api/` location (+ `/search`) and the
  `X-Forwarded-Proto`/`Host` headers. *(`SEC L4, ENG §2/§5`)*
- [ ] **B7 · `P0-5` — Known-password accounts created on every boot.** `docker_compose.yml:27` runs
  `scripts/seed_all.py`, creating `alice@test.com`/`password123` etc. unless overridden. Gate behind
  `SEED_DEMO_DATA` + an explicit `SEED_PASSWORD`; remove the seed from the default compose command.
  *(`SEC C5`)*

### Tier C — code red flags a strict reviewer will use to fail the defence

- [ ] **C1 · `P1-6` — Like-race returns `liked=true` after a rollback.** `posts/router.py:100-103`
  leaves `liked` set in the `except IntegrityError` branch, so the API response contradicts the
  database. Set it `False`. *(`SEC M8`)*
- [ ] **C2 · `P1-10` — `oauth_fail` defined twice (dead first copy).** `auth/router.py:277-281` is
  shadowed by `:480-484`, and the two redirect to different targets. Delete the first. *(`SEC L1`)*
- [ ] **C3 · `P1-11` — Registration enumerates accounts.** `auth/router.py:102-104` returns a
  distinct `409 "Username or email already taken"`, unlike the enumeration-safe login. Return a
  generic message. *(`SEC L2`)*
- [ ] **C4 · `P2-1` — Socket typing/read events have no participant check.**
  `socket_handlers.py:161-196` (`typing:start`/`typing:stop`/`message:read`) let any authenticated
  socket spoof events into any conversation room. Add the same `is_participant` guard that
  `conversation:join`/`message:send` use. *(`SEC H1`)*
- [ ] **C5 · `P2-2` — Account deletion needs no password.** `auth/router.py:187-208` has the password
  check commented out — a stolen access token irreversibly deletes the account. Re-enable the
  password (TOTP for Google-only accounts). *(`SEC H2`)*

### The absolute floor (if you truly have almost no time)

**A1–A6 + B1, B2, B3, B4** alone move the project from "predicted FAIL" to "defensible": no leaked
secrets or keys, legal pages present, an honest README, a one-command HTTPS deploy, the only test
green, no demo-bouncing gate, 2FA reachable, and a clean console. Everything else raises the margin
but is not the difference between pass and fail.

---

## Phase 0 — Evaluation blockers & security incidents (do first)

- [ ] **P0-1 — Purge and rotate every committed secret.** Replace all real values in
  `.env.example` with placeholders (`SESSION_SECRET=replace-me`, blank Cloudflare/Google/Gmail
  values), purge history (`git filter-repo`/BFG), then **rotate**: `SESSION_SECRET`, Cloudflare
  API token, Gmail app password, Google client secret. `[(SEC C1, EVAL B1, BP Security)]` `[M]`
- [ ] **P0-2 — Un-track the TLS/CA private keys.** `git rm --cached nginx/ssl/we.key
  nginx/ssl/rootCA-key.pem nginx/ssl/we.crt nginx/ssl/rootCA.pem`, confirm `nginx/ssl/` stays in
  `.gitignore`, and regenerate/invalidate the exposed CA (nginx already regenerates at runtime
  via `nginx/conf/ssl.sh`). `[(SEC C2, EVAL B1, BP Security)]` `[S]`
- [ ] **P0-3 — Create real Privacy Policy and Terms of Service pages.** Add
  `frontend/src/pages/Privacy.tsx` + `Terms.tsx` with real (non-placeholder) content, uncomment
  the imports/routes in `frontend/src/App.tsx:12-13,115-116`, and confirm the footer links
  (`frontend/src/components/footer.tsx:18-19`) resolve. This is an explicit rejection clause.
  `[(SEC C3, QA cross-ref, EVAL B3, PRD #3)]` `[S]`
- [ ] **P0-4 — Rewrite `README.md` to match reality.** Claim the **verified ~15 points**
  (framework 2, ORM 1, OAuth 1, WebSockets 2, users-interact 2, std-user-mgmt 2, notifications 1,
  advanced-search 1, i18n 1, RTL 1, design-system 1), remove the "not implemented" claims for
  friends/search/interview/verified badge, fix the wrong run steps and the broken
  `con/PROJECT_EXPLAINED.md` link. Claim only what the demo can show. `[(SEC C4, EVAL B4, PRD #1,
  EVAL §5)]` `[M]`
- [ ] **P0-5 — Stop seeding known-credential accounts on boot.** Gate `seed_all.py` behind
  `SEED_DEMO_DATA` and require an explicit `SEED_PASSWORD`; remove `python scripts/seed_all.py`
  from the default `docker_compose.yml` command. `[(SEC C5, EVAL, ENG §7)]` `[S]`
- [ ] **P0-6 — Fix the OAuth redirect / frontend URL to HTTPS.** In `.env.example` set
  `GOOGLE_REDIRECT_URI=https://localhost:8443/auth/google/callback` and
  `FRONTEND_URL=https://localhost:8443` so the callback does not bypass nginx TLS. `[(SEC H5)]` `[S]`

---

## Phase 1 — Correctness bugs (functional)

- [ ] **P1-1 — Fix the interview cooldown unit bug.** In `backend/app/modules/interview/failure_service.py`
  change `timedelta(minutes=cooldown_hours)` → `timedelta(hours=cooldown_hours)` (`:62`) and make
  `BASE_COOLDOWN_HOURS` match the documented 24 h base (`:9`). This also makes the existing test
  green. `[(QA B2, ENG §4, ENG #2, EVAL B8, BP Testing)]` `[S]`
- [ ] **P1-2 — Make the interview gate and the "Verified" badge agree.** Pick one source of truth:
  either seed a passed `InterviewSession` for demo users, or stop defaulting
  `USERS.interview_status='passed'` and derive the badge from the same `interview_passed`
  computation the route guard uses (`auth/router.py:160`, `App.tsx:70`,
  `PostDetailPage.tsx:50`). `[(QA B1, EVAL B6)]` `[M]`
- [ ] **P1-3 — Mount the 2FA settings UI.** Import and render
  `frontend/src/components/setting/TwoFactorSection.tsx` in `frontend/src/pages/setting.tsx`
  with `enabled`/`hasPassword`/`onStatusChange`; the backend (`auth/router.py:509-590`) already
  works end-to-end. `[(QA B3, EVAL B7, PRD #6)]` `[S]`
- [ ] **P1-4 — Add feed pagination / load-more.** `FeedPage.tsx` requests the default 20 and never
  asks for another page; use the existing `?limit=&offset=` (`posts/router.py:28`).
  `[(QA B4, PRD #7)]` `[S]`
- [ ] **P1-5 — Surface post edit/delete on feed, explore and detail.** Collapse the two divergent
  `PostCard`s onto one (`components/post/PostCard.tsx` vs `components/posts/PostCard.tsx`) and
  pass an `isOwner` prop so every surface has the author controls. `[(QA B5, ENG §1, PRD #1)]` `[M]`
- [ ] **P1-6 — Fix the like-race response.** In `backend/app/modules/posts/router.py:100-103` set
  `liked = False` in the `except IntegrityError` branch so the returned state matches the DB.
  `[(SEC M8)]` `[S]`
- [ ] **P1-7 — Clean the browser console + fix the 401/socket auth race.** Authenticate the socket
  before the first fetch (or await auth-ready), retry once, only log `connect_error` when the
  message is non-empty, and gate/remove the debug `console.*` (`socket.ts:21-24` and ~16 other
  sites). Gate `console.log('Socket connectd')` behind `import.meta.env.DEV`.
  `[(SEC L3, QA B8, EVAL B5, ENG §5, PRD #5, BP Frontend)]` `[S–M]`
- [ ] **P1-8 — Fix stale chat conversation-row state.** Patch the affected conversation's preview +
  per-item unread live on `message:new` (global badge already works); today the row only updates on
  reload. `[(QA B7, ENG §5)]` `[M]`
- [ ] **P1-9 — Kill the `GU` avatar flash.** Render a skeleton/blank until auth resolves instead of
  flashing the fallback initials. `[(QA B9)]` `[S]`
- [ ] **P1-10 — Delete the duplicate `oauth_fail`.** Remove the first definition
  (`auth/router.py:277-281`); the second shadows it and changes the redirect target.
  `[(SEC L1, ENG §4)]` `[S]`
- [ ] **P1-11 — Make registration enumeration-safe.** Replace the distinct
  `409 "Username or email already taken"` (`auth/router.py:102-104`) with a generic message (or a
  constant 201-shaped response). `[(SEC L2)]` `[S]`
- [ ] **P1-12 — Persist read state (or drop the feature honestly).** `message:read` emits
  `unread:update` but never writes `is_read`; wire a durable read receipt
  (`MessageRead(message_id,user_id)` table) or remove the event. `[(ENG §2, §3)]` `[M]`
- [ ] **P1-13 — Handle message send during a network drop.** `message:send` has no delivery ack,
  no queue and no optimistic/rollback path, so a send during a drop is silently lost; give
  consistent feedback (the failed-interview gate already emits `message:error` while the
  non-participant path silently returns — make them consistent). `[(ENG §2, §4)]` `[M]`
- [ ] **P1-14 — Add length/type validation to chat messages.** Constrain
  `MessageCreate` (`chat/schemas.py:4-5`) with `Field(min_length=1, max_length=4000)` and enforce
  the same server-side in the socket handler (`socket_handlers.py:114-135`) before storing.
  `[(SEC M3, BP Security)]` `[S]`
- [ ] **P1-15 — Validate message-history pagination.** Change `limit`/`offset` on
  `get_conversation_messages` (`chat/router.py:72-73`) to `Query(50, ge=1, le=200)` /
  `Query(0, ge=0)`. `[(SEC M6)]` `[S]`

---

## Phase 2 — Security hardening

- [ ] **P2-1 — Add the `is_participant` guard to socket typing/read events.**
  `typing:start`, `typing:stop`, `message:read` (`socket_handlers.py:161-196`) skip the check that
  `conversation:join`/`message:send` perform → any authenticated socket can spoof events into any
  conversation room. Add the same guard (+ interview-status gate) before each emit.
  `[(SEC H1, ENG §2, ENG #4)]` `[S]`
- [ ] **P2-2 — Require re-auth for account deletion.** Re-enable the password check
  (`auth/router.py:187-208`) and, for Google-only accounts, require a TOTP code; add
  `password`/`code` back to the `deletes` schema. Also revoke the socket session list on delete.
  `[(SEC H2, ENG §4)]` `[M]`
- [ ] **P2-3 — Give TOTP its own encryption key.** In `auth/totp.py:14-19` fail closed when
  `TOTP_ENCRYPTION_KEY` is unset instead of deriving the key from `SESSION_SECRET`; add the var to
  `.env`/`.env.example`. `[(SEC M4, BP Security)]` `[S]`
- [ ] **P2-4 — Remove the JWT query-string fallback.** Only accept the token from the Socket.IO
  `auth` payload (`socket_handlers.py:31-35`); the client already sends it that way.
  `[(SEC M7, BP Real-time)]` `[S]`
- [ ] **P2-5 — Make rate limiting see the real client.** Run uvicorn with
  `--proxy-headers --forwarded-allow-ips='*'` (only because nginx is the sole ingress) so
  `get_remote_address` reads `X-Forwarded-For` instead of `127.0.0.1`; verify by logging it.
  `[(SEC H4, ENG §7)]` `[S]`
- [ ] **P2-6 — Extend rate limiting to mutating/expensive endpoints.** Add `@limiter.limit(...)`
  to posts/comments, chat sends, friend requests, and especially `POST /interview/sessions`
  (each triggers a paid LLM call). Add an explicit lockout counter on the 2FA challenge.
  `[(BP Security, ENG §4)]` `[M]`
- [ ] **P2-7 — Re-encode uploaded avatars (optional hardening).** After the magic-byte check,
  decode + re-encode with Pillow before storing so EXIF/polyglot payloads cannot be served from
  `/uploads`. `[(SEC clean check, BP Security, ENG #10)]` `[S]`
- [ ] **P2-8 — Harden the AI interview path.** The LLM call uses raw `urllib` with **no timeout,
  no retry, no circuit breaker**, and the LLM decides pass/fail from user-authored text
  (prompt-injectable gate). Add timeouts + a deterministic fallback and treat the LLM as
  advisory, not the authorization decision. `[(ENG §4, ENG #10)]` `[M]`
- [ ] **P2-9 — Centralize and validate config.** Replace the `os.environ` rewrite loop
  (`l_env.py:8-14`) and the direct `os.getenv("CLOUDFLARE_*")` reads (`ai_service.py:26-27`) with a
  single Pydantic `BaseSettings` object injected everywhere. `[(BP Backend config)]` `[M]`

---

## Phase 3 — Performance & database

- [ ] **P3-1 — Fix the conversations N+1.** `get_all` + `chat/router.py:29-45` issue ~3N queries
  (participants, full `messages` list for `last_message`, per-conversation `unread_count`).
  Eager-load with `selectinload`/`joinedload` and aggregate unread counts in one grouped query.
  `[(SEC M1, ENG, BP Database)]` `[M]`
- [ ] **P3-2 — Fix the friends N+1.** `_to_list_item` does a `db.get(User)` +
  `_accepted_friend_ids` per row (`friends/service.py:198-203`). Batch both once per page and pass
  maps in. `[(SEC M2, BP Database)]` `[M]`
- [ ] **P3-3 — Stop per-row `column_property` count subqueries.** `Post.like_count`,
  `Post.comment_count`, `Comment.like_count` (`posts/model.py:65-67`) run a correlated subquery per
  row on every select. Compute counts only where needed, or keep a counter column.
  `[(BP Database)]` `[M]`
- [ ] **P3-4 — Standardize timezone-aware UTC.** Replace naive `datetime.utcnow` /
  `DateTime` without `timezone=True` in `chat/models.py` (`:13-14,50,61`) (and the interview
  inconsistency) with `DateTime(timezone=True)` + `datetime.now(timezone.utc)`; add an
  `ALTER ... TYPE timestamptz` migration. `[(SEC, ENG §3, BP Database)]` `[M]`
- [ ] **P3-5 — Fix the `Message.is_read` model.** A single boolean can't represent per-user read
  state; add a `MessageRead(message_id, user_id, read_at)` table (or drop read receipts).
  `[(ENG §3)]` `[M]`
- [ ] **P3-6 — Protect the search indexes from Alembic autogenerate + add a drift gate.**
  Add an `include_object` filter in `migration/env.py:10,19` to ignore the GIN/fts/trgm expression
  indexes, and add `alembic check` to the workflow so autogenerate cannot silently drop them again.
  Name autogenerated constraints instead of leaving `None`. `[(SEC M5, ENG §3, ENG #9)]` `[M]`
- [ ] **P3-7 — Standardize on `select()`, drop legacy `db.query`.** 8 legacy uses
  (e.g. `interview/failure_service.py:45-50,82-87`, `interview/service.py:47-53`) vs 73 modern.
  `[(BP Code quality)]` `[S]`
- [ ] **P3-8 — Squash the migration churn.** Three back-to-back `add_user_bio` revisions (two are
  no-op `pass` bodies) and two merge-heads; keep one linear history. `[(ENG §3, BP Database)]` `[S]`
- [ ] **P3-9 — Document or fix the single-worker presence assumption.** `active_connections`/
  `sid_to_user_id` (`socket_handlers.py:10-12`) split-brain under more than one worker; document the
  assumption or move to `AsyncRedisManager` + a shared presence store. `[(ENG §2, BP Real-time)]` `[M]`
- [ ] **P3-10 — (Optional) Optimistic concurrency for edit.** Last-write-wins on post/comment
  edits; acceptable for scope but note it. `[(ENG §4)]` `[L]`
- [ ] **P3-11 — Fix the `ConversationParticipant.__table_args__` shape.** It is assigned a bare
  `UniqueConstraint` instead of a tuple (`chat/models.py:27`); make it a tuple and normalize the
  mixed table casing (`USERS` vs `friendships`). `[(BP Database)]` `[S]`
- [ ] **P3-12 — Define socket event/room names as constants.** The protocol uses ad-hoc f-strings
  and an asymmetric `typing:start` → `typing`; put events + `user_room()`/`conversation_room()` in
  one place (Python + TS). `[(BP Real-time)]` `[S]`

---

## Phase 4 — Architecture & frontend

- [ ] **P4-1 — Break the `auth` ↔ `interview` import cycle.** Move the borrowed profile
  fields/serialization (`INTERVIEW_PROFILE_FIELDS` + `serialize_user_interview_fields`) into `auth`
  so `interview` imports `auth` one-way only; login should not transitively depend on the interview
  feature. `[(ENG §1, ENG #5)]` `[M]`
- [ ] **P4-2 — Lift `notify_user` into its own module.** It currently lives in `chat.service`, so
  `friends` and `posts` import chat internals; move it to `modules/notifications/`.
  `[(ENG §1)]` `[M]`
- [ ] **P4-3 — Delete duplicate/dead frontend files.** One component per concept: resolve the two
  `PostCard`s and two `Avatar`s and the dead `*Page.tsx` twins (`LoginPage`, `RegisterPage`,
  `ResetPassPage`, `SettingsPage`) plus `Resgister.tsx`/`reset_pass.tsx`/`Reset.tsx` duplicates and
  the never-imported components (`TwoFactorSection` gets wired instead — P1-3). `[(SEC, ENG §1,
  ENG #7, BP Structure, PRD)]` `[M]`
- [ ] **P4-4 — Consolidate the three transport layers onto `client.ts`.** `api/client.ts` (prefixes
  `/api`), `api/api.ts` (does not), and `friends/api.ts` (raw fetch) all reach the same backend;
  make `client.ts` the only transport and delete the raw call sites. `[(ENG §5, ENG #7, BP
  Frontend)]` `[M]`
- [ ] **P4-5 — Finish the chat page's real-time half.** `MessagesPage.tsx` never emits
  `typing:start`/`typing:stop`/`message:read`, has no loading/error UI and no send-failure handling;
  wire the events the backend already supports. `[(ENG §5, PRD #3)]` `[M]`
- [ ] **P4-6 — Add an error boundary.** A render throw currently blanks the whole app; wrap
  `<App/>` in `frontend/src/main.tsx`. `[(ENG §5)]` `[S]`
- [ ] **P4-7 — Turn on TypeScript strict mode.** Add `"strict": true` (and
  `noUncheckedIndexedAccess`) to `frontend/tsconfig.app.json` and fix the fallout.
  `[(BP Frontend)]` `[M]`
- [ ] **P4-8 — Remove `any` and boxed `Boolean`/`Number`.** 14 `any` sites (e.g. `client.ts:7`,
  `api.ts:69`, `socket.ts:69-80`) and `{ liked: Boolean; like_count: Number }`
  (`postApi.ts:167,169`) — use `unknown`/primitives. `[(BP Frontend)]` `[S]`
- [ ] **P4-9 — Spread the fetch pattern everywhere.** `SearchPage` has the correct
  AbortController + stale-guard + loading/error pattern; extract a `useApi`/query hook and use it in
  `MessagesPage`, `FriendsPage`, `NotificationSection`. `[(BP Frontend, ENG §5)]` `[M]`
- [ ] **P4-10 — Split oversized files and fix i18n keys.** `i18n.tsx` is 1236 lines keyed by
  English source text (translations silently orphan on any copy edit) — move to stable keys + one
  file per language; split `SearchPage.tsx` (438), `CommentItem.tsx` (408),
  `NotificationSection.tsx` (380). `[(BP Frontend, PRD)]` `[M]`
- [ ] **P4-11 — Use design tokens instead of inline hex.** Replace `bg-[#6c63FF]`-style strings
  with the theme tokens already in `tailwind.config.js`; remove near-duplicate hexes.
  `[(BP Frontend)]` `[M]`
- [ ] **P4-12 — Fix naming inconsistencies.** `class user` → `User`, `USERS` → `users`, typos
  (`creat_comm`, `chenge_pass`, `add_avat`, `oath_callback`, `Reciever`, `frinedship`, `reciever`),
  and table casing. `[(SEC, ENG §1, BP Structure)]` `[M]`
- [ ] **P4-13 — Rename/remove stray files.** `posts/model.py` → `models.py` (+ update importers),
  delete `migration/env.ex.py` and the unused `frontend/src/router.ts`. `[(ENG §1, §3)]` `[S]`
- [ ] **P4-14 — Remove the duplicate import.** `friends/router.py:6` and `:9` both import `user as
  User`. `[(ENG §1)]` `[S]`
- [ ] **P4-15 — (Optional) Add a store reset for tests.** Module-level singletons in `api.ts` are
  hard to reset between tests; export a reset hook. `[(BP Frontend)]` `[S]`

---

## Phase 5 — Code quality

- [ ] **P5-1 — Delete dead/commented-out code.** `friends/service.py:282-527` (half the file is the
  old implementation), `chat/router.py:134-172` (tutorial block), `ai_service.py:77-109`,
  `auth/router.py:146-150,219-227`; rely on git for history. `[(BP Code quality, ENG)]` `[S]`
- [ ] **P5-2 — Remove noise comments and fix user-facing typos.** `# pass`, `# why path`,
  `# why 32` etc. (`auth/router.py:63,78,186,306`); fix `"Post no found"`, `"User no found"`,
  `"unsupported frinedship state"`, `"Only the reciever may response"`, `"Pleas try again"`.
  Also remove the leftover commented fragments (`auth/schemas.py:91-96`, `auth/models.py:79`
  `# class R`) and the bare `pass` stub in `backend/app/databases.py:8`.
  `[(BP Code quality, BP Backend)]` `[S]`
- [ ] **P5-3 — Replace `print()` with `logging`.** No `logging` import exists; 18 `print()` calls
  (`auth/router.py`, `socket_handlers.py`, `chat/service.py`, `ai_service.py`). Use
  `logging.getLogger(__name__)` with levels + `exc_info`. `[(BP Backend, ENG §4)]` `[S]`
- [ ] **P5-4 — Tighten error handling.** Remove blanket `except Exception` (`auth/router.py:458-460`),
  stop swallowing failures after `print`, and return actionable `detail` strings (the delete-post
  403 is literally `"Error"`, `posts/router.py:57`). `[(BP Backend)]` `[S]`
- [ ] **P5-5 — De-duplicate the AI service setup.** `evaluate_answers` and `generate_questions`
  rebuild the same env/model/url/headers and call `urlopen`; extract one `_cf_run` client.
  `[(BP Backend)]` `[S]`
- [ ] **P5-6 — Add backend linting/formatting + pre-commit.** No ruff/black/flake8; add `ruff` +
  `pre-commit` and run it alongside the existing ESLint. `[(BP Code quality, ENG)]` `[M]`
- [ ] **P5-7 — Break up the 629-line `auth/router.py`.** Split login/register/refresh/reset, OAuth,
  avatar, and 2FA into services; the router should only do transport. `[(BP Backend, ENG §1)]` `[M]`
- [ ] **P5-8 — Stop blocking the event loop.** Many `async def` routes call synchronous SQLAlchemy
  and a 15 s blocking `urlopen` LLM call; make blocking routes plain `def` (threadpool) or move to an
  async stack. `[(BP Backend, ENG §4)]` `[M]`
- [ ] **P5-9 — Fix the DI outlier.** `session.py:14` opens its own `SessionLocal()` inside
  `read_token()` while the request already holds an injected session; pass the session through.
  `[(BP Backend)]` `[S]`
- [ ] **P5-10 — Clean the schema layer.** Remove the DB imports from `auth/schemas.py:2-8` and give
  `/auth/me` (a hand-rolled dict, `auth/router.py:172-183`) a real response model. `[(BP Backend)]` `[S]`

---

## Phase 6 — Testing & CI

- [ ] **P6-1 — Add a real test runner.** `backend/pyproject.toml` with `[tool.pytest.ini_options]`,
  a `conftest.py`, and Postgres-backed fixtures (not just in-memory SQLite, which doesn't exercise
  the GIN indexes / `with_for_update` / JSON columns). `[(ENG §6, BP Testing, EVAL)]` `[M]`
- [ ] **P6-2 — Add the 5 highest-value regression tests.** (1) auth session lifecycle incl.
  revocation; (2) object-level authorization (B cannot edit/read A's post/comment/interview);
  (3) socket authorization for non-participants (H1 regression); (4) interview gate + cooldown in
  **hours**; (5) search correctness + `escape_like` injection safety. `[(ENG §6, ENG #9)]` `[L]`
- [ ] **P6-3 — Add the migration drift test.** Run `alembic upgrade head` on throwaway Postgres and
  assert `alembic check` reports no drift. `[(ENG §6, ENG #9, SEC M5)]` `[M]`
- [ ] **P6-4 — Add a `make test` target.** `cd backend && python -m pytest -q`.
  `[(ENG §6)]` `[S]`
- [ ] **P6-5 — Add a CI workflow.** `.github/workflows/ci.yml` to install deps and run pytest (and
  later `alembic check` + `tsc`). `[(ENG §7, ENG #9, BP Code quality)]` `[S]`

---

## Phase 7 — Deployment & configuration

- [ ] **P7-1 — Ship a real one-command deploy + a root env template.** Add `env`/`up` targets that
  copy `.env.example` → `.env` and bring up db+backend+frontend+nginx in one command; reconcile the
  README with the actual compose file (the README's `cp backend/.env.example` points at a file that
  does not exist). `[(ENG §7, ENG #3, EVAL B2, PRD #2)]` `[M]`
- [ ] **P7-2 — Remove dev flags from the default compose.** Drop `uvicorn --reload` and the on-boot
  seed from `docker_compose.yml`, move bind-mounts + reload + seed into a `docker-compose.override.yml`
  for dev. `[(SEC H3, SEC C5, ENG §7, ENG #6)]` `[M]`
- [ ] **P7-3 — Fix the container topology.** Un-comment
  `depends_on: postgresql: condition: service_healthy`, drop `network_mode: host` for a compose
  network (expose only nginx 8443/8080), and fix the backwards `backend → nginx` dependency.
  `[(SEC H3, ENG §4, §7, ENG #3, BP Docker)]` `[M]`
- [ ] **P7-4 — Give the frontend a production build path and type-check it.** Multi-stage
  Dockerfile (`npm run build` → serve `dist/`), non-root user, and point nginx `location /` at the
  static root (keep Vite for dev via override). `[(ENG §5, §7, ENG #4, BP Docker, PRD)]` `[M]`
- [ ] **P7-5 — Run the backend as non-root.** Add a `USER` in `backend/Dockerfile`.
  `[(BP Docker)]` `[S]`
- [ ] **P7-6 — Fix nginx routing/headers.** Add `X-Forwarded-Proto`/`Host`, add `/search` (and
  `/notifications`) to the proxied regex, and add an `location /api/` block (or drop the `/api`
  prefix) so the app works without the Vite dev proxy. `[(SEC L4, ENG §2, ENG #5, BP Docker)]` `[M]`
- [ ] **P7-7 — Clean the dependency manifest.** Remove the `dotenv==0.9.9` / `python-dotenv==1.2.4`
  collision, drop `setuptools==3.3` and unused deps (`pypdf`, `netifaces`), and separate direct deps
  from the freeze (`requirements.in` + `pip-compile`). `[(BP Docker)]` `[S]`
- [ ] **P7-8 — Fix the Makefile.** `all: db` lacks a space; `.PHONY` lists non-existent
  `front`/`back`; `fclean` doesn't remove the DB volume; add the missing targets (`up`, `back`,
  `front`, `test`). `[(BP Config, ENG §7)]` `[S]`
- [ ] **P7-9 — Add image healthchecks.** Backend/frontend images have none (compose has some).
  `[(BP Docker)]` `[S]`
- [ ] **P7-10 — Reconcile README run steps with the real entrypoint.** Document `main:socket_app`
  (not `main:app`) so `/sockets` mounts, and the real `.env` path. `[(ENG §7, EVAL §2, PRD #1)]` `[S]`

---

## Phase 8 — Product, UX, subject & demo readiness

- [ ] **P8-1 — Flip the interview gate to browse-read-only-first.** Let everyone read
  immediately and require verification only for write actions (post/comment/message/like); the
  read-only mode already exists and is just wired to the *failure* state. `[(PRD §2, #4, EVAL B6)]` `[M]`
- [ ] **P8-2 — Auto-login after registration.** Registration currently bounces to `/login`.
  `[(PRD §2)]` `[S]`
- [ ] **P8-3 — Real profile data + editable expertise.** Replace the hard-coded `0` connection/
  follower counts and the fixed bio with real values, and add an expertise control in settings
  (currently set only at registration). `[(QA B6, PRD #8)]` `[M]`
- [ ] **P8-4 — One brand name everywhere.** Currently `FD Transcendence` / `Verity` / `@42` /
  `Dream Team` (tab title). Pick one. `[(PRD §1)]` `[S]`
- [ ] **P8-5 — Resolve the tagline contradiction.** The hero says "not your follower count" while
  the profile shows a `followers` stat; show a real signal or drop the follower stat.
  `[(PRD §1)]` `[S]`
- [ ] **P8-6 — Add guided empty states + a discovery rail.** Feed/network empty states with
  suggested people/posts; an expertise-based "people like you" rail on Explore (reuses search).
  `[(PRD #5, #6)]` `[M]`
- [ ] **P8-7 — Deep-link every notification type.** Seeded chat notifications don't match the
  client `parseNotification` pattern. `[(QA cross-ref, PRD #3, #7)]` `[S]`
- [ ] **P8-8 — Document the design system and claim the done modules.** The README must claim
  search, notifications, i18n, RTL and the 16-component design system (already built), each with a
  one-line "how to demo". `[(PRD §5, EVAL §4)]` `[S]`
- [ ] **P8-9 — Finish advanced chat (+1).** Add block-users and click-profile-from-chat on top of
  the existing typing/read/history. `[(PRD §3, §5, EVAL §4)]` `[M]`
- [ ] **P8-10 — Generalize file upload (+1).** Accept documents/PDFs with preview + progress +
  delete, beyond the avatar. `[(PRD §3, §5, EVAL §4)]` `[M]`
- [ ] **P8-11 — (Stretch) Pitch the AI interview as a module-of-choice Major (+2).** Harden it
  first (P2-8) and note the missing streaming. `[(PRD §3, §5)]` `[L]`
- [ ] **P8-12 — Harden the demo.** Seed a pre-passed account, ship a two-user chat script (two
  cookie jars), and rehearse the 5-minute walkthrough; verify each claimed module live.
  `[(PRD §6, #10, EVAL §7)]` `[M]`
- [ ] **P8-13 — Decide the unclaimed modules.** Public API, PWA/SSR, advanced permissions and
  devops are not built — either build, or explicitly list them as not claimed (never claim what you
  cannot show). `[(PRD §5, EVAL §4)]` `[S]`
- [ ] **P8-14 — Enforce claim discipline.** Do not overwrite the README to "16" until each row is
  demonstrated; an overclaim is worse than an honest 15. `[(PRD §5, EVAL §4)]` `[S]`
- [ ] **P8-15 — Rehearse the evaluator Q&A.** Each member names one file/feature they wrote
  (auth/bcrypt/JWT for abrami; design system/i18n/RTL for anel-men; socket/presence/notifications
  for ayoakouh; AI interview for Theo); prepare the "why no streaming/rate-limit" and cooldown
  answers. `[(EVAL §1, §7)]` `[M]`

---

## Already good — keep doing it (no action)

Do **not** change these; they were reviewed and are correct. Listed so they aren't "fixed" by
accident:

- **Secrets handling pattern** — `.gitignore` ignores `.env`/`.env.*`; fail-fast on missing config
  (the *values* in `.env.example` are the problem, not the mechanism). `[(SEC, EVAL)]`
- **Auth crypto** — bcrypt with per-hash salt, dummy-hash timing defense, JWT HS256 with required
  claims, token-version (`tv`) revocation, HttpOnly/Secure/SameSite cookies. `[(SEC, BP)]`
- **Password reset & 2FA brute-force protection** — hashed 6-digit code, 10-min expiry, 10-attempt
  cap, enumeration-safe send; 2FA challenge gated by a valid pending JWT + 5/min limit. `[(SEC)]`
- **Object-level authorization** — posts/comments/likes/friends/interviews/chat-read all enforce
  ownership; the only gap was the socket events (P2-1). `[(SEC clean check)]`
- **No XSS/SQLi** — no `dangerouslySetInnerHTML`; markdown renders React elements; search uses bound
  SQLAlchemy Core params with escaped `%`/`_`. `[(SEC clean check)]`
- **Tokens not in `localStorage`** — access token in a module variable, refresh in an HttpOnly
  cookie. `[(SEC clean check)]`
- **File-upload hardening** — extension whitelist + magic bytes + streaming 5 MB cap + random
  filename + cleanup (the re-encode in P2-7 is optional). `[(SEC, BP)]`
- **Friends transaction/locking** — `_mutation` context manager + `with_for_update()` + precise
  `IntegrityError` handling. `[(BP)]`
- **Socket reconnect/disconnect** — dynamic auth callback on reconnect, auth-vs-transport error
  separation, debounced refresh, multi-tab-aware disconnect cleanup. `[(BP, ENG)]`
- **Frontend store/state** — `useSyncExternalStore` external stores, shared 1-second cooldown
  timer, AbortController + stale-guard on SearchPage. `[(BP)]`
- **Search implementation & indexes** — GIN FTS + trigram indexes matching the predicates; migration
  chain resolves to a single head. `[(SEC, ENG, BP)]`
- **Git history** — 258 commits, 4 real authors, meaningful messages, PR-merge workflow.
  `[(EVAL §1, §4)]`
- **Responsiveness / styling / DB design** — Tailwind v4 responsive at 375px, well-defined schema
  with FKs and constraints. `[(EVAL §3)]`

---

## Master index — every source id mapped to a task

Guarantees full coverage of `docs/review.md`.

| Source id | Task |
|---|---|
| SEC C1 | P0-1 |
| SEC C2 | P0-2 |
| SEC C3 | P0-3 |
| SEC C4 | P0-4 |
| SEC C5 | P0-5 |
| SEC H1 | P2-1 |
| SEC H2 | P2-2 |
| SEC H3 | P7-2, P7-3 |
| SEC H4 | P2-5 |
| SEC H5 | P0-6 |
| SEC M1 | P3-1 |
| SEC M2 | P3-2 |
| SEC M3 | P1-14 |
| SEC M4 | P2-3 |
| SEC M5 | P3-6 |
| SEC M6 | P1-15 |
| SEC M7 | P2-4 |
| SEC M8 | P1-6 |
| SEC L1 | P1-10 |
| SEC L2 | P1-11 |
| SEC L3 | P1-7 |
| SEC L4 | P7-6 |
| ENG §1 (import cycle) | P4-1 |
| ENG §1 (notify_user) | P4-2 |
| ENG §1 (duplicate UI) | P4-3 |
| ENG §1 (naming/files) | P4-12, P4-13, P4-14 |
| ENG §1 (no shared core) | P2-1, P4-1 |
| ENG §2 (socket gaps / read state) | P2-1, P1-12 |
| ENG §2 (message:send silent) | P1-13 |
| ENG §2 (in-process registry) | P3-9 |
| ENG §3 (autogenerate drift) | P3-6 |
| ENG §3 (timestamps) | P3-4 |
| ENG §3 (Message.is_read) | P3-5 |
| ENG §3 (env.ex.py) | P4-13 |
| ENG §3 (no alembic check) | P3-6, P6-3 |
| ENG §4 (network drop) | P1-13 |
| ENG §4 (2FA lockout) | P2-6 |
| ENG §4 (AI timeout/injection) | P2-8 |
| ENG §4 (cooldown) | P1-1 |
| ENG §4 (concurrent edits) | P3-10 |
| ENG §4 (account deletion / socket) | P2-2 |
| ENG §4 (DB not ready) | P7-3 |
| ENG §5 (three transports) | P4-4 |
| ENG §5 (chat real-time half) | P4-5 |
| ENG §5 (silent errors) | P1-7, P5-4 |
| ENG §5 (no error boundary) | P4-6 |
| ENG §5 (no tsc in container) | P7-4 |
| ENG §6 (testing) | P6-1, P6-2, P6-3, P6-4 |
| ENG §7 (one command / README) | P7-1, P7-10 |
| ENG §7 (root .env) | P7-1 |
| ENG §7 (dev settings) | P7-2 |
| ENG §7 (seeds) | P0-5 |
| ENG §7 (nginx serves Vite) | P7-4 |
| ENG §7 (boot ordering) | P7-3 |
| ENG §7 (TLS keys) | P0-2 |
| ENG §7 (no CI) | P6-5 |
| ENG top-10 #1–#10 | P0-1/2, P1-1, P7-1, P2-1, P4-1, P7-2, P4-3/P4-4, P4-5/P4-6, P6-*, P2-8 |
| QA B1 | P1-2 |
| QA B2 | P1-1 |
| QA B3 | P1-3 |
| QA B4 | P1-4 |
| QA B5 | P1-5 |
| QA B6 | P8-3 |
| QA B7 | P1-8 |
| QA B8 | P1-7 |
| QA B9 | P1-9 |
| QA cross-ref (footer 404) | P0-3 |
| QA cross-ref (seeded notif) | P8-7 |
| PRD §1 (brand names) | P8-4 |
| PRD §1 (follower stat) | P8-5 |
| PRD §2 (auto-login, gate flip) | P8-2, P8-1 |
| PRD §3 (features) | P1-5, P8-3, P1-8, P8-9, P8-10 |
| PRD §4 (missing) | P8-1, P8-6 |
| PRD §5 (modules/points) | P0-4, P8-8, P8-9, P8-10, P8-11, P8-13, P8-14 |
| PRD §6 (demo) | P8-12 |
| PRD top-10 #1–#10 | P0-4, P7-1, P0-3, P8-1, P1-7, P1-3, P1-4, P8-3, P1-1, P8-12 |
| EVAL B1 | P0-1, P0-2 |
| EVAL B2 | P7-1 |
| EVAL B3 | P0-3 |
| EVAL B4 | P0-4 |
| EVAL B5 | P1-7 |
| EVAL B6 | P1-2, P8-1 |
| EVAL B7 | P1-3 |
| EVAL B8 | P1-1 |
| EVAL B9 | P1-4 |
| EVAL §1/§7 (rehearsal) | P8-15 |
| EVAL §2 (deployment/legal/browser) | P7-1, P0-3, P1-7 |
| EVAL §3 (env vars/secrets) | P0-1, P0-2, P0-6 |
| EVAL §4 (module points/majors) | P0-4, P8-8 |
| BP Structure #2/#3 | P4-3, P4-12 |
| BP Backend #4/#5/#6/#7/#8/#9/#10/#11 | P5-7, P5-9, P5-8, P5-4, P5-10, P2-9, P5-3, P5-5 |
| BP Database #13/#14/#15/#17 | P3-3, P3-1/P3-2, P3-4, P3-8/P3-11 |
| BP Security #20/#21/#22/#23 | P2-6, P0-1, P2-7, P2-4 |
| BP Frontend #24/#25/#26/#28/#29/#30/#31 | P4-4, P4-7, P4-8, P4-9, P1-7, P4-10, P4-11 |
| BP Real-time #32/#33/#36 | P2-1, P3-9, P3-12 |
| BP Quality #37/#38/#39/#40 | P5-1, P5-2, P3-7, P5-6 |
| BP Testing #41 | P6-1–P6-4 |
| BP Docker #42/#43/#44/#45 | P7-4/P7-5, P7-2/P7-3, P7-6, P7-7 |
| BP Config #46 | P7-8 |

---

## Definition of done

The repository is "review-clean" when:

1. `git ls-files` shows no real secrets and no `nginx/ssl/*` private keys, and `docs/review.md`'s
   C1/C2 are closed.
2. `docker compose up` (one command) brings up db+backend+frontend+nginx and the app loads over
   HTTPS with a clean browser console. `[(EVAL)]`
3. `alembic upgrade head && alembic check` reports no drift, and `python -m pytest -q` is green
   (including the hour-based cooldown test). `[(P1-1, P3-6, P6-1)]`
4. Privacy and Terms pages render from the footer links. `[(P0-3)]`
5. Every module claimed in the README is demonstrable end-to-end. `[(P0-4, P8-8)]`

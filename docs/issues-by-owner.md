# ft_transcendence — Fix plan by owner (push in 2 days)

**Push policy.** We do **not** push until every item in **Before push** is green — those are the bugs
and red flags that can make the project fail the evaluation. **Later** does not affect the pass and
is deferred until after the defence.

**Sources.** `docs/review.md` (findings) → `docs/to-do-from-review.md` (97 tasks, ids
`P0-1`…`P8-15`) → `docs/issues-from-review.md` (full write-ups) → `docs/must-fix-issues.md`
(the pass/fail short list).

**Owner map**

| Owner | Areas |
|---|---|
| **abrami** | Auth, Profiles, Posts & Feed (backend); Auth, Profiles, i18n and RTL (frontend) |
| **ayoakouh** | Friends system (send/accept/decline/remove) backend + frontend; AI Interview backend |
| **anel-men** | Chat & Notifications backend + frontend; Posts & Feed and AI Interview frontend |
| **melkess** | Advanced search, 2FA and online status backend + frontend; AI Interview failure page |
| **Shared** | Repo-wide infra/security/quality — nominate a lead per item |

**Legend.** Severity 🔴 blocker · 🟠 bug · 🟡 red flag / hardening · 🔵 quality · ⚪ optional.
Effort `[S]` ≤1 h · `[M]` half-day · `[L]` ≥1 day. `🔗` = already filed on GitHub (assignee shown);
every other issue below is **not yet filed** and carries its own **Title** and **Description**.

**Lanes**

| Lane | Contents | Count |
|---|---|---|
| **Before push** | Phases 0–2 (secrets, legal, every bug, every security red flag) + deploy blockers P7-1/P7-4/P7-6 | 33 |
| **Later** | Phases 3–8 (perf, architecture, code quality, tests, product/UX, extra modules) + remaining P7 | 64 |

---

## The 2-day schedule

### Day 1 — stop the bleeding (every 🔴 and 🟠 in Before push)
- **Shared/abrami:** P0-1 rotate secrets · P0-2 untrack TLS keys · P0-3 legal pages · P0-4 README ·
  P0-5 stop seeding · P0-6 OAuth HTTPS.
- **abrami:** P1-6 like-race · P1-9 avatar flash · P1-10 duplicate `oauth_fail` · P1-11 registration enum.
- **ayoakouh:** P1-1 cooldown · P1-2 gate vs badge.
- **anel-men:** P1-4 feed pagination · P1-5 PostCard · P1-7 console/401 · P1-8 chat row ·
  P1-12 read state · P1-13 send drop.
- **melkess:** P1-3 mount 2FA UI.
- **Deploy:** P7-1 one-command deploy · P7-4 frontend prod build · P7-6 nginx routing.

### Day 2 — harden, verify, freeze
- **abrami:** P2-2 deletion re-auth · P2-5 rate-limit headers · P2-7 avatar re-encode · P2-9 config.
- **ayoakouh:** P2-8 AI interview hardening.
- **anel-men:** P1-14 chat validation · P1-15 pagination params · P2-1 socket guard · P2-4 JWT fallback.
- **melkess:** P2-3 TOTP key · P2-6 rate limits + 2FA lockout.
- **All:** run the smoke test, fix fallout, then freeze and push.

---

# ✅ BEFORE PUSH — pass-critical

## abrami

**Blockers**
- **[P0-1] Purge and rotate all committed secrets** · 🔴[M]
  `.env.example` is tracked and contains live values — `SESSION_SECRET`, `CLOUDFLARE_API_TOKEN`,
  `CLOUDFLARE_ACCOUNT_ID`, `EMAIL_PASSWORD`, `GOOGLE_CLIENT_SECRET`. `SESSION_SECRET` is the JWT
  signing key *and* the source of the TOTP encryption key, so anyone with the repo can forge
  tokens and decrypt 2FA seeds; the rest are directly abusable. Placeholder every value, purge
  history (`git filter-repo`/BFG), and rotate each credential. *(shared — lead abrami)*
- **[P0-2] Un-track the TLS server key and root CA private key** · 🔴[S]
  `nginx/ssl/we.key` and `nginx/ssl/rootCA-key.pem` are tracked, enabling traffic decryption /
  injection and trusted-cert signing — a full MITM position. `.gitignore` came too late to help.
  `git rm --cached` all four files; nginx already regenerates certs at runtime. *(shared)*
- **[P0-3] Add Privacy Policy and Terms of Service pages (currently 404)** · 🔴[S] · 🔗 GitHub — **Assignee: abrami**
  The footer links `/privacy` and `/terms` land on "not found" because the routes are commented out
  (`App.tsx:12-13,115-116`) and the pages do not exist. Missing/inadequate legal pages are an
  explicit rejection clause. Add both pages with real content and re-enable the routes.
- **[P0-4] Rewrite README to claim the verified ~15 points and drop false "not implemented" claims** · 🔴[M]
  `README.md:308-310` claims only 4/14 points and calls friends, search, the AI interview and the
  verified badge "not implemented" — all are shipped. The evaluator reads the point count first, so
  the README alone risks an "incomplete work" verdict. Rewrite the point table, fix the run steps
  and the broken link. *(shared — lead abrami)*
- **[P0-6] Point the OAuth redirect and frontend URL at HTTPS** · 🔴[S]
  `.env.example:20-21` sets `GOOGLE_REDIRECT_URI=http://localhost:8000/...` and
  `FRONTEND_URL=http://localhost:5173`, so the OAuth callback hits the backend port over plain HTTP
  and bypasses nginx TLS. Move both to `https://localhost:8443`.

**Bugs**
- **[P1-6] Fix the like-race response returning liked=True after a rollback** · 🟠[S] · 🔗 GitHub — **Assignee: abrami**
  In `posts/router.py:100-103` the losing side of a concurrent like rolls back on
  `IntegrityError` but leaves `liked=True`, so the response contradicts the database.
- **[P1-9] Remove the "GU" avatar flash before auth resolves** · 🟠[S]
  On a hard reload the header briefly renders the fallback initials "GU" before the real avatar
  loads. Render a skeleton/blank until the user is known.
- **[P1-10] Delete the duplicate oauth_fail definition (dead first copy)** · 🟠[S] · 🔗 GitHub — **Assignee: abrami**
  `oauth_fail` is defined twice (`auth/router.py:277-281` and `:480-484`); the second shadows the
  first, the first is dead, and the two redirect to different targets. Remove the first.
- **[P1-11] Make registration enumeration-safe** · 🟠[S] · 🔗 GitHub — **Assignee: abrami**
  `auth/router.py:102-104` returns a distinct `409 "Username or email already taken"`, letting an
  attacker enumerate accounts. Login is already enumeration-safe; return a generic message.

**Red flags**
- **[P2-2] Require re-authentication (password or TOTP) for account deletion** · 🟡[M] · 🔗 GitHub — **Assignee: abrami**
  `auth/router.py:187-208` has the password check commented out, so a stolen token deletes the
  account. Re-enable the check and require a TOTP code for password-less (Google-only) accounts.
- **[P2-5] Make rate limiting see the real client via proxy headers** · 🟡[S] · 🔗 GitHub — **Assignee: abrami**
  uvicorn is started without `--proxy-headers`, so behind nginx every request appears from
  `127.0.0.1` and the 5/min auth limits become a global 5/min. Add the flag (nginx is sole ingress).
- **[P2-7] Re-encode uploaded avatars to strip polyglot/EXIF payloads** · 🟡[S] · 🔗 GitHub — **Assignee: abrami**
  The upload checks extension + magic bytes but stores bytes as-is. Decode and re-encode with
  Pillow before storing so embedded payloads/EXIF cannot be served from `/uploads`.
- **[P2-9] Centralize config in Pydantic BaseSettings and drop the os.environ rewrite** · 🟡[M] · 🔗 GitHub — **Assignee: abrami**
  `l_env.py:8-14` mutates `os.environ` at import and `interview/ai_service.py` reads `getenv`
  directly, so no single component owns configuration. Introduce one typed `BaseSettings` and inject
  it everywhere. *(coordinate ayoakouh)*

## ayoakouh

**Blockers**
- **[P0-5] Stop seeding default-password demo accounts on container start** · 🔴[S]
  `docker_compose.yml:27` runs `scripts/seed_all.py` on every boot, creating `alice@test.com` /
  `password123` etc. Gate seeding behind `SEED_DEMO_DATA` + an explicit `SEED_PASSWORD` and drop it
  from the default command. *(shared)*
- **[P1-2] Make the interview gate and the "Verified" badge use one source of truth** · 🔴[M]
  Seeded/new users get `interview_status='passed'` (badge shows) but have no passed
  `InterviewSession`, so `_has_passed_interview` (`auth/router.py:160`) returns false and the guard
  (`App.tsx:70`) bounces them to `/interview`. Pick one source of truth. *(co-owns with abrami)*

**Bugs**
- **[P1-1] Fix the interview cooldown unit bug (minutes used where hours intended)** · 🟠[S]
  `interview/failure_service.py:62` uses `timedelta(minutes=cooldown_hours)`, so a "1 h" cooldown
  lasts ~1 minute and the countdown contradicts its label; the repository's only test expects hours
  and cannot pass. Change to `hours` and fix `BASE_COOLDOWN_HOURS`.

**Red flags**
- **[P2-8] Harden the AI interview path (timeouts, retry, no LLM-decided auth gate)** · 🟡[M] · 🔗 GitHub — **Assignee: ayoakouh**
  `evaluate_answers` calls Cloudflare over raw `urllib` with no timeout/retry/circuit breaker, so a
  hung request holds the worker; and the LLM decides pass/fail from user-authored text, making the
  gate prompt-injectable. Add timeouts + a deterministic fallback and treat the LLM as advisory.

## anel-men

**Bugs**
- **[P1-4] Add feed pagination / load-more (feed is hard-capped at 20 posts)** · 🟠[S] · 🔗 GitHub — **Assignee: anel-men**
  `FeedPage.tsx` requests the default 20 posts and never requests another page. Use the existing
  `?limit=&offset=` (`posts/router.py:28`) to add load-more or infinite scroll.
- **[P1-5] Unify PostCard and show edit/delete on feed, explore and detail** · 🟠[M] · 🔗 GitHub — **Assignee: anel-men**
  Two divergent `PostCard`s exist — `components/post/PostCard.tsx` (no actions) and
  `components/posts/PostCard.tsx` (edit/delete) — so authors can only manage posts from profile.
  Collapse to one with an `isOwner` prop.
- **[P1-7] Clean the browser console and fix the socket 401 auth race** · 🟠[S–M] · 🔗 GitHub — **Assignee: anel-men**
  A normal load logs `Socket error:` and makes two 401s (`/api/chat/conversations`,
  `/api/chat/notifications`) before socket auth resolves; ~17 debug `console.*` sites remain.
  Authenticate before the first fetch, retry once, and gate logs behind `import.meta.env.DEV`.
- **[P1-8] Update the chat conversation row (preview + unread) live on a new message** · 🟠[M] · 🔗 GitHub — **Assignee: anel-men**
  A message in a non-open conversation updates only the global badge; the affected row keeps its old
  preview/unread until reload. Patch the row on `message:new`.
- **[P1-12] Persist message read state (message:read never writes is_read)** · 🟠[M] · 🔗 GitHub — **Assignee: anel-men**
  `message:read` emits `unread:update` but never writes `is_read`, so read state is lost on reload.
  Add a durable read receipt or remove the event honestly.
- **[P1-13] Handle message send during a network drop (no ack, silent loss)** · 🟠[M] · 🔗 GitHub — **Assignee: anel-men**
  `message:send` has no ack/queue/optimistic-rollback, so a send during a drop is silently lost, and
  failure paths are inconsistent (silent `return` vs `message:error`). Add delivery feedback and make
  failures consistent.

**Red flags**
- **[P1-14] Validate chat message content length and type** · 🟡[S] · 🔗 GitHub — **Assignee: anel-men**
  `MessageCreate` (`chat/schemas.py:4-5`) is unconstrained and the socket handler stores
  `data["content"]` straight into a `Text` column, allowing multi-megabyte messages. Add
  `Field(min_length=1, max_length=4000)` and enforce it server-side.
- **[P1-15] Validate message-history pagination parameters** · 🟡[S] · 🔗 GitHub — **Assignee: anel-men**
  `get_conversation_messages` (`chat/router.py:72-73`) accepts any integer `limit`/`offset`, so
  `limit=-1` or a huge `offset` raises or forces expensive scans. Use `Query(50, ge=1, le=200)` /
  `Query(0, ge=0)`.
- **[P2-1] Add the is_participant guard to socket typing/read events** · 🟡[S] · 🔗 GitHub — **Assignee: anel-men**
  `typing:start`, `typing:stop` and `message:read` (`socket_handlers.py:161-196`) skip the
  `is_participant` check that join/send perform, so any authenticated socket can spoof events into
  any conversation room. Add the guard (+ interview gate) before each emit.
- **[P2-4] Remove the JWT query-string fallback on socket connect** · 🟡[S] · 🔗 GitHub — **Assignee: anel-men**
  `socket_handlers.py:31-35` accepts the access token from `?token=` in addition to the handshake
  `auth` payload; query strings leak via logs/proxies. Accept only `auth["token"]`.

## melkess

**Bugs**
- **[P1-3] Mount the 2FA settings UI (TwoFactorSection is never rendered)** · 🟠[S] · 🔗 GitHub — **Assignee: melkess**
  `TwoFactorSection.tsx` has full setup/verify/disable logic and the backend works, but nothing
  imports it, so 2FA is unreachable. Render it in `pages/setting.tsx`.

**Red flags**
- **[P2-3] Give TOTP a dedicated encryption key instead of deriving it from the JWT secret** · 🟡[S] · 🔗 GitHub — **Assignee: melkess**
  `auth/totp.py:14-19` falls back to `SHA256("verity-totp:" + SESSION_SECRET)`, coupling 2FA secrecy
  to the JWT key. Fail closed when `TOTP_ENCRYPTION_KEY` is unset.
- **[P2-6] Extend rate limiting to mutating/expensive endpoints and add a 2FA lockout counter** · 🟡[M] · 🔗 GitHub — **Assignee: melkess**
  Only auth/search are limited, so posts/comments, chat sends, friend requests and especially
  `POST /interview/sessions` (paid LLM) are unbounded; the 2FA challenge has no lockout. Add limits
  and a lockout counter. *(coordinate endpoint owners)*

## Shared / deploy

- **[P7-1] Ship a real one-command deploy and a root env template** · 🔴[M]
  The README's `cp backend/.env.example backend/.env` points at a nonexistent file and no single
  command brings up db+backend+frontend+nginx. Add `make env && make up` copying the root
  `.env.example` → `.env`, and reconcile the README with the compose file.
- **[P7-4] Give the frontend a production build path and run the type-check** · 🟡[M]
  `frontend/Dockerfile` runs `npm run dev` (no type-check) and nginx proxies to it, so the stack is a
  dev server, not a containerised deploy. Use a multi-stage build serving `dist/` (Vite only in an
  override).
- **[P7-6] Fix nginx routing and forwarded headers (/api, /search, X-Forwarded-Proto)** · 🟠[M]
  `nginx/conf/default.conf:34` omits `/api` and `/search` and sets no `X-Forwarded-Proto`, while
  `client.ts:18` prefixes every call with `/api`, so requests fall through to the Vite proxy and
  break in a static build. Add the `/api/` location, `/search`, and the forwarded headers.

---

# 🕒 LATER — safe to defer (does NOT affect the pass)

None of these are on GitHub yet; each has a Title and Description.

## abrami (Later)

- **[P3-3] Replace per-row column_property count subqueries** · 🔵[M]
  `Post.like_count`, `Post.comment_count` and `Comment.like_count` are `column_property(...)` correlated
  subqueries (`posts/model.py:65-67`), so every select of posts/comments runs a per-row `COUNT(*)`.
  Compute counts only where needed or keep denormalized counters.
- **[P3-10] (Optional) Add optimistic concurrency for post/comment edits** · ⚪[L]
  Edits have no version check, so it is last-write-wins. Add a version column and reject stale writes
  if desired.
- **[P4-1] Break the auth ↔ interview import cycle** · 🟡[M]
  `auth/router.py` imports interview serialization/models while interview imports auth, so login
  transitively depends on the interview feature. Move the borrowed profile fields into `auth` and let
  interview import auth one-way. *(with ayoakouh)*
- **[P4-10] Split oversized files and move i18n to stable keys per language** · 🔵[M]
  `i18n.tsx` is 1236 lines keyed by the English source string, so any copy edit silently orphans
  translations; `SearchPage.tsx` (438), `CommentItem.tsx` (408) and `NotificationSection.tsx` (380)
  are also oversized. Move i18n to stable keys/one file per language and split the files.
- **[P5-7] Break up the 629-line auth god router** · 🔵[M]
  `auth/router.py` implements login, register, logout, refresh, reset, OAuth, profile, password
  change, avatar and all 2FA flows inline. Split into services with a thin router.
- **[P5-9] Fix the DI outlier where read_token opens its own DB session** · 🔵[S]
  `auth/session.py:14` opens its own `SessionLocal()` while the request already holds an injected
  session — two sessions per request. Pass the request session through.
- **[P5-10] Clean the schema layer (remove DB imports, type /auth/me)** · 🔵[S]
  `auth/schemas.py:2-8` imports SQLAlchemy/bcrypt leftovers and `/auth/me` returns a hand-rolled
  dict. Remove the DB imports and give `/auth/me` a real response model.
- **[P8-2] Auto-login after registration** · 🟡[S]
  Registration redirects to `/login` with no auto-login, forcing an immediate re-type. Issue session
  tokens on registration and route into the app.
- **[P8-3] Show real profile data and make expertise editable** · 🟡[M]
  The profile shows hard-coded `0` connection/follower counts and a fixed bio, and expertise is set
  only at registration. Wire real values and add an expertise control in Settings.
- **[P8-5] Resolve the follower-count tagline contradiction** · 🟡[S]
  The hero says "Not your follower count" while the profile shows a `followers` stat. Show a real
  signal instead or drop the follower stat.
- **[P8-10] Generalize file upload for +1 module** · 🟡[M]
  Upload is avatar-only; add multiple file types with preview, progress and delete to make the
  file-upload module demonstrable.

## ayoakouh (Later)

- **[P3-2] Fix N+1 queries in the friends listings** · 🔵[M]
  `_to_list_item` runs a `db.get(User)` and an `_accepted_friend_ids` query per row
  (`friends/service.py:198-203`), so each listing is ~2N+2 queries. Batch both once per page.
- **[P4-14] Remove the duplicate import in friends/router.py** · 🔵[S]
  `friends/router.py:6` and `:9` both import `user as User`. Keep one.
- **[P5-5] De-duplicate the AI service HTTP setup** · 🔵[S]
  `evaluate_answers` and `generate_questions` each rebuild the same env/model/url/headers and call
  `urlopen`. Extract one `_cf_run(payload)` client.
- **[P8-1] Flip the interview gate to browse-read-only-first** · 🟡[M]
  A new/seeded user is redirected to `/interview` before seeing a post, the biggest drop-off/demo
  risk. Let everyone browse read-only and require verification only for write actions.
- **[P8-11] (Stretch) Pitch the AI interview as a module-of-choice Major (+2)** · 🟡[L]
  The AI interview is the most original piece and is unclaimed; it lacks streaming and a router rate
  limit, so harden it (P2-8) first, then document it as a Major with limitations stated.

## anel-men (Later)

- **[P3-1] Fix N+1 queries when listing conversations** · 🔵[M]
  `get_all` + `chat/router.py:29-45` issue ~3N queries — participants lazy-loaded, `last_message`
  loads the whole history, unread counted per conversation. Eager-load and aggregate unread in one
  grouped query.
- **[P3-4] Standardize timezone-aware UTC timestamps in chat and interview** · 🟡[M]
  `chat/models.py:13-14,50,61` writes naive `datetime.utcnow` into plain `DateTime` columns while
  posts/auth/friends use aware UTC. Move to `DateTime(timezone=True)` + `now(timezone.utc)` and add a
  migration.
- **[P3-5] Model read receipts per user instead of a single Message.is_read boolean** · 🔵[M]
  Read state is a property of (message, reader); a single boolean can only express two-party chat and
  is never written today. Add a `MessageRead(message_id, user_id, read_at)` table (ties into P1-12).
- **[P3-11] Fix ConversationParticipant.__table_args__ shape and normalize table casing** · 🔵[S]
  `chat/models.py:27` assigns a bare `UniqueConstraint` instead of a tuple, so the constraint may not
  be created; table casing is also mixed (`USERS` vs `friendships`). Wrap it and normalize.
- **[P3-12] Define socket event and room names as shared constants** · 🔵[S]
  Rooms use ad-hoc f-strings (`conversation_{id}`, `user_{id}`) and the typing events are asymmetric,
  so a typo silently creates an unjoined room. Centralize events and `user_room()`/`conversation_room()`.
- **[P4-2] Lift notify_user out of chat.service into a notifications module** · 🔵[M]
  `friends/router.py` and `posts/router.py` import `chat.service` just to notify, chaining feature
  modules. Move `notify_user` into `modules/notifications/`.
- **[P4-5] Finish the chat page's real-time half (typing, read, send failures)** · 🔵[M]
  `MessagesPage.tsx` never emits `typing:start`/`typing:stop`/`message:read` and has no
  loading/error/send-failure UI. Wire the events the backend already supports.
- **[P8-7] Deep-link every notification type** · 🟡[S]
  Seeded chat notifications do not match the client `parseNotification` pattern, so they do not
  deep-link. Align the notification content so every type parses and navigates.
- **[P8-9] Finish advanced chat (+1 module)** · 🟡[M]
  Advanced chat is partially implemented (typing/read/history exist) but block-users and
  click-profile-from-chat do not. Add them to make the module fully demonstrable.

## melkess (Later)

- **[P3-6] Protect the GIN search indexes from Alembic autogenerate and add a drift gate** · 🟡[M]
  The fts/trgm `text()`/`postgresql_using="gin"` indexes do not round-trip, so `--autogenerate`
  emits drops; add an `include_object` filter in `migration/env.py:10,19`, name constraints, and add
  `alembic check`.
- **[P3-9] Document or fix the single-worker presence assumption** · 🟡[M]
  Online state lives in module-level `active_connections`/`sid_to_user_id` (`socket_handlers.py:10-12`),
  which splits across workers. Document the single-worker constraint or move presence to a shared store.
- **[P6-3] Add an Alembic migration drift test** · 🔵[M]
  Nothing prevents the next autogenerate from dropping the search indexes again. In CI/tests, run
  `alembic upgrade head` against throwaway Postgres and assert `alembic check` reports no drift.
- **[P8-6] Add guided empty states and an expertise discovery rail** · 🟡[M]
  Empty feed/network panels show nothing actionable and there is no way to discover relevant people
  beyond search. Add empty states that suggest people/posts and an expertise-based "people like you"
  rail on Explore.

## Shared (Later)

- **[P3-7] Standardize on select() and remove legacy db.query** · 🔵[S]
  The codebase mixes 8 legacy `db.query(...)` calls with 73 modern `select()`. Migrate the legacy
  calls to SQLAlchemy 2 style.
- **[P3-8] Squash the migration churn (three add_user_bio revisions, two merge-heads)** · 🔵[S]
  Repeated unreviewed autogenerate left duplicate/no-op revisions and two merge migrations. Collapse
  to one linear history.
- **[P4-3] Delete duplicate and dead frontend files/components** · 🔵[M]
  Two `PostCard`s, two `Avatar`s, dead page twins (`*Page.tsx`, `Resgister.tsx`, `reset_pass.tsx`) and
  never-imported components drift and bloat the bundle. Keep one implementation per concept.
- **[P4-4] Consolidate the three frontend transport layers onto client.ts** · 🔵[M]
  `api/client.ts` (prefixes `/api`), `api/api.ts` (does not) and `friends/api.ts` (raw fetch) reach
  the backend three ways. Make `client.ts` the single transport.
- **[P4-6] Add a React error boundary around the app** · 🔵[S]
  Any render throw blanks the whole app to a white screen. Wrap `<App/>` in an error boundary in
  `main.tsx` with a fallback page.
- **[P4-7] Enable TypeScript strict mode** · 🔵[M]
  `frontend/tsconfig.app.json` omits `"strict"`, leaving `strictNullChecks`/`noImplicitAny` off. Add
  `"strict": true` (+ `noUncheckedIndexedAccess`) and fix the fallout.
- **[P4-8] Remove any and boxed Boolean/Number types** · 🔵[S]
  14 `any` sites and boxed-primitive return types (`{ liked: Boolean; like_count: Number }`) disable
  checking at the network boundary and behave unexpectedly. Use `unknown`/primitives.
- **[P4-9] Extract and reuse a fetch hook (AbortController + loading/error)** · 🔵[M]
  `SearchPage` has the correct abort/stale-guard/loading pattern; `MessagesPage`, `FriendsPage` and
  `NotificationSection` use `.catch(console.error)` with no loading/abort. Extract a shared hook.
- **[P4-11] Use design tokens instead of inline hex colors** · 🔵[M]
  Components hard-code hexes in class strings (`bg-[#6c63FF]`, near-duplicate casing) while a theme
  with tokens exists. Replace inline hexes with the tokens.
- **[P4-12] Fix naming inconsistencies and typos** · 🔵[M]
  `class user` is lowercase, tables mix `USERS` with lowercase, and identifiers/strings contain
  typos (`creat_comm`, `chenge_pass`, `add_avat`, `oath_callback`, `Reciever`, `frinedship`).
  Standardize naming and spelling.
- **[P4-13] Rename/remove stray files (posts/model.py, migration/env.ex.py, router.ts)** · 🔵[S]
  `posts` uses `model.py` (others use `models.py`), `migration/env.ex.py` is a stale duplicate, and
  `frontend/src/router.ts` is an unused second router. Rename/delete accordingly.
- **[P4-15] (Optional) Add a test reset hook for the auth store** · ⚪[S]
  Auth state lives in module-level singletons in `api.ts` that leak between tests. Export a
  `__resetAuthStoreForTests()` helper.
- **[P5-1] Delete dead and commented-out code** · 🔵[S]
  Large dead blocks remain (`friends/service.py:282-527`, `chat/router.py:134-172`,
  `ai_service.py:77-109`, commented handlers in `auth/router.py`). Remove them; git keeps history.
- **[P5-2] Remove noise comments and fix user-facing typos** · 🔵[S]
  Placeholder comments (`# pass`, `# why path`, `# why 32`) remain and `detail` strings contain
  typos (`"Post no found"`, `"unsupported frinedship state"`, `"Pleas try again"`). Clean both.
- **[P5-3] Replace print() with the logging module** · 🔵[S]
  The backend logs with `print()` (18 sites) and never imports `logging`, so there are no levels,
  timestamps or routing. Use `logging.getLogger(__name__)` with `exc_info`.
- **[P5-4] Tighten error handling (no blanket except, actionable details)** · 🔵[S]
  Blanket `except Exception` blocks swallow errors and some `detail` strings are useless (delete-post
  403 is literally `"Error"`). Narrow the catches and return actionable messages.
- **[P5-6] Add backend linting/formatting (ruff + pre-commit)** · 🔵[M]
  The backend has no linter/formatter and no pre-commit hook, so unused imports and ordering slip
  through. Add `ruff` + `.pre-commit-config.yaml` and run them in CI.
- **[P5-8] Stop blocking the event loop (async routes calling sync DB / urlopen)** · 🔵[M]
  Many `async def` routes call synchronous SQLAlchemy and the interview path runs a ~15 s blocking
  `urlopen`, stalling every concurrent request on the worker. Make blocking routes plain `def` or
  offload long jobs.
- **[P6-1] Add a real test runner and Postgres-backed fixtures** · 🔵[M]
  There is one stdlib `unittest` using in-memory SQLite and a `sys.path` hack; no pytest config,
  `conftest.py`, CI or `make test`. Add these with Postgres fixtures (SQLite skips the GIN indexes /
  `with_for_update` / JSON columns).
- **[P6-2] Add the 5 highest-value regression tests** · 🔵[L]
  Cover: (1) auth session lifecycle incl. revocation; (2) object-level authorization; (3) socket
  authorization for non-participants (the P2-1 regression); (4) the interview gate + cooldown in
  hours; (5) search correctness + `escape_like` safety.
- **[P6-4] Add a make test target** · 🔵[S]
  There is no `make test`; the only test never runs automatically. Add `test: cd backend && python -m
  pytest -q`.
- **[P6-5] Add a CI workflow** · 🔵[S]
  There is no CI, so neither the test nor the drift check runs on push/PR. Add
  `.github/workflows/ci.yml` installing deps and running pytest (later `alembic check` + `tsc`).
- **[P7-2] Remove dev flags (--reload, on-boot seed) from the default compose** · 🟡[M]
  The default `docker_compose.yml` runs `uvicorn --reload` and seeds demo data with source
  bind-mounts — a dev stack shipped as the deploy path. Move them into an override file.
- **[P7-3] Fix the container topology (dependency health, host networking)** · 🟡[M]
  The Postgres health dependency is commented out, all services use `network_mode: host` (exposing
  8000/5432), and the backend oddly depends on nginx. Use a compose network exposing only nginx and
  fix the boot edge.
- **[P7-5] Run the backend container as non-root** · 🔵[S]
  `backend/Dockerfile` has no `USER`, so the app and its migrations run as root. Add a non-root user.
- **[P7-7] Clean requirements.txt (dotenv collision, unused deps, direct vs transitive)** · 🔵[S]
  Both `dotenv==0.9.9` and `python-dotenv==1.2.4` are pinned, plus `setuptools==3.3` and unused
  `pypdf`/`netifaces`. Remove the collision and separate direct deps (`requirements.in`).
- **[P7-8] Fix the Makefile targets and fclean** · 🔵[S]
  `all:db` is missing a space, `.PHONY` lists non-existent targets, and `fclean` doesn't remove the
  DB volume. Fix them and add the missing targets.
- **[P7-9] Add healthchecks to the backend and frontend images** · 🔵[S]
  Neither image defines a `HEALTHCHECK`, so orchestration can't gate on container health. Add one to
  each Dockerfile.
- **[P7-10] Reconcile README run steps with main:socket_app and the real .env path** · 🔵[S]
  The README says `main:app` (so `/sockets` is not mounted and chat breaks) and points at the wrong
  `.env`. Document `main:socket_app` and the real path.
- **[P8-4] Use one brand name everywhere** · 🟡[S]
  The product is `FD Transcendence`, `Verity`, `@42` and `Dream Team` in different places. Pick one
  and apply it consistently.
- **[P8-8] Document the design system and claim the already-built modules** · 🟡[S]
  Advanced search, notifications, i18n, RTL and the 16-component design system are built but not
  claimed in the README. Add them with a one-line "how to demo".
- **[P8-12] Harden the demo (pre-passed account, two-user script, rehearsal)** · 🟡[M]
  Risks: the interview gate bounces seeded accounts, the two-user chat demo needs two cookie jars,
  and the walkthrough isn't rehearsed. Seed a pre-passed account, ship a two-user script, rehearse.
- **[P8-13] Decide the unclaimed modules (Public API, PWA/SSR, permissions, devops)** · 🔵[S]
  These are not built; the README should not imply otherwise. Either build them or list them as not
  claimed.
- **[P8-14] Enforce claim discipline in the README** · 🔵[S]
  ~15 points are within reach; overclaiming without demonstrating each module is worse than an
  honest 15. Don't raise the total until every row has a demo.
- **[P8-15] Rehearse the evaluator Q&A per member** · 🟡[M]
  Each member must explain the project and one feature they wrote (auth for abrami; design
  system/i18n/RTL for abrami; friends/AI interview for ayoakouh; socket/chat for anel-men;
  search/2FA for melkess) and answer the weak-spot probes.

---

## Open GitHub issues → task id → assignee → lane

All 22 filed issues are pass-critical and sit in **Before push**.

| GitHub issue | Task | Assignee | Lane |
|---|---|---|---|
| Centralize config in Pydantic BaseSettings… | P2-9 | abrami | Before |
| Harden the AI interview path… | P2-8 | ayoakouh | Before |
| Re-encode uploaded avatars… | P2-7 | abrami | Before |
| Extend rate limiting… + 2FA lockout counter | P2-6 | melkess | Before |
| Make rate limiting see the real client… | P2-5 | abrami | Before |
| Remove the JWT query-string fallback… | P2-4 | anel-men | Before |
| Give TOTP a dedicated encryption key… | P2-3 | melkess | Before |
| Require re-authentication for account deletion | P2-2 | abrami | Before |
| Add the is_participant guard to typing/read | P2-1 | anel-men | Before |
| Validate message-history pagination parameters | P1-15 | anel-men | Before |
| Validate chat message content length and type | P1-14 | anel-men | Before |
| Handle message send during a network drop | P1-13 | anel-men | Before |
| Persist message read state | P1-12 | anel-men | Before |
| Make registration enumeration-safe | P1-11 | abrami | Before |
| Delete the duplicate oauth_fail definition | P1-10 | abrami | Before |
| Update the chat conversation row live | P1-8 | anel-men | Before |
| Clean the browser console + fix the 401 race | P1-7 | anel-men | Before |
| Fix like-race response returning liked=True | P1-6 | abrami | Before |
| Unify PostCard and show edit/delete | P1-5 | anel-men | Before |
| Add feed pagination / load-more | P1-4 | anel-men | Before |
| Mount the 2FA settings UI | P1-3 | melkess | Before |
| Add Privacy Policy and Terms of Service pages | P0-3 | abrami | Before |

---

## Ready to push — smoke test (all must pass)

1. `git ls-files` shows **no** real secrets and **no** `nginx/ssl/*` private keys. *(P0-1, P0-2)*
2. Privacy and Terms render from the footer links. *(P0-3)*
3. The README's point count matches what the demo shows. *(P0-4)*
4. `make env && make up` starts db+backend+frontend+nginx; the app loads over **HTTPS** with a
   **clean console, no 401s**. *(P7-1, P7-4, P7-6, P1-7)*
5. A fresh boot creates **no** default-password accounts. *(P0-5)*
6. The interview cooldown reads in **hours** and the single test passes. *(P1-1)*
7. 2FA can be enabled/disabled from Settings. *(P1-3)*
8. Account deletion requires a password/TOTP. *(P2-2)*
9. A non-participant socket cannot spoof typing/read. *(P2-1)*

**Freeze:** only after all nine pass. Then push, and open the defence with the deferred "Later" list
as the next backlog.

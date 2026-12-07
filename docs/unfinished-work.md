# ft_transcendence — Unfinished work (source-level audit)

**Question answered:** *"Read the codebase and check if anything is not finished."*

**Mode:** read-only. No application file was edited, committed or pushed for this audit; every
"Fix" below is a snippet you apply yourself.

**Scope:** the whole tree at the reviewed commit — backend (FastAPI + SQLAlchemy/Alembic +
PostgreSQL + Socket.IO), frontend (`frontend/src/**`, React 19 + Tailwind v4), `docker_compose.yml`,
`nginx/`, migrations.

**Headline:** there is **no `TODO`, `FIXME`, `XXX`, `NotImplementedError` or "coming soon"** marker
anywhere in `backend/**` or `frontend/src/**`. Nothing is self-flagged as unfinished. The unfinished
work is instead **silent**: half-wired features, orphaned files, commented-out code and stale
scaffolding. This document is that register, grounded in `file:line`.

**Sources:** this consolidates the *"Unfinished-work register"* section of `docs/review.md` and the
task ids of `docs/to-do-from-review.md`. Each item carries its **task id** so you can jump straight
to the fix.

**Legend:** `Owner` = suggested owner. `[S]` ≤ 1 h · `[M]` half-day · `[L]` ≥ 1 day.

**Counts:** 5 half-wired features · 4 dead-code groups · 5 commented-code groups · 5 no-op
migrations · 5 not-production-ready items.

---

## 0. TL;DR

| Verdict | Detail |
|---|---|
| **Nothing is self-labelled unfinished.** | `grep -rniE 'TODO|FIXME|NotImplemented|coming soon'` in `backend` + `frontend/src` → no real hits. |
| **5 features are built but not reachable/consistent.** | Privacy & Terms (404), 2FA (unmounted), gate vs badge (contradiction), cooldown unit bug, deletion re-auth. |
| **9 groups of dead/orphaned code.** | Duplicate auth page-set + unused `router.ts`, ~13 never-imported components/modules, stale `env.ex.py`. |
| **5 blocks of commented-out code.** | Worst: ~240 lines in `friends/service.py`. |
| **5 no-op migrations.** | 2× `add_user_bio`, 3× merge-heads (all `pass`). |
| **5 not-production-ready items.** | Dev-server Dockerfile, seeded default passwords, `--reload` + host networking, no one-command deploy. |
| **What is NOT unfinished.** | Posts, comments, likes, friends, search, chat, notifications, i18n/RTL, OAuth+PKCE, TOTP backend, avatar upload — all implemented and wired. |

---

## 1. Features built but never finished / never wired up

### U1 — Privacy Policy & Terms of Service pages do not exist (404)
**Task:** `P0-3` · **Owner:** abrami · **[S]** · **Maps to:** `SEC C3`, `EVAL B3`, `PRD #3`

- Footer links to `/privacy` and `/terms`: `frontend/src/components/footer.tsx:18-19`.
- Routes are commented out and the imports too:
  - `frontend/src/App.tsx:12-13` → `// import Privacy from './pages/Privacy'` / `// import Terms from './pages/Terms'`
  - `frontend/src/App.tsx:115-116` → `{/* <Route path="/privacy" element={<Privacy />} /> */}` / `{/* <Route path="/terms" element={<Terms />} />}`
- `ls frontend/src/pages/ | grep -iE 'privacy|terms'` → **no such file**.

**Impact.** Both links land on "Page Not Found". The subject states that missing/inadequate legal
pages **result in project rejection** — this is pass-critical.

**Fix.** Create `frontend/src/pages/Privacy.tsx` and `frontend/src/pages/Terms.tsx` with real
content, uncomment the imports and the two `<Route>` entries, and confirm the footer links resolve.

**Done when.** Both URLs render real content (not placeholders) and the footer links work.

---

### U2 — 2FA is fully built on both ends but never mounted (unreachable)
**Task:** `P1-3` · **Owner:** melkess · **[S]** · **Maps to:** `QA B3`, `EVAL B7`, `PRD #6`

- `frontend/src/components/setting/TwoFactorSection.tsx` contains complete setup / verify / disable
  logic calling `/auth/2fa/*`.
- `grep -rn TwoFactorSection frontend/src` returns **only its own definition** — nothing imports it.
- The backend works end-to-end (`backend/app/modules/auth/router.py:509-590`):
  `POST /auth/2fa/setup` → secret/QR · `POST /auth/2fa/verify-setup` → `totp_enabled: true` ·
  login returns `requires_2fa` + `temp_token` · `POST /auth/2fa/login` → tokens ·
  `POST /auth/2fa/disable` → off.

**Impact.** The entire 2FA feature is unreachable through the product, and it is also the cheapest
module point to recover (+1).

**Fix.** Import and render `<TwoFactorSection …/>` in `frontend/src/pages/setting.tsx`, passing
`enabled`, `hasPassword` and `onStatusChange`.

**Done when.** A user can enable/disable 2FA from Settings.

---

### U3 — Interview gate and the "Verified" badge use different sources of truth
**Task:** `P1-2` · **Owner:** ayoakouh (with abrami) · **[M]** · **Maps to:** `QA B1`, `EVAL B6`

- `backend/app/modules/auth/models.py:61` → `interview_status` defaults to `PASSED`
  (`server_default=text("'passed'")`), so the UI renders a **"Verified"** badge.
- `backend/app/scripts/seed_all.py` never sets `interview_status`, so seeded users inherit `passed`.
- But `_has_passed_interview()` (`backend/app/modules/auth/router.py:160`) computes `interview_passed`
  from the presence of a passed `InterviewSession`, which those users **do not** have.
- `frontend/src/App.tsx:70` → `if (!user.interview_passed && !isFailed) return <Navigate to="/interview" replace />`.

**Impact.** Every seeded/new account shows "Verified" yet is bounced to `/interview` on first load.

**Fix.** Pick one source of truth — seed a passed `InterviewSession` for demo users, **or** stop
defaulting the column and derive the badge from the same `interview_passed` the guard uses.

**Done when.** The gate and the badge agree for every account.

---

### U4 — Interview cooldown: minutes used where hours were intended
**Task:** `P1-1` · **Owner:** ayoakouh (countdown UI: melkess) · **[S]** · **Maps to:** `QA B2`, `EVAL B8`

- `backend/app/modules/interview/failure_service.py:62` →
  `db_user.interview_retry_after = current_now + timedelta(minutes=cooldown_hours)`
  (the `hours=` line above it is commented out).
- `backend/app/modules/interview/failure_service.py:9` → `BASE_COOLDOWN_HOURS = 1`.

**Impact.** A cooldown labelled "1 h" actually lasts ~1 minute; the on-screen countdown contradicts
its own label. The repository's **only test** (`backend/tests/test_interview_failure.py`) expects a
24-hour cooldown, so the suite **cannot pass** against this code.

**Fix.** Change to `timedelta(hours=cooldown_hours)` and set `BASE_COOLDOWN_HOURS` to match the
documented behaviour (24).

**Done when.** The cooldown is hours long and the existing test passes.

---

### U5 — Account deletion requires no re-authentication
**Task:** `P2-2` · **Owner:** abrami · **[M]** · **Maps to:** `SEC H2`

- `backend/app/modules/auth/router.py:187-208` → the password check is commented out; only the
  literal confirmation string `"Delete Account"` is required.

**Impact.** A stolen access token is enough to irreversibly delete the account; Google-only accounts
have no password path at all. (Separately, the client sends `{password}` instead of `{confirm}`, so
deletion from the UI always fails — the guard is simultaneously too weak and broken.)

**Fix.** Re-enable the password check, require a TOTP code for accounts without a password, add
`password`/`code` back to the `deletes` schema, and fix the client field.

**Done when.** Deletion requires a second factor.

---

## 2. Dead code — present, compiles, referenced by nothing

### U6 — Duplicate auth page-set + an unused second router
**Tasks:** `P4-3`, `P4-13` · **Owner:** abrami · **[M]** · **Maps to:** `ENG §1`, `BP Structure`

- `frontend/src/router.ts` is a **full second, hash-based router** (`routeMap`, `useHashRoute`,
  `Router`). It is **not mounted** — the app uses `react-router-dom` via `App.tsx` / `main.tsx`.
- Its `routeMap` imports `LoginPage`, `RegisterPage`, `ResetPassPage`, `SettingsPage` from
  `./pages/*` — a **different** set from the live `App.tsx`, which imports `./pages/Login`,
  `./pages/Resgister`, `./pages/Reset`, `./pages/setting`.
- So the tree carries **two login pages, two register pages, two reset pages and two settings
  pages**. Only the `navigate()` helper from `router.ts` is still imported (by the four dead twins
  plus `components/login.tsx` and `components/Register.tsx`).

**Fix.** Pick the live set, delete the twins and `router.ts` (or reduce `router.ts` to just the
`navigate` helper if it is still wanted), and repoint the remaining imports.

**Done when.** One page per concept; `grep` finds no second router.

---

### U7 — Never-imported components (0 references each)
**Task:** `P4-3` · **Owner:** abrami · **[M]** · **Maps to:** `ENG §1`, `BP Structure`

Verified `0` imports for each:

- `frontend/src/components/Reset_pass.tsx`
- `frontend/src/components/profile/{ProfileInf,ProfilePub,ProfileShare}.tsx`
- `frontend/src/components/discussion/{CommentList,CommentHeader,CommentActions,DiscussionHeader}.tsx`
- `frontend/src/components/ui/{MetaRow,CenteredStatus,IconButton}.tsx`
- `frontend/src/components/posts/ProfilePosts.tsx`
- `frontend/src/components/layout/NexusShell.tsx`
- `frontend/src/components/sidebar.tsx` (only a code comment in `App.tsx` mentions "sidebar")

**Fix.** Delete the ones superseded by live components; wire up any that were meant to be used.

**Done when.** No file in `components/**` has zero imports.

---

### U8 — Never-imported modules
**Task:** `P4-3` · **Owner:** abrami · **[S]** · **Maps to:** `ENG §1`

- `frontend/src/api/commentTree.ts` — 0 references (the live tree builder is elsewhere).
- `frontend/src/api/is-react-component.ts` — 0 references.
- `frontend/src/pages/reset_pass.tsx` — superseded by `ResetPassPage.tsx`; 0 references to the file
  itself.

**Fix.** Delete them.

---

### U9 — Stale duplicate Alembic env
**Task:** `P4-13` · **Owner:** abrami · **[S]** · **Maps to:** `ENG §1`, `BP Structure`

- `backend/app/migration/env.ex.py` is an unmaintained copy of `backend/app/migration/env.py`.
  Alembic uses `env.py`; the `.ex` file is dead.

**Fix.** `rm backend/app/migration/env.ex.py`.

---

## 3. Commented-out code left in the tree

### U10 — ~240 commented lines in the friends service
**Task:** `P5-1` · **Owner:** ayoakouh · **[S]** · **Maps to:** `BP Quality`

- `backend/app/modules/friends/service.py:282-527` is the **entire old implementation**, commented
  out (imports, helpers, `are_friends`, etc.). Only a small active stub sits above it.

**Impact.** Half the file is dead; a reader cannot tell live from dead code. Git already preserves
the history the comments were meant to keep.

**Fix.** Delete the commented block.

---

### U11 — Commented handler bodies and `# pass` markers
**Task:** `P5-1`, `P5-2` · **Owner:** abrami · **[S]** · **Maps to:** `BP Quality`

- `backend/app/modules/auth/router.py` — `# pass` / commented bodies at
  `:63, :79, :100, :127, :146-150, :189, :219, :227, :245, :426, :434` around live auth logic.
- `backend/app/modules/chat/router.py:134-172` — a 38-line tutorial block at the end of the file.
- `backend/app/modules/interview/ai_service.py:77-109` — a dead commented prompt/body.
- `backend/app/modules/auth/schemas.py:91-96` — 4 commented lines.
- `backend/app/modules/auth/models.py:79` — commented `# class R`.
- `backend/app/databases.py:8` — bare `pass` stub in the `Base` class (harmless, but a stub smell).

**Fix.** Remove the comments; the code that matters is already live.

---

## 4. Migration churn — no-op revisions

### U12 — Five empty migrations
**Task:** `P3-8` · **Owner:** melkess (migration area) · **[S]** · **Maps to:** `ENG §3`, `BP Database`

| File | `upgrade()` / `downgrade()` |
|------|------------------------------|
| `backend/app/migration/versions/9ca3aff1986b_add_user_bio.py` | `pass` / `pass` |
| `backend/app/migration/versions/53ff3da3f9ee_add_user_bio.py` | `pass` / `pass` |
| `backend/app/migration/versions/20261204_merge_heads.py` | `pass` / `pass` |
| `backend/app/migration/versions/20261205_merge_heads.py` | `pass` / `pass` |
| `backend/app/migration/versions/48fd8fdfa40c_merge_migrations.py` | `pass` / `pass` |

**Note.** The migration chain is **currently valid and single-headed** (`48fd8fdfa40c` is the only
leaf), so this is **not** a "multiple heads" failure — it is autogenerate churn. Two `add_user_bio`
revisions and two merge-heads are the signature of branches repeatedly cut before a clean base.

**Fix.** Squash to one linear history (drop the empty `add_user_bio` revisions; keep a single merge
where genuinely needed). Relates to `P3-6` (index-protection) and `P6-3` (drift test).

---

## 5. Not production-ready (build / deploy / start-up)

### U13 — Frontend container runs the Vite dev server
**Task:** `P7-4` · **Owner:** deploy (frontend lead abrami) · **[M]** · **Maps to:** `ENG §5/§7`, `BP Docker`

- `frontend/Dockerfile` → `CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]`.
- `frontend/package.json` has a real build (`"build": "tsc -b && vite build"`) but the container
  never uses it, so the image is a dev server and `tsc` is never exercised.

**Fix.** Multi-stage Dockerfile: `npm run build` → serve `dist/`; run as a non-root user; point
nginx `location /` at the static root (keep Vite for dev via an override).

---

### U14 — Default-password demo accounts seeded on every boot
**Task:** `P0-5` · **Owner:** ayoakouh · **[S]** · **Maps to:** `SEC C5`

- `docker_compose.yml:27` → `... && python scripts/seed_all.py && uvicorn ...` (runs on every start).
- `backend/app/scripts/seed_all.py:505` → `password = os.getenv("SEED_PASSWORD", "password123")`.

**Impact.** Every deployment ships working known-credential accounts
(`alice@test.com` / `password123`, …).

**Fix.** Gate behind `SEED_DEMO_DATA` and require an explicit `SEED_PASSWORD`; remove the seed call
from the default compose command.

---

### U15 — Debug/dev settings in the "deploy" path
**Task:** `H3` · **Owner:** deploy · **[M]** · **Maps to:** `SEC H3`

- `docker_compose.yml:27` runs uvicorn with `--reload`.
- Services use `network_mode: host` (`:14, :38, …`), so backend `:8000` and Postgres `:5432` are
  reachable directly over plain HTTP, bypassing nginx TLS. The subject requires browser↔backend HTTPS.

**Fix.** Remove `--reload`, drop host networking, publish only nginx.

---

### U16 — No single-command deploy
**Task:** `P7-1` · **Owner:** deploy · **[M]** · **Maps to:** `ENG §7`, `EVAL B2`

- The README's `cp backend/.env.example backend/.env` points at a file that **does not exist** (the
  only template is the root `.env.example`).
- There is no single command that brings up db + backend + frontend + nginx.

**Fix.** Add `make env && make up` that copies the root `.env.example` → `.env` and starts the whole
stack; reconcile the README with the actual compose file.

---

## 6. What is *not* unfinished (verified complete)

To avoid over-claiming, these were checked and are implemented and wired:

- Auth (bcrypt, JWT with token-version revocation, refresh cookie, OAuth + PKCE, password reset,
  TOTP **backend**), profiles, avatar upload.
- Posts, comments (threaded), likes, feed, explore.
- Friends lifecycle (send/accept/decline/remove) with transactional locking.
- Advanced search (filters, sort, pagination), chat + notifications (Socket.IO), presence.
- i18n (3 languages) and RTL.

The only **not-built-at-all** modules (guide only, honestly unimplemented) are the **Public API**
and a **complete LLM/streaming interface** — both are covered in `docs/review.md` §4 and the
evaluation-readiness review.

---

## 7. How to close this register

Work the items in pass-risk order (matches the phased list in `docs/to-do-from-review.md`):

1. **Day 1 — half-wired features:** U1 (`P0-3`), U2 (`P1-3`), U3 (`P1-2`), U4 (`P1-1`), U5 (`P2-2`).
2. **Day 1–2 — production readiness:** U13 (`P7-4`), U14 (`P0-5`), U15 (`H3`), U16 (`P7-1`).
3. **Day 2 — hygiene (non-pass-affecting, "Later"):** U6–U9 (dead code), U10–U11 (commented code),
   U12 (migration churn).

When every item above is ticked, the interrupted/abandoned-work signal is gone: nothing is built
but unreachable, nothing is dead in the tree, and the deployment is a real containerised build.

---

*Cross-references:* full detail in `docs/review.md` → *"Unfinished-work register"* and the matching
`C*/H*/M*/L*` findings; task ids in `docs/to-do-from-review.md`; per-owner split in
`docs/issues-by-owner.md`; pass-critical catalogue in `docs/pass-critical-issues.md`.

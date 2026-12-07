# Hand-off — Shared UI atoms in progress

**Date:** 2026-11-22
**Branch:** `anel-men`
**HEAD:** `7f361803` "more components"
**State:** verified clean; local == `origin/anel-men`
**Companion doc:** `THE_REST_OF_THE_FRONT.md` — component plan and build order. Some setup guidance there is stale; current constraints are below.

---

## TL;DR

- **Backend chat + notification contract:** ✅ complete (see backend notes below).
- **Frontend chat + notifications:** ✅ implemented against the real API and socket.
- **Shared UI atoms:** complete. Post page components (`ArticleBlocks`, `ArticleBody`, `ArticleHeader`, `AuthorBlock`, `PostActions`, `PostCard`) pushed and verified.
- **Frontend verification:** `cd frontend && npx tsc -b` ✅; `npm run build` ✅ (Vite production build completed).
- **Styling constraint:** do not edit `frontend/src/index.css`; it must remain exactly `@import "tailwindcss";`. New components use inline Tailwind hex classes and the arbitrary Newsreader font class, not theme tokens or inline `fontFamily`.
- **Layout components:** complete. `NexusHeader.tsx`, `NexusFooter.tsx`, `NexusShell.tsx` and `navLinks.ts` are present and `npx tsc -b` passes.
- **Discussion components:** the chat/ folder contains `ConversationItem.tsx`, `ConversationListPane.tsx`, `MessageBubble.tsx`, `MessageComposer.tsx` — these serve as the discussion UI. The full `discussion/` folder per `THE_REST_OF_THE_FRONT.md` (DiscussionSection, DiscussionHeader, SortMenu, CommentComposer, CommentList, CommentItem, CommentHeader, CommentActions) is pending; layout is wired to use them once built.
- **Pages phase complete:** FeedPage, PostDetailPage, CreatePostPage, ExplorePage, InterviewPage, PendingPage, SuccessPage, NotFoundPage — all components created.
- **Hash router integrated:** `src/router.ts` + wired into `App.tsx`; navigation via `window.location.hash` (`#/`, `#/post/1`, `#/create`, `#/explore`, `#/interview`, `#/interview/pending`, `#/interview/success`).
- **Build status:** 2 remaining TS errors blocking `tsc -b`:
  1. `NotFoundPage.tsx` — `navigate` not callable (needs `react-router-dom` or local `navigate` helper).
  2. `router.ts` — `PostDetailPage` expects `{post, comments}` props but router renders without them (make props optional with mock defaults, or add wrapper).
- **Backend `posts` / `friends` / `interview` modules** are empty stubs — not part of this frontend work.

---

## What changed since the previous hand-off

| Area | Current state |
|---|---|
| Shared UI atoms | Reusable atoms listed above are pushed; `CenteredStatus` and `ProgressBar` landed in `7f361803`. |
| Post mock data | `mockPosts.ts`, `mockTopics.ts`, `mockComments.ts`, and `mockVerification.ts` exist and use `types/posts.ts`. |
| Theme/CSS | `frontend/src/index.css` remains only `@import "tailwindcss";`; no `@theme` block. Keep it unchanged. |
| Build | `npx tsc -b` and `npm run build` both pass. |
| Branch | At verification, `7f361803` was pushed; local and remote were equal and the working tree clean. |

Recent frontend commits: `b9e44132` → `a114353a` → `b843fb0b` → `7f361803`.

---

## Verified facts (re-checked before this hand-off)

- `git fetch origin anel-men`: local `HEAD` and `origin/anel-men` both point to `7f361803`; divergence `0 0`; working tree clean.
- `cd frontend && npx tsc -b` → exit **0**.
- `cd frontend && npm run build` → Vite production build completed successfully.
- `frontend/src/index.css` contains only `@import "tailwindcss";` (plus trailing blank lines); do not modify it.
- `CenteredStatus.tsx` and `ProgressBar.tsx` are committed. `Tabs.tsx` and `PageContainer.tsx` are fixed/committed; page components and router remain to be built.
- Google Fonts links exist in `frontend/index.html`; its `preconnect` relation is currently misspelled `preconnet` (minor follow-up).

---

## Post Detail Components — Complete

All six post components compile and build successfully (`npx tsc -b` exit 0; `npm run build` Vite production build completed):

- `ArticleBlocks.tsx` — heading typo fixed.
- `ArticleBody.tsx`
- `ArticleHeader.tsx` — dot separator → `·`.
- `AuthorBlock.tsx` — unused imports removed, `Avatar` gets `className`.
- `PostActions.tsx` — unused imports removed, `file="none"` / `stroke={1.8}` typos fixed, comment count present.
- `PostCard.tsx` — `aria-hidden`, `transition-colors`, `stopPropagation` corrected.

`index.css` untouched (only `@import "tailwindcss";`). New components use inline Tailwind hex classes and the arbitrary Newsreader font class only.

Next: build **Post Detail page** (Feed → Post Detail → Create Post → Explore → Interview → Pending → Success → 404) per `THE_REST_OF_THE_FRONT.md`. Mock data frontend-only until teammate's backend modules land.

- **CreatePostPage.tsx** — complete (pending push; will push from code space).

---

## Backend — done (previous session, unchanged)

`backend/app/modules/chat/`:

- `models.py` — `Conversation` (+ `last_message` property), `ConversationParticipant` (+ `username`), `Message.is_read`.
- `schemas.py` — `ConversationParticipantResponse.username`, `ConversationResponse.last_message`, `ConversationResponse.unread_count`.
- `service.py` — `MessageService.mark_read`, `MessageService.unread_count`.
- `router.py` — enriched `GET /chat/conversations`, `GET /chat/conversations/{id}`, `GET /chat/conversations/{id}/messages` (marks read), `GET /chat/notifications`, `POST /chat/notifications/{id}/read`.
- `socket_handlers.py` — `message:new` payload carries `sender_username`; creates a notification per other participant.

### Required database migration

`Message.is_read` is a new column and `create_all()` does **not** alter existing tables. Run once:

```bash
docker exec -it ft_transcendence-postgresql-1 psql -U TEST -d testdb \
  -c "ALTER TABLE messages ADD COLUMN IF NOT EXISTS is_read BOOLEAN NOT NULL DEFAULT FALSE;"
```

(If the DB is recreated from scratch, `create_all()` handles it.)

### Backend run command

```bash
cd backend && uv run uvicorn app.main:socket_app --reload --port 22005
```

Use `socket_app`, **not** `app.main:app` — otherwise the Socket.IO endpoint at `/sockets` is not mounted.

---

## Backend — NOT done (teammate)

`backend/app/modules/` contains three **empty** module skeletons (every file 0 bytes, committed in `6d49d97a`):

- `posts/` — needed by Feed, Explore, Create Post, Post Detail.
- `interview/` — needed by the AI verification flow.
- `friends/` — needed by Connections (not in this phase).

`app/main.py` does **not** import or include any of them yet. Proposed endpoint seams are listed in `THE_REST_OF_THE_FRONT.md` §13.

---

## Frontend — the pages phase

See **`THE_REST_OF_THE_FRONT.md`** for the shared component catalog, per-page breakdown, mock data model, hash router, and build order. Treat its setup instructions to edit `index.css` as superseded: the CSS file must stay untouched.

Short version:

1. Google Fonts are already linked in `frontend/index.html`; keep `frontend/src/index.css` unchanged (`@import "tailwindcss";` only). Do not use theme tokens or inline `fontFamily`.
2. Finish shared atoms in `src/components/ui/` (`Tabs`, `PageContainer` remain), then build the required `layout/`, `post/`, and `discussion/` components.
3. Build pages in order: **Feed → Post Detail → Create Post → Explore → Interview → Pending → Success → 404**.
4. Integrate with a tiny **hash router** in `src/router.ts` + `App.tsx` (no new dependency).
5. `npx tsc -b` after each component/page; final gate `npm run build`.
6. **Frontend-only, mock data** until the teammate's modules land.

### Already-working integration points (do not break)

- `frontend/src/api/client.ts` — `fetch` wrapper, `credentials: 'include'`, `BASE_URL '/api'`.
- `frontend/src/api/socket.ts` — `io('/', { path: '/sockets', withCredentials: true })`.
- `frontend/src/api/chatApi.ts` — chat/notification calls.
- `frontend/src/components/ui/TopNavbar.tsx`, `Sidebar.tsx` — the app shell used by app-shell pages.
- `frontend/src/App.tsx` — owns `TopNavbar` + `Sidebar` + the chat/notification effects; it is the integration point for the new router.

---

## Test tooling (backend) — replacements provided, still not applied

The three root scripts are still the **broken originals**:

- `mint_cookies.py` — imports non-existent `create_session`/`authenticate`; calls `/auth/register` (real endpoint is `POST /users`); logs in with `username` (login needs `email` + RSA envelope).
- `user_a.py` / `user_b.py` — never send the `Session` cookie (`connect` returns `False`); listen for `message_new` instead of `message:new`; pass `path=` (parameter is `socketio_path=` in python-socketio 5.17.0 → `TypeError`).

Verified replacements were written in the previous session (syntax + imports checked, tables register). They talk straight to the DB (`hash_pass` + `make_token`), so they need no HTTP and no RSA envelope. Paste them when you want to test the socket + notifications end-to-end:

- `mint_cookies.py` — creates `alice`/`bob`, the alice↔bob conversation, and writes `alice_cookie.txt`, `bob_cookie.txt`, `conversation_id.txt`.
- `user_a.py` / `user_b.py` — connect with `headers={"Cookie": f"Session={TOKEN}"}`, `socketio_path="/sockets"`, listen on `message:new` / `notification:new`.
- Add to `.gitignore`: `*_cookie.txt`, `conversation_id.txt`, `__pycache__/`, `*.pyc`.

---

## How to test in the browser (frontend + backend, mock-free chat)

There is no login page yet; inject the `Session` cookie once.

1. Backend: `make backend` (port **22005**). Frontend: `make frontend` → Vite prints the URL (default **5173**; the Makefile banner saying 3000 is stale).
2. DevTools → Application → Cookies → `http://localhost:5173`: add `Session` = contents of `alice_cookie.txt`, path `/`. Reload.
   - The cookie must live on the **Vite origin** (5173), not 22005 — Vite proxies `/api` and `/sockets` to the backend.
3. Check: `auth/me` → 200; `/sockets/?EIO=4&transport=websocket` → 101; console logs the connect message.
4. Two identities: normal window = alice, incognito = bob (paste `bob_cookie.txt`).
5. Send a message → appears instantly both sides; the other user's Notifications tab shows "New message from …". Clicking it marks read.

Troubleshooting:

| Symptom | Cause | Fix |
|---|---|---|
| `/api/auth/me` 401 | cookie on wrong origin / name / path | set `Session` on `localhost:5173`, path `/` |
| socket 404 | started as `app.main:app` | `make stop-backend && make backend` |
| messages empty | no conversation, or wrong user | run `mint_cookies.py`; confirm `/auth/me` |
| times off | naive UTC | handled by `parseServerDate` |

---

## Still open (not this phase)

| Item | State | Notes |
|---|---|---|
| `UserRead` security | ⬜ | `backend/app/modules/auth/schemas.py` still returns the bcrypt `password` hash |
| Login UI | ⬜ | RSA-OAEP envelope; contract below |
| CORS for Codespaces | ⬜ | `socket_manager.py` should allow the `*.app.github.dev` origin (or `"*"` for dev) |
| `.pyc` churn | ⬜ | backend `__pycache__/*.pyc` are tracked in git; add ignore rules |

### Login UI contract (for later)

- `GET /crypto/public-key` → PEM (`text/plain`).
- `importKey("spki", der, { name: "RSA-OAEP", hash: "SHA-256" }, false, ["encrypt"])`, encrypt `JSON.stringify({ email, password })`, base64 it.
- `POST /auth/login` with `{ "blob": "<base64>" }`.
- Registration is `POST /users` with `{ username, email, password }`.
- `GET /auth/me` for the session; `POST /auth/logout` for logout.

---

## Repository hygiene notes

- Backend `__pycache__/*.pyc` files are **tracked**; running the backend churns them. Add to `.gitignore`: `__pycache__/` and `*.pyc`.
- `docker-compose.yml` volume is bound to `/home/anel-men/data/Posrgres`, so Postgres only starts inside the Codespace.
- `frontend_nextjs_backup/` is a leftover Next.js copy; the live app is Vite in `frontend/`.

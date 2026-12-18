# P-001 — Design

## Overview
Mirror the existing DSH variant (`web/src/dsh-bridge.js` + `dsh/server.mjs`): `web/build.cjs`
emits one more file, `web/EditHere.team.html`, which is `EditHere.html` with
`web/src/team-bridge.js` injected before `</body>`. `team/server.mjs` serves it with the CSP
`connect-src 'none'` replaced by `connect-src 'self'`. The bridge uses the public page API
`globalThis.EditHereWeb` (see `web/src/app.js` ~line 1609): `project()`, `projectRevision()`,
`onProjectChange(fn)`, `feedbackForDsh()`, `notify(msg)`.

## Architecture
```
teammate browser ── GET /            → EditHere.team.html (CSP connect-src 'self')
                 ── POST /api/drafts  (debounced on every project change)
                 ── POST /api/feedback (explicit "Send to team")
owner browser    ── GET /inbox        → team/inbox.html
                 ── /api/admin/*      (Authorization: Bearer TEAM_ADMIN_TOKEN)
owner agent      ── node team/cli.mjs pull <id> --out <dir>   → handoff folder
```
Files:
- `web/src/team-bridge.js` (new), `web/build.cjs` (emit team variant), `web/EditHere.team.html` (built, committed like the others)
- `team/server.mjs`, `team/store.mjs`, `team/handoff.mjs`, `team/cli.mjs`, `team/inbox.html`
- `team/skill/SKILL.md`, `team/README.md`, `team/tests/*.test.mjs`
- `.gitignore`: add `/team/data/` and `.cursor/repos/`

## Data model (disk, `TEAM_DATA_DIR`, default `<repo>/team/data`)
```
data/feedback/<id>/meta.json        # see below
data/feedback/<id>/feedback.json    # as submitted (embedded images, feedback-minimal-4 set export)
data/feedback/<id>/annotated-<n>.png  # extracted from submission.annotated[n-1].dataUrl, n from 1
data/drafts/<clientId>.json         # {clientId, author, title, pageUrl, updatedAt, revision, project}
```
`<id>` = `YYYYMMDD-HHMMSS-<6 hex>` (UTC). `clientId` = `/^[a-f0-9]{32}$/`.
meta.json:
```json
{"id":"…","status":"new","author":"An","title":"Login page","pageUrl":"https://…",
 "createdAt":"ISO","updatedAt":"ISO","adminNote":"",
 "summary":{"pages":1,"annotations":3},
 "annotated":["annotated-1.png"],
 "history":[{"at":"ISO","status":"new"}]}
```
Status enum: `new | accepted | rejected | sent | done`.
`summary.annotations` = count of all `{number,text}` items found by a recursive walk of every
`annotations` array in feedback.json, plus `groupNotes` entries.
Writes are atomic (write `*.tmp` then rename). Author ≤ 80 chars, title ≤ 200, pageUrl ≤ 2000,
adminNote ≤ 4000; trim; author required.

## Contracts
All JSON. POST requires `Content-Type: application/json` (415 otherwise). Errors: `{"error":"msg"}`.
Body > 64 MiB → 413. If `TEAM_SUBMIT_KEY` is set, public POSTs need header `X-Team-Key` equal to it (401).
Admin routes need `Authorization: Bearer <TEAM_ADMIN_TOKEN>` (401; compare with `crypto.timingSafeEqual`).
Server refuses to start if `TEAM_ADMIN_TOKEN` is unset or < 16 chars.

Public:
- `GET /` → team HTML. `GET /inbox` → inbox HTML (CSP `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'self'`). Headers: `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`.
- `GET /api/health` → `{"service":"edithere-team","version":1}`
- `GET /api/config` → `{"submitKeyRequired":bool,"drafts":bool}`
- `POST /api/drafts` body `{clientId, author, title?, pageUrl?, revision, project}` → `{ok:true, updatedAt}`. Disabled (404) when `TEAM_DRAFTS=0`.
- `DELETE`-less: `POST /api/drafts/<clientId>/discard` → `{ok:true}`.
- `POST /api/feedback` body `{clientId?, author, title?, pageUrl?, feedback, annotated:[{id,index,name,dataUrl}]}` → 201 `{id, status:"new", summary}`. `feedback` must be an object; each `annotated[].dataUrl` must be `data:image/png;base64,…`. On success the draft `<clientId>` is deleted.

Admin:
- `GET /api/admin/feedback?status=<s>` → `{items:[meta…]}` newest first (status optional).
- `GET /api/admin/feedback/<id>` → `{meta, feedback}`.
- `GET /api/admin/feedback/<id>/annotated/<n>` → `image/png`.
- `POST /api/admin/feedback/<id>/status` body `{status, adminNote?}` → `{meta}`; appends history.
- `GET /api/admin/drafts` → `{items:[{clientId, author, title, pageUrl, updatedAt}]}`.
- `GET /api/admin/drafts/<clientId>` → full draft.
Ids validated by regex before touching disk (no path traversal).

Handoff (`team/handoff.mjs`, `export function writeHandoff({meta, feedback, annotatedPngs}, outDir)`):
- Deep-walk feedback; every object `{mode:"embedded", dataUrl, …}` becomes `{mode:"file", file:"page-<k>.<ext>", …}` (k counts from 1 in walk order, other fields kept, `dataUrl` removed); bytes written to `outDir/page-<k>.<ext>`.
- Writes `outDir/feedback.json` (pretty), `outDir/annotated-<n>.png`, and `outDir/NOTES.md`: title, author, createdAt, pageUrl, then numbered notes grouped per page (page name), then group notes, then a line: "Original screenshots: page-*.png. Annotated previews: annotated-*.png. Coordinates in feedback.json are pixels of the original image; `movement` = requested move/resize."

CLI (`node team/cli.mjs`, env/flags `--server` (default `http://127.0.0.1:7340`, env `TEAM_SERVER`), `--token` (env `TEAM_ADMIN_TOKEN`)):
- `list [--status new]` → table: id, status, author, notes, title.
- `pull <id> --out <dir>` → fetch detail + annotated PNGs, `writeHandoff`, print the dir and NOTES.md.
- `status <id> <status> [--note text]`.

Server CLI: `node team/server.mjs [--host 127.0.0.1] [--port 7340]` (env `TEAM_HOST`, `TEAM_PORT`); exports `startServer({host, port, dataDir, adminToken, submitKey, drafts})` returning `{server, port}` for tests. If `web/EditHere.team.html` is missing → error "run node web/build.cjs".

## UI
Team bridge (`web/src/team-bridge.js`, IIFE, English strings, no network outside `/api/`):
- Activates only when `location.protocol` is `http:`/`https:` and `GET /api/health` returns service `edithere-team`; otherwise no-op (so the file is inert if opened elsewhere).
- Inserts button `#team-send` (class `button primary`, label "Send to team", icon `#i-send`) before `#export`; existing export keeps working.
- Identity: `localStorage['edithere-team-author']`; first send (or click on a small "👤 name" chip after the button) opens a `<dialog>` with Name (required), Title, Page URL. Submit key from `?key=` URL param stored to `localStorage['edithere-team-key']` and sent as `X-Team-Key`.
- Draft autosave: `clientId` = random 32-hex per page load; `onProjectChange` → debounce 2000 ms → if author known and `projectRevision()` changed → POST /api/drafts with `project()`. Failures silent except `document.body.dataset.teamDraft='error'`.
- Send: refuse while `#note-dialog` or `#group-note-dialog` is open; `feedbackForDsh()` (catch → `notify(error.message)`; for video sessions notify "Video feedback: use Export instead"); POST /api/feedback; on 201 `notify('Sent to team as #<id> — <n> notes')`, new clientId.
- 30 s timeout via AbortController; `credentials:'omit'`.

Inbox (`team/inbox.html`, single file, vanilla JS, light/dark via `prefers-color-scheme`):
- Token gate: prompt for admin token, store `localStorage['edithere-team-admin']`, "Sign out" clears it.
- Left: tabs New / Accepted / Sent / Done / Rejected / All / Drafts, list rows (title, author, notes count, relative time). Auto-refresh every 15 s.
- Right: detail — meta, annotated images (fetched as blobs → object URLs, click to open full size), numbered notes per page, admin note textarea, buttons Accept / Reject / Mark sent / Mark done, "Copy agent command" → copies `node team/cli.mjs pull <id> --out ./.edithere-feedback/<id>` + newline + `Apply the UI feedback in ./.edithere-feedback/<id>/NOTES.md`, "Download JSON".
- Drafts tab: read-only list with author/title/updated; detail shows "in progress".

## Decisions
| # | Decision | Why | Alternatives rejected |
|---|---|---|---|
| D1 | Build variant + injected bridge | Same as upstream DSH; minimal diff to app.js, easy upstream merges | Patching app.js export path |
| D2 | Disk storage, no DB | Small team, zero deps, easy backup | Postgres (overkill now) |
| D3 | Autosave drafts + explicit submit | User wanted send-on-annotation; drafts give that without half-done items in the inbox | Submitting every annotation as an item |
| D4 | Handoff converts embedded → file images | Agents read small JSON + PNG files; matches EditHere's default "file" handoff | Passing base64 JSON to the agent |

## Conventions & gates
- Build: `node web/build.cjs` (must print the team file too)
- Unit tests: `node --test team/tests/` and existing `node --test web/tests/feedback.test.cjs web/tests/layout.test.cjs`
- Lint: `node --check` on every new .mjs/.js file
- Style: match repo (2-space, semicolons, `'use strict'` in IIFE). ESM `.mjs` in team/.

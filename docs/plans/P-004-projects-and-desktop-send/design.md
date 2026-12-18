# P-004 — Design

## Data (team/store.mjs)
- `data/projects.json`: `[{id, name, description, archived, createdAt, updatedAt}]`; `id` matches `/^[a-z0-9][a-z0-9-]{1,48}$/`, `name` 1-80 chars, `description` ≤ 500. Atomic writes.
- Submission meta and drafts gain `project` (string|null) and `screen` (string, "" when not given). `screen`: trim, collapse internal whitespace, ≤ 120 chars.
- Records without `project` (created before P-004) read as `project: null` → "Unassigned".
- Distinct screens per project = derived from submissions (most recent first, max 50).

## HTTP contracts (team/server.mjs)
Public (team key via `X-Team-Key` or `?key=`, same rule as today):
- `GET /api/projects` → `{items:[{id, name, description, screens:[string]}]}` (non-archived only).
- `POST /api/feedback` and `POST /api/drafts` accept `project` and `screen`. On submit: `project` is optional (missing = unassigned, admin assigns in inbox; keeps pre-picker clients working); if given it must be a non-archived id, else 400 `{error:"Unknown project."}`. Drafts accept a missing project.
Admin (Bearer):
- `GET /api/admin/projects` → items incl. archived + `counts:{new, accepted, sent, done, rejected}`.
- `POST /api/admin/projects` `{id, name, description?}` → 201 project; 409 if id exists.
- `POST /api/admin/projects/<id>` `{name?, description?, archived?}` → project.
- `GET /api/admin/feedback?status=&project=&screen=` — `project=__none__` = unassigned.
- `POST /api/admin/feedback/<id>/assign` `{project, screen?}` → meta (appends history `{at, assigned: project}`).

## MCP (team/mcp.mjs) — keep existing tools working, extend
- `list_projects` → JSON `[{id, name, description, screens, counts}]`.
- `list_feedback` adds `project?`, `screen?`.
- `get_screen_feedback` `{project (required), screen? (omit = all screens), status? default "new", includeImages? default true, limit? 1-50 default 20}` → first text item: markdown grouped by screen then by record (id, author, createdAt, numbered notes); second text item: JSON `[{id, author, screen, feedback(with dataUrls replaced)}]`; then image items: every annotated preview (label each with a preceding text item "record <id> · <author> · annotated preview"), originals only if total ≤ 8 MiB.
- `wait_for_feedback` adds `project?` (only wake for that project).
- `set_feedback_status` accepts `ids: string[]` (1-50) as an alternative to `id`; returns all updated metas.
- `initialize.instructions` updated: "Read `.edithere-team.json` in the repo root for the project id; use get_screen_feedback to take a screen's records as one task."

## CLI / handoff
- `cli.mjs list --project <id> [--screen s]`; `cli.mjs projects`; `pull` NOTES.md header adds `Project:` and `Screen:`.
- `team/skill/SKILL.md`: repo root file `.edithere-team.json` `{"project":"<id>"}`; prefer MCP `get_screen_feedback`.

## Inbox (team/inbox.html, EN/VI like today)
- Header: project filter select (All projects / each project / Unassigned), "Projects" button opening a dialog: list, create (id, name, description), rename, archive/unarchive.
- List grouped by screen with group headers "<screen or 'No screen'> · n".
- Detail: shows project + screen; select + input to reassign (calls assign).

## Web bridge (web/src/team-bridge.js + team-i18n.js)
- The identity dialog becomes the send dialog: Name (required, remembered), Project (select from `/api/projects`, required when projects exist, remembered in `localStorage['edithere-team-project']`, preset by `?project=`), Screen (input + `<datalist>` of that project's screens, optional, remembered per project), Title (optional).
- Shown on every Send (prefilled, Enter submits), so the member confirms project/screen each time.
- Drafts include project/screen. All new strings in EN and VI.

## Desktop B2 (T-03)
C++ (`app/b2window.cpp/.h`, `app/teamclient.*`, `app/settings.*`):
- New `AppSettings` field `teamProject` (QString, last used) and `teamScreens` not needed. Include `team: {serverUrl, author, key(masked: hasKey bool), autoSend, project}` in `buildPreferencesJson()`; accept team fields in `settings.save` (key only replaced when a non-empty value is sent).
- RPC `team.projects` → async GET `<server>/api/projects` with key → `{items}` or error text.
- RPC `team.send` `{payload (same workspace snapshot as agent.complete), project, screen, title}` → `buildBundleFromPayload(payload, {mode:Embedded, preview:true, includeRecognizedText, includeWindowTitle})` → `buildTeamPayload` + `project`/`screen` fields → `TeamClient::send` → RPC result `{id, annotations}` or error (localized messages). Saves `teamProject` + author.
- `TeamClient` gains `fetchProjects()`; payload builder adds project/screen.
- Auto-send (when `teamAutoSend`): after a successful `agent.complete` and after workspace export, send with `teamProject` and screen = capture window title (skip with a notification if no project set).
- Legacy Qt editor: when sending, pick project with `QInputDialog::getItem` from fetched projects (prefill last), screen via `getText`.
Frontend (`frontend/src`):
- Header button "Send to team" (SendIcon variant) next to "Finish and Return to AI", always visible, disabled when no annotations.
- `TeamSendDialog` (Radix dialog like existing dialogs): name, project select (required), screen input with suggestions from the chosen project, title; prefill from preferences and the current page's capture window title; submit → `team.send`; toast result.
- SettingsView: "Team" section — server URL, your name, team key (password field; shows "saved" when hasKey), default project select, auto-send switch.
- Bridge types in `bridge/types.ts`, mock implementations in `mockBridge.ts`.
- i18n keys in `en.ts`, `zh_CN.ts`, `zh_TW.ts` (Chinese can be English-equivalent placeholders only if the file has no translation pipeline — prefer real zh text).

## Desktop B2 Vietnamese (T-04)
- `frontend/src/i18n/vi.ts`: every key of `en.ts`, natural Vietnamese with diacritics; register in `i18n/index.tsx`.
- Language list in SettingsView: System / English / Tiếng Việt only; the preference value `vi` round-trips through `settings.save` and the Qt `LanguageMode::Vietnamese` from P-003/T-02 (system locale vi* → vi, other → en).
- `frontend/tests/i18n.test.cjs`: every en key present in vi; no CJK in vi values; ≥ 70% vi values with Vietnamese diacritics.

## Gates
- Server: `node --test team/tests/*.test.mjs` · Web: `node web/build.cjs` · Frontend: `cd frontend; npm run build; node --test tests/*.test.cjs`
- Desktop: as P-003 design "Toolchain / gates", CTest `^(core|ui|settings|startup-flow|team)$`.

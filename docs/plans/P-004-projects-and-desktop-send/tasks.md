# P-004 — Tasks

## T-01 — Projects & screens: store, HTTP, MCP, CLI, inbox
- **Status:** merged
- **Assignee:** any
- **Lane:** parallel
- **Depends on:** —
- **Attempts:** 1
- **Updated:** 2026-12-18T06:35:00Z

### Description
Implement design.md sections Data, HTTP contracts, MCP, CLI / handoff, Inbox. Files: team/store.mjs, team/server.mjs, team/mcp.mjs, team/handoff.mjs, team/cli.mjs, team/inbox.html, team/skill/SKILL.md, team/README.md, team/tests/*. Keep every existing test passing; add tests for: project CRUD + 409, submit requires project when projects exist (400s), unknown/archived project 400, legacy record shows project null and can be assigned, admin filters (project, __none__, screen), public /api/projects screens list, MCP list_projects / get_screen_feedback grouping + image items / wait_for_feedback project filter / set_feedback_status ids[], inbox HTML contains the project filter. Inbox strings in EN and VI (existing I18N table).

### Acceptance criteria
- [x] `node --test team/tests/*.test.mjs` passes (all old + new).
- [x] No npm dependencies added.

### Solution

### Feedback

### Recap
- **Commit:** d6ad472b8b40aa9f1a417e86976bc785caabbb28
- **Files:** team/store.mjs, team/server.mjs, team/mcp.mjs, team/cli.mjs, team/handoff.mjs, team/inbox.html, team/skill/SKILL.md, team/README.md, team/tests/mcp.test.mjs, team/tests/projects.test.mjs (new)
- **Commands:** `node web/build.cjs` → OK; `node --test team/tests/*.test.mjs` → 37 pass; `node --check` on store/server/mcp/cli/handoff/projects.test.mjs → OK
- **Criteria:** team tests PASS; no new npm deps PASS

---

## T-02 — Web bridge: project/screen send dialog
- **Status:** merged
- **Assignee:** any
- **Lane:** parallel
- **Depends on:** T-01
- **Attempts:** 1
- **Updated:** 2026-12-18T07:12:00Z

### Description
Implement design.md "Web bridge". Files: web/src/team-bridge.js, web/src/team-i18n.js, rebuilt web/EditHere.team.html, team/tests (bridge/i18n tests extended: new strings have en+vi without CJK). Do not edit upstream web sources.

### Acceptance criteria
- [x] `node web/build.cjs` OK, `web/EditHere.html` unchanged; `node --test team/tests/*.test.mjs` passes.

### Solution

### Feedback

### Recap
- **Commit:** 18ebabb48bd9084c79e27fc1d959e744a8e67eff
- **Files:** web/src/team-bridge.js, web/src/team-i18n.js, web/EditHere.team.html, team/tests/bridge.test.mjs, team/tests/i18n.test.mjs
- **Commands:** `node web/build.cjs` → OK (EditHere.team.html rebuilt); `git diff --quiet web/EditHere.html` → unchanged; `node --test team/tests/*.test.mjs` → 38 pass; `node --check` on bridge/i18n + new test edits → OK
- **Criteria:** build + main HTML unchanged PASS; team tests PASS

---

## T-03 — Desktop B2: Send to team + Team settings
- **Status:** merged
- **Assignee:** any
- **Lane:** parallel
- **Depends on:** T-01
- **Attempts:** 1
- **Updated:** 2026-12-18T08:45:00Z

### Description
Implement design.md "Desktop B2 (T-03)". Read first: app/b2window.cpp (handleAgentComplete ~2246, buildBundleFromPayload ~2039, settings.save ~1496, buildPreferencesJson), app/teamclient.*, app/settings.*, frontend/src/App.tsx (Finish and Return to AI button ~1367), frontend/src/views/SettingsView.tsx, frontend/src/bridge/*. Extend tests/team_test.cpp (payload has project/screen; fetchProjects against stub server).

### Acceptance criteria
- [x] Frontend `npm run build` OK; desktop build OK; CTest `core|ui|settings|startup-flow|team` pass.
- [x] B2 header shows Send to team; dialog requires a project; Team settings section saves and reloads.

### Solution

### Feedback

### Recap
Commit `9d50a84`. Files: `app/b2window.*`, `app/teamclient.*`, `app/settings.*`, `app/controller.cpp`, `frontend/src/App.tsx`, `TeamSendDialog.tsx`, `SettingsView.tsx`, `bridge/*`, i18n en/zh_CN/zh_TW, `tests/team_test.cpp`.
Commands: `frontend npm run build` — PASS (tsc+vite); `scripts/build-windows.ps1 -SkipTests` — PASS (`EditHere.exe`); `ctest -R '^(core|ui|settings|startup-flow|team)$'` — 6/6 PASS (75.4s).
Criteria: build gates PASS; Send to team header + project-required dialog + Team settings PASS.

---

## T-04 — Desktop B2 Vietnamese locale
- **Status:** deferred  <!-- Superseded by P-006/T-03. -->
- **Assignee:** any
- **Lane:** parallel
- **Depends on:** T-03
- **Attempts:** 0
- **Updated:** —

### Description
Implement design.md "Desktop B2 Vietnamese (T-04)". Real natural Vietnamese for every key (no CJK, no copies of English except product names/shortcuts/format names).

### Acceptance criteria
- [ ] `frontend/tests/i18n.test.cjs` passes; frontend build OK; desktop build OK.

### Solution

### Feedback

### Recap

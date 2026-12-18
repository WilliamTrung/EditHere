# P-001 — Tasks

## T-01 — Team server, disk store, handoff, CLI, tests
- **Status:** merged
- **Assignee:** any
- **Lane:** parallel
- **Depends on:** —
- **Attempts:** 1
- **Updated:** 2026-12-18T04:18:00Z

### Description
Implement per design.md sections "Data model", "Contracts" (public + admin + handoff + CLI):
- `team/store.mjs` — disk store (feedback + drafts), atomic writes, id generation, validation, annotation counting walker.
- `team/handoff.mjs` — `writeHandoff(...)` exactly as specified (embedded → file images, NOTES.md).
- `team/server.mjs` — node:http server, routes, auth (timingSafeEqual), 64 MiB cap, 415/401/404/413 handling, CSP headers, serves `web/EditHere.team.html` with `connect-src 'none'` → `connect-src 'self'` and `team/inbox.html` at `/inbox` (if inbox.html does not exist yet, serve a 503 text "inbox not built"). Export `startServer(...)`; run as CLI when invoked directly.
- `team/cli.mjs` — list / pull / status using global `fetch`.
- `team/tests/server.test.mjs` — node:test, temp data dir, port 0. Cover: health; admin 401 without token; submit-key 401 when set; submit valid → 201 + files on disk + summary counts; draft save → admin drafts list → submit with same clientId deletes draft; list filter by status; status update appends history; invalid id → 404; non-JSON POST → 415; oversize → 413 (start server with a small `maxBody` option to test).
- `team/tests/handoff.test.mjs` — embedded descriptor converted to file, bytes written, NOTES.md lists notes.
- For test fixtures build a tiny valid PNG data URL in code (see `web/tests/image-fixture.cjs` for a helper you may import/copy). The team HTML may not exist in T-01; tests must not depend on it (start server with an `htmlFile` option pointing to a temp file).
- `.gitignore`: add `/team/data/` and `.cursor/repos/`.

### Acceptance criteria
- [ ] `node --test team/tests/` passes.
- [ ] `node --check` passes for all new files.
- [ ] Server refuses to start without a ≥16-char admin token.
- [ ] No npm dependencies added.

### Solution

### Feedback

### Recap
- Commit: c69437a
- Files: team/store.mjs, team/handoff.mjs, team/server.mjs, team/cli.mjs, team/tests/server.test.mjs, team/tests/handoff.test.mjs (.gitignore already had /team/data/ and .cursor/repos/)
- Commands: `node --check team/*.mjs` PASS; `node --test team/tests/*.test.mjs` PASS (9/9); server start without token PASS (rejects)
- Acceptance: tests PASS; node --check PASS; admin token gate PASS; no npm deps PASS

---

## T-02 — Team bridge + build variant
- **Status:** merged
- **Assignee:** any
- **Lane:** parallel
- **Depends on:** T-01
- **Attempts:** 1
- **Updated:** 2026-12-18T04:22:00Z

### Description
- Create `web/src/team-bridge.js` per design.md "UI → Team bridge". Use only `globalThis.EditHereWeb` methods listed in design.md Overview; read `web/src/dsh-bridge.js` as the reference style. Do NOT call `app.bindAgent()` (normal drop/paste/open must keep working).
- Edit `web/build.cjs`: after the DSH variant, emit `web/EditHere.team.html` = `html` with `<script data-edithere-team-bridge>…</script>` before `</body>` (vm.Script syntax check like DSH). Print a "Built web/EditHere.team.html" line.
- Run `node web/build.cjs`; commit the regenerated `web/EditHere.team.html` (and EditHere.html / EditHere.dsh.html only if they changed).
- Add `team/tests/bridge.test.mjs`: assert built team HTML contains the bridge marker and still contains `connect-src 'none'` (server relaxes it), and that `team/server.mjs` serves it with `connect-src 'self'`.

### Acceptance criteria
- [ ] `node web/build.cjs` succeeds and emits 3 files.
- [ ] `node --test team/tests/` and `node --test web/tests/feedback.test.cjs web/tests/layout.test.cjs` pass.
- [ ] Bridge is a no-op when `/api/health` is unreachable (guarded; covered by code review in Recap).

### Solution

### Feedback

### Recap
- Commit: 8a4464a
- Files: web/src/team-bridge.js, web/build.cjs, web/EditHere.team.html, team/tests/bridge.test.mjs
- Commands: `node web/build.cjs` PASS (3 files); `node --test team/tests/*.test.mjs` PASS (10/10); web feedback+layout tests PASS (46/46)
- Bridge no-op: early return when health fetch fails or service ≠ edithere-team (code review) PASS

---

## T-03 — Inbox page, agent skill, README
- **Status:** merged
- **Assignee:** any
- **Lane:** parallel
- **Depends on:** T-01
- **Attempts:** 1
- **Updated:** 2026-12-18T04:26:00Z

### Description
- Create `team/inbox.html` per design.md "UI → Inbox" (single self-contained file, no external resources; the CSP in design.md must allow it).
- Create `team/skill/SKILL.md` (frontmatter `name: edithere-team`, `description:` "Pull a teammate's EditHere UI feedback by id from the team hub and apply it…"). Body: run `node <repo>/team/cli.mjs pull <id> --out ./.edithere-feedback/<id>`, read NOTES.md + feedback.json + PNGs, coordinates are original-image pixels, `movement` = requested move/resize, implement changes, then `node team/cli.mjs status <id> done --note "<summary>"`.
- Create `team/README.md`: what it is, run (`TEAM_ADMIN_TOKEN=... node team/server.mjs --host 0.0.0.0`), team URL (`http://<host>:7340/?key=<submitKey>`), inbox URL, CLI usage, env vars table, data layout, backup, security notes (LAN only; put HTTPS reverse proxy in front for anything beyond LAN), license note (PolyForm Noncommercial).
- Extend `team/tests/server.test.mjs` (or new test) to assert `/inbox` returns 200 HTML with the inbox CSP.

### Acceptance criteria
- [ ] `node --test team/tests/` passes.
- [ ] Inbox file has no `http(s)://` resource references (script/style/img src).
- [ ] README documents every env var used by server.mjs.

### Solution

### Feedback

### Recap
- Commit: 7d6255f
- Files: team/inbox.html, team/README.md, team/skill/SKILL.md, team/tests/server.test.mjs (inbox CSP test)
- Commands: `node --test team/tests/*.test.mjs` PASS (11/11); inbox external src grep PASS
- README env vars: TEAM_ADMIN_TOKEN, TEAM_HOST, TEAM_PORT, TEAM_DATA_DIR, TEAM_SUBMIT_KEY, TEAM_DRAFTS PASS

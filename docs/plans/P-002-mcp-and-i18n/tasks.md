# P-002 — Tasks

## T-01 — MCP endpoint on the team hub
- **Status:** todo
- **Assignee:** any
- **Lane:** parallel
- **Depends on:** —
- **Attempts:** 0
- **Updated:** —

### Description
Implement design.md "T-01 MCP endpoint" exactly: `team/mcp.mjs`, wiring in `team/server.mjs` (route, waitBus emit on submit, requestTimeout ≥ 65 s), export the note builder from `team/handoff.mjs` for reuse, README "MCP" section + watch recipe, SKILL.md update, `team/tests/mcp.test.mjs`. Read existing `team/server.mjs`, `team/store.mjs`, `team/handoff.mjs`, `team/tests/server.test.mjs` first.

### Acceptance criteria
- [ ] All cases listed in design.md T-01 tests pass.
- [ ] Existing team tests still pass (`node --test team/tests/*.test.mjs`).
- [ ] No npm dependencies.

### Solution

### Feedback

### Recap

---

## T-02 — English/Vietnamese team web UI
- **Status:** todo
- **Assignee:** any
- **Lane:** parallel
- **Depends on:** —
- **Attempts:** 0
- **Updated:** —

### Description
Implement design.md "T-02 English/Vietnamese team web UI" exactly. Do not edit upstream sources other than `web/build.cjs` and `web/src/team-bridge.js`. Rebuild and commit `web/EditHere.team.html`. In Recap list any Chinese strings left untranslated.

### Acceptance criteria
- [ ] `team/tests/i18n.test.mjs` passes with ≥ 90% coverage.
- [ ] `node web/build.cjs` OK; `web/EditHere.html` byte-identical to before (git diff shows no change).
- [ ] All team tests + `web/tests/feedback.test.cjs web/tests/layout.test.cjs` pass.

### Solution

### Feedback

### Recap

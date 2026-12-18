# P-001 — Team feedback hub for EditHere Web

- **Status:** complete
- **Owner:** director (Claude)
- **Created:** 2026-12-18T04:07:33Z
- **Source:** user ask — "on annotation added -> send to API; everyone in my team can use it and send feedback directly to the system; I view it and direct it to an agent."

## Goal
Let teammates annotate UI screenshots in a hosted EditHere Web page and send the structured
feedback straight to a central server. The owner reviews every submission in an inbox page
and hands accepted items to a coding agent (Claude Code) as JSON + image files.

## Scope
- New build variant `web/EditHere.team.html` = standard web app + injected `team-bridge.js`.
- Bridge: author name, title, autosave draft on every project change (debounced), explicit
  "Send to team" submit.
- Zero-dependency Node server `team/server.mjs`: serves the team page and the inbox, stores
  submissions on disk, admin API with bearer token.
- Inbox page `team/inbox.html`: list/filter, detail with annotated images and notes, status
  workflow, copy agent command, download JSON.
- CLI `team/cli.mjs`: list / pull (convert to agent handoff folder) / status.
- Agent skill `team/skill/SKILL.md` for Claude Code.
- Unit tests under `team/tests/`.

## Out of scope
- Video feedback submission (bridge says "export manually" for video).
- User accounts / SSO, database, cloud deploy, HTTPS termination (run behind existing nginx later).
- Desktop (C++/Qt) app changes.
- Modifying existing web app behaviour beyond the injected bridge.

## Non-functional requirements
- No npm dependencies (node:http, node:fs, node:crypto only). Node 18+.
- Runs on LAN: `--host 0.0.0.0`. Admin endpoints require `TEAM_ADMIN_TOKEN`; optional
  `TEAM_SUBMIT_KEY` for submitters. Request body cap 64 MiB.
- Team page CSP: only `connect-src 'self'` relaxed vs. the offline build.
- License: PolyForm Noncommercial 1.0.0 — keep LICENSE and notices; noncommercial use only.

## Risks & open questions
- Large drafts (image data URL resent on each change) — debounce 2 s, LAN only, drafts overwrite one file.
- `feedbackForDsh()` is an internal API reused by the bridge — pinned to this fork; upstream merges must re-check it.

## Milestones
1. Server + storage + CLI + tests — T-01
2. Team page bridge + build variant — T-02
3. Inbox UI + skill + docs — T-03

# P-002 — MCP endpoint for the team hub + English/Vietnamese web UI

- **Status:** complete
- **Owner:** director (Claude)
- **Created:** 2026-12-18T04:30:00Z
- **Source:** user asks — "backend service expose a MCP connect so I can set up my agent to watch it"; "use vietnamese and english".

## Goal
1. The owner's coding agent (Claude Code or any MCP client) connects to the team hub over MCP
   to list, read, wait for and close teammates' feedback — no CLI copy/paste.
2. Teammates use the team web page in English or Vietnamese instead of Chinese.

## Scope
- `POST /mcp` on `team/server.mjs`: MCP Streamable HTTP (JSON responses, no SSE), Bearer admin token.
- Tools: list_feedback, get_feedback, wait_for_feedback, set_feedback_status, list_drafts.
- Web team build: runtime EN/VI translation layer + language switcher; default from browser language.

## Out of scope
- Desktop app (separate plan once the user decides name/toolchain/network).
- MCP server-push notifications, SSE streams, OAuth.
- Translating exported feedback data (JSON content stays as written by the user).
- Changing the offline `EditHere.html` / DSH builds.

## Non-functional requirements
- Zero npm dependencies. Upstream files (`web/src/app.js` etc.) untouched; translation is injected only into the team build.
- MCP responses < 10 MiB; images returned as MCP image content.

## Risks
- Strings built by concatenation (`'收到新截图：'+names`) — handled by prefix/regex dictionary entries; untranslated leftovers acceptable, list them in Recap.
- Claude Code does not react to server pushes — "watching" = `wait_for_feedback` long-poll called from a `/loop`.

## Milestones
1. MCP endpoint — T-01
2. EN/VI web UI — T-02

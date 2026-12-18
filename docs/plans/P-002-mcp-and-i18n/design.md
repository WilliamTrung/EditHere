# P-002 — Design

## T-01 MCP endpoint (`team/mcp.mjs`, wired in `team/server.mjs`)
Transport: MCP Streamable HTTP, JSON-only variant (spec 2025-06-18).
- `POST /mcp`, `Content-Type: application/json`, body = one JSON-RPC 2.0 request or notification.
- Auth: `Authorization: Bearer <TEAM_ADMIN_TOKEN>` (reuse server's timing-safe check) → 401 JSON-RPC-less `{"error":"unauthorized"}` otherwise.
- Validate `Origin` header: if present it must equal the server's own origin (DNS-rebinding guard) → 403.
- Notifications (no `id`, e.g. `notifications/initialized`) → HTTP 202, empty body.
- `GET /mcp` → 405 (no SSE stream offered). `DELETE /mcp` → 405.
- Responses: `Content-Type: application/json`, the JSON-RPC response object.
- Methods: `initialize` → `{protocolVersion: <client's if in ["2025-06-18","2025-03-26","2024-11-05"] else "2025-06-18">, capabilities:{tools:{listChanged:false}}, serverInfo:{name:"edithere-team", version:"1.0.0"}, instructions:"<1 paragraph: what the hub is, typical flow: wait_for_feedback → get_feedback → implement → set_feedback_status done>"}`;
  `ping` → `{}`; `tools/list`; `tools/call`. Unknown method → error -32601. Bad params → -32602. Tool errors → result `{isError:true, content:[{type:"text",text:msg}]}`.
- Export `createMcpHandler({store, waitBus})` used by server.mjs; server emits on a small EventEmitter (`waitBus`) when a feedback is submitted.

Tools (inputSchema = JSON Schema, all `additionalProperties:false`):
| name | input | output content |
|---|---|---|
| `list_feedback` | `status?` enum new/accepted/rejected/sent/done, `limit?` int 1-100 default 20 | text: JSON array of meta (id,status,author,title,pageUrl,createdAt,summary) |
| `get_feedback` | `id` (required), `includeImages?` bool default true | text: NOTES.md-style summary (reuse handoff note builder, export it), text: feedback JSON with every embedded `dataUrl` replaced by `"<image page-k>"`; then `image` items (`{type:"image", data:<base64>, mimeType}`) for each annotated preview and each original page (originals only if total base64 ≤ 8 MiB, else note skipped) |
| `wait_for_feedback` | `since?` ISO timestamp (default: now), `status?` default "new", `timeoutSeconds?` 1-55 default 50 | returns immediately if any feedback with createdAt > since and matching status exists, else waits for submit event or timeout. text: JSON `{items:[meta…], cursor:<ISO of newest createdAt or since>}` |
| `set_feedback_status` | `id`, `status` enum, `note?` ≤4000 | text: updated meta JSON |
| `list_drafts` | — | text: JSON array of drafts (clientId, author, title, updatedAt) |

Server `requestTimeout` must allow 60 s for wait_for_feedback.

Docs: add "MCP" section to `team/README.md`:
```
claude mcp add --transport http edithere-team http://<host>:7340/mcp --header "Authorization: Bearer <TEAM_ADMIN_TOKEN>"
```
and a "watch" recipe: `/loop` prompt "call wait_for_feedback with the last cursor; for each new item get_feedback, summarise, ask me before implementing". Update `team/skill/SKILL.md` to prefer MCP tools when connected, CLI otherwise.

Tests `team/tests/mcp.test.mjs`: initialize, tools/list (5 tools), 401 without token, 403 bad Origin, notification → 202, list_feedback after a submit, get_feedback returns text + image items, wait_for_feedback resolves when a submit happens during the wait (timeoutSeconds 5) and returns empty after timeout (timeoutSeconds 1), set_feedback_status, unknown method -32601.

## T-02 English/Vietnamese team web UI
Files: new `web/src/team-i18n.js` (dictionary + translator), `web/build.cjs` (inject into team build only, before the bridge), `web/src/team-bridge.js` (its own strings through the same dictionary), `team/tests/i18n.test.mjs`.

Approach — runtime DOM translation, upstream sources untouched:
- `const DICT = { "<exact Chinese source string>": {en:"…", vi:"…"}, … }` plus `PATTERNS = [{re:/^收到新截图：(.+)$/, en:"New screenshots: $1", vi:"Ảnh mới: $1"}, …]`.
- Translate: text nodes (trimmed exact match, keep surrounding whitespace), attributes `title`, `aria-label`, `placeholder`, `alt`, and `document.title`. Initial pass on DOMContentLoaded + `MutationObserver` (childList, subtree, characterData, attributes for those 4) for dynamic UI (toasts, dialogs, inspector). Guard against re-entrancy; skip `<textarea>`, `<input>` values, `[contenteditable]`, and anything inside elements showing user annotation text (note list items/markers: find their selectors in app.js/style.css and skip them) so user-written notes are never altered.
- Language: `localStorage['edithere-team-lang']` ∈ {en, vi}; default `vi` if `navigator.language` starts with "vi", else `en`. `<html lang>` updated. Switching reloads translations: keep original Chinese in a WeakMap per node/attr so toggling back and forth works.
- Switcher: small button "EN | VI" added to the bottom-left tools island (find its container in shell.html) with `aria-label` "Language / Ngôn ngữ".
- `globalThis.EditHereTeamI18n = {t(zh), lang(), setLang(l)}`; team-bridge uses `t()` with its English strings as keys mapped to {en, vi}.
- Coverage: every user-visible Chinese literal in `web/src/shell.html`, `app.js`, `ui.js`, `help.js`, `layout.js`, `feedback.js`, `detector.js` that can appear in the team page (skip agent.js/mcp-app.js/dsh-bridge.js — not used in team build). Use clear, short UI wording; Vietnamese with full diacritics. Key terms: 大爆炸 = "Explode" / "Tách lớp"; 智能 = "Smart" / "Thông minh"; 点 = "Point" / "Điểm"; 框 = "Box" / "Khung"; 导出反馈 = "Export feedback" / "Xuất phản hồi"; 批注 = "annotation" / "ghi chú".

Tests `team/tests/i18n.test.mjs` (node:test, no browser):
- Extract every Chinese string literal / text node from the files listed above with a regex (`[\u4e00-\u9fff]`), report coverage: ≥ 90% of distinct strings must have a DICT or PATTERN hit; print the misses.
- Every DICT entry has non-empty `en` and `vi`; no `vi` value equals its `en` value unless it is a brand/format name (allow-list).
- Built `web/EditHere.team.html` contains the i18n script before the bridge; `web/EditHere.html` does not contain it.

## Conventions & gates
- Build: `node web/build.cjs` · Unit tests: `node --test team/tests/*.test.mjs` (note: glob form, not directory) and `node --test web/tests/feedback.test.cjs web/tests/layout.test.cjs` · Lint: `node --check` on new/changed .mjs/.js.

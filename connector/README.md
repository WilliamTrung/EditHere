# EditHere MCP connector

Wraps local `edithere-cli` agent APIs as a [Model Context Protocol](https://modelcontextprotocol.io) stdio server for WorkBuddy, Claude Code, Codex, and other MCP hosts.

Zero npm dependencies; Node.js ≥ 18 (or the host’s Node runtime).

This folder is also the WorkBuddy marketplace connector bundle ([connector spec](https://open.workbuddy.cn/docs/connector)).

## Tools

| Tool | CLI | Purpose |
| --- | --- | --- |
| `edithere_status` | `status` | App/document status without opening the GUI |
| `edithere_windows` | `windows` | Read-only visible window list (excludes EditHere) |
| `edithere_open` | `open` | Open image/video/.edithere project (request only) |
| `edithere_capture` | `capture` | Interactive or background capture |
| `edithere_annotate_start` | `annotate` / `capture --annotate` | Start annotation; returns session ID immediately |
| `edithere_annotate_poll` | — | Poll session / feedback summary |
| `edithere_annotate` | `annotate` / `capture --annotate` | Blocking annotate until Finish and return to AI |
| `edithere_export` | `export` | Offline export to feedback JSON |

Prefer `edithere_annotate_start` + `edithere_annotate_poll` when the host limits call duration; use `edithere_annotate` only when long blocking calls are allowed.

Image feedback uses `feedback-minimal-4` (older object layouts still readable). Video uses `video-feedback-1` with per-frame timestamps.

## Prerequisites

The connector does **not** ship EditHere itself. Install from <https://github.com/Inginnng/EditHere/releases/latest>.

CLI resolution: `EDITHERE_CLI` → `PATH` → default install path. A bad `EDITHERE_CLI` path fails explicitly (no silent fallback).

## Run locally

```json
{
  "mcpServers": {
    "edithere": {
      "command": "node",
      "args": ["<repo>/connector/mcp-server.mjs"]
    }
  }
}
```

Or: `node connector/mcp-server.mjs` (JSON-RPC 2.0, newline-delimited, protocol `2025-06-18`).

npm: `npx -y edithere-mcp@0.2.2` (see `mcp.json` for marketplace config).

## License

PolyForm Noncommercial 1.0.0 — see [LICENSE](LICENSE) and [NOTICE](NOTICE). Commercial use requires a separate license ([COMMERCIAL-LICENSE.md](../COMMERCIAL-LICENSE.md)).
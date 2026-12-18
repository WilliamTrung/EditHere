# EditHere team feedback hub

Teammates annotate UI screenshots in **EditHere Web** and submit structured feedback to a small Node server. The owner reviews submissions in an inbox and pulls accepted items for coding agents.

## Run the server

```bash
TEAM_ADMIN_TOKEN=your-secret-at-least-16-chars node team/server.mjs --host 0.0.0.0
```

Build the team web app first if `web/EditHere.team.html` is missing:

```bash
node web/build.cjs
```

Default listen address: `127.0.0.1:7340` (override with `--host`, `--port`, or env below).

## URLs

| URL | Purpose |
|-----|---------|
| `http://<host>:7340/` | Team annotation page (`EditHere.team.html`) |
| `http://<host>:7340/?key=<TEAM_SUBMIT_KEY>` | Same, with submit key stored in the browser |
| `http://<host>:7340/inbox` | Owner inbox (admin token in the page) |

## MCP (coding agents)

Connect Claude Code or any MCP client over Streamable HTTP (JSON):

```bash
claude mcp add --transport http edithere-team http://<host>:7340/mcp --header "Authorization: Bearer <TEAM_ADMIN_TOKEN>"
```

Tools: `list_projects`, `get_screen_feedback`, `list_feedback`, `get_feedback`, `wait_for_feedback`, `set_feedback_status`, `list_drafts`. Auth uses the same `TEAM_ADMIN_TOKEN` as the CLI and inbox.

Projects group submissions on the hub (admin creates them in the inbox). Agents read the repo's `.edithere-team.json` for the default project id.

**Watch recipe:** In Claude Code, run a `/loop` (or similar) with a prompt along these lines: *Call `wait_for_feedback` with the last cursor and `timeoutSeconds` 50; for each new item call `get_feedback`, summarise the annotations for me, and ask before implementing; after I approve, implement and then `set_feedback_status` to `done` with a short note.*

## CLI

```bash
export TEAM_ADMIN_TOKEN=...
export TEAM_SERVER=http://127.0.0.1:7340   # optional

node team/cli.mjs list [--status new] [--project <id>] [--screen s]
node team/cli.mjs projects
node team/cli.mjs pull <id> --out ./.edithere-feedback/<id>
node team/cli.mjs status <id> <accepted|rejected|sent|done> [--note "text"]
```

Flags: `--server`, `--token` (override env).

## Environment variables

| Variable | Used by | Description |
|----------|---------|-------------|
| `TEAM_ADMIN_TOKEN` | server, cli | **Required** for server start and admin API/CLI (min 16 characters). |
| `TEAM_HOST` | server | Bind address (default `127.0.0.1`). |
| `TEAM_PORT` | server | TCP port (default `7340`). |
| `TEAM_DATA_DIR` | server | Data root (default `<repo>/team/data`). |
| `TEAM_SUBMIT_KEY` | server | If set, public `POST /api/drafts` and `POST /api/feedback` require header `X-Team-Key`. |
| `TEAM_DRAFTS` | server | Set to `0` to disable draft autosave API (404). Default: enabled. |
| `TEAM_SERVER` | cli | Base URL for admin API (default `http://127.0.0.1:7340`). |

## Data layout

Under `TEAM_DATA_DIR` (default `team/data/`):

```
feedback/<id>/meta.json
feedback/<id>/feedback.json
feedback/<id>/annotated-1.png
drafts/<clientId>.json
projects.json
```

Submission `meta.json` includes `project` (hub project id or `null`) and `screen` (optional label). Legacy records without `project` read as unassigned.
```

Submission ids look like `YYYYMMDD-HHMMSS-<6 hex>` (UTC).

## Backup

Copy `team/data/` (or your `TEAM_DATA_DIR`) regularly. Everything is plain JSON and PNG on disk.

## Security

- Intended for **trusted LAN** use. Bind to `0.0.0.0` only on networks you control.
- Put HTTPS and access control in front (reverse proxy) for anything beyond LAN.
- Keep `TEAM_ADMIN_TOKEN` secret; optionally set `TEAM_SUBMIT_KEY` so only teammates with the link can submit.

## License

EditHere is under **PolyForm Noncommercial 1.0.0**. Team hub use must comply with that license (noncommercial only).

## Desktop app downloads

Teammates download the Windows desktop build from `https://<host>/download` (team key required,
same as the editor link: `/download?key=<TEAM_SUBMIT_KEY>`). Builds are not stored in git: they
live in the hub's data volume under `/data/releases`.

Publish a new build (replaces the previous files):

```bash
SSH_OPTS="-o HostName=100.79.204.29" team/publish-release.sh 0.14.23-team.1 dist/EditHere-*-setup.exe dist/EditHere-*-win-x64.zip
```

The script writes `SHA256SUMS.txt` and `version.txt` next to the files. Downloads are for internal
team use only: the build keeps the EditHere name, which the upstream trademark policy does not allow
for public redistribution.

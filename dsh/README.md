# EditHere DSH · image-set annotation

Visual page annotation for DeepSeek Harness (DSH). Users collect screenshots from games, desktop apps, or web UIs into a local image set, mark them up in EditHere, and submit. Only **annotated pages** become JSON plus annotated images for the AI in DSH.

Reuses the web editor’s markup, Exploded View, numbering, and JSON rules, and adds:

- Multi-page sets: tabs, rename, reorder, delete;
- Group notes: requirements not tied to one page;
- Send annotated pages only: unannotated pages appear in `pageIndex` with name and size only;
- DSH handoff: loopback service + CLI + skill; AI reads JSON and images after **Finish and return to AI**;
- Capture: drag/paste/multi-select, in-browser capture, inbox auto-import, CLI `add`.

## Relation to other entry points

| Entry | Use case | This change |
| --- | --- | --- |
| Desktop EditHere | OS capture, scrolling capture, OCR, pins, image sets | Same project manifest |
| `web/EditHere.html` | Offline single/video/set web editor | Image-set support |
| `web/EditHere.mcp.html` | MCP Apps host for single/set | `projectPath` and draft restore |
| `dsh/` | DSH local set session + skill | New |

DSH’s MCP client bridges tools only—it does not consume MCP Apps UI—so this ships local page + CLI + skill, not MCP Apps.

When an AI maintains the project, use `start --project <manifest.json>`. Page updates keep IDs; the next round reads updated snapshots. See [Image sets and review workflow](../docs/PROJECT-REVIEW.md).

## Quick start

Download [EditHere-dsh.zip](https://github.com/Inginnng/EditHere/releases/latest/download/EditHere-dsh.zip) and extract to a permanent folder. Node.js 20+, then install the skill:

```powershell
node dsh/cli.mjs install-skill
```

From source, run `node web/build.cjs` at the repo root first.

Start a session (example with two screenshots):

```powershell
node dsh/cli.mjs start --name "Desktop screens" `
  --image "C:\shots\home.png" `
  --image "C:\shots\settings.png" `
  --output "C:\project\.edithere\feedback.json" `
  --open
```

Output includes `sessionId`, `url`, `inbox`, `output`. Annotate in the browser and click **Finish and return to AI**, or in DSH:

```powershell
node dsh/cli.mjs wait --session "<sessionId>" --wait 50
```

When `state: "completed"`, the feedback folder looks like:

```text
feedback.json
images/
  page-1-home.png
  page-1-home-annotated.png
  page-2-settings.png
  page-2-settings-annotated.png
```

`feedback.json` references images on disk—no embedded base64; `pages[]` lists annotated pages only; `pageIndex` lists all pages. Fields: [`skill/edithere-dsh/references/feedback-format.md`](skill/edithere-dsh/references/feedback-format.md).

## Install the DSH skill

```powershell
node dsh/cli.mjs install-skill
```

Default: `%USERPROFILE%\.dsh\skills\edithere-dsh` with `LOCAL.md` recording the CLI path. Project-only install:

```powershell
node dsh/cli.mjs install-skill --project
```

Then tell DSH:

> Use EditHere so I can annotate the home and settings screens; apply my notes when I finish.

The skill starts a session, gives you the URL, waits for submit, and reads annotated images per page.

## How screenshots arrive

1. **AI args**: `start --image ...` or `add --session ... --image ...` (absolute local paths).
2. **Browser drag/paste/multi-select**: multiple files become a set; add pages to an existing set.
3. **In-page capture**: toolbar **Capture** uses `getDisplayMedia` (window/screen).
4. **Inbox**: drop PNG/JPEG/WebP/GIF/BMP into the session `inbox`; server imports within ~1s and moves files to `inbox/imported/`.
5. **CLI capture (Windows)**: `node dsh/cli.mjs capture --output "C:\shots\home.png"` with `--all` or `--window "title"`.

## Working with image sets

- Bottom strip switches pages; `[` / `]` prev/next; badge shows annotation count per thumbnail.
- **Add page** and **Capture** on the toolbar; **Manage** renames, reorders, deletes.
- **Group note** icon beside the sidebar title for page-independent notes (“G 1”, …).
- Export packs only annotated pages or real movements; group notes go in `groupNotes`.
- Page sizes may differ; coordinates use each page’s native pixels.

## DSH native client plugin (branch)

Besides this local-page + skill entry, DSH has a native client plugin branch:

- Branch: `feat/edithere-native-client`
- Commits: `32441b6 feat(client): add native plugin installer and e2e test` (after `7bc6350`, `a77baa0`)
- Package: `packages/client/ui-edithere`

Adds an **Annotate** tool in DSH; opens full-screen EditHere in DSH; on finish writes feedback path and “only change annotated pages in `pages[]`” into the session. Host starts loopback in-process—no MCP Apps, no rebuild of `apps/web`.

Install copies to `%USERPROFILE%\.dsh\profiles\node_modules\@deepseek-ai\dsh-client-ui-edithere` and patches `cordis.patch.yml` with `edithere-native`. **Restart DSH**. From DSH repo `packages/client/ui-edithere`:

```powershell
node install.mjs --server "<EditHere repo>/dsh/server.mjs" --profile desktop --build
```

Remove the `edithere-native` insert from `cordis.patch.yml` to uninstall.

Test with an isolated profile (`%DSH_HOME%\profiles\edithere-test`). Branch README covers config, build, and limits.

## Local protocol

Under `/__edithere_dsh` (plus health check):

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/session?token=` | Page loads session, pages, drafts, group notes |
| GET | `/events?token=` | SSE: new shots, complete/cancel |
| POST | `/draft?token=` | Save set draft (same origin) |
| POST | `/feedback?token=` | Submit feedback (same origin, exclusive write) |
| POST | `/cancel?token=` | Cancel session (same origin) |
| POST | `/sessions` | Agent creates session (Bearer key) |
| GET | `/sessions/:id` | Agent poll result (Bearer key) |
| POST | `/sessions/:id/pages` | Agent append image (Bearer key) |
| POST | `/sessions/:id/cancel` | Agent cancel (Bearer key) |

Agent key: `~/.edithere/dsh/server-key`; browser gets a one-time session token.

## Security boundary

- Listens on `127.0.0.1` only; checks Host, Origin, `Sec-Fetch-Site`; no CORS.
- Browser: one-time 256-bit token; Agent/CLI: local Bearer key.
- CSP `connect-src` is `'self'` for same-origin submit only.
- Capture, annotation, export stay local—no upload, no models.
- Output writes are exclusive; existing targets are not overwritten.

## Data layout

Default `%USERPROFILE%\.edithere\dsh`; override with `EDITHERE_DSH_DATA_DIR`. Port default `4782` (`EDITHERE_DSH_PORT` or `--port`).

```text
~/.edithere/dsh/
  server-key
  sessions/<id>.json
  sessions/<id>/pages/*.png
  sessions/<id>/inbox/
  logs/
```

## Verification

```powershell
node web/build.cjs
node dsh/tests/server.test.mjs
node dsh/cli.mjs --help
```

Browser E2E needs Playwright/Chromium (`web/tests/`). Node tests still cover server and feedback bundles if the browser is unavailable.

## Known limits

- Set drafts auto-save locally and restore on refresh; if autosave fails, use **Save project** manually.
- DSH feedback JSON is read-only delivery (no embedded images) and cannot be re-imported into the editor.
- `capture.ps1` is Windows-only; elsewhere save shots to disk and use `--image` or inbox.
- Max 64 pages; 48 MiB per image; scale close to display size when possible.
- Video uses the existing video flow—DSH sets target static pages today.
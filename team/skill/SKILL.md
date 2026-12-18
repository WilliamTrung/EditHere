---
name: edithere-team
description: Pull a teammate's EditHere UI feedback by id from the team hub and apply it to the codebase.
---

# EditHere team feedback handoff

When the owner assigns UI feedback from the team hub:

Add `.edithere-team.json` at the repo root with `{"project":"<hub-project-id>"}` so agents know which project records to read.

**If MCP is connected** to `edithere-team` (`team/README.md`), prefer MCP tools: `get_screen_feedback` for one screen's records as a task, or `wait_for_feedback` → `get_feedback` → implement → `set_feedback_status`. Use `list_projects` / `list_feedback` / `list_drafts` when browsing.

**Otherwise (CLI):**

1. Pull the handoff folder (from the repo root):

```bash
node team/cli.mjs pull <id> --out ./.edithere-feedback/<id>
```

2. Read `./.edithere-feedback/<id>/NOTES.md`, `feedback.json`, and the PNG files (`page-*.png` originals, `annotated-*.png` previews).

3. Implement the requested UI changes. Coordinates in `feedback.json` are **pixels of the original screenshot**. A `movement` field means the teammate asked for a move/resize of that region.

4. When done, mark the item on the hub:

```bash
node team/cli.mjs status <id> done --note "<short summary of what you changed>"
```

Use `TEAM_ADMIN_TOKEN` (or `--token`) and `TEAM_SERVER` (or `--server`) if the hub is not on the default `http://127.0.0.1:7340`.
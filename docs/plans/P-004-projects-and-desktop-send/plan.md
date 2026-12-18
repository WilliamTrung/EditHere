# P-004 — Projects & screens, and Send to team in the desktop workbench

- **Status:** approved
- **Owner:** director (Claude)
- **Created:** 2026-12-18T06:00:00Z
- **Source:** user — "agent select group records within project" (multiple users on one UI and on other UIs); decisions: admin creates projects, screen optional, go ahead. Install test found the desktop WebView2 workbench (B2) has no Send to team.

## Goal
Every submission is a record tagged with a **project** (required, admin-defined) and an optional
**screen**. The agent working in a repo reads only its project's records and can take all records
for one screen as a group. Teammates send from the web editor and from the desktop workbench (B2)
with the same project/screen pickers, in English or Vietnamese.

## Scope
- Server/store/MCP/CLI/inbox: projects CRUD (admin), project+screen on drafts/submissions, filters, grouping, reassign.
- Web bridge: send dialog with project (required) + screen (optional, suggestions).
- Desktop B2 (React frontend + b2window.cpp): Send to team button + dialog, Team settings section, `team.projects` / `team.send` RPCs.
- Desktop B2 Vietnamese locale + EN/VI-only language list.

## Out of scope
- Per-project keys or member accounts; per-project admin.
- Merging records on the server (grouping is a read-time view).

## Non-functional requirements
- Backward compatible: existing records without project show as "Unassigned" and can be reassigned.
- Zero npm dependencies on the server; frontend keeps its current dependency set.

## Milestones
1. Server, MCP, CLI, inbox — T-01
2. Web bridge pickers — T-02
3. Desktop B2 Send to team + Team settings — T-03
4. Desktop B2 Vietnamese — T-04
5. Build, install-test, publish team.2 — director

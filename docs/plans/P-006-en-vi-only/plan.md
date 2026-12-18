# P-006 — English + Vietnamese only

- **Status:** approved
- **Owner:** director (Claude)
- **Created:** 2026-12-18T09:10:00Z
- **Source:** user — "scan check for everything, only use vietnamese and english, no other language"

## Goal
Every text a teammate or an agent sees from the team build — desktop app (Qt UI and B2 workbench), CLI, exported feedback, MCP connector, packaged files, installer, web team page, hub — is English or Vietnamese. No Chinese (or other language) anywhere at runtime.

## Scope
- Desktop Qt: language choices English / Tiếng Việt only; default English unless the system UI language is Vietnamese. Chinese is the upstream *source* language, so English must always be an installed translation that covers every tr() string. Chinese text not wrapped in tr() that reaches users or agents (exported feedback text, CLI output, error/status messages, notifications, update checker) becomes English (tr() where UI).
- Desktop B2 workbench (frontend/): English + Vietnamese catalogues only; zh_CN/zh_TW removed from bundle and language picker; hardcoded CJK in components moved to keys.
- Agent-facing: MCP connector (connector/), shipped skills (skills-src/, connector/skills), install-skill scripts, agent CLI docs that ship in the package → English.
- Package contents: packaging/使用说明.txt → English+Vietnamese README.txt (ASCII file name); no CJK in any packaged file name or text file.
- Web team page, hub, installer: already EN/VI or EN — re-verified by the director.

## Out of scope
- Repo-only material that is not shipped: source comments, tests' fixture text, upstream docs/CHANGELOG/README, dev tools. Kept to ease upstream merges.
- Supersedes P-003/T-02 and P-004/T-04 (both deferred).

## Non-functional requirements
- Vietnamese must be real Vietnamese written by the executor (no machine-translation service, no English copies, no placeholders). Keep %1/%n, &-accelerators, HTML tags, and \n exactly.
- Backward compatibility: readers that parse legacy Chinese markers in saved files keep accepting them; only output changes.

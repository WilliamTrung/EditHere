# P-005 — Tasks

## T-01 — Translate installer and maintenance scripts to English
- **Status:** in-progress
- **Assignee:** any
- **Lane:** parallel
- **Depends on:** —
- **Attempts:** 1
- **Updated:** 2026-12-18T06:26:00Z

### Description
Implement plan.md scope with design.md rules. Files: packaging/windows/edithere.nsi, packaging/windows/maintain.ps1, packaging/windows/integrate.ps1, scripts/check-packaging.py and tests/*installer*.py / tests/maintenance_test.py only where they assert old Chinese text.

### Acceptance criteria
- [ ] Installer compiles; check-packaging passes.
- [ ] No CJK in edithere.nsi; no CJK in user-visible strings of the two .ps1 files (comments may remain).
- [ ] Encodings/BOMs and line endings unchanged (verify with a byte check in Recap).

### Solution

### Feedback

### Recap

# P-005 — English-only Windows installer

- **Status:** complete
- **Owner:** director (Claude)
- **Created:** 2026-12-18T06:10:00Z
- **Source:** user — "replace the installer with english installer text only"

## Goal
Every text a user can see while installing, upgrading or uninstalling the team build is English.

## Scope
- `packaging/windows/edithere.nsi`: MUI language English, version-info keys in English (LANG 1033), every MessageBox / page text / status / failure message in English.
- `packaging/windows/maintain.ps1`, `packaging/windows/integrate.ps1`: every user-visible message (throw text, messages returned to the installer, Write-Host/console output that reaches dialogs or logs read by users) in English. Code comments may stay as they are.
- `scripts/check-packaging.py` and installer tests: update any assertion that pins the old Chinese text to the new English text (same meaning).

## Out of scope
- App UI translations; uninstall shortcut name (already ASCII "Uninstall EditHere.lnk").

## Non-functional requirements
- Keep file encodings exactly: UTF-8 with BOM where the file has one now; line endings unchanged.
- Installer behaviour unchanged (only strings).

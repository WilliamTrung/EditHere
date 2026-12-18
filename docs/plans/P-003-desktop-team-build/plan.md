# P-003 — Desktop team build (Windows installer)

- **Status:** approved
- **Owner:** director (Claude)
- **Created:** 2026-12-18T05:00:00Z
- **Source:** user — "make members install the custom version, they work on it just like the original, and the server receives the annotation data"; "keep its name, mark version modified by WilliamTrung"; "use vietnamese and english".

## Goal
A Windows installer of the desktop app that behaves exactly like upstream EditHere, plus a
"Send to team" action that posts the feedback bundle to the team hub
(https://edithere.williamthanhtrung.id.vn), English/Vietnamese UI, visibly marked as a
modified version by WilliamTrung, and never auto-updating to upstream releases.

## Scope
- Team settings (server URL, name, team key, auto-send) + "Send to team" in the editor.
- Branding: About page + window/installer metadata "modified version by WilliamTrung".
- Disable upstream update checks/downloads in this build.
- Vietnamese Qt translation; language choices System / English / Tiếng Việt.
- Build + NSIS installer (director runs packaging).

## Out of scope
- macOS/Linux packages, code signing, auto-update from the fork.
- Changes to capture, OCR, Explode, video, CLI/agent flows.

## Non-functional requirements
- Qt 6.8.3 MinGW 13.1 toolchain at `.tools/qt` (installed). No new third-party libraries (QtNetwork already linked).
- Network failures never lose the user's annotations; send is async with a clear toast.
- Existing CTest suites `core|ui|settings|updates|startup-flow` stay green.

## Risks
- Settings shared with an official install (same app id) — acceptable; team keys are additive.
- 1231 strings to translate — machine-check: no CJK left in vi.ts, diacritics present.

## Milestones
1. Team send + settings + branding + updater off — T-01
2. Vietnamese translation + EN/VI language choices — T-02
3. Build portable ZIP + NSIS installer — director

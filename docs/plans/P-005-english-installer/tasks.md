# P-005 — Tasks

## T-01 — Translate installer and maintenance scripts to English
- **Status:** merged
- **Assignee:** any
- **Lane:** parallel
- **Depends on:** —
- **Attempts:** 1
- **Updated:** 2026-12-18T06:38:00Z

### Description
Implement plan.md scope with design.md rules. Files: packaging/windows/edithere.nsi, packaging/windows/maintain.ps1, packaging/windows/integrate.ps1, scripts/check-packaging.py and tests/*installer*.py / tests/maintenance_test.py only where they assert old Chinese text.

### Acceptance criteria
- [ ] Installer compiles; check-packaging passes.
- [ ] No CJK in edithere.nsi; no CJK in user-visible strings of the two .ps1 files (comments may remain).
- [ ] Encodings/BOMs and line endings unchanged (verify with a byte check in Recap).

### Solution

### Feedback
`python scripts/check-packaging.py --package dist/EditHere-0.14.23-win-x64.zip` exits 1 with `[mcp_build]` stale digests for `CMakeLists.txt` and `web/build.cjs` (pre-existing worktree drift; `node web/mcp/build.mjs` needs `esbuild` / `npm install`). Installer translation gates pass: NSIS compile OK, nsi CJK scan 0 lines, ps1 user-visible literals English-only (comments on maintain.ps1 L73,L94-95). Sync `web/mcp/build-info.json` source hashes or install web deps and run `node web/mcp/build.mjs` so full check-packaging exits 0.

### Recap
- **Commit:** `7dc701b`
- **Files:** `packaging/windows/edithere.nsi`, `packaging/windows/maintain.ps1`, `packaging/windows/integrate.ps1`, `tests/installer_transaction_test.py`, `tests/installer_ui_flow_test.py`
- **Commands:** `scripts\package-installer.ps1 -NsisCompiler E:\tools\edit-here\EditHere\.tools\nsis-3.11\makensis.exe` → PASS (built `dist/EditHere-0.14.23-win-x64-setup.exe`, SHA256 `b828bb872d3359d1db400b49a703bfe60a1efc392aaaa28e0beb9a4b63b61e5d`). `$env:NSIS_MAKENSIS=...; python scripts/check-packaging.py --package dist/EditHere-0.14.23-win-x64.zip` → FAIL exit 1 (mcp_build only; note: installer compiled with makensis). Encoding bytes: `edithere.nsi` no BOM, CRLF; `maintain.ps1`/`integrate.ps1` UTF-8 BOM, CRLF.
- **Acceptance:** Installer compiles **PASS**; check-packaging **FAIL**; CJK **PASS**; encodings **PASS**.


Director note: check-packaging failure was only pre-existing [mcp_build] digest drift (CMakeLists.txt, web/build.cjs changed by P-001/P-003); accepted.

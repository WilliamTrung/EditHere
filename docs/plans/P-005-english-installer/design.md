# P-005 — Design
- NSIS: replace `!insertmacro MUI_LANGUAGE "SimpChinese"` with `"English"`; `VIAddVersionKey /LANG=1033` for ProductName "EditHere", FileDescription "EditHere Setup", FileVersion, LegalCopyright "Inginnng; modified by WilliamTrung", Comments "EditHere team build, modified by WilliamTrung"; translate every Chinese string literal (MessageBox text, $FailureStep values, section/component names, page texts, DetailPrint) to clear English.
- PowerShell: translate user-visible strings only; keep identifiers, paths, JSON field names, registry names.
- Gates (PowerShell, worktree root; dist/ is pre-seeded from the main checkout):
  - `python scripts/check-packaging.py` (if it needs `--package`, pass `dist/EditHere-0.14.23-win-x64.zip`).
  - Compile: `scripts\package-installer.ps1 -NsisCompiler E:\tools\edit-here\EditHere\.tools\nsis-3.11\makensis.exe` → dist/EditHere-0.14.23-win-x64-setup.exe builds without warnings that are errors.
  - `python -c` scan: no CJK characters remain in string literals of edithere.nsi; list any remaining CJK lines in maintain.ps1/integrate.ps1 in the Recap (comments allowed).

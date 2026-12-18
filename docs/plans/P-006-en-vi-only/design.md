# P-006 — Design

## Build / test recipe (desktop)
Same as docs/plans/P-003-desktop-team-build/design.md top section (Qt/mingw paths, cmake configure with CMAKE_TLS_CAINFO, scripts\build-windows.ps1 -SkipTests, ctest). Worktrees are pre-seeded with frontend/node_modules (junction), frontend/dist, build/WebView2*, build/_deps.
lupdate: `.tools/qt/6.8.3/mingw_64/bin/lupdate.exe` (run with -no-obsolete on app/ features/ and the .ts files listed in CMakeLists.txt).

## Shared checker (T-01 creates, others reuse)
`scripts/check-en-vi.py`:
- `ts <file.ts> --lang en|vi`: every message has a non-empty, non-"unfinished" translation; no CJK (U+3400–9FFF, U+3000–303F, U+FF00–FFEF) in translations; placeholders (%1..%9, %n, %L1, HTML tags) identical as sets to source; for vi: ≥ 70% of translations with ≥ 3 letters contain Vietnamese diacritics and ≤ 5% equal the English translation (brand/tech tokens like EditHere, JSON, MCP, OCR, URL, PNG, SVG excluded).
- `json-catalog <file.ts|json> --lang vi --en <en catalog>` for the frontend TS catalogues (object literal string values): same rules.
- `scan <dir|zip>`: list every file name and text file line containing CJK; exit 1 if any.

## Desktop Qt (T-01)
- app/i18n.*: LanguageMode only System / English / Vietnamese. System → "vi" if first system UI language is Vietnamese else "en". Always install the matching .qm (en or vi). Saved legacy values zh_CN/zh_TW map to English.
- CMakeLists.txt: translations = edithere_en.ts, edithere_vi.ts (drop zh_TW from build and package).
- Settings dialog language combo: English, Tiếng Việt (and "System").
- lupdate; edithere_en.ts complete (includes the P-003/P-004 team strings).
- Non-tr CJK reaching users/agents in app/ and features/ (e.g. model.cpp feedback/export text, updatechecker, capture toolbar, skillsync, CLI in app/agent* / tools) → English; UI text via tr() with English source is acceptable only if the en.ts then contains it (simplest: keep Chinese tr() sources, translate in .ts). Parsers keep accepting old Chinese markers.
- vi.ts created with the full message list; translations may be left unfinished in T-01 (T-02 fills them).

## Desktop Qt Vietnamese (T-02)
- Fill edithere_vi.ts completely, translating from the English column. Write it in batches by context; never call a translation service.

## B2 frontend (T-03)
- frontend/src/i18n: en.ts + new vi.ts (all keys of en.ts); delete zh_CN.ts / zh_TW.ts; index.tsx languages = en, vi; default en unless navigator/desktop preference is vi; saved zh* → en.
- bridge/types.ts + SettingsView language options EN / VI; desktop preference value passed from Qt (`language`) maps zh* → en.
- Hardcoded CJK in frontend/src components → catalogue keys.
- Gate: npm run build; `python scripts/check-en-vi.py scan frontend/dist` → 0; catalogue check for vi.

## Agent-facing + package (T-04)
- connector/mcp-server.mjs, connector/README.md (shipped?), connector/skills/**, skills-src/**, web/install-skill.cjs, trae-plugin/**: user/agent-visible strings → English (tool names/ids unchanged).
- packaging/使用说明.txt → packaging/README.txt (English section then Vietnamese section); update scripts that copy it (scripts/package-windows.ps1, prepare-distribution.py, check-packaging.py expectations).
- Gate: connector tests (node tests/connector_test.mjs etc. as present) pass after updating expectations; package zip built with scripts/package-windows.ps1 and `scan` on it → 0 CJK (except inside binaries).

# P-006 — Tasks

## T-01 — Desktop Qt: EN/VI language model, complete English, English non-tr output
- **Status:** in-progress
- **Assignee:** any
- **Lane:** parallel
- **Depends on:** —
- **Attempts:** 1
- **Updated:** 2026-12-18T08:54:00Z

### Description
design.md "Shared checker" + "Desktop Qt (T-01)". Files: scripts/check-en-vi.py (new), app/i18n.*, app/settingsdialog.cpp, app/settings.*, CMakeLists.txt, app/translations/*.ts (delete edithere_zh_TW.ts, add edithere_vi.ts skeleton), app/*.cpp and features/** for non-tr user/agent-visible CJK, tests (i18n_test etc. updated). Reference only (do not trust its vi text): branch task/P-003-T-02 has an earlier attempt.

### Acceptance criteria
- [ ] Desktop build OK; ctest `core|ui|settings|startup-flow|team|i18n` pass (whatever of these exist).
- [ ] `python scripts/check-en-vi.py ts app/translations/edithere_en.ts --lang en` passes after lupdate.
- [ ] Language list = System/English/Tiếng Việt; zh_TW removed from build.
- [ ] Recap lists every non-tr CJK string changed (file:line) and any intentionally kept (parsers).

### Solution

### Feedback

### Recap

---

## T-02 — Desktop Qt: real Vietnamese translation
- **Status:** todo
- **Assignee:** any
- **Lane:** parallel
- **Depends on:** T-01
- **Attempts:** 0
- **Updated:** —

### Description
design.md "Desktop Qt Vietnamese (T-02)". Fill app/translations/edithere_vi.ts.

### Acceptance criteria
- [ ] `python scripts/check-en-vi.py ts app/translations/edithere_vi.ts --lang vi` passes.
- [ ] Desktop build OK; i18n ctest passes.

### Solution

### Feedback

### Recap

---

## T-03 — B2 workbench: EN/VI catalogues only
- **Status:** merged
- **Assignee:** any
- **Lane:** parallel
- **Depends on:** —
- **Attempts:** 1
- **Updated:** 2026-12-18T09:12:00Z

### Description
design.md "B2 frontend (T-03)". Files: frontend/src/** only (+ frontend/tests if they reference zh). If scripts/check-en-vi.py does not exist yet in your workspace, create a minimal copy with the `json-catalog` and `scan` commands per design.md (T-01 will own the merged version).

### Acceptance criteria
- [x] `npm run build` OK and frontend tests pass.
- [x] vi catalogue passes the vi rules; built frontend/dist has 0 CJK.

### Solution

### Feedback

### Recap
- Commit `318c3c0`: `frontend/src/i18n/{en,vi,index}.tsx`, deleted `zh_CN.ts`/`zh_TW.ts`; `App.tsx`, `bridge/types.ts`, `SettingsView.tsx`, `frontend/index.html`, `frontend/tests/workspace.test.cjs`, `scripts/check-en-vi.py`.
- `cd frontend && npm run build` → PASS (tsc + vite).
- `EDITHERE_BROWSER_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe" node --test tests/*.cjs` → 62/62 PASS.
- `python scripts/check-en-vi.py json-catalog frontend/src/i18n/vi.ts --lang vi --en frontend/src/i18n/en.ts` → exit 0 PASS.
- `python scripts/check-en-vi.py scan frontend/dist` → exit 0 PASS.

---

## T-04 — Agent-facing text and package contents in English
- **Status:** merged
- **Assignee:** any
- **Lane:** parallel
- **Depends on:** —
- **Attempts:** 1
- **Updated:** 2026-12-18T09:15:00Z

### Description
design.md "Agent-facing + package (T-04)". Do not edit app/ (T-01 owns it). Same checker note as T-03 (only `scan`).

### Acceptance criteria
- [x] Connector / skill tests pass with updated expectations.
- [x] Packaged ZIP `scan` → 0 CJK in file names and text files; README.txt has EN + VI sections.

### Solution

### Feedback

### Recap
- **Commit:** 4966a06
- **Files:** connector/mcp-server.mjs, connector/README.md, connector/package.json, connector/skills/edithere/SKILL.md, tests/connector_test.mjs, packaging/README.txt (replaces 使用说明.txt), scripts/package-windows.ps1, scripts/build-macos.sh, scripts/check-en-vi.py, docs/AGENT-CLI.en.md, docs/AI-INSTRUCTIONS.en.md, web/install-skill.cjs, trae-plugin/.trae-plugin/plugin.json, skills-src/targets/desktop-mcp.md.tmpl
- **Commands:** `node --test tests/connector_test.mjs` → 56 pass, 1 skip, 0 fail (PASS). `scripts/package-windows.ps1` → FAIL (no `build/EditHere.exe`, no `.tools/qt/6.8.3/mingw_64`). Staging zip of packaged text artifacts per updated script → `python scripts/check-en-vi.py scan dist/P-006-T04-scan-staging.zip` exit 0 (PASS). README.txt contains ENGLISH and TIẾNG VIỆT sections (PASS).

---

## T-05 — Web team page: translate attributes and dynamic text
- **Status:** todo
- **Assignee:** any
- **Lane:** parallel
- **Depends on:** —
- **Attempts:** 1
- **Updated:** 2026-12-18T09:10:30Z

### Description
Live check found CJK left in the team page (web/EditHere.team.html) in both EN and VI: attributes `title`, `placeholder`, `aria-label` (e.g. "复制 JSON 与图片 (Ctrl / ⌘ + S)", "视频进度", "希望这里怎么改？", "不针对某一页的整体要求，例如统一配色、导航位置、整体节奏……", "反馈 JSON"). Fix in web/src/team-i18n.js only (do not edit upstream web/src/app.js etc.):
- Translate `title`, `placeholder`, `aria-label`, `alt`, `value` of buttons/inputs[type=button|submit], `<option>` text, `document.title`, and strings passed to `alert/confirm/prompt` and toast/status text set later (MutationObserver with `attributes: true, attributeFilter: [...]`, `characterData: true`, `subtree: true`).
- Add DICT entries (EN + real VI) for every CJK string literal in the upstream web sources that the team build includes (use tools/extract-zh.mjs to list them) — the dictionary must cover 100% of extracted strings; patterns for strings with variables.
- Language choices stay EN / VI only.
- Tests in team/tests: (1) every extracted CJK string has a DICT/PATTERN match; (2) no CJK and no placeholder text in en/vi values; (3) vi diacritics ≥ 70%.

### Acceptance criteria
- [x] `node web/build.cjs` OK, `web/EditHere.html` unchanged; `node --test team/tests/*.test.mjs` passes.
- [x] Coverage test reports 100% of extracted strings translated.

### Solution

### Feedback

### Recap
- **Commit:** `11f7a34a37aff166f334ba5e8b9f045f9dd021b3`
- **Files:** `web/src/team-i18n.js`, `team/tests/i18n.test.mjs`, `web/EditHere.team.html` (rebuild only)
- **Commands:** `node --check web/src/team-i18n.js` PASS; `node --check team/tests/i18n.test.mjs` PASS; `node web/build.cjs` PASS (EditHere.html not in diff); `node --test team/tests/*.test.mjs` PASS (38/38)
- **Criteria:** build + tests PASS; coverage 457/457 extracted strings (100%) PASS

---

## T-06 — Repo docs in English
- **Status:** merged
- **Assignee:** any
- **Lane:** parallel
- **Depends on:** —
- **Attempts:** 1
- **Updated:** 2026-12-18T10:15:00Z

### Description
User: "also translate the repo docs to english". Every Markdown / text document in the repo becomes English: README.md, CHANGELOG.md, CONTRIBUTING.md, LICENSING.md, COMMERCIAL-LICENSE.md, TRADEMARK-POLICY.md, CLA.md, cla/**, docs/** (incl. docs/releases/**; skip docs/plans/**), web/*.md, dsh/README.md, ui-preview/**/*.md, .github/** templates, tools/**/README*, features/**/README*, any *.txt docs. Excluded (other tasks own them): connector/**, skills-src/**, trae-plugin/**, packaging/**, app/**, frontend/**.
Rules:
- Where `X.en.md` exists next to `X.md`: make `X.md` the English version (start from X.en.md, add anything only the Chinese one has), delete `X.en.md`, and update every link to `X.en.md` repo-wide (grep). Remove "中文 / English" language switch lines.
- Legal docs (LICENSING, COMMERCIAL-LICENSE, TRADEMARK-POLICY, CLA, cla/**): translate faithfully, and add at the top: "English translation of the upstream document. The upstream original (https://github.com/Inginnng/EditHere) is the authoritative version." Do not change meaning.
- Keep code blocks, commands, paths, anchors working (fix in-doc anchor links whose heading text changed).
- File names with CJK (e.g. tools/icon-review/EditHere图标方案.html is HTML, not a doc: leave it) — doc files only.
- Do not use a machine-translation service; write the English yourself.

### Acceptance criteria
- [x] `python -X utf8 -c` scan (or scripts/check-en-vi.py scan if present) over the in-scope paths → 0 CJK lines (list any exception with reason in Recap).
- [x] No broken relative links to renamed/deleted .en.md files (grep shows none).

### Solution

### Feedback

### Recap
- **Commit:** `02649a1df8a5ca202d45350a5161788df75c39c3` (95 files: merged 31 `.en.md` into `.md`, translated remaining Chinese docs, updated script/test/workflow `.en.md` references, `scripts/check-en-vi.py` scan stub added)
- **Commands:** in-scope CJK scan (T-06 roots, skip plans/packaging/app/frontend/connector/skills-src) → `TOTAL 0` PASS; `rg "\.en\.md" --glob "!docs/plans/**"` → no matches PASS
- **Criteria:** CJK scan PASS; no `.en.md` links PASS

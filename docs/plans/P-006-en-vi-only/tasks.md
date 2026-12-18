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
- **Status:** in-progress
- **Assignee:** any
- **Lane:** parallel
- **Depends on:** —
- **Attempts:** 1
- **Updated:** 2026-12-18T08:54:00Z

### Description
design.md "B2 frontend (T-03)". Files: frontend/src/** only (+ frontend/tests if they reference zh). If scripts/check-en-vi.py does not exist yet in your workspace, create a minimal copy with the `json-catalog` and `scan` commands per design.md (T-01 will own the merged version).

### Acceptance criteria
- [ ] `npm run build` OK and frontend tests pass.
- [ ] vi catalogue passes the vi rules; built frontend/dist has 0 CJK.

### Solution

### Feedback

### Recap

---

## T-04 — Agent-facing text and package contents in English
- **Status:** in-progress
- **Assignee:** any
- **Lane:** parallel
- **Depends on:** —
- **Attempts:** 1
- **Updated:** 2025-12-18T08:54:00Z

### Description
design.md "Agent-facing + package (T-04)". Do not edit app/ (T-01 owns it). Same checker note as T-03 (only `scan`).

### Acceptance criteria
- [ ] Connector / skill tests pass with updated expectations.
- [ ] Packaged ZIP `scan` → 0 CJK in file names and text files; README.txt has EN + VI sections.

### Solution

### Feedback

### Recap

---

## T-05 — Web team page: translate attributes and dynamic text
- **Status:** todo
- **Assignee:** any
- **Lane:** parallel
- **Depends on:** —
- **Attempts:** 0
- **Updated:** —

### Description
Live check found CJK left in the team page (web/EditHere.team.html) in both EN and VI: attributes `title`, `placeholder`, `aria-label` (e.g. "复制 JSON 与图片 (Ctrl / ⌘ + S)", "视频进度", "希望这里怎么改？", "不针对某一页的整体要求，例如统一配色、导航位置、整体节奏……", "反馈 JSON"). Fix in web/src/team-i18n.js only (do not edit upstream web/src/app.js etc.):
- Translate `title`, `placeholder`, `aria-label`, `alt`, `value` of buttons/inputs[type=button|submit], `<option>` text, `document.title`, and strings passed to `alert/confirm/prompt` and toast/status text set later (MutationObserver with `attributes: true, attributeFilter: [...]`, `characterData: true`, `subtree: true`).
- Add DICT entries (EN + real VI) for every CJK string literal in the upstream web sources that the team build includes (use tools/extract-zh.mjs to list them) — the dictionary must cover 100% of extracted strings; patterns for strings with variables.
- Language choices stay EN / VI only.
- Tests in team/tests: (1) every extracted CJK string has a DICT/PATTERN match; (2) no CJK and no placeholder text in en/vi values; (3) vi diacritics ≥ 70%.

### Acceptance criteria
- [ ] `node web/build.cjs` OK, `web/EditHere.html` unchanged; `node --test team/tests/*.test.mjs` passes.
- [ ] Coverage test reports 100% of extracted strings translated.

### Solution

### Feedback

### Recap

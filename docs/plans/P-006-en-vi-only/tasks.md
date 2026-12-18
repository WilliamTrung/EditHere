# P-006 — Tasks

## T-01 — Desktop Qt: EN/VI language model, complete English, English non-tr output
- **Status:** todo
- **Assignee:** any
- **Lane:** parallel
- **Depends on:** —
- **Attempts:** 0
- **Updated:** —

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
- **Status:** todo
- **Assignee:** any
- **Lane:** parallel
- **Depends on:** —
- **Attempts:** 0
- **Updated:** —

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
- **Status:** todo
- **Assignee:** any
- **Lane:** parallel
- **Depends on:** —
- **Attempts:** 0
- **Updated:** —

### Description
design.md "Agent-facing + package (T-04)". Do not edit app/ (T-01 owns it). Same checker note as T-03 (only `scan`).

### Acceptance criteria
- [ ] Connector / skill tests pass with updated expectations.
- [ ] Packaged ZIP `scan` → 0 CJK in file names and text files; README.txt has EN + VI sections.

### Solution

### Feedback

### Recap

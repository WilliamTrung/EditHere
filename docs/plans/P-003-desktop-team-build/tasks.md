# P-003 — Tasks

## T-01 — Team send, settings, branding, updater off (desktop)
- **Status:** merged
- **Assignee:** any
- **Lane:** parallel
- **Depends on:** —
- **Attempts:** 1
- **Updated:** 2026-12-18T04:51:00Z

### Description
Implement design.md "T-01" exactly, using the toolchain/gates section. Read first: app/feedbackexport.h, app/editor.h/.cpp (agentFeedbackBundle ~line 2647, retranslate ~line 700), app/settings.h/.cpp, app/settingsdialog.cpp (About page ~line 380-470), app/controller.cpp (~line 640 startup update check, ~2474 agent finish), app/updatechecker.h, CMakeLists.txt test registration, an existing test in tests/ for style. Match code style (namespace h2d, tr() with Chinese source strings).

### Acceptance criteria
- [x] Build succeeds with `-SkipTests`; CTest `core|ui|settings|updates|startup-flow|team` pass.
- [x] `team` test covers payload, URL validation, settings round-trip, stub-server success and 401.
- [x] No upstream update check runs at startup; update buttons hidden.

### Solution

### Feedback

### Recap
Commit `1246623`. Files: `app/teambuild.h`, `app/teamclient.{h,cpp}`, settings/editor/controller/settingsdialog, `packaging/edithere.rc.in`, `packaging/windows/edithere.nsi`, `tests/team_test.cpp`, test tweaks in `settings_test.cpp`/`startup_flow_test.cpp`, `CMakeLists.txt`. Commands: `scripts\build-windows.ps1 -SkipTests` (exit 0, EditHere.exe built); `ctest -R '^(core|ui|settings|updates|startup-flow|team)$'` (7/7 passed, 77.27s). Acceptance: build+CTest PASS; team test PASS; startup update checker gated off + About/tray update UI hidden PASS.

---

## T-02 — Vietnamese translation + EN/VI language choices (desktop)
- **Status:** deferred  <!-- Superseded by P-006/T-01+T-02 (stalled executor; vi.ts was mostly English copies). -->
- **Assignee:** any
- **Lane:** parallel
- **Depends on:** T-01
- **Attempts:** 1
- **Updated:** 2026-12-18T04:54:00Z

### Description
Implement design.md "T-02" exactly. Every translation must be real natural Vietnamese (no Chinese characters, no placeholder copies, no "(vi)" markers). Translate from the English .ts where it exists (it is the clearest source), checking the Chinese source for meaning.

### Acceptance criteria
- [ ] `python scripts/check-vi-translation.py` passes; CTest `vi-translation` registered and passing.
- [ ] Build OK; CTest `core|ui|settings|startup-flow|team` pass; lrelease emits no warnings for vi.
- [ ] Settings language list shows only System / English / Tiếng Việt.

### Solution

### Feedback

### Recap

# AI text module

People express visual intent in EditHere; a separate vision model turns it into plain-text instructions returned to the original conversation. That conversation does not need images, boxes, or geometry JSON. Desktop and the standalone workbench share this code.

The model’s job is to turn pixel picks, drags, and resizes into object identity and intended layout: which control changes, beside what, aligned with what, spacing, and size. Summarizing written notes alone is insufficient; drags without text still need explanation.

Final text should let an agent implement changes without seeing the picture. Example: “Move the chair image on the right so its right edge aligns with the right end of the page divider and increase spacing from the title on the left.” Coordinates, image size, DPR, pixel deltas, and internal IDs are for the model only—never append them, and never replace visual reasoning with “adjust as before.”

Exploded View drags compare before/after positions, check alignment to neighbors, container bounds, and divider endpoints, plus spacing, order, containment, and scale. State evidenced alignment explicitly; otherwise describe true relative placement—not vague “move right.”

## Run and iterate

From the repo root:

```powershell
.\features\ai-text\dev.ps1
```

Reuses Qt and compiler from `build/CMakeCache.txt`, builds only `ai_text_workbench`. First configure may pass `-QtRoot D:\Qt\6.8.0\msvc2022_64`; needs MSVC or MinGW, CMake, Ninja. Binary: `build/ai_text_workbench.exe` with Qt DLLs beside it.

Default uses a local replay service with sample screens, annotations, connection test, and result editing. Settings requests also hit replay. Config and keys stay in-process memory only. `--live` talks to real APIs after opening settings; requests fire when you start analysis.

```powershell
.\features\ai-text\dev.ps1 -Settings
.\features\ai-text\dev.ps1 -Dark
.\features\ai-text\dev.ps1 -Live
.\features\ai-text\dev.ps1 -NoLaunch
.\features\ai-text\dev.ps1 -Standalone
```

The workbench prefers `resources/` in this directory; restart after editing prompts, QSS, or presets. The shipped desktop app embeds resources—rebuild after changes. `EDITHERE_AI_TEXT_ASSETS` can point at a custom asset directory.

To hand off minimal source to another machine or AI:

```powershell
.\features\ai-text\export-source.ps1 -Destination E:\Project\EditHere-AI-text
```

Destination must be a new empty directory.

## Where to change things

| Area | Files |
| --- | --- |
| Analysis window layout and interaction | `src/aiinstructionsdialog.cpp` |
| Analysis window styling | `resources/analysis.qss` |
| Connection settings layout/style | `src/aisettingspage.cpp`, `resources/settings.qss` |
| Light/dark theme tokens | `src/aistyle.cpp` |
| Model system prompt | `resources/instructions-prompt.txt` |
| Providers, regions, default models | `resources/provider-presets.json` |
| Request format, cancel, timeout, response parsing | `src/aifeedback.cpp` |
| Expanding annotations to text | `src/aifeedbackformat.cpp` |
| System credential storage | `src/aicredentials.cpp` |
| Local replay and debug entry | `workbench/main.cpp` |
| Sample input and model replies | `workbench/fixtures/` |
| API and window regression tests | `tests/` |

## Task entry for other agents

Read this file first. Prefer edits under `features/ai-text/` and use the workbench to see real UI and flow. Prompts, styles, transport, and formatting are separated. `workbench/fixtures/feedback.json` is screenshot input; `screen.svg` / `screen-result.svg` are before/after; `reply.json` is sample model output. The third item has drag-only data to test geometry-to-text; replies are hand-authored replay data. Change shared windows for real interaction—do not add a second demo UI.

The app converts image/video projects via `app/aifeedbacksnapshot.*` into `AiFeedbackInput` (text here); `AiInstructionsDraft` preserves edited text and per-run notes across settings trips. Main editor hooks only in `app/editor.cpp`. Project formats, capture, OCR, and video stay elsewhere.

This directory can be a standalone CMake root for development while keeping repo layout. It reuses type declarations from `app/settings.h` and hosts via `app/ui.cpp`, `app/fonts.cpp`, `app/i18n.cpp`, and shared SVG icons—not the main editor, capture, or video implementations. QtKeychain pinning, brand icon provenance, and licenses follow the parent project.

## Verification

In a full repo build tree:

```powershell
cmake --build build --target ai_feedback_tests ai_instructions_tests
ctest --test-dir build -R '^(ai-feedback|ai-instructions)$' --output-on-failure
.\build\ai_text_workbench.exe -platform offscreen --render artifacts/ai-text-module
```

`--render` captures ready/result/dark/narrow states and result text. `--fail-once` retries after manual error review; `--fixtures <dir>` swaps samples. Live API quality depends on the chosen model—try `--live` in the workbench.

Supports item JSON, fenced JSON, and plain-text model replies; delivery formats only natural-language requirements—no raw geometry, quotes, or metadata. Text must identify objects and relationships without screenshot references. Incomplete semantic conversion prompts re-analysis rather than substituting coordinates. Original notes stay in the sidebar for comparison; cancel/failure keeps edited text.
# README demo recorder

Two recorders drive the **real EditHere UI**: windows, buttons, canvas, and dialogs are production controls from current source; backgrounds, pointer, captions, and the legacy AI terminal are composited by the recorder using fictional pages.

`recorder.cpp` covers the original seven scenarios; AI scenes send real `annotate` requests over a local socket and show receipts. `feature_recorder.cpp` covers image sets and AI Analysis, driving controls via Qt Test on an offscreen display—no real desktop mouse, no user settings or system API keys.

Every README animation is recorded from the **real interface**. Only the dashboard behind the windows (fictional, from `scenes/`), pointer, captions, and agent terminal are synthesized.

## Image set and AI Analysis GIFs

In a dev shell with Qt 6.8+, compiler, and Ninja:

```powershell
cmake -S . -B build-readme -G Ninja -DCMAKE_BUILD_TYPE=Release -DEDITHERE_README_RECORDER=ON
cmake --build build-readme --target readme_feature_recorder
windeployqt --release --no-translations build-readme/readme_feature_recorder.exe

build-readme/readme_feature_recorder image-set . build-readme/feature-frames
build-readme/readme_feature_recorder ai-interpretation . build-readme/feature-frames
python tools/readme-demo/render.py build-readme/feature-frames --only image-set-zh ai-interpretation-zh --width 960
```

Use a fresh output directory each run—the recorder does not delete prior frames. Backgrounds reuse the AI text module Morrow SVG sample—not a real user project.

- `image-set-zh.gif`: Real set editor—switch pages, box, notes, group note, finish. Verifies two annotated images and three-page index; saves project and feedback; reopens updated sample pages for a second review round. Image swap is scripted—not a claim about an external agent editing the repo.
- `ai-interpretation-zh.gif`: Production analysis window from a real editor snapshot, real multimodal request to local replay, production formatter validation; edit and copy. Replay uses in-memory placeholder key—no paid API or system keychain; GIF and README call this out. Output includes copied `instructions.txt`.

`timeline.json` and PNG frames support review and re-encode; GIFs land in `assets/readme/`. Feature recordings use production Qt widgets and fictional sources; AI responses are local replays—no paid service or real credentials.

## Re-recording

```bash
# 1. Assets (needs Microsoft Edge, Python Pillow and imageio-ffmpeg)
python tools/readme-demo/scenes/build_scenes.py

# 2. Build recorder
cmake -S . -B build-readme -G Ninja -DCMAKE_BUILD_TYPE=Release -DEDITHERE_README_RECORDER=ON
cmake --build build-readme --target readme_recorder
windeployqt --release --no-translations build-readme/readme_recorder.exe

# 3. Record (scenes: hero capture ocr scrolling annotate explode video, or all)
#    Window appears at top-left of the real desktop—do not use mouse/keyboard during capture.
build-readme/readme_recorder zh all . build-readme/frames
build-readme/readme_recorder en all . build-readme/frames

# 4. GIFs to assets/readme/
python tools/readme-demo/render.py build-readme/frames
python tools/readme-demo/render.py build-readme/frames --only video-zh video-en --width 800
```

Windows OCR scene needs Simplified Chinese and English OCR language packs installed. Set `EDITHERE_RECORDER_TRACE=1` for progress logs.
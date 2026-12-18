# P-003 — Design

## Toolchain / gates (all tasks)
PowerShell, from the worktree root:
```
$mingw = (Resolve-Path "E:/tools/edit-here/EditHere/.tools/qt/Tools/mingw1310_64/bin").Path
$qt    = (Resolve-Path "E:/tools/edit-here/EditHere/.tools/qt/6.8.3/mingw_64").Path
$env:PATH = "$mingw;$env:PATH"
# frontend/dist and build/WebView2Loader.dll are prerequisites: copy them from the main checkout
# E:/tools/edit-here/EditHere/frontend/dist and E:/tools/edit-here/EditHere/build/WebView2*.{dll,txt}
# FIRST configure once so FetchContent (QtKeychain) can verify TLS (WinLibs CMake has no CA store):
cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH=$qt -DCMAKE_CXX_COMPILER="$mingw\g++.exe" -DCMAKE_TLS_CAINFO="C:/Program Files/Git/mingw64/etc/ssl/certs/ca-bundle.crt"
scripts\build-windows.ps1 -QtRoot $qt -Compiler "$mingw\g++.exe" -Ninja ninja.exe -SkipTests
ctest --test-dir build --interactive-debug-mode 0 --output-on-failure --timeout 180 -R '^(core|ui|settings|updates|startup-flow|team)$'
```
(`ninja.exe` is on PATH; CMake too.) Build dir `build/` inside the worktree.

## T-01 Team send, settings, branding, updater off
New `app/teambuild.h`:
```cpp
namespace h2d::team {
inline constexpr auto kDefaultServer = "https://edithere.williamthanhtrung.id.vn";
inline constexpr auto kModifiedBy = "WilliamTrung";
inline constexpr bool kUpstreamUpdatesDisabled = true;
}
```
New `app/teamclient.h/.cpp` (add to the core library in CMakeLists.txt):
- `QJsonObject buildTeamPayload(const FeedbackBundle &bundle, const QString &author, const QString &title, const QString &source)`:
  parse `bundle.json`; inline every `bundle.files` entry referenced by an image descriptor `{mode:"file", file:X}` as `{mode:"embedded", dataUrl:"data:<mime>;base64,..."}` (remove `file`) — or simply request the bundle with `ImageExportMode::Embedded` and `preview=true`; `annotated` = `[{id:"preview", index:1, name:<preview file>, dataUrl:"data:image/png;base64,..."}]` from `bundle.files[bundle.previewFile]` when present (PNG only; skip otherwise). Body = `{author, title, pageUrl: source, feedback, annotated}`. `source` = "EditHere desktop <version> (team build)" + window title when known.
- `class TeamClient : QObject` with `QNetworkAccessManager`; `void send(QJsonObject payload)` → `POST <server>/api/feedback`, headers `Content-Type: application/json`, `X-Team-Key` when set, 60 s timeout; signals `sent(QString id, int notes)` / `failed(QString message)` (map 401 → "Team key rejected", 413 → "Too large", network → "Cannot reach team server").
- Validation helper `bool validTeamServerUrl(QString)` (http/https, host non-empty).
Settings (`app/settings.h/.cpp`, `AppSettings`): `QString teamServerUrl = team::kDefaultServer; QString teamAuthor; QString teamKey; bool teamAutoSend = false;` — load/save/validate like existing fields; `checkUpdatesOnStartup` forced false when `kUpstreamUpdatesDisabled`.
Settings dialog: new "Team / Nhóm" group (on the general page or a new tab "团队" — use tr() Chinese source strings like the rest of the code base, e.g. tr("团队"), tr("服务器地址"), tr("你的名字"), tr("团队密钥"), tr("完成后自动发送给团队")).
Editor (`app/editor.cpp/.h`): add QPushButton objectName `teamSend`, text tr("发送给团队"), placed in the top-right action area next to export / and next to `agentFinish` when an agent session is active; enabled when the document has content. Click → if `teamAuthor` empty, ask with a small QInputDialog; build bundle via `agentFeedbackBundle({mode:Embedded, preview:true, includeRecognizedText, includeWindowTitle})` (for video use the video bundle path already used by export), `TeamClient::send`, toast "已发送给团队 #<id> · <n> 条意见" / error. When `teamAutoSend` is on, also send after a successful normal export and after "完成并返回 AI".
Branding: About page shows an extra line under the version: tr("修改版 · 由 %1 修改 · 基于 Inginnng 的 EditHere").arg("WilliamTrung") and a link to https://github.com/WilliamTrung/EditHere; window title unchanged. `packaging/edithere.rc.in` + `packaging/windows/edithere.nsi`: add `Comments`/`LegalCopyright` "Inginnng; modified by WilliamTrung" (keep existing values, append). 
Updater off: when `kUpstreamUpdatesDisabled`: `Controller` never starts the startup checker; About page hides check/download/install update buttons and shows tr("此修改版不会自动更新，请向团队管理员获取新版本。"); tray/menu "check for updates" hidden. Keep the code compiled (tests for updater still run).
Tests: new `tests/team_test.cpp` (CTest name `team`): payload builder inlines images and preview, author/title/source fields, URL validation, settings round-trip of the 4 new fields; TeamClient against a local `QTcpServer` stub returning 201 `{id,summary:{annotations:2}}` → `sent` emitted; 401 → `failed("Team key rejected")`. Register like other tests in CMakeLists.txt.

## T-02 Vietnamese translation + EN/VI choices
- `app/translations/edithere_vi.ts` (language="vi"), generated from `edithere_en.ts` structure (same contexts/sources), every `<translation>` real Vietnamese with diacritics; also translate any new T-01 strings (run lupdate from `.tools/qt/6.8.3/mingw_64/bin/lupdate.exe` to refresh en + vi .ts, then fill both). Add to `qt_add_translations` in CMakeLists.txt; ship Qt's own `qtbase_vi.qm` if present in `.tools/qt/6.8.3/mingw_64/translations` (follow how zh_TW/en Qt translations are deployed; check `scripts/package-windows.ps1` and `check-packaging.py`).
- `LanguageMode::Vietnamese` with name "vi" in settings.cpp (`languageName`/`parseLanguage`), translator loading in main/application code where `en`/`zh_TW` are loaded; System maps `vi*` locales to vi, everything non-vi to English in this build.
- Language combo in settings shows only: 跟随系统 / English / Tiếng Việt (hide Simplified/Traditional Chinese in this build; existing saved zh values fall back to English on load).
- Script `scripts/check-vi-translation.py`: fails if any vi `<translation>` is empty, `type="unfinished"`, contains CJK, or < 70% of letter-bearing strings have Vietnamese diacritics. Register as CTest `vi-translation`.
- Keep `%1`, `&`, HTML tags, shortcuts and placeholders intact (lrelease must not warn).

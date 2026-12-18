# EditHere desktop UI preview · 0.13.0

Electron + React + TypeScript + Radix UI preview of the Windows desktop UI: model services, annotation workbench, AI Analysis, and Settings. Uses local UI files; no browser or local web server required.

## Run

Double-click `EditHere.exe` in this folder. Keep the whole folder together—do not move only the exe.
Uses Windows system fonts; icons and sample screens ship with the app—no network loading.

## Development

```powershell
npm install
node node_modules/electron/install.js
npm run desktop
```

`npm run build` runs typecheck and a production frontend build. `npm run package:desktop` outputs `desktop-dist/EditHere-win32-x64/` (folder only, no ZIP). Stops if the output directory already exists to avoid overwriting prior work.

`npm run test:desktop` drives the local app via Playwright Electron with an isolated test profile; `EDITHERE_TEST_EXE` can point at a packaged exe, `EDITHERE_TEST_ARTIFACTS` at screenshot/output dirs. When packaging, `EDITHERE_DESKTOP_OUTPUT` can set a new output parent folder.

## Design reference

Check Magpie and current CC Switch official screenshots and source before implementing neutral gray, same-color navigation, clear states, and consistent controls. Full sources, pinned commits, and rules: [DESIGN-REFERENCE.md](DESIGN-REFERENCE.md). Model service home shows the config list; add/edit use separate panels; settings use grouped rows; menus, switches, and dialogs reuse Radix focus and keyboard behavior.

## Preview scope

- Config list, default analysis provider, search; separate add/edit panel, provider presets, region, model, protocol, API URL, and key visibility. Cancel discards drafts.
- Image import; add/edit/delete annotations; canvas zoom; copy and download JSON.
- AI Analysis sample, text edit, copy, export; navigation keeps per-page state.
- Dark/light/system, narrow layout, collapsed sidebar, compact spacing, keyboard nav (Ctrl/Cmd + 1/2/3/4).

AI Analysis and connection test use clearly labeled demo data—no paid API calls. The analysis page uses built-in samples; it does not accept images or new annotations imported in the workbench. Config lives in process memory only and clears on exit; use placeholder keys. Standalone desktop prototype for visual design—not wired to the existing C++ backend.

## Open-source assets

Brand icons reuse project Lobe Icons SVG; source and pinned version in parent `features/ai-text/resources/providers/README.md`; MIT in `public/licenses/lobe-icons-MIT.txt`.
UI icons: Lucide React (ISC), license in `public/licenses/lucide-ISC.txt`.
Radix UI and React under their MIT licenses, shipped with the runtime folder. Magpie informed design principles only—no GPL code copied.
Morrow home mockup in the workbench is an original SVG example for this preview.
# Changelog

[Product overview](README.md) · [Development](docs/DEVELOPMENT.md)

This page keeps the release notes as they were written for each version. Older entries may use names or descriptions that differ from the current product; see the README and guides for today’s behaviour. Release dates were not recorded in the original notes and are not added here.

## 0.14.23

In Exploded View, you can now remove both hand-drawn slices and automatically detected outlines.

- On the web, drag with Smart Select (B) in Exploded View to cut out a movable slice. A click still opens a comment on the detected region.
- Draw a slice or select a box, then click **Remove outline** or press **Delete**. The button follows the selection and moves below it when there isn't enough room above.
- Removing the outline restores the original position and size of the content and keeps your written comments. Undo once to bring back the outline and your adjustments.
## 0.14.22

You can now cut out exactly what you want to move in Exploded View, even when a blue detection outline surrounds the whole area.

**Manual slices and automatic detection**

- Turn on Exploded View, select the rectangle tool or press **R**, then drag anywhere to create a slice. Release to move, resize, or annotate it. With Exploded View off, rectangles still mark areas for comments.
- Automatic detection skips outlines covering more than **60%** of the image. This limit doesn’t apply to manual slices. To remove an unwanted outline while keeping the image intact, select it and use the dismiss button or press **Delete**. Reset moved components first.
- Fixed spacing when resizing several components together and a selection error when clicking immediately after Undo in the Web editor.

**Working with AI**

- When an AI agent requests a screenshot for annotation, the desktop app captures the screen under your pointer and opens the workbench directly. Requests for a specific window or display still use that target. The regular screenshot shortcut still lets you select a region.
- AI Analysis is now off by default under Settings → Labs. You can still send annotations back to the calling agent. Stopping analysis cancels pending requests before they go out, and late results no longer overwrite newer work.

**Drawing, saving, and reopening projects**

- The Windows workbench keeps undo and redo history when you visit Settings or AI Analysis. Undo skips edits on pages you’ve removed.
- The brush and highlighter redraw less during consecutive strokes and capture the end of quick swipes. Pasting multiple images refreshes the gallery once. In the Web editor, adding, undoing, or redoing a text note leaves unchanged slices alone.
- If Windows cannot render brush strokes or mosaics, the workbench stops the save, copy, pin, or submission and asks you to retry so the unobscured original stays out of the output.
- Fixed reopening image set feedback exported with separate images. Keep the feedback JSON and its images in the same folder. Video projects now retain frames whose only edit is an embedded image, and you can edit that image after reopening.
- Fixed an issue where opening a specific image in a gallery through an AI agent could give the Web canvas the dimensions of the first image.
## 0.14.21

- With Exploded View on, choose the rectangle tool or press R and drag anywhere, including inside a blue outline. Release to move, resize, or annotate the new slice. With Exploded View off, rectangles still mark regions for comments.
- Automatic detection skips boxes covering more than 60% of the image. Select an unwanted automatic outline and dismiss it with the on-screen control or Delete. The image stays intact. Reset moved components before dismissing them.
- Desktop capture requests from an AI agent now open the editor directly on the screen under the pointer. Explicit window and display targets still take precedence. The regular screenshot shortcut still lets you select a region.
- AI Analysis is off by default in Settings → Labs. You can still return annotations to the calling agent. Stopping analysis prevents pending image preparation from sending a request, and late results no longer replace newer work. If saving a model or API key fails, your input stays available for retry.
- Fixed spacing when resizing multiple components and a misplaced click immediately after Undo in the Web editor. Hovering requires fewer full-image redraws. Feedback export performs fewer repeated searches and processes edited gallery images one at a time.
- If the Windows workbench cannot render brush or mosaic edits, it stops the save, copy, pin, or submission and prompts you to retry so the unobscured image stays out of the output.
## 0.14.20

- Placing an image on the desktop or web canvas creates a numbered note card with a thumbnail, filename, dimensions, and rotation when applicable. The description is optional.
- Select the image from its card or directly on the canvas. The number follows the image as you move, resize, or rotate it. One undo restores the image and its note after deletion.
- Hiding annotations keeps the image visible and hides its number, selection outline, and handles. Annotated exports show the same number as the card. Images that remain visible after a crop stay editable.
- Image and gallery feedback use `embeddedImage` inside `objects[]` in `feedback-minimal-4`. Opening an older project automatically creates cards for its existing embedded images.
## 0.14.19

- Embed PNG, JPEG, WebP, GIF, and BMP on desktop or in the offline Web app. In-limit bitmaps keep their original bytes when orientation correction is unnecessary. JPEGs use their EXIF orientation, GIFs show their first frame, and SVGs render to high-resolution transparent PNGs. Browser-decodable formats such as AVIF and ICO also convert to PNG.
- Each image can be up to 48 MiB. Images above 32 million pixels or 32,767 pixels on either side scale down proportionally. Each page supports up to 32 embedded images, with specific messages for limits and decoding errors.
- Select an embedded image and drag the top circular handle to rotate it. Hold Shift to snap in 15-degree steps. Rotated images remain movable, resizable, and deletable, with undo and redo. Desktop cropping keeps rotated layers whose bounds still intersect the canvas.
- Save and reopen `.edithere` or `.edithere-web.json` projects to continue editing rotated images. Annotated image exports and clipboard copies apply the rotation, and AI feedback JSON includes the angle.
## 0.14.18

- On desktop, the next stroke now appears while you drag after switching between the brush and highlighter.
- Drag images into the current annotation canvas on desktop or in the offline Web app. A translucent overlay shows where to drop files to embed them or add pages. Multiple images are placed with a slight offset. Resize them in eight directions, hold Shift to keep the aspect ratio, or delete them and undo or redo edits. Cropping the canvas on desktop also updates the positions of embedded images.
- Save and reopen `.edithere` or `.edithere-web.json` projects to keep editing embedded images. Desktop `.edithere` projects use format `3.1.0` when they contain embedded images and `3.0.0` otherwise.
- Annotated image exports include embedded images, and AI feedback JSON includes structured information about them.
## 0.14.17

- Exploded-view components and ordinary annotation boxes resize freely in eight directions; hold Shift to keep the aspect ratio. A component's Lock Ratio constrains only that component, and proportional resizing stops at the canvas edge.
- Smart Select shows the candidate level under the pointer; after scrolling to the innermost level you can scroll straight back. The stray multi-selection left behind by clicking a nested component is fixed. Reset All is new and undoable, and 1 toggles between original pixels and fit-to-canvas.
- Copy annotated image is new; when the image clipboard is unavailable it downloads a PNG instead. Annotations awaiting an ownership decision are marked red on the canvas and the image-set tabs, validation jumps straight to them, and drafts can still be saved and edited.
- Editable image sets support drag reordering, double-click or shortcut renaming, and shortcut deletion. On narrow screens a fitted image set is no longer hidden behind the top tabs.
## 0.14.16

- Press Alt+Shift+3 to pin the clipboard image to the desktop. In Settings → Shortcuts, you can rebind it to F3 or another key and assign a shortcut to hide or show all pinned images.
- Press Ctrl+T to pin the current workbench image. Capture and pinned image shortcuts can be changed or cleared. Ctrl+scroll adjusts a pinned image’s opacity, while scrolling alone zooms it.
- The desktop workbench retains nested detection boxes at different sizes. Smart Select shows the current level under the pointer. Scroll to switch levels and click to select, or drag to draw a smaller annotation. In Exploded View, you can click small components even where larger ones overlap.
## 0.14.15

- Interactive captures and annotation requests without an image path now open an AI session by default, with a Finish and Return to AI button. Canceling capture or choosing another action ends the wait. Switching to scrolling capture continues the same session. The command-line help and companion Skill reflect this behavior.
- When image set annotations fail validation, the workbench highlights the affected pages and annotations. Jump to each issue to fix it, keep editing in the same session, or export a draft.
## 0.14.14

- Paste videos copied from File Explorer into the Windows workbench with Ctrl+V, or drop a video directly into the empty workbench.
- Star pages inside their cards, and remove them from the upper-right corner. Right-click a card to star, unstar, remove, rename, or move it.
- Drag page cards to reorder them. Saved projects reopen in that order. Stars mark favorites while cards follow the order you set.
## 0.14.13

- Restored nested selection in the workbench. Scroll over overlapping Smart Select boxes to switch sizes, or drag to draw a smaller child annotation. A red outline flags a partial overlap for confirmation.
- Added a GitHub star invitation to About EditHere.

## Also included from the unreleased 0.14.12

- Exploded View stays on when switching tools or pressing Esc. Toggle it with its button or E, and press M to return to component editing. Component moves and resizes persist after exiting, and annotation badges stay aligned.
- Smart Select supports clicking detected regions and dragging to draw a box. Favorite pages appear first and stay starred when reopening the project.
- Fixed crop conflicts when switching pages or tools and undoing edits across pages, plus a possible crash when closing the Windows workbench.
- Startup checks for updates by default and shows a dialog when an update is available. Review the update, defer it, or skip that version and still get notified about the next one.
## 0.14.12

- Exploded View stays on when switching tools or pressing Esc. Toggle it with its button or E, and press M to return to component editing. Component moves and resizes persist after exiting, and annotation badges stay aligned.
- Smart Select supports clicking detected regions and dragging to draw a box. Favorite pages appear first and stay starred when reopening the project.
- Fixed crop conflicts when switching pages or tools and undoing edits across pages, plus a possible crash when closing the Windows workbench.
- Startup checks for updates by default and shows a dialog when an update is available. Review the update, defer it, or skip that version and still get notified about the next one.
## 0.14.11

- Fixed desktop image paste and drag-and-drop falsely reporting "Image dimensions exceed the limit": separated unknown format, unreadable image, dimension limit, and file size limit errors; added content-first format detection with extension hint fallback, pre- and post-decode hard limit enforcement, and an updated Qt 6 image allocation limit.
- Desktop workbench now transcodes browser-decodable images to PNG once on explicit native decode rejection, and safely falls back to native clipboard bitmap paste when clipboard file import fails cleanly.
- Added C++ and frontend workbench regression tests, updated translations, and verified packaging invariants.
## 0.14.10

- The selection magnifier prefers space outside the artwork and keeps the pointer target visible.
- The Windows workbench accepts dropped images and pastes bitmaps, encoded images, and local image files from the clipboard.
- The canvas toolbar and annotation panel share four export actions and one default. Save a project, copy an annotated image, copy JSON with the original image, or copy JSON as text.
- Windows screen capture skips the workbench hide animation to avoid window ghosting. Workbench notifications no longer show a checkmark.
- Restored desktop features from 0.13.7. Open videos and video projects from the file picker, rename and reorder pages, and use F11 fullscreen and 1:1 pixel scaling. Project saves retain layout changes, child notes, and group notes on single-page projects. AI analysis restores provider selection, the system prompt, and per-run instructions.
## 0.14.9

- Fix a windowless leftover process holding an unsaved document: closing the annotation window now clears the workspace when the document was only opened without edits, and asks to save, discard, or cancel when unsaved annotations exist, so AI commands are no longer blocked with a spurious "busy".
- The AI review session state is now owned by the desktop app: the interface leaves the waiting state immediately with a clear notice when the AI side disconnects or times out, keeping annotations in the workspace; also fixes the review session sometimes not entering the annotation view.
- The "Finish and Return to AI" button is disabled with a tooltip when no AI session is waiting, fixing the case where it stayed clickable after the session ended.
## 0.14.8

- Add Simplified Chinese, Traditional Chinese, and English to the workspace UI, with automatic matching when the language follows the system; window copy, toasts, and export file names are localized too.
- Append new screenshots, scroll captures, and clipboard images as pages of the current workspace, with automatic page-name deduplication.
- Unify shortcut recording and matching on one portable key description that supports multi-step chords and no longer fires while typing in an input field.
## 0.14.7

- Use the available canvas space on 4K displays and zoom image and exploded-view canvases up to 1000%.
- Restore pointer-centered Ctrl/Cmd + wheel zoom and the Ctrl/Cmd + plus, minus, and zero shortcuts.
- Restore middle-button panning over annotation and crop overlays, and end panning when the window loses focus.
## 0.14.6

- Fixed an issue that prevented saving the update source and other preferences when the global shortcut for taking a screenshot or starting a new annotation was already in use.
## 0.14.5

- In-app updates on Windows show an installation progress page that stays visible after the old app exits.
- When the update finishes, the new version opens an empty main window without taking a startup screenshot or asking an existing instance to capture one.
- Startup defers reading the installation receipt while an install transaction holds the lock, avoiding stale results from an earlier installation.
- Windows IPC is available to administrator and elevated processes without cross-privilege warning dialogs. Same-user SID checks, private directory ACLs, and random token validation remain in place.
## 0.14.4

- The pinned image window is rewritten: on scaled displays it no longer looks soft from being downscaled and then blown back up. Double-click closes it, and the first item in its context menu is "Annotate".
- The pin's shadow is now separate from the image used for editing and recognition. Entering annotation or OCR from a pin no longer brings the shadow's extra margin into the canvas, and OCR does not read the glow at the edges.
- Fixed the DeepSeek Harness package silently failing to install its skill when the path contains non-ASCII characters, where the destination stayed empty while the command reported success.

## Features and fixes across the 0.14 series

- The desktop workbench brings screen capture, image sets, and annotation together, with brush, mosaic, and crop tools. Regular and scrolling captures share the same tools.
- AI tools can use the unified CLI and MCP to capture a screen, window, or web page and send the result directly to the annotation workbench.
- The Windows workbench protects unsaved screenshots and annotations when you quit, update, or replace a project. In B2, go to Settings → Diagnostics to check for updates, view progress, or cancel.
- Videos open in the video editor. You can return to B2 to work on screenshots afterward. Automatic capture on startup and the option to create a new annotation in a blank window have been restored.
- Windows packages include the WebView2 Loader, and update checks query public release endpoints directly. The installer waits for desktop and CLI processes in the installation directory to exit and retries when a file is briefly locked.
- Fixed the Skill and unified CLI/MCP resource paths on macOS and Linux.
- Fixed a Windows desktop launch failure in environments managed by nested Job Objects, such as AI IDE terminals.
- Improved diagnostics and automatic fallback when a WebView2 process exits unexpectedly, along with update list pagination and download reliability.
- Consolidated the catalog of 32 AI hosts in `shared/ai-hosts.json` and unified the CLI version source. Completed the Simplified Chinese, Traditional Chinese, and English translations.
- The Chinese interface shows why Skill sync failed. If a write fails, it suggests letting the AI tool update the Skill or refresh its path. The “Installed only” filter is restored after restarting.
- DeepSeek Harness users can download `EditHere-dsh.zip` separately. It includes the image set annotation page, local service, CLI, and `edithere-dsh` Skill.
## 0.14.3

- The desktop workbench brings screenshots, image sets, and annotations together, with brush, mosaic, and crop tools. Standard and scrolling captures share the same toolbar.
- AI tools can use the unified CLI and MCP to capture a screen, window, or web page and send the result to the annotation workbench.
- The Windows workbench protects unsaved screenshots and annotations when quitting, updating, or replacing a project. Check for updates, view progress, and cancel from B2 Settings → Diagnostics.
- Opening a video uses the video editor and leaves B2 available for screenshots. Capture on startup and creating an empty annotation workspace work again.
- The Windows package ships the WebView2 Loader, and update checks use public release APIs directly. The installer waits for the desktop and CLI in the selected installation and retries brief file-sharing conflicts.
- Fixed the packaged Skill and unified CLI/MCP paths on macOS and Linux.
- Restored the classic `v0.13.7` app icon and EditHere wordmark, including the classic icon for Windows executables and the installer.
- Fixed automatic launch of the Windows desktop app from environments that use nested Job Objects, such as AI IDE terminals.
- Improved diagnostics and automatic fallback when a WebView2 process exits unexpectedly, as well as update list pagination and download reliability.
- Consolidated the 32 AI host entries in `shared/ai-hosts.json`, unified the CLI version source, and filled in missing Simplified Chinese, Traditional Chinese, and English translations.
- Skill sync errors follow the interface language. For write failures, EditHere suggests updating the skill or refreshing its paths through the AI tool. The installed-only filter is remembered after restart.
- DeepSeek Harness users can download `EditHere-dsh.zip` separately. It includes the image-set editor, local service, CLI, and `edithere-dsh` skill.
## 0.14.1

- **Fast native capture and window discovery**: `edithere-cli` and the desktop agent service add read-only `windows` enumeration and one-step `capture --output` / `capture --annotate`. Windows uses `PrintWindow(..., PW_RENDERFULLCONTENT)` off-screen capture with GDI black-frame fallback, excludes the EditHere process, resolves ambiguous titles, refuses minimized targets, writes atomic `.png` files, and protects unsaved B2 documents. Connection startup uses progressive short polling: 15 ms → 25 ms → 40 ms → 60 ms.
- **Faster web capture**: `capture-web.mjs` replaces blind 5 s `networkidle` waits with smart network-idle detection (ignoring HMR, WebSocket, and SSE), caps key-request silence at 300 ms and total wait at 1500 ms, waits for two `rAF`s, reuses `BrowserContext` per `(viewport, dpr, theme)`, supports concurrency 1–6, and defaults extra wait to 0 ms.
- **Unified MCP and connector fast path**: `cli/unified-mcp.mjs` and `connector/mcp-server.mjs` (0.2.2) add one-call `edithere_capture` (interactive / screen / window / web, optional auto temp output) and read-only `edithere_windows`, with `desktop-locator` probe cache and a warm Playwright pool recycled after 60 s idle.
- **Lean multi-endpoint Skill flow**: `skills-src/` uses an optimistic fast path without mandatory preflight status checks; capture and annotation complete in a single call.

## 0.14.0

- **Brand and visuals**: Product name is `EditHere`; updated precision viewfinder and cobalt focus-node icon set replaces the old box-and-pencil icon and gradient pencil wordmark.
- **Desktop workbench and frontend**: Adaptive single/double-column annotation, unified corner radii and borders, consolidated settings, shortcuts, diagnostics, and grouped toolbar.
- **Screenshot and scrolling capture**: Shared toolbar, rounded transparent hints, mixed UIA and pixel-edge region detection.
- **MCP integration and E2E tests**: `cli/unified-mcp.mjs` unified MCP gateway, fixed desktop diagnostic path resolution, E2E coverage for all three MCP entry points.

## 0.13.7


## 0.13.6

- See the corresponding release notes in git history for this version.
## 0.13.5

- See the corresponding release notes in git history for this version.
## 0.13.4

- See the corresponding release notes in git history for this version.
## 0.13.3

- See the corresponding release notes in git history for this version.
## 0.13.2

- See the corresponding release notes in git history for this version.
## 0.13.1

- See the corresponding release notes in git history for this version.
## 0.13.0

- See the corresponding release notes in git history for this version.
## 0.12.8

- See the corresponding release notes in git history for this version.
## 0.12.7

- See the corresponding release notes in git history for this version.
## 0.12.6

- See the corresponding release notes in git history for this version.
## 0.12.5

- See the corresponding release notes in git history for this version.
## 0.12.4

- See the corresponding release notes in git history for this version.
## 0.12.3

- See the corresponding release notes in git history for this version.
## 0.12.2

- See the corresponding release notes in git history for this version.
## 0.12.1

- See the corresponding release notes in git history for this version.
## 0.12.0

- See the corresponding release notes in git history for this version.
## 0.11.2

- See the corresponding release notes in git history for this version.
## 0.11.1

- See the corresponding release notes in git history for this version.
## 0.11.0

- See the corresponding release notes in git history for this version.
## 0.10.5

- See the corresponding release notes in git history for this version.
## 0.10.4

- See the corresponding release notes in git history for this version.
## 0.10.3

- See the corresponding release notes in git history for this version.
## 0.10.2

- See the corresponding release notes in git history for this version.
## 0.10.1

- See the corresponding release notes in git history for this version.
## 0.10.0

- See the corresponding release notes in git history for this version.
## 0.9.9

- See the corresponding release notes in git history for this version.
## 0.9.8

- See the corresponding release notes in git history for this version.
## 0.9.7

- See the corresponding release notes in git history for this version.
## 0.9.6

- See the corresponding release notes in git history for this version.
## 0.9.5

- See the corresponding release notes in git history for this version.
## 0.9.4  EditHere

- See the corresponding release notes in git history for this version.
## 0.9.3

- See the corresponding release notes in git history for this version.
## 0.9.2

- See the corresponding release notes in git history for this version.
## 0.9.1

- See the corresponding release notes in git history for this version.
## 0.9.0

- See the corresponding release notes in git history for this version.
## 0.8.21  Agent

- See the corresponding release notes in git history for this version.
## 0.8.20  AI

- See the corresponding release notes in git history for this version.
## 0.8.19

- See the corresponding release notes in git history for this version.
## 0.8.17

- See the corresponding release notes in git history for this version.
## 0.8.12

- See the corresponding release notes in git history for this version.
## 0.8.11

- See the corresponding release notes in git history for this version.
## 0.8.10

- See the corresponding release notes in git history for this version.
## 0.8.7

- See the corresponding release notes in git history for this version.
## 0.8.6

- See the corresponding release notes in git history for this version.
## 0.8.5

- See the corresponding release notes in git history for this version.
## 0.8.4

- See the corresponding release notes in git history for this version.
## 0.8.3

- See the corresponding release notes in git history for this version.
## 0.8.2

- See the corresponding release notes in git history for this version.
## 0.8.1

- See the corresponding release notes in git history for this version.

# Desktop UI references and implementation constraints

Research date: 2026-10-29. Read screenshots and source before implementing. “Aesthetic” notes here summarize screenshots and structure; stack, sizes, colors, and controls are verifiable from the linked source.

## Magpie

Pinned reference: [Blinue/Magpie 241e0a4](https://github.com/Blinue/Magpie/tree/241e0a447d1c45fc95781f9cd4b5a9198e738a3b).

- [Window code](https://github.com/Blinue/Magpie/blob/241e0a447d1c45fc95781f9cd4b5a9198e738a3b/src/Magpie/MainWindow.cpp) and [packages](https://github.com/Blinue/Magpie/blob/241e0a447d1c45fc95781f9cd4b5a9198e738a3b/src/Magpie/packages.config): C++/WinRT, Win32 DesktopWindowXamlSource, XAML Islands, WinUI 2.8.7—not WinUI 3.
- [Page frame](https://github.com/Blinue/Magpie/blob/241e0a447d1c45fc95781f9cd4b5a9198e738a3b/src/Magpie/PageFrame.xaml): 28 DIP semibold title, 40 DIP page padding, max content width 1000 DIP.
- [Settings cards](https://github.com/Blinue/Magpie/blob/241e0a447d1c45fc95781f9cd4b5a9198e738a3b/src/Magpie/SettingsCard.Resource.xaml): min height 68, padding 16, 20 DIP icons; shared SettingsCard / SettingsExpander patterns.
- [Navigation](https://github.com/Blinue/Magpie/blob/241e0a447d1c45fc95781f9cd4b5a9198e738a3b/src/Magpie/RootPage.xaml): NavigationView, collapsible by width; theme resources for light/dark.
- [Screenshot](https://github.com/Blinue/Magpie/blob/241e0a447d1c45fc95781f9cd4b5a9198e738a3b/img/main-window.png): sidebar and content share a neutral family; system accent only for selection and primary actions. Pale yellow-green is Mica/environment—not a full-page warm green.

Aesthetic: native Windows Fluent utility. Clear system type, aligned settings rows, stable control placement and grouping rhythm. C++ is not a visual ceiling.

## CC Switch

Pinned reference: [farion1231/cc-switch cd9c721](https://github.com/farion1231/cc-switch/tree/cd9c721086fbee36a1d9b1d986a8f3e14ac69147), v4.0.21. Use [new sidebar screenshot](https://github.com/farion1231/cc-switch/blob/cd9c721086fbee36a1d9b1d986a8f3e14ac69147/assets/release-notes/v4.0.0/main-zh.png), not old top-bar art.

- [Dependencies](https://github.com/farion1231/cc-switch/blob/cd9c721086fbee36a1d9b1d986a8f3e14ac69147/package.json): React, TypeScript, Vite, Tailwind; Tauri 2 / Rust shell; shadcn/Radix.
- [Design system](https://github.com/farion1231/cc-switch/blob/cd9c721086fbee36a1d9b1d986a8f3e14ac69147/docs/design-system.html): body 13/20, secondary 12/18, card title 14/20; control heights 28/32/36; radii 6/10/14; 4px spacing; sidebar 200px, collapsed 72px.
- [Semantic colors](https://github.com/farion1231/cc-switch/blob/cd9c721086fbee36a1d9b1d986a8f3e14ac69147/src/index.css): sidebar #f5f5f7, body #18181b, secondary #65656e; orange for primary actions; connection/enabled states have explicit color meaning.
- [ProviderCardActions](https://github.com/farion1231/cc-switch/blob/cd9c721086fbee36a1d9b1d986a8f3e14ac69147/src/components/providers/ProviderCardActions.tsx): primary/in-use in fixed slots, then edit and overflow.
- [AddProviderDialog](https://github.com/farion1231/cc-switch/blob/cd9c721086fbee36a1d9b1d986a8f3e14ac69147/src/components/providers/AddProviderDialog.tsx): FullScreenPanel flow—pick preset, then form; Cancel/Submit pinned at bottom. Home manages configs; does not expose every field at once.

Aesthetic: compact, readable productivity desktop. Borders group planes; shadows only on overlays. Order: name → status → actions.

## EditHere implementation rules

1. Neutral gray sidebar and content; remove deep green brand chrome, fake workspaces, marketing slogans, decorative English eyebrows.
2. System fonts; body 13px, secondary 12px, page title 24px, inputs/buttons 32px, 4px spacing base—readability first.
3. Single blue accent for selection and primary actions. Light/dark share semantic variables—not per-page gray/green one-offs.
4. Model service home: horizontal config cards; show default provider and real states like missing key. Add/edit in a dedicated panel; advanced fields collapsed; Cancel/Save at panel bottom.
5. Preferences: grouped rows “title → description → label left / control right”; annotation page keeps canvas, note list, bottom toolbar.
6. Radix menus, dialogs, switches for keyboard/focus. Adopt principles—do not copy Magpie GPL or CC Switch proxy/quota/sponsor product features.
7. Ship standalone Electron Windows preview on the 0.13.0 feature branch. Current phase validates interaction and visuals—not wired to the C++ backend or live APIs.
# EditHere unified project format (`edithere-project-2`)

Desktop `.edithere` (`project-v3`) and web `.edithere-web.json` (`edithere-web-project-1`) were incompatible. The 0.14 architecture defines portable container `edithere-project-2` for the B2 desktop WebView workbench, offline web, Web Agent, and CLI to share.

## Top-level shape

```json
{
  "schemaVersion": "edithere-project-2",
  "tool": { "name": "EditHere", "version": "0.14.1" },
  "kind": "set",
  "name": "Project Review Gallery",
  "createdAt": "2026-11-22T07:00:00.000Z",
  "pages": [
    {
      "id": "home",
      "name": "Home",
      "mediaType": "image",
      "image": {
        "mode": "embedded",
        "mimeType": "image/png",
        "width": 1440,
        "height": 900,
        "devicePixelRatio": null,
        "sha256": "...",
        "dataUrl": "data:image/png;base64,..."
      },
      "objects": []
    }
  ],
  "groupNotes": []
}
```

## Conventions

1. **Single image, image set, and video frames**:
   - `kind`: `"single"` | `"set"` | `"video"`.
   - `pages[]` uses stable `id` matching `^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$`; a single-image project is `pages[]` of length `1`.
   - Video pages use `mediaType: "video"` and timestamped annotation frames in `frames[]`.
2. **Per-page annotations reuse `feedback-minimal-4`**:
   - `pages[].objects[]` use `region` / `point` / `global`, `movement`, `children`, and optional `ocrtext` from `feedback-minimal-4` with lossless mapping between editor state and export.
3. **Image assets**:
   - `image.mode: "embedded"` (portable `dataUrl`) or `"file"` (relative path beside the project); both require `mimeType`, pixel `width`/`height`, and byte `sha256`.
4. **Conversion**:
   - `node cli/edithere.mjs convert to-unified <manifest.json> --output <project.json>` wraps an `edithere-image-set-1` manifest into portable `edithere-project-2`;
   - `node cli/edithere.mjs convert to-manifest <project.json> --out-dir <dir>` unpacks `edithere-project-2` (or legacy `edithere-web-project-1`) into `project.json` and lossless images.
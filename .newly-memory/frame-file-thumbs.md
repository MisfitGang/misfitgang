---
name: frame-file-thumbs
description: Share/download read a real file (never an https URL); Android saving needs no album read; uploads paint from a 1000px local thumbnail.
metadata:
  node_type: memory
  type: project
  originSessionId: a56a42de-8c92-49c0-ab26-2bfe1797255c
  modified: 2026-12-12T19:17:42.519Z
---

The viewer's three photo paths, and the traps each one hit.

- **`lib/frame-file.ts` → `prepareFrameFile(frame)`** is the only way a picture becomes a
  file for the share sheet or the photo library. It writes `misfit-gang-<frame.id>.<ext>`
  into `Paths.cache` once and reuses it. Four source shapes: an https URL (uploaded
  photos) → `File.downloadFileAsync`; a bundled `require()` → `Asset.fromModule().downloadAsync()`
  then its `localUri`; an app-document file → `File.copy`; a `content://` or Android
  `file:///android_res/...` address → `ImageManipulator.manipulate(uri).renderAsync()` then
  `saveAsync` and copy. `new File(httpsUrl).copy()` is what made share and download fail on
  every uploaded photo. `mimeOfFile(name)` gives the share MIME/UTI, so a PNG isn't sent as a JPEG.
- **expo-media-library's next API is the only one that works** (`Asset.create`, `Album.get`,
  `Album.create`; the loose functions on the package root throw by design). Call
  `Asset.create(file.uri)` with **no album**: the app requests add-only (`writeOnly`) access,
  and reading albums under that permission is refused — that made a save that had succeeded
  report "No se pudo guardar". A repeat save collides on the pending row; `alreadySaved(name)`
  checks `Album.get('Misfit Gang')` and treats a collision as success. The `saved` label must
  **stay** until the frame changes; clearing it after ~2s read as "the button did nothing".
- **`lib/photo-thumbs.ts` + `store/photo-thumbs-store.ts`** (key `archive-thumbs`) make the
  shelf fast: uploads are 400 KB–6.4 MB originals and Cloudflare image resizing is not
  enabled on the API (`/cdn-cgi/image/` 404s), so each photo is downloaded once and resized
  client-side to 1000px JPEG q0.72 into `Paths.document/thumbnails/<photoID>.jpg`, recorded
  in a persisted map, generated one at a time behind the list (`ensure`, module-scope
  `running` guard). `archive-frames.ts` paints `source: {uri: thumb ?? photo.url}` and keeps
  `full: {uri: photo.url}` for the viewer's share/save. `use-remove-photo` forgets both the
  map entry and the file.
- **Viewer footer** (`frame-viewer.tsx`): the caption block is laid out with `mt-auto` in the
  chrome column, never absolutely positioned over the photo; it has a bottom
  `LinearGradient` scrim, and title/subtitle carry explicit `leading-8`/`leading-4` because
  Android's display face closed the two lines onto each other. `VIEWER_BOX.bottomInset` is
  264 so the picture always ends above the tallest footer (an upload also has Mover/Quitar).

**Why:** the owner reported, on Android, that sharing and downloading failed, the viewer's
buttons overlapped, and uploaded photos took forever to load.
**How to apply:** any new action that hands a picture out of the app goes through
`prepareFrameFile`; never hand a remote URL to a file API or a MediaLibrary album lookup to
a write-only permission.

---
name: frame-file-thumbs
description: "How sharing and the gallery thumbnails work for shared (uploaded) photos, and the traps in both."
metadata:
  node_type: memory
  type: project
  originSessionId: a56a42de-8c92-49c0-ab26-2bfe1797255c
  modified: 2026-12-13T01:19:42.377Z
---

A shared photo's frame carries `source` (a small local thumbnail) and `full` (the server's original). Screens draw `source`; the viewer draws `full`; sharing always takes `full` through `prepareFrameFile` in `lib/frame-file.ts`.

**Why:** the shared archive stores originals of up to 6.4 MB, so the shelf used to wait on megabytes to paint a 36 pt thumb, and sharing an uploaded photo threw because the old `copyFrameToCache` only handled local files. Cloudflare image resizing isn't enabled on the backend (`/cdn-cgi/image/` 404s), so thumbnails must be made on the phone.

**How to apply:**
- Thumbnails: `lib/photo-thumbs.ts` writes one 480 px JPEG per photo into the cache under `archive-thumbs/<id>.jpg`; `store/photo-thumbs-store.ts` keeps the id→uri map, generates one at a time via `ensure(photos)`, and is called from `refresh()` and `onRehydrateStorage`. `use-remove-photo.ts` calls `forget(id)`.
- Sharing: `Frame.source` can be a bundled `require()` id, an `https` url, a `file://` path or a `content://` uri. `prepareFrameFile` downloads https, copies file paths, and routes `content://` and Android `android_res` addresses through expo-image-manipulator (they can't be opened as files). `mimeOfFile(name)` picks the mime/UTI — never hardcode `image/jpeg`.
- Permission traps that cost real time: expo-media-library's next API only (`Asset.create(path)` with no album — reading albums under write-only permission is refused); expo-sharing on Android needs a `file://` uri.

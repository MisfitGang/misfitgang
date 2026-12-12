---
name: gallery-shelves
description: Galería has three client-side shelves (Portrait/Product/Presets); where each photo set lives and why they are not server categories.
metadata:
  node_type: memory
  type: project
  originSessionId: a56a42de-8c92-49c0-ab26-2bfe1797255c
  modified: 2026-12-12T07:27:52.879Z
---

Galería is split into three shelves, chosen on chip tabs and remembered in MMKV:

- **Portrait** — `useArchiveFrames()`: the bundled prints plus everything on the shared
  backend archive (`archive_photos`). This is the only shelf that syncs.
- **Product** — two bundled Heineken shots in `src/features/archive/data/frames.ts`
  (`productFrames`), plus anything the owner adds from this phone via
  `useProductStore` + `useAddProductPhotos` (copied into the documents folder).
- **Presets** — `usePresetsStore` + `useUploadPreset` (system file picker, or the photo
  library for reference images); files copied into documents/presets. Non-image presets
  (.cube, .xmp) list as rows; images render as frames.

**Why:** the user asked for categories inside Galería without asking to change the
published site or the backend; the `archive_photos` table has no category column.
**How to apply:** "Añadir fotos" on Portrait uploads to the shared archive (needs the
archive password); on Product/Presets it stays local to the phone. Adding server-side
presets or a product category would need a new column + route on `backend/api-service`.

**Chip trap:** the selected shelf chip must not invert to a light plate with dark ink —
`useThemeColor`/className repainting lagged and the label vanished white-on-white when a
chip became selected after first paint. Instead all chips keep the same near-white label
and the open one is marked by an accent "●" plus a lighter plate
(`src/features/archive/components/gallery-category-chip.tsx`).

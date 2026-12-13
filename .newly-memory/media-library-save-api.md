---
name: media-library-save-api
description: "expo-media-library 57 in this project throws on saveToLibraryAsync; saving to Fotos uses Asset.create, and how the viewer's save flow behaves."
metadata:
  node_type: memory
  type: reference
  originSessionId: a56a42de-8c92-49c0-ab26-2bfe1797255c
  modified: 2026-12-13T05:55:37.963Z
---

Saving a frame to the phone's camera roll goes through
`src/features/archive/hooks/use-save-frame.ts`, which the viewer shows as
"↓ Guardar en Fotos" (becoming "✓ Guardada en Fotos", then resetting when you swipe
to another photo).

**Why:** on `expo-media-library` 57 the old `saveToLibraryAsync()` still typechecks but
throws at runtime (it is a deprecated stub). Every save failed with the generic
"No se pudo guardar" line until the call was switched. The current API is
`MediaLibrary.Asset.create(uri)`.

**How to apply:**
- Use `MediaLibrary.Asset.create(file.uri)`; never `saveToLibraryAsync` or the other
  deprecated helpers in `legacyWarnings.d.ts`.
- Ask with `requestPermissionsAsync(true, ['photo'])` (write-only, photo only) so the
  app is never granted read access to the whole library. Android only prompts the first
  time; after that the save is silent.
- The file to save comes from `prepareFrameFile(frame)` in
  `src/features/archive/lib/frame-file.ts`, the same helper the share sheet uses.

---
name: gallery-shelves
description: Galería's shelves are owned by a store (built-ins + custom, reorderable); photos move between them; preset detail and the text-field-in-modal crash.
metadata:
  node_type: memory
  type: project
  originSessionId: a56a42de-8c92-49c0-ab26-2bfe1797255c
  modified: 2026-12-13T05:59:34.145Z
---

Galería's shelves are now a stored list, not three fixed values.

- **`useShelvesStore`** (`features/archive/store/shelves-store.ts`, key `gallery-shelves`):
  `shelves: GalleryShelf[]` (`{id, label, builtIn}`), the open `category`, plus
  `addShelf` (returns the new id), `renameShelf`, `removeShelf` (built-ins refused;
  deleting the open shelf falls back to the first), `moveShelf(id, ±1)`. Its custom `merge`
  rebuilds the built-ins from `DEFAULT_SHELVES` so a stale saved list never loses them.
- **`usePlacementStore`** (key `gallery-placement`): only *moves* are stored
  (`frameID → shelfID`). `defaultShelfOf` derives the rest from the id —
  `upload-*`/bundled → portrait, `product-*` → product, `preset-*` → presets — and a frame
  carrying its own `shelf` field (a photo added inside a custom shelf) is believed.
- Moving happens in the viewer: "MOVER A OTRA CATEGORÍA" → `MoveSheet`. Offered for
  uploaded/product/preset frames only; the nine published prints stay on Portrait.
- Creating a shelf in `ShelvesSheet` also opens it (a new chip at the far end of the row is
  otherwise off-screen; `GalleryCategories` scrolls the row to the end when it grows).
- `PresetDetailSheet` + `lib/preset-preview.ts` read a preset's own file: a `.cube` is
  parsed and drawn as an 11-step neutral ramp plus R/G/B swatches; an `.xmp` lists the
  adjustments it actually sets. It never fakes a preview it cannot compute.
- **Crash fixed:** a `Modal` wrapping `KeyboardAvoidingView` from
  `react-native-keyboard-controller` reloaded the whole JS bundle when several characters
  arrived at once. The sheets (`shelves-sheet`, `unlock-sheet`) now use React Native's own
  `KeyboardAvoidingView` and type fine.
- **Tab bar:** on Android the selected tab's Material indicator pill must not be
  `tintColor` (the near-white accent) — it becomes a white pill with a white icon. Set
  `indicatorColor={useThemeColor('surface')}` on `NativeTabs`.

**Why:** the user asked for movable photos, reorderable/creatable categories and a preset
detail view, all at once.
**How to apply:** add new shelf features against these two stores; never re-introduce a
`GALLERY_CATEGORIES`-style constant. The labels still come from code in Spanish.

**Upload gate:** the archive password guards uploads on EVERY shelf, not only Portrait.
`galeria.tsx` funnels "＋ Añadir fotos" and "＋ Subir archivo" through `protectedRun`,
which opens `UnlockSheet` and remembers the tapped action in an `afterUnlock` ref; the
sheet's `onClose` runs it after 400 ms only when a key now exists (iOS refuses to present
a picker over a dismissing modal). The key is stored once in MMKV, so it is typed once
per device. **Server-verified on every upload:** `protectedRun` calls
`useSharedArchiveStore.verifyKey()` (GET `/archive/key`, `X-Archive-Key`) before acting, so a
kept password is never trusted on its own; a 401 clears the stored key and reopens the
sheet, a network failure sets `unverified` and uploads nothing. The server secret is
`UPLOAD_PASSWORD` (or `MISFITGANG`) in backend/api-service. The sheet's field placeholder
is "Tu contraseña" — eight bullets read as an already-filled field.

**Fixed defects found in a code audit:** the shelves `merge` used to rebuild every built-in
at the front, undoing any reorder on relaunch; `isAddedProductFrame` matched the two bundled
Heineken shots (same `product-` prefix), so their viewer offered "Quitar de producto" that
did nothing — `bundledProductIDs` now excludes them; removing a product photo or preset left
its copied file behind (`lib/remove-local-file.ts` deletes it in both stores); a partly
failed shared upload now refreshes anyway; Galería's bottom padding is `pb-safe-offset-28`.

**Chip trap:** the selected chip must not invert to a light plate with dark ink — the label
vanished white-on-white after first paint. All chips keep the near-white label; the open
one is marked by an accent "●" plus a lighter plate.

**Status bar band:** the Galería list scrolls edge to edge, so a photo scrolled up passed
behind Android's clock. `galeria.tsx` renders a `bg-background pt-safe` band pinned at
`top-0` above the ScrollView — the paper's own tone, exactly the status-bar height, so it
is invisible at rest and never reaches the title. A fading gradient was tried first and
rejected: over 118 px it dimmed the "Galería" heading underneath.

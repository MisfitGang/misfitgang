---
name: shared-archive
description: Photos live in a Newly Backend archive with a password-gated uploader; where the pieces are.
metadata:
  node_type: memory
  type: project
  originSessionId: a56a42de-8c92-49c0-ab26-2bfe1797255c
  modified: 2026-12-09T11:23:20.656Z
---

The Galería tab reads a shared photo archive, not local state:

- Backend (dev + prod deployed): `api.archive_photos` table (number is an identity
  column, order is by it), R2 bucket `storage`, keys `archive/<uuid>.<ext>`.
  Routes in `backend/api-service/src/routes/archive.ts`: GET `/archive/photos`
  (public), GET `/archive/photos/:id/image`, GET `/archive/key` (unlock check,
  used by the website), POST and DELETE guarded by the `X-Archive-Key` header
  matching the `UPLOAD_PASSWORD` backend secret, or `MISFITGANG` — the name the
  owner actually saved it under (sha256 + constant-time compare; UPLOAD_PASSWORD
  wins when both exist).
  `X-Archive-Key` is listed in `src/middleware/cors.ts` allowHeaders, which the
  browser editor needs.
- App: `src/features/archive/store/shared-archive-store.ts` (zustand + MMKV,
  keeps `photos` and `key`), `lib/archive-api.ts`, `UnlockSheet`,
  `useAddPhotos`, `useRemovePhoto`. The API base is `EXPO_PUBLIC_API_URL` in `.env`.
  The sheet checks the password with `/archive/key` before saving it, and both
  hooks forget a refused one; the store's `version: 1` migrate drops any password
  saved by the old unchecked build.
- Website: `website/app/page.tsx` → `components/archive-editor.tsx` (drag/drop
  upload, password in localStorage, delete, live sheet). Its API base is
  `NEXT_PUBLIC_API_URL`, falling back to the dev URL in `lib/archive-api.ts`.

Owner's public surfaces, used on the Info tab (`archive` in
`src/features/archive/data/frames.ts`): 500px `pairomisfitg`, Viewbug
`ImMisfitGangMx`, contact `MisfitGangRs@proton.me` (he uses .me, not .com).

**Why:** the owner wanted to upload photos from the phone and from a computer
and have them appear on every phone, with only them allowed to write.

**How to apply:** adding upload features means going through these routes; never
put the password in the bundle, it lives only as the `UPLOAD_PASSWORD` secret.

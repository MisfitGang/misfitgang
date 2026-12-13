---
name: own-cloudflare-backend
description: "The archive and accounts services can run on the owner's own Cloudflare + Neon; where that config lives and the traps in it."
metadata:
  node_type: memory
  type: project
  originSessionId: a56a42de-8c92-49c0-ab26-2bfe1797255c
  modified: 2026-12-13T05:23:41.158Z
---

The owner asked to move both backend services (archive/API and accounts/auth) to his own
Cloudflare and Neon accounts (`misfitgang.misfitgangrs.workers.dev` is his workers.dev
subdomain; it already serves the project's web build, so the services take
`misfitgang-api` and `misfitgang-auth` under it). He also wants the 5 archive photos
re-uploaded, since R2 does not travel with the code.

**Why:** he is preparing the launch and wants the backend under his own accounts instead
of the Newly test services, without changing the source website.

**How to apply:**
- Deployment config lives beside each service, not in `backend/cloudflare/`:
  `backend/api-service/wrangler.cloudflare.toml` and
  `backend/auth-service/wrangler.cloudflare.toml`, both deployed with
  `npx wrangler deploy -c wrangler.cloudflare.toml`. They are kept separate from
  `wrangler.toml` because that file is Newly's and `newly deploy` owns it.
- `backend/cloudflare/DEPLOY.md` is the ordered runbook (Neon SQL, R2 buckets, secrets by
  name, deploy, verification, re-upload, repointing). `backend/cloudflare/sql/*.sql` are
  the concatenated migrations, `backend/cloudflare/scripts/restore-photos.mjs` re-uploads
  the photos through the API's own endpoint (idempotent by title). Verified end to end
  against a mock, and the real Worker runtime accepts the multipart upload.
- Tracing: `@microlabs/otel-cf-workers` only initialises when `UPTRACE_OTLP_URL` is a real
  http(s) URL and not a `REPLACE_` placeholder. Both services wrap their handler in
  `src/observability/instrument.ts`; `instrument()` must be called lazily INSIDE the
  handler (calling it at module scope breaks unit tests with "context.waitUntil is not a
  function"). AUTH endpoint paths: Better Auth's JWKS is `/api/auth/jwks`, issuer and
  audience default to `BETTER_AUTH_URL`.
- Newly Backend secrets the owner already has: `MISFITGANG` (archive password),
  `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` for auth.
- The app has no auth client yet: it only calls `/archive/*`, so moving accounts changes
  nothing user-visible until a sign-in screen exists.

**State after the move (2026-12-13):** `misfitgang-api` is live from the repo through
Cloudflare Workers Builds (branch `main`, deploy command
`cd backend/api-service 2>/dev/null; bun install; npx wrangler deploy -c wrangler.cloudflare.toml`).
Its four secrets are loaded and `GET /archive/photos` answers `{"photos":[]}` with 200.
`misfitgang-auth` is **not** published yet (its host still answers 1042/404).

The old Newly test backend is **suspended** (402 `backend_suspended`, plan inactive), so
the five original photos (titles 8650, 8634, 8078, 8143, 9642 — ids 8f72930e…,
f6e833a0…, a3639cc4…, e847a01d…, d2c06d45…) **cannot** be downloaded any more:
`restore-photos.mjs` has nothing to read. They have to be re-added from the app with
"Añadir fotos", under the archive password the owner saved. `.env`
(`EXPO_PUBLIC_API_URL`) and `website/lib/archive-api.ts`'s fallback both point at the new
Worker now.

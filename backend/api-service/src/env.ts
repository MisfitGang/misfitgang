import type { R2Bucket } from '@cloudflare/workers-types'

export interface Bindings {
  NEWLY_AI_URL?: string
  NEWLY_AI_TOKEN?: string
  NEWLY_EMAIL_URL?: string
  NEWLY_EMAIL_TOKEN?: string
  NEWLY_ENV: string
  NEWLY_PROJECT_ID: string
  LOG_LEVEL: string
  DATABASE_URL: string
  JWKS_URL: string
  JWT_ISSUER: string
  R2_BLOBS: R2Bucket
  R2_STORAGE: R2Bucket
  R2_PUBLIC: R2Bucket
  /** The archive's write password, set by the owner as a backend secret. Absent = no uploads. */
  UPLOAD_PASSWORD?: string
  /** The same password saved under the project's name, which is what the owner used. */
  MISFITGANG?: string
  // Uptrace OTLP exporter — see infra/uptrace/ and the per-tenant observability
  // spec. UPTRACE_OTLP_URL is a [vars] entry (per-env constant); UPTRACE_DSN
  // is a Worker Secret PUT'd by deploy.sh after wrangler deploy. Both are optional:
  // an owner deploying outside Newly has no Uptrace project, and the worker must
  // serve requests normally instead of exporting to a URL that does not exist.
  UPTRACE_OTLP_URL?: string
  UPTRACE_DSN?: string
}

export interface Variables {
  userId: string
  email?: string
  requestId: string
}

export type HonoEnv = { Bindings: Bindings; Variables: Variables }

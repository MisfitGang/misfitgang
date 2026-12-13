import { instrument, type ResolveConfigFn } from '@microlabs/otel-cf-workers'
import type { Bindings } from '../env'

/** A Worker fetch handler; Hono's may answer synchronously or with a promise. */
export type Fetch = (request: Request, env: any, ctx: any) => Response | Promise<Response>

/**
 * Tracing for the api worker. Newly binds an Uptrace project per tenant and its
 * deploy fills UPTRACE_OTLP_URL/UPTRACE_DSN; an owner running this code in their own
 * Cloudflare account has neither.
 *
 * With a real endpoint, requests go through the trace-instrumented handler exactly as
 * before. Without one the plain handler answers — the logger middleware already writes
 * every request to Workers Logs — and tracing is never set up, because `instrument()`
 * rewires the handler in place once it is enabled and node traces to a host that does
 * not exist.
 */
export function tracedHandler<E extends Bindings>(handler: { fetch: Fetch }): { fetch: Fetch } {
  let traced: { fetch: Fetch } | null = null

  return {
    fetch: (request, env: Bindings, ctx) => {
      if (!tracingOn(env)) return handler.fetch(request, env, ctx)
      if (!traced) {
        traced = instrument(
          { fetch: handler.fetch } as never,
          otelConfig as ResolveConfigFn<E>
        ) as unknown as { fetch: Fetch }
      }
      return traced.fetch(request as never, env, ctx)
    },
  }
}

/**
 * A real OTLP endpoint, not the placeholder Newly's template ships or a value left
 * half-filled: anything else must not be exported to.
 */
export function tracingOn(env: { UPTRACE_OTLP_URL?: string }): boolean {
  const url = env.UPTRACE_OTLP_URL ?? ''
  return /^https?:\/\//i.test(url) && !url.includes('REPLACE_')
}

const otelConfig = (env: Bindings) => ({
  exporter: {
    url: env.UPTRACE_OTLP_URL ?? '',
    headers: { 'uptrace-dsn': env.UPTRACE_DSN ?? '' },
  },
  service: {
    name: `${env.NEWLY_PROJECT_ID || 'misfitgang'}-api`,
    version: env.NEWLY_ENV || 'unknown',
    namespace: 'newly-tenant',
  },
})

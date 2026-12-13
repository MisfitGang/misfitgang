import { instrument, type ResolveConfigFn } from '@microlabs/otel-cf-workers'

type Fetch = (request: Request, env: any, ctx: any) => Response | Promise<Response>

interface TraceBindings {
  NEWLY_ENV?: string
  NEWLY_PROJECT_ID?: string
  UPTRACE_OTLP_URL?: string
  UPTRACE_DSN?: string
}

/**
 * Tracing for the auth worker — same rule as api-service: traced when Newly binds an
 * Uptrace endpoint, the plain handler otherwise, so an owner's own Cloudflare
 * deployment never exports spans to a host it does not have. See
 * api-service/src/observability/instrument.ts.
 */
export function tracedHandler<E extends TraceBindings>(handler: { fetch: Fetch }): { fetch: Fetch } {
  let traced: { fetch: Fetch } | null = null

  return {
    fetch: (request, env: TraceBindings, ctx) => {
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
 * half-filled: anything else must not be exported to. Same rule as api-service.
 */
export function tracingOn(env: TraceBindings): boolean {
  const url = env.UPTRACE_OTLP_URL ?? ''
  return /^https?:\/\//i.test(url) && !url.includes('REPLACE_')
}

const otelConfig = (env: TraceBindings) => ({
  exporter: {
    url: env.UPTRACE_OTLP_URL ?? '',
    headers: { 'uptrace-dsn': env.UPTRACE_DSN ?? '' },
  },
  service: {
    name: `${env.NEWLY_PROJECT_ID || 'misfitgang'}-auth`,
    version: env.NEWLY_ENV || 'unknown',
    namespace: 'newly-tenant',
  },
})

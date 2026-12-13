import { describe, expect, it } from 'vitest'
import { tracedHandler, tracingOn } from '../../../src/observability/instrument'

function handlerReturning(body: string) {
  return { fetch: async () => new Response(body) }
}

const env = (overrides: Record<string, unknown> = {}) => ({ LOG_LEVEL: 'silent', ...overrides }) as never

describe('tracedHandler', () => {
  it('answers through the plain handler when no tracing endpoint is bound', async () => {
    const res = await tracedHandler(handlerReturning('plain')).fetch(
      new Request('http://localhost/health'),
      env(),
      {} as never
    )
    expect(await res.text()).toBe('plain')
  })

  it('answers through the plain handler when the endpoint is still a template placeholder', async () => {
    const res = await tracedHandler(handlerReturning('plain')).fetch(
      new Request('http://localhost/health'),
      env({ UPTRACE_OTLP_URL: 'REPLACE_UPTRACE_OTLP_URL' }),
      {} as never
    )
    expect(await res.text()).toBe('plain')
  })
})

describe('tracingOn', () => {
  it('is off without a URL', () => expect(tracingOn({})).toBe(false))

  it('is off for an empty URL', () => expect(tracingOn({ UPTRACE_OTLP_URL: '' })).toBe(false))

  it('is off for a placeholder', () =>
    expect(tracingOn({ UPTRACE_OTLP_URL: 'REPLACE_UPTRACE_OTLP_URL' })).toBe(false))

  it('is off for a non-http value', () =>
    expect(tracingOn({ UPTRACE_OTLP_URL: 'otel.example.com/v1/traces' })).toBe(false))

  it('is on for a real endpoint', () =>
    expect(tracingOn({ UPTRACE_OTLP_URL: 'https://uptrace.example.com/v1/traces' })).toBe(true))
})

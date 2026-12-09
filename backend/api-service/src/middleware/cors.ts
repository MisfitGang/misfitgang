import { cors } from 'hono/cors'

// The api authenticates by Bearer header only, never a cookie, so any origin may
// call it and no response is credentialed: there is nothing ambient to steal.
export const corsMiddleware = cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  // X-Archive-Key travels from the archive's web editor in a browser, which preflights
  // any custom header; without it named here the upload never leaves the page.
  allowHeaders: ['Authorization', 'Content-Type', 'X-Request-Id', 'X-Archive-Key'],
  maxAge: 86400,
})

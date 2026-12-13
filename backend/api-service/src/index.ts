import { Hono } from 'hono'
import { corsMiddleware } from './middleware/cors'
import { loggerMiddleware } from './middleware/logger'
import { errorHandler } from './middleware/error'
import type { HonoEnv } from './env'
import { tracedHandler } from './observability/instrument'
import { archiveRoutes } from './routes/archive'
import { healthRoutes } from './routes/health'
import { meRoutes } from './routes/me'

const app = new Hono<HonoEnv>()
app.use('*', loggerMiddleware)
app.use('*', corsMiddleware)
app.onError(errorHandler)

app.route('/', healthRoutes)
app.route('/', meRoutes)
app.route('/', archiveRoutes)

// Uptrace tracing when the platform binds it; a plain handler otherwise. See
// observability/instrument.ts.
export default tracedHandler<HonoEnv['Bindings']>({ fetch: app.fetch })

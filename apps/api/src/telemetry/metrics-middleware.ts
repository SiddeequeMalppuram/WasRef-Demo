//#region src/telemetry/metrics-middleware.ts
/**
 * Hono middleware that tracks HTTP request counts, durations, and errors.
 * Uses the custom metrics registry from metrics.ts.
 */
//#endregion

import type { MiddlewareHandler } from 'hono'
import { metrics } from './metrics.js'

export const metricsMiddleware: MiddlewareHandler = async (c, next) => {
  const start = performance.now()
  const method = c.req.method
  const route = c.req.routePath || c.req.path

  try {
    await next()
    const duration = (performance.now() - start) / 1000

    metrics.httpRequestsTotal.inc({ method, route })
    metrics.httpRequestDuration.observe(duration, { method, route })

    if (c.res.status >= 500) {
      // Detailed error logging with real message is handled by app.onError
      metrics.httpErrorsTotal.inc({ method, route })
    }
  } catch (err) {
    const duration = (performance.now() - start) / 1000
    metrics.httpErrorsTotal.inc({ method, route })
    metrics.httpRequestDuration.observe(duration, { method, route })
    // Re-throw → app.onError will capture the real message and log it
    throw err
  }
}

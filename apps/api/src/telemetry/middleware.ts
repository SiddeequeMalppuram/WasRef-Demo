//#region src/telemetry/middleware.ts
/**
 * Hono middleware that creates tracing spans for each HTTP request.
 * Uses the custom MinimalTracerProvider from tracing.ts.
 */
//#endregion

import type { MiddlewareHandler } from 'hono'
import { getTracer } from './tracing.js'

export const tracingMiddleware: MiddlewareHandler = async (c, next) => {
  const tracer = getTracer()
  const span = tracer.startSpan(`${c.req.method} ${c.req.routePath || c.req.path}`, {
    attributes: {
      'http.method': c.req.method,
      'http.url': c.req.url,
      'http.route': c.req.routePath || c.req.path,
      'http.user_agent': c.req.header('user-agent') ?? 'unknown',
    },
  })

  // Store span in context so handlers can add attributes
  c.set('span', span)

  try {
    await next()
    span.setAttribute('http.status_code', c.res.status)
    if (c.res.status >= 400) {
      span.setStatus({ code: 2 })
    }
  } catch (err) {
    span.setStatus({ code: 2, message: String(err) })
    throw err
  } finally {
    span.end()
    c.res.headers.set('traceparent', `00-${span.spanContext().traceId}-${span.spanContext().spanId}-01`)
  }
}

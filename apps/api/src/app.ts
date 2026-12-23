//#region src/app.ts
/**
 * Hono application definition — shared between Node and Worker entry points.
 * - Middleware setup (logger, prettyJSON, CORS)
 * - Route registration (all slice routers)
 * - Health check endpoint
 *
 * Database initialization:
 * - Node (index.ts): imports optimizeSQLite/ensureViews from dbcontext.ts
 * - Worker (worker.ts): injects D1 via setD1() from dbcontext.d1.ts
 */
//#endregion

import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import { prettyJSON } from 'hono/pretty-json'

import { optimizeSQLite } from './db/dbcontext.js'

import { tracingMiddleware } from './telemetry/middleware.js'
import { metricsMiddleware } from './telemetry/metrics-middleware.js'
import { logError, getErrors, clearErrors, formatErrorMetrics } from './telemetry/error-log.js'
import { pushToLoki } from './telemetry/loki-writer.js'
import { formatMetrics } from './telemetry/metrics.js'
import { refreshDbMetrics, formatDbMetrics, refreshRemoteDbMetrics, formatRemoteDbMetrics } from './telemetry/db-metrics.js'

import { swmenuRouter } from './slices/Switchboard/index.js'
import { authRouter, usersRouter } from './slices/Auth/index.js'
import { comResourcesRouter } from './slices/Com/Resources/index.js'
import { comCustomerRouter } from './slices/Com/Customer/index.js'
import { comCustomerMapRouter } from './slices/Com/CustomerMap/index.js'
import { comSupplierRouter } from './slices/Com/Supplier/index.js'
import { chatRouter } from './slices/Chat/index.js'
import { prodProductRouter } from './slices/Prod/index.js'
import { bulkProdProductRouter } from './slices/Bulk_Prod/index.js'
import workRouter from './slices/Work/index.js'
import quotationRouter from './slices/Quotation/index.js'
import expRouter from './slices/Exp/index.js'
import capRouter from './slices/Cap/index.js'
import { totalRouter } from './slices/Total/index.js'
import { totalCashRouter } from './slices/Total_Cash/index.js'
import opencodeRouter from './slices/Opencode/index.js'
import botRouter from './slices/Bot/Bot.router.js'

const app = new Hono()

// ── Middleware ─────────────────────────────────────────────────────────────────
app.use('*', logger())
app.use('*', prettyJSON())
app.use('*', metricsMiddleware)
app.use('*', tracingMiddleware)
app.use(
  '/api/*',
  cors({
    origin: [
      'http://localhost:7777',
      'http://localhost:4173',
      'https://wasref-ionic-frontend.pages.dev',
      'https://wasref-ionic-frontend-dev.pages.dev',
      'https://localhost',
      'http://localhost',
      'capacitor://localhost',
    ],
    allowMethods: ['GET', 'POST', 'PATCH', 'DELETE'],
  })
)

// ── Routes (by slice) ──────────────────────────────────────────────────────────
app.route('/api/swmenu', swmenuRouter)
app.route('/api/auth', authRouter)
app.route('/api/auth', usersRouter)
app.route('/api/com-resources', comResourcesRouter)
app.route('/api/com-customers', comCustomerRouter)
app.route('/api/com-customer-map', comCustomerMapRouter)
app.route('/api/com-suppliers', comSupplierRouter)
app.route('/api/chat', chatRouter)
app.route('/api/prod-products', prodProductRouter)
app.route('/api/bulk-prod', bulkProdProductRouter)
app.route('/api', workRouter)
app.route('/api/quotation', quotationRouter)
app.route('/api/exp', expRouter)
app.route('/api/cap', capRouter)
app.route('/api/total', totalRouter)
app.route('/api/total-cash', totalCashRouter)
app.route('/api/opencode', opencodeRouter)
app.route('/api/bot', botRouter)

app.get('/metrics', async (c) => {
  try {
    await refreshDbMetrics()
    await refreshRemoteDbMetrics()
  } catch (e) {
    console.error('[metrics] Error refreshing metrics:', String(e).slice(0, 200))
  }
  return c.text(
    formatMetrics() + formatDbMetrics() + formatRemoteDbMetrics() + formatErrorMetrics(),
    200,
    { 'Content-Type': 'text/plain; version=0.0.4' }
  )
})
app.get('/health', (c) => c.json({ status: 'ok', ts: new Date().toISOString() }))

app.get('/api/errors', (c) => {
  return c.json(getErrors())
})

app.post('/api/errors/clear', (c) => {
  clearErrors()
  return c.json({ success: true })
})

app.post('/api/client-errors', async (c) => {
  const body = await c.req.json().catch(() => null)
  if (body) {
    const ts = new Date().toISOString()
    const label = body.type ?? 'client-error'
    console.error(`\n[CLIENT ${label}] ${ts}`)
    if (body.message) console.error(`  Message: ${body.message}`)
    if (body.url) console.error(`  URL: ${body.url}`)
    if (body.stack) console.error(`  Stack:\n${body.stack}`)
    if (body.componentStack) console.error(`  ComponentStack:\n${body.componentStack}`)
    if (body.extra) console.error(`  Extra:`, body.extra)
    console.error('')

    // Persist client error to error-log (shows in Error Details panel) + push to Loki
    const method = String(body.method ?? 'CLIENT')
    const route = String(body.url ?? body.route ?? 'unknown')
    const message = String(body.message ?? label)
    logError({
      method,
      route,
      status: 0,
      duration: 0,
      message,
      stack: body.stack ? String(body.stack) : undefined,
    })
    pushToLoki({
      source: 'client',
      method,
      route,
      status: 0,
      message,
      stack: body.stack ? String(body.stack) : undefined,
    })

    // Add error details to Jaeger span
    const span = c.get('span')
    if (span) {
      span.setAttribute('client.error.type', label)
      if (body.message) span.setAttribute('client.error.message', String(body.message).slice(0, 500))
      if (body.url) span.setAttribute('client.error.url', body.url)
      if (body.stack) span.setAttribute('client.error.stack', String(body.stack).slice(0, 2000))
      if (body.componentStack) span.setAttribute('client.error.componentStack', String(body.componentStack).slice(0, 2000))
    }
  }
  return c.json({ success: true })
})

// ── Error handler (captures REAL error messages, not generic "HTTP 500") ────────
app.onError((err, c) => {
  const method = c.req.method
  const route = c.req.routePath || c.req.path
  const message = err instanceof Error ? err.message : String(err)
  const stack = err instanceof Error ? err.stack : undefined
  // Persist to error-log (file + Prometheus gauge → Error Details panel)
  logError({ method, route, status: 500, duration: 0, message, stack })
  // Push to Loki (full structured log → Error Log panel)
  pushToLoki({ source: 'server', method, route, status: 500, message, stack })
  console.error(`[onError] ${method} ${route}:`, err)
  return c.json({ success: false, error: message }, 500)
})

// ── Startup ────────────────────────────────────────────────────────────────────
// NOTE: optimizeSQLite() and ensureViews() are called from index.ts (Node entry point).
// Worker (worker.ts) injects D1 via setD1() and skips local SQLite setup.
optimizeSQLite().catch(console.error)

export { app }

//#region src/worker.ts
/**
 * Cloudflare Worker entry point.
 * Imports setD1 from dbcontext.js (same module the handlers import from)
 * so the live ESM binding is replaced for every handler at runtime.
 * D1 drizzle + client adapter are created here and injected via middleware.
 */
//#endregion

import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import { prettyJSON } from 'hono/pretty-json'
import { drizzle } from 'drizzle-orm/d1'
import { setD1 } from './db/dbcontext.js'
import { createD1Client } from './db/d1-adapter.js'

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
import expRouter from './slices/Exp/index.js'
import { totalRouter } from './slices/Total/index.js'
import { totalCashRouter } from './slices/Total_Cash/index.js'
import opencodeRouter from './slices/Opencode/index.js'
import botRouter from './slices/Bot/Bot.router.js'

type Env = {
  DB: D1Database
  AI: Ai
  JWT_SECRET: string
}

const app = new Hono<{ Bindings: Env }>()

app.use('*', logger())
app.use('*', prettyJSON())
app.use(
  '/api/*',
  cors({
    origin: [
      'http://localhost:7777',
      'http://localhost:4173',
      'https://wasref-ionic-frontend.pages.dev',
      'https://wasref-ionic-frontend-dev.pages.dev',
      // Capacitor native shells (Android WebView origin, future iOS)
      'https://localhost',
      'http://localhost',
      'capacitor://localhost',
    ],
    allowMethods: ['GET', 'POST', 'PATCH', 'DELETE'],
  })
)

app.use('*', async (c, next) => {
  const d1Db = drizzle(c.env.DB)
  const d1Client = createD1Client(c.env.DB)
  setD1(d1Db, d1Client)
  await next()
})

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
app.route('/api/exp', expRouter)
app.route('/api/total', totalRouter)
app.route('/api/total-cash', totalCashRouter)
app.route('/api/opencode', opencodeRouter)
app.route('/api/bot', botRouter)

app.get('/health', (c) => c.json({ status: 'ok', ts: new Date().toISOString() }))

export default app

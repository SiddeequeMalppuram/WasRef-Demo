//#region src/index.ts
/**
 * Node server entry point.
 * Starts the Hono app on a Node HTTP server using @hono/node-server.
 * For Worker deployment, use src/worker.ts instead.
 */
//#endregion

// Must stay first: loads apps/.env before dbcontext/jwt read process.env
import './utils/loadEnvFile.js'
import './telemetry/tracing.js'

import { serve } from '@hono/node-server'
import { app } from './app.js'
import { optimizeSQLite, ensureViews, ensureQuotationTables, ensureCustomerImportTable } from './db/dbcontext.js'

optimizeSQLite().catch(console.error)
ensureViews().catch(console.error)
ensureQuotationTables().catch(console.error)
ensureCustomerImportTable().catch(console.error)

const PORT = Number(process.env.PORT ?? 5555)
serve({ fetch: app.fetch, port: PORT }, () =>
  console.log(`🔥 Hono server running on http://localhost:${PORT}`)
)

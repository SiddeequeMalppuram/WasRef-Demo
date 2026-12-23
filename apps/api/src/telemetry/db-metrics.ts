//#region src/telemetry/db-metrics.ts
/**
 * Database row-count gauges for Prometheus.
 * Local SQLite: queries directly every 60s.
 * Remote Cloudflare D1: queries via Cloudflare HTTP API every 5 min.
 */
//#endregion

import { client, isLocalDatabase } from '../db/dbcontext.js'

// Prometheus label values must escape \, ", and newlines
function escapePromLabel(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n')
}

interface TableGauge {
  table: string
  count: number
  error?: string
}

interface RemoteDbGauge {
  db: string
  tables: TableGauge[]
  connected: boolean
  error?: string
}

const KEY_TABLES = [
  'Work_Work', 'Work_Cash', 'Work_Product', 'Work_WorkExpense', 'Work_Payment', 'Work_WorkSub',
  'Com_Customer', 'Com_Supplier', 'Com_Main',
  'Prod_Product',
  'Sale_Sale',
  'Auth_User',
  'sw_menu-items',
]

// ── Local SQLite ───────────────────────────────────────────────────────────

let cached: TableGauge[] = []
let lastFetch = 0

export async function refreshDbMetrics(): Promise<void> {
  const now = Date.now()
  if (now - lastFetch < 60_000) return  // cache 60s

  if (!client || !isLocalDatabase()) {
    cached = KEY_TABLES.map(t => ({ table: t, count: -1, error: 'D1 remote not queryable from Node' }))
    lastFetch = now
    return
  }

  const results: TableGauge[] = []
  for (const table of KEY_TABLES) {
    try {
      const rows = await client.execute(`SELECT COUNT(*) as cnt FROM "${table}"`)
      const count = Number((rows.rows[0] as any)?.cnt ?? 0)
      results.push({ table, count })
    } catch (e) {
      results.push({ table, count: -1, error: String(e).slice(0, 80) })
    }
  }
  cached = results
  lastFetch = now
}

export function formatDbMetrics(): string {
  const lines: string[] = []
  lines.push('# HELP wasref_db_rows_total Row count per database table (local)')
  lines.push('# TYPE wasref_db_rows_total gauge')
  for (const g of cached) {
    const safeTable = g.table.replace(/"/g, '')
    if (g.error) {
      lines.push(`wasref_db_rows_total{table="${safeTable}",error="${escapePromLabel(g.error)}"} -1`)
    } else {
      lines.push(`wasref_db_rows_total{table="${safeTable}"} ${g.count}`)
    }
  }
  lines.push('# HELP wasref_db_connection_status 1=connected, 0=disconnected')
  lines.push('# TYPE wasref_db_connection_status gauge')
  lines.push(`wasref_db_connection_status{type="${isLocalDatabase() ? 'local' : 'remote'}"} ${client ? 1 : 0}`)
  return lines.join('\n') + '\n'
}

// ── Remote Cloudflare D1 ───────────────────────────────────────────────────

const CF_ACCOUNT_ID = '0d76af5e845b5b6a9bf283750ddb7ae9'
const CF_API_TOKEN = process.env.CLOUDFLARE_API_TOKEN ?? ''

const REMOTE_DBS: Array<{ name: string, id: string }> = [
  { name: 'wasref-ionic-dev', id: '17604aa2-d9b5-4c52-8583-bee0f345a808' },
]

let remoteCached: RemoteDbGauge[] = []
let remoteLastFetch = 0

export async function refreshRemoteDbMetrics(): Promise<void> {
  const now = Date.now()

  // Skip in CI
  if (process.env.CI) {
    if (remoteCached.length === 0) {
      remoteCached = REMOTE_DBS.map(({ name }) => ({
        db: name,
        tables: [],
        connected: false,
        error: 'CI environment — skipping remote D1 query',
      }))
    }
    return
  }

  if (!CF_API_TOKEN) {
    remoteCached = REMOTE_DBS.map(({ name }) => ({
      db: name,
      tables: [],
      connected: false,
      error: 'CLOUDFLARE_API_TOKEN is not configured',
    }))
    remoteLastFetch = now
    return
  }

  if (now - remoteLastFetch < 300_000) return  // cache 5 min

  const results: RemoteDbGauge[] = []

  for (const { name, id } of REMOTE_DBS) {
    const start = Date.now()
    const tables: TableGauge[] = []
    let connected = true
    let errorMsg = ''
    let errorCount = 0

    // Query each table individually so missing tables don't break the batch
    // Fire all 12 table queries in parallel — sequential was taking 5-9s
    const tableResults = await Promise.all(
      KEY_TABLES.map(async (table) => {
        try {
          const sql = `SELECT COUNT(*) as cnt FROM [${table}]`
          const res = await fetch(
            `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/d1/database/${id}/query`,
            {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${CF_API_TOKEN}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ sql }),
            }
          )

          if (!res.ok) {
            const errText = await res.text().catch(() => '')
            let errMsg = errText
            try {
              const errJson = JSON.parse(errText)
              errMsg = errJson?.errors?.[0]?.message || errText
            } catch { /* use raw text */ }
            // "no such table" is expected on prod — treat as count 0
            if (errMsg.includes('no such table') || errMsg.includes('no such column')) {
              return { table, count: 0, error: 'table missing' }
            }
            throw new Error(`HTTP ${res.status}: ${errMsg.slice(0, 80)}`)
          }

          const json = (await res.json()) as any
          const rows = json?.result?.[0]?.results ?? []
          const count = Number(rows[0]?.cnt ?? -1)
          return { table, count }
        } catch (e) {
          return { table, count: -1, error: String(e).slice(0, 80) }
        }
      })
    )

    // Collect results and track error count
    for (const result of tableResults) {
      tables.push(result)
      if (result.error) {
        errorCount++
        if (errorCount === 1) {
          errorMsg = result.error.split('\n')[0].slice(0, 100)
        }
      }
    }
    if (errorCount > KEY_TABLES.length / 2) {
      connected = false
    }

    const elapsed = Date.now() - start
    if (elapsed > 5000) {
      console.warn(`[db-metrics] Slow D1 query for ${name}: ${elapsed}ms (${errorCount} errors)`)
    }

    results.push({ db: name, tables, connected, error: connected ? undefined : errorMsg })
  }

  remoteCached = results
  remoteLastFetch = now
}

export function formatRemoteDbMetrics(): string {
  const lines: string[] = []

  // Row counts per remote DB
  lines.push('# HELP wasref_remote_db_rows_total Row count per table in remote Cloudflare D1')
  lines.push('# TYPE wasref_remote_db_rows_total gauge')
  for (const g of remoteCached) {
    for (const t of g.tables) {
      const safeTable = t.table.replace(/"/g, '')
      if (t.error) {
        lines.push(`wasref_remote_db_rows_total{db="${g.db}",table="${safeTable}",error="${escapePromLabel(t.error)}"} -1`)
      } else {
        lines.push(`wasref_remote_db_rows_total{db="${g.db}",table="${safeTable}"} ${t.count}`)
      }
    }
  }

  // Connection status per remote DB
  lines.push('# HELP wasref_remote_db_connection_status 1=connected, 0=disconnected per remote D1')
  lines.push('# TYPE wasref_remote_db_connection_status gauge')
  for (const g of remoteCached) {
    const status = g.connected ? 1 : 0
    const errLabel = g.error ? `,error="${escapePromLabel(g.error)}"` : ''
    lines.push(`wasref_remote_db_connection_status{db="${g.db}"${errLabel}} ${status}`)
  }

  // DB size info (from last query metadata — if available)
  for (const g of remoteCached) {
    if (g.connected && g.tables.length > 0) {
      const totalRows = g.tables.reduce((sum, t) => sum + (t.count > 0 ? t.count : 0), 0)
      lines.push(`wasref_remote_db_total_rows{db="${g.db}"} ${totalRows}`)
    }
  }

  return lines.join('\n') + '\n'
}

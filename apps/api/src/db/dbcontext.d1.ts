//#region src/db/dbcontext.d1.ts
/**
 * Database connection context for Cloudflare Workers (D1).
 *
 * In Workers, D1 bindings are injected via setD1() from worker middleware.
 * This module does NOT import @libsql/client (which fails with file:// URLs in Workers).
 *
 * The `db` and `client` exports are placeholders replaced by setD1().
 */
//#endregion

import { drizzle } from 'drizzle-orm/d1'

let currentDb: any = null
let currentClient: any = null

export let db: any = null
export let client: any = null

export function setD1(d1Database: D1Database) {
  const d1Db = drizzle(d1Database)
  const d1Client = createD1Client(d1Database)
  db = d1Db
  client = d1Client
  currentDb = d1Db
  currentClient = d1Client
}

export function isLocalDatabase(): boolean {
  return false
}

export async function optimizeSQLite() {
  // No-op on D1 - Cloudflare optimizes D1 automatically
}

export async function ensureViews() {
  // Views are created via D1 migrations, not at runtime
}

function createD1Client(d1: D1Database) {
  return {
    url: 'd1://wasref-ionic-dev',
    execute: async (stmtOrSql: string | { sql: string; args: any[] }, ...args: any[]) => {
      let sql: string
      let sqlArgs: any[] = []
      if (typeof stmtOrSql === 'string') {
        sql = stmtOrSql
        // Flatten when args is a single array (libsql convention: execute(sql, [val]))
        sqlArgs = args.length === 1 && Array.isArray(args[0]) ? args[0] : args
      } else {
        sql = stmtOrSql.sql
        sqlArgs = Array.isArray(stmtOrSql.args) ? stmtOrSql.args : []
      }
      const result = await d1.prepare(sql).bind(...sqlArgs).run()
      const columns = result.results?.length > 0 ? Object.keys(result.results[0]) : []
      return {
        columns,
        rows: result.results ?? [],
        rowsAffected: result.meta?.changes ?? 0,
        lastInsertRowid: result.meta?.last_row_id ?? null,
      }
    },
    batch: async (stmts: { sql: string; args: any[] }[]) => {
      const results = await d1.batch(
        stmts.map((stmt) => d1.prepare(stmt.sql).bind(...(Array.isArray(stmt.args) ? stmt.args : [])))
      )
      return results.map((result: any) => ({
        columns: result.results?.length > 0 ? Object.keys(result.results[0]) : [],
        rows: result.results ?? [],
        rowsAffected: result.meta?.changes ?? 0,
        lastInsertRowid: result.meta?.last_row_id ?? null,
      }))
    },
  }
}

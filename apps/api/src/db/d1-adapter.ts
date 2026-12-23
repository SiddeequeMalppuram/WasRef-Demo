//#region src/db/d1-adapter.ts
/**
 * D1 client adapter that matches the @libsql/client Client interface.
 * Routes client.execute() calls to Cloudflare D1.
 * Used only in Worker runtime when D1 binding is available.
 */
//#endregion

import type { D1Database } from '@cloudflare/workers/types'

interface LibSQLResult {
  columns: string[]
  rows: any[]
  rowsAffected: number
  lastInsertRowid: number | bigint | null
}

interface LibSQLStatement {
  sql: string
  args: any[] | Record<string, any>
}

function isObjectArgs(args: any): args is Record<string, any> {
  return args !== null && typeof args === 'object' && !Array.isArray(args)
}

export function createD1Client(d1: D1Database) {
  return {
    url: 'd1://wasref-ionic-dev',
    execute: async (stmtOrSql: string | LibSQLStatement, ...args: any[]): Promise<LibSQLResult> => {
      let sql: string
      let sqlArgs: any[] | Record<string, any> = []

      if (typeof stmtOrSql === 'string') {
        sql = stmtOrSql
        // Flatten when args is a single array (libsql convention: execute(sql, [val]))
        sqlArgs = args.length > 0 ? (args.length === 1 && Array.isArray(args[0]) ? args[0] : args) : []
      } else {
        sql = stmtOrSql.sql
        sqlArgs = stmtOrSql.args ?? []
      }

      const result = await d1.prepare(sql)
        .bind(...(Array.isArray(sqlArgs) ? sqlArgs : isObjectArgs(sqlArgs) ? Object.values(sqlArgs) : []))
        .run()

      const columns = result.meta?.changes !== undefined ? [] : (Object.keys(result.results?.[0] ?? {}) as string[])
      const rows = result.results ?? []

      return {
        columns,
        rows: rows as any[],
        rowsAffected: result.meta?.changes ?? 0,
        lastInsertRowid: result.meta?.last_row_id ?? null,
      }
    },
    batch: async (stmts: LibSQLStatement[]): Promise<LibSQLResult[]> => {
      const results = await d1.batch(
        stmts.map((stmt) => d1.prepare(stmt.sql).bind(...(Array.isArray(stmt.args) ? stmt.args : isObjectArgs(stmt.args) ? Object.values(stmt.args) : [])))
      )
      return results.map((result: any) => ({
        columns: Object.keys(result.results?.[0] ?? {}),
        rows: result.results ?? [],
        rowsAffected: result.meta?.changes ?? 0,
        lastInsertRowid: result.meta?.last_row_id ?? null,
      }))
    },
  }
}

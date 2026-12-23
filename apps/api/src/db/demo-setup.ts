//#region src/db/demo-setup.ts
/**
 * Demo database builder for WasRef-Demo.
 *
 * Creates a fresh local SQLite database (`api/data/local.db`) by applying the
 * three canonical migrations in order:
 *
 *   1. `0001_tables.sql`         — tables, indexes, triggers
 *   2. `0002_seed_data.sql`      — synthetic demo data (users, lookups, customers,
 *                                  suppliers, products and sample transactions)
 *   3. `0003_views_triggers.sql` — reporting views
 *
 * Usage (from the `apps/` directory):
 *
 *   pnpm demo:setup
 *
 * The database file path can be overridden with `DEMO_DB_PATH`.
 * Re-running the command always rebuilds the demo database from scratch.
 */
//#endregion

import { createClient } from '@libsql/client'
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// api/src/db/demo-setup.ts → api/src/db → api → apps
const here = path.dirname(fileURLToPath(import.meta.url))
const apiDir = path.resolve(here, '..', '..')
const migrationsDir = path.join(apiDir, 'migrations')
const dataDir = path.join(apiDir, 'data')

const dbFile = process.env.DEMO_DB_PATH
  ? path.resolve(process.env.DEMO_DB_PATH)
  : path.join(dataDir, 'local.db')

const MIGRATIONS = ['0001_tables.sql', '0002_seed_data.sql', '0003_views_triggers.sql']

/**
 * The libsql client executes ONE statement per `execute` call, so migration
 * files must be split into individual statements.
 *
 * Rules that match how the migration files are written:
 *  - `CREATE [TEMP] TRIGGER` bodies run until a line that is exactly `END;`
 *    (semicolons inside the body — and `END` of CASE expressions — are ignored).
 *  - every other statement ends at the first `;` outside string literals and
 *    `--` / block comments.
 */
function splitSqlStatements(sql: string): string[] {
  const statements: string[] = []
  const lines = sql.split(/\r?\n/)
  let buf = ''
  let inTrigger = false

  const leadingCode = (text: string) =>
    text
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/--[^\n]*/g, '')
      .trimStart()

  for (const line of lines) {
    if (inTrigger) {
      buf += line + '\n'
      if (line.trim() === 'END;') {
        statements.push(buf.trim())
        buf = ''
        inTrigger = false
      }
      continue
    }

    buf += line + '\n'
    if (/^CREATE\s+(TEMP\s+|TEMPORARY\s+)?TRIGGER\b/i.test(leadingCode(buf))) {
      inTrigger = true
      continue
    }

    // Extract every complete (`;`-terminated) statement from buf.
    let start = 0
    let inSingle = false
    let inDouble = false
    let inLineComment = false
    let inBlockComment = false
    for (let i = 0; i < buf.length; i++) {
      const ch = buf[i]
      const next = buf[i + 1]
      if (inLineComment) {
        if (ch === '\n') inLineComment = false
        continue
      }
      if (inBlockComment) {
        if (ch === '*' && next === '/') {
          inBlockComment = false
          i++
        }
        continue
      }
      if (inSingle) {
        if (ch === "'") {
          if (next === "'") i++
          else inSingle = false
        }
        continue
      }
      if (inDouble) {
        if (ch === '"') {
          if (next === '"') i++
          else inDouble = false
        }
        continue
      }
      if (ch === '-' && next === '-') {
        inLineComment = true
        i++
        continue
      }
      if (ch === '/' && next === '*') {
        inBlockComment = true
        i++
        continue
      }
      if (ch === "'") {
        inSingle = true
        continue
      }
      if (ch === '"') {
        inDouble = true
        continue
      }
      if (ch === ';') {
        const stmt = buf.slice(start, i + 1)
        const code = leadingCode(stmt)
        if (code.length > 0 && code !== ';') statements.push(stmt.trim())
        start = i + 1
      }
    }
    buf = buf.slice(start)
  }

  const tail = leadingCode(buf)
  if (tail.length > 0) statements.push(buf.trim())
  return statements
}

async function main() {
  mkdirSync(path.dirname(dbFile), { recursive: true })

  for (const suffix of ['', '-wal', '-shm']) {
    const f = dbFile + suffix
    if (existsSync(f)) rmSync(f)
  }

  const url = 'file:' + dbFile.replace(/\\/g, '/')
  console.log(`\n📦 Building demo database: ${dbFile}`)

  const client = createClient({ url })
  try {
    const allStatements = MIGRATIONS.flatMap((file) => {
      const full = path.join(migrationsDir, file)
      const sql = readFileSync(full, 'utf8')
      const stmts = splitSqlStatements(sql)
      console.log(`   · ${file}: ${stmts.length} statements`)
      return stmts
    })

    const CHUNK = 100
    for (let i = 0; i < allStatements.length; i += CHUNK) {
      await client.batch(allStatements.slice(i, i + CHUNK).map((sql) => ({ sql })))
    }
    console.log(`   ✓ applied ${allStatements.length} statements`)

    const count = async (sql: string) => {
      const rs = await client.execute(sql)
      return Number((rs.rows[0] as any)?.n ?? 0)
    }
    const tables = await count("SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    const triggers = await count("SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'trigger'")
    const views = await count("SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'view'")
    const users = await count('SELECT COUNT(*) AS n FROM Auth_User')
    const customers = await count('SELECT COUNT(*) AS n FROM Com_Customer')
    const suppliers = await count('SELECT COUNT(*) AS n FROM Com_Supplier')
    const products = await count('SELECT COUNT(*) AS n FROM Prod_Product')
    const workOrders = await count('SELECT COUNT(*) AS n FROM Work_Work')
    const sales = await count('SELECT COUNT(*) AS n FROM Sale_Sale')
    const purchases = await count('SELECT COUNT(*) AS n FROM Sale_Purchase')
    const expDaily = await count('SELECT COUNT(*) AS n FROM Exp_Daily')

    console.log('   ✓ database ready')
    console.log(`   ${tables} tables · ${triggers} triggers · ${views} views`)
    console.log(`   users ${users} · customers ${customers} · suppliers ${suppliers} · products ${products}`)
    console.log(`   work orders ${workOrders} · sales ${sales} · purchases ${purchases} · daily expenses ${expDaily}`)
    console.log('\n🔑 Demo logins')
    console.log('   admin / demo1234   (full menu — super-admin group)')
    console.log('   staff / demo1234   (work menu)')
    console.log('\n▶  Next: `pnpm dev` from the apps/ directory, then open http://localhost:7777\n')
  } finally {
    client.close()
  }
}

main().catch((err) => {
  console.error('\n❌ demo:setup failed:', err)
  process.exit(1)
})

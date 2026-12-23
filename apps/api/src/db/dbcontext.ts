//#region src/db/dbcontext.ts
import { drizzle } from 'drizzle-orm/libsql'
import { createClient } from '@libsql/client'

export let db: any = null
export let client: any = null

let dbUrl = ''

try {
  dbUrl = process.env.TURSO_DB_URL ?? process.env.TURSO_URL ?? 'file:api/data/local.db'
  const authToken = process.env.TURSO_DB_AUTH_TOKEN ?? process.env.TURSO_AUTH_TOKEN
  const libClient = createClient(authToken ? { url: dbUrl, authToken } : { url: dbUrl })
  db = drizzle(libClient)
  client = libClient
} catch {
  // Worker env: @libsql/client cannot use file: URLs
  // db and client remain null; setD1() will override them
}

export function setD1(d1Db: any, d1Client: any) {
  db = d1Db
  client = d1Client
}

export function isLocalDatabase(): boolean {
  return dbUrl.startsWith('file:')
}

export async function optimizeSQLite() {
  if (!client) return
  if (!dbUrl.startsWith('file:')) {
    console.log('\u2139\uFE0F Remote database detected \u2014 skipping SQLite optimizations')
    return
  }

  try {
    await client.execute('PRAGMA foreign_keys = ON')
    await client.execute('PRAGMA journal_mode = WAL')
    await client.execute('PRAGMA synchronous = NORMAL')
    await client.execute('PRAGMA cache_size = -64000')
    await client.execute('PRAGMA temp_store = MEMORY')
    await client.execute('PRAGMA mmap_size = 268435456')
    await client.execute('PRAGMA page_size = 4096')
    console.log('\u2705 SQLite optimizations applied successfully')
  } catch (error) {
    console.error('\u274C Failed to apply SQLite optimizations:', error)
  }
}

// ── Com_Main hierarchy columns ──────────────────────────────
// Order matches ComMain.schema.ts

// ── Com_MainCash stored columns ─────────────────
// Order matches Com_MainCash table: Old(2), Cap(3), Stake(3), Emp(1), Cash(2),
// Sale/Work/Bulk(6), Exp(4), Purch(3), Prod(5) — 29 stored.
// The 4 derived columns (Work_Paid, Sale_Paid, Sale_PurchasePaid, Bulk_SalePaid)
// are computed in SQL as expressions — D1 stores DEFAULT 0 for them and
// never updates them via triggers, so we must compute them, not SUM them.
const COM_MAINCASH_COLUMNS: readonly string[] = [
  // Capital Old (2) → Cap
  'Cap_DebitPaid', 'Cap_CreditCash',
  // Cap (3)
  'Cap_AssetPaid', 'Cap_ExpensePaid', 'Cap_IncomeCash',
  // Stake (3)
  'Stake_InvestCash', 'Stake_InvestPaid', 'Stake_Paid',
  // Emp (1)
  'Emp_Paid',
  // Cash Deposit (2)
  'Cash_DepositCash', 'Cash_DepositPaid',
  // Sale/Work/Bulk (6)
  'Sale_Cash', 'Sale_ExpPaid', 'Work_Cash', 'Work_ExpPaid', 'Bulk_SaleCash', 'Bulk_SaleExpPaid',
  // Expenses (3)
  'Exp_DailyPaid', 'Exp_MonthlyPaid', 'Exp_YearlyPaid',
  // Sale Purchase (2)
  'Sale_PurchasePaid', 'Sale_PurchaseExpPaid',
  // Bulk Purchase (1)
  'Bulk_PurchasePaid',
  // Production (3)
  'Prod_OpenStockPaid', 'Prod_DamagePaid', 'Prod_CorrectionPaid',
  // Product Bulk (2)
  'Bulk_ProdOpenStockPaid', 'Bulk_ProdCorrectionPaid',
]
const COM_MAIN_COLUMNS: readonly string[] = [
  // Capital (23) — Cap_Debit/Credit (was Old_*)
  'Cap_Debit', 'Cap_DebitExpense', 'Cap_DebitPaid',
  'Cap_Credit', 'Cap_CreditIncome', 'Cap_CreditPaid',
  'Cap_Asset', 'Cap_AssetVat', 'Cap_AssetPaid',
  'Cap_Expense', 'Cap_ExpenseVat', 'Cap_ExpensePaid',
  'Stake_Invest', 'Stake_InvestWithdrawal', 'Stake_InvestorProfit', 'Stake_PartnerProfit', 'Stake_OwnerProfit', 'Stake_Paid',
  'Cap_Income', 'Cap_IncomeVat', 'Cap_IncomePaid',
  'Cash_DepositIN', 'Cash_DepositOut',
  // Expenses (13 -> 23 with Emp detail)
  'Exp_Daily', 'Exp_DailyVat', 'Exp_DailyPaid',
  'Emp_Salary', 'Emp_OverTime', 'Emp_Old_Balance', 'Emp_Extra', 'Emp_Producer', 'Emp_Director', 'Emp_Executor', 'Emp_Helper', 'Emp_Commission', 'Emp_Paid',
  'Exp_Monthly', 'Exp_MonthlyVat', 'Exp_MonthlyPaid',
  'Exp_Yearly', 'Exp_YearlyVat', 'Exp_YearlyPaid',
  // Production (6)
  'Prod_OpenStock', 'Prod_OpenStockPaid',
  'Prod_Damage', 'Prod_DamagePaid',
  'Prod_Correction', 'Prod_CorrectionPaid',
  // Sales (20)
  'Sale_Sale', 'Sale_SalePaid',
  'Sale_SaleVat', 'Sale_SaleCost',
  'Sale_SaleExp', 'Sale_SaleExpPaid',
  'Sale_Purchase', 'Sale_PurchasePaid',
  'Sale_PurchaseVat', 'Sale_PurchaseFOC',
  'Sale_PurchaseExp', 'Sale_PurchaseExpPaid',
  'Bulk_Purchase', 'Bulk_PurchasePaid',
  'Bulk_PurchaseVat',
  // Prod Bulk (4)
  'Bulk_ProdOpenStock', 'Bulk_ProdOpenStockPaid',
  'Bulk_ProdCorrection', 'Bulk_ProdCorrectionPaid',
  // Work (7)
  'Work_Work', 'Work_WorkPaid',
  'Work_WorkVat',
  'Work_WorkExp', 'Work_WorkExpPaid', 'Work_WorkCost',
  // Bulk (7)
  'Bulk_Sale', 'Bulk_SalePaid',
  'Bulk_SaleVat',
  'Bulk_SaleExp', 'Bulk_SaleExpPaid', 'Bulk_SaleCost',
]

function buildSumLines(): string {
  return COM_MAIN_COLUMNS
    .map((col) => `    SUM(COALESCE(${col}, 0)) AS ${col}`)
    .join(',\n')
}

function buildCashSumLines(alias: string = ''): string {
  const prefix = alias ? `${alias}.` : ''
  return COM_MAINCASH_COLUMNS
    .map((col) => `    SUM(COALESCE(${prefix}${col}, 0)) AS ${col}`)
    .join(',\n')
}

// ── Derived column expressions (4) — computed in SQL, never read from D1 storage
// Sales/Ware/Exp/Commission + Sales/Purchase/Work = Work_Paid, Sale_Paid, etc.
const CASH_DERIVED_LINES: readonly string[] = [
  '    SUM(COALESCE(mc.Work_Cash, 0)) + SUM(COALESCE(mc.Work_ExpPaid, 0))           AS Work_Paid',
  '    SUM(COALESCE(mc.Sale_Cash, 0)) + SUM(COALESCE(mc.Sale_ExpPaid, 0))           AS Sale_Paid',
  '    SUM(COALESCE(mc.Sale_PurchasePaid, 0)) + SUM(COALESCE(mc.Sale_PurchaseExpPaid, 0)) AS Sale_PurchasePaid',
  '    SUM(COALESCE(mc.Bulk_SaleCash, 0)) + SUM(COALESCE(mc.Bulk_SaleExpPaid, 0))   AS Bulk_SalePaid',
]

export async function ensureViews() {
  if (!client) return
  if (!dbUrl.startsWith('file:') && !dbUrl.startsWith('libsql:')) {
    console.log('\u2139\uFE0F D1 database detected \u2014 skipping runtime view creation (use D1 migrations)')
    return
  }

  // ── Com_Resources: ensure Helper column (legacy local.db) ──
  try {
    const rInfo: any = await client.execute(`PRAGMA table_info(Com_Resources)`)
    const rCols = (rInfo.rows ?? rInfo) as any[]
    const rNames = new Set(rCols.map((c: any) => c.name ?? c[1]))
    if (!rNames.has('Helper')) {
      await client.execute(`ALTER TABLE Com_Resources ADD COLUMN Helper INTEGER NOT NULL DEFAULT 0`)
      console.log('✅ Com_Resources.Helper column added (legacy local.db)')
    }
  } catch (e) {
    console.warn('⚠️ Com_Resources.Helper ensure skipped:', e)
  }

  // ── Chat (WR-Chat): staff-only messaging tables (create on legacy local.db) ──
  try {
    await client.execute(`
      CREATE TABLE IF NOT EXISTS Chat_Conversation (
        IDConversation INTEGER PRIMARY KEY AUTOINCREMENT,
        ChatName TEXT,
        IsGroup INTEGER NOT NULL DEFAULT 0,
        CreatedBy INTEGER NOT NULL,
        CreatedAt INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
        UpdatedAt INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
      )
    `)
    await client.execute(`
      CREATE TABLE IF NOT EXISTS Chat_Participant (
        IDParticipant INTEGER PRIMARY KEY AUTOINCREMENT,
        IDConversation INTEGER NOT NULL,
        IDUser INTEGER NOT NULL,
        LastReadIDMessage INTEGER NOT NULL DEFAULT 0,
        JoinedAt INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
        UNIQUE (IDConversation, IDUser)
      )
    `)
    await client.execute(`
      CREATE TABLE IF NOT EXISTS Chat_Message (
        IDMessage INTEGER PRIMARY KEY AUTOINCREMENT,
        IDConversation INTEGER NOT NULL,
        IDUser INTEGER NOT NULL,
        Message TEXT NOT NULL,
        CreatedAt INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
      )
    `)
    await client.execute(`CREATE INDEX IF NOT EXISTS idx_ChatParticipant_User ON Chat_Participant (IDUser)`)
    await client.execute(`CREATE INDEX IF NOT EXISTS idx_ChatParticipant_Conversation ON Chat_Participant (IDConversation)`)
    await client.execute(`CREATE INDEX IF NOT EXISTS idx_ChatMessage_Conversation ON Chat_Message (IDConversation, IDMessage)`)
    await client.execute(`
      CREATE TABLE IF NOT EXISTS Chat_Call (
        IDCall INTEGER PRIMARY KEY AUTOINCREMENT,
        IDConversation INTEGER NOT NULL,
        IDCaller INTEGER NOT NULL,
        IDCallee INTEGER NOT NULL,
        Status TEXT NOT NULL DEFAULT 'ringing',
        OfferSDP TEXT,
        AnswerSDP TEXT,
        CreatedAt INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
        AnsweredAt INTEGER,
        EndedAt INTEGER
      )
    `)
    await client.execute(`
      CREATE TABLE IF NOT EXISTS Chat_CallIce (
        IDIce INTEGER PRIMARY KEY AUTOINCREMENT,
        IDCall INTEGER NOT NULL,
        IDUser INTEGER NOT NULL,
        Candidate TEXT NOT NULL,
        CreatedAt INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
      )
    `)
    await client.execute(`CREATE INDEX IF NOT EXISTS idx_ChatCall_Callee ON Chat_Call (IDCallee, Status)`)
    await client.execute(`CREATE INDEX IF NOT EXISTS idx_ChatCallIce_Call ON Chat_CallIce (IDCall, IDIce)`)
  } catch (e) {
    console.warn('⚠️ Chat tables ensure skipped:', e)
  }

  // ── Com_CustomerMap: saved personal map landmarks (create on legacy local.db) ──
  try {
    await client.execute(`
      CREATE TABLE IF NOT EXISTS Com_CustomerMap (
        IDMap INTEGER PRIMARY KEY AUTOINCREMENT,
        MapName TEXT NOT NULL,
        Latitude TEXT NOT NULL,
        Longitude TEXT NOT NULL,
        CreatedAt INTEGER DEFAULT (strftime('%s', 'now')),
        UpdatedAt INTEGER DEFAULT (strftime('%s', 'now'))
      )
    `)
  } catch (e) {
    console.warn('⚠️ Com_CustomerMap ensure skipped:', e)
  }

  // ── Com_Customer: ensure group lookup and Google link columns (legacy local.db) ──
  // Google link columns let a customer sync without creating duplicate contacts.
  try {
    await client.execute(`
      CREATE TABLE IF NOT EXISTS Com_CustomerGroup (
        IDGroup INTEGER PRIMARY KEY AUTOINCREMENT,
        GroupName TEXT NOT NULL COLLATE NOCASE UNIQUE
      )
    `)
    await client.execute(`
      INSERT OR IGNORE INTO Com_CustomerGroup (IDGroup, GroupName) VALUES
        (1, 'Client'),
        (2, 'Vendor'),
        (3, 'WasRef'),
        (4, 'UAE-Family'),
        (5, 'IN-Family'),
        (6, 'UAE-Friend'),
        (7, 'IN-Friend'),
        (8, 'Saudi'),
        (9, 'Scrap'),
        (10, 'Parts'),
        (11, 'Cold-Room')
    `)

    const cInfo: any = await client.execute(`PRAGMA table_info(Com_Customer)`)
    const cCols = (cInfo.rows ?? cInfo) as any[]
    const cNames = new Set(cCols.map((c: any) => c.name ?? c[1]))
    if (cNames.size > 0) {
      if (!cNames.has('GoogleResourceName')) {
        await client.execute(`ALTER TABLE Com_Customer ADD COLUMN GoogleResourceName TEXT DEFAULT NULL`)
        console.log('✅ Com_Customer.GoogleResourceName column added (legacy local.db)')
      }
      if (!cNames.has('GoogleETag')) {
        await client.execute(`ALTER TABLE Com_Customer ADD COLUMN GoogleETag TEXT DEFAULT NULL`)
        console.log('✅ Com_Customer.GoogleETag column added (legacy local.db)')
      }
      if (!cNames.has('GoogleSyncedAt')) {
        await client.execute(`ALTER TABLE Com_Customer ADD COLUMN GoogleSyncedAt INTEGER DEFAULT 0`)
        console.log('✅ Com_Customer.GoogleSyncedAt column added (legacy local.db)')
      }
      if (!cNames.has('GoogleDirty')) {
        await client.execute(`ALTER TABLE Com_Customer ADD COLUMN GoogleDirty INTEGER NOT NULL DEFAULT 1`)
        console.log('✅ Com_Customer.GoogleDirty column added (legacy local.db)')
      }
      const previousGroupColumn = ['CustomerGroup', 'Groups', 'Group'].find((name) => cNames.has(name))
      if (!cNames.has('IDGroup')) {
        await client.execute(`ALTER TABLE Com_Customer ADD COLUMN IDGroup INTEGER NOT NULL DEFAULT 1`)
        if (previousGroupColumn) {
          await client.execute(`
            INSERT OR IGNORE INTO Com_CustomerGroup (GroupName)
            SELECT DISTINCT TRIM("${previousGroupColumn}")
            FROM Com_Customer
            WHERE TRIM(COALESCE("${previousGroupColumn}", '')) <> ''
          `)
          await client.execute(`
            UPDATE Com_Customer
            SET IDGroup = (
              SELECT IDGroup
              FROM Com_CustomerGroup
              WHERE GroupName = TRIM(Com_Customer."${previousGroupColumn}")
            )
            WHERE TRIM(COALESCE("${previousGroupColumn}", '')) <> ''
          `)
        }
        console.log('✅ Com_Customer.IDGroup column added and legacy group values migrated (local.db)')
      }
    }
  } catch (e) {
    console.warn('⚠️ Com_Customer Google columns ensure skipped:', e)
  }

  // ── Cap_DebitPayment: ensure PaymentType/Date_Schedule/Amout_Schedule columns (legacy local.db, mirrors Cap_CreditPayment) ──
  try {
    const dpInfo: any = await client.execute(`PRAGMA table_info(Cap_DebitPayment)`)
    const dpCols = (dpInfo.rows ?? dpInfo) as any[]
    const dpNames = new Set(dpCols.map((c: any) => c.name ?? c[1]))
    if (dpNames.size > 0) {
      if (!dpNames.has('PaymentType')) {
        await client.execute(`ALTER TABLE Cap_DebitPayment ADD COLUMN PaymentType TEXT DEFAULT 'Cash'`)
        console.log('✅ Cap_DebitPayment.PaymentType column added (legacy local.db)')
      }
      if (!dpNames.has('Date_Schedule')) {
        await client.execute(`ALTER TABLE Cap_DebitPayment ADD COLUMN Date_Schedule INTEGER DEFAULT 0`)
        console.log('✅ Cap_DebitPayment.Date_Schedule column added (legacy local.db)')
      }
      if (!dpNames.has('Amout_Schedule')) {
        await client.execute(`ALTER TABLE Cap_DebitPayment ADD COLUMN Amout_Schedule REAL DEFAULT 0.0`)
        console.log('✅ Cap_DebitPayment.Amout_Schedule column added (legacy local.db)')
      }
    }
  } catch (e) {
    console.warn('⚠️ Cap_DebitPayment schedule columns ensure skipped:', e)
  }

  // ── Com_Main: ensure IDWeek/IDMonth/IDQuarter/IDYear/IDDateF/IDDateL + Date fields + backfill (legacy local.db) ──
  try {
    const info: any = await client.execute(`PRAGMA table_info(Com_Main)`)
    const cols = (info.rows ?? info) as any[]
    const names = new Set(cols.map((c: any) => c.name ?? c[1]))
    if (!names.has('IDWeek')) {
      await client.execute(`ALTER TABLE Com_Main ADD COLUMN IDWeek INTEGER`)
      console.log('✅ Com_Main.IDWeek column added (legacy local.db)')
    }
    if (!names.has('IDMonth')) {
      await client.execute(`ALTER TABLE Com_Main ADD COLUMN IDMonth INTEGER`)
      console.log('✅ Com_Main.IDMonth column added (legacy local.db)')
    }
    if (!names.has('IDQuarter')) {
      await client.execute(`ALTER TABLE Com_Main ADD COLUMN IDQuarter INTEGER`)
      console.log('✅ Com_Main.IDQuarter column added (legacy local.db)')
    }
    if (!names.has('IDYear')) {
      await client.execute(`ALTER TABLE Com_Main ADD COLUMN IDYear INTEGER`)
      console.log('✅ Com_Main.IDYear column added (legacy local.db)')
    }
    if (!names.has('IDDateF')) {
      await client.execute(`ALTER TABLE Com_Main ADD COLUMN IDDateF INTEGER`)
      console.log('✅ Com_Main.IDDateF column added (legacy local.db)')
    }
    if (!names.has('IDDateL')) {
      await client.execute(`ALTER TABLE Com_Main ADD COLUMN IDDateL INTEGER`)
      console.log('✅ Com_Main.IDDateL column added (legacy local.db)')
    }
    if (!names.has('Cap_Income')) {
      await client.execute(`ALTER TABLE Com_Main ADD COLUMN Cap_Income REAL DEFAULT 0`)
      console.log('✅ Com_Main.Cap_Income column added (legacy local.db)')
    }
    if (!names.has('Cap_IncomeVat')) {
      await client.execute(`ALTER TABLE Com_Main ADD COLUMN Cap_IncomeVat REAL DEFAULT 0`)
      console.log('✅ Com_Main.Cap_IncomeVat column added (legacy local.db)')
    }
    if (!names.has('Cap_IncomePaid')) {
      await client.execute(`ALTER TABLE Com_Main ADD COLUMN Cap_IncomePaid REAL DEFAULT 0`)
      console.log('✅ Com_Main.Cap_IncomePaid column added (legacy local.db)')
    }
    if (names.has('Old_Debit') && !names.has('Cap_Debit')) { await client.execute(`ALTER TABLE Com_Main RENAME COLUMN Old_Debit TO Cap_Debit`); names.delete('Old_Debit'); names.add('Cap_Debit'); console.log('✅ Com_Main.Old_Debit renamed to Cap_Debit (legacy local.db)') }
    if (names.has('Old_DebitPaid') && !names.has('Cap_DebitPaid')) { await client.execute(`ALTER TABLE Com_Main RENAME COLUMN Old_DebitPaid TO Cap_DebitPaid`); names.delete('Old_DebitPaid'); names.add('Cap_DebitPaid'); console.log('✅ Com_Main.Old_DebitPaid renamed to Cap_DebitPaid (legacy local.db)') }
    if (names.has('Old_Credit') && !names.has('Cap_Credit')) { await client.execute(`ALTER TABLE Com_Main RENAME COLUMN Old_Credit TO Cap_Credit`); names.delete('Old_Credit'); names.add('Cap_Credit'); console.log('✅ Com_Main.Old_Credit renamed to Cap_Credit (legacy local.db)') }
    if (names.has('Old_CreditPaid') && !names.has('Cap_CreditPaid')) { await client.execute(`ALTER TABLE Com_Main RENAME COLUMN Old_CreditPaid TO Cap_CreditPaid`); names.delete('Old_CreditPaid'); names.add('Cap_CreditPaid'); console.log('✅ Com_Main.Old_CreditPaid renamed to Cap_CreditPaid (legacy local.db)') }
    if (names.has('Cap_Old_Debit') && !names.has('Cap_Debit')) { await client.execute(`ALTER TABLE Com_Main RENAME COLUMN Cap_Old_Debit TO Cap_Debit`); names.delete('Cap_Old_Debit'); names.add('Cap_Debit'); console.log('✅ Com_Main.Cap_Old_Debit renamed to Cap_Debit (legacy local.db)') }
    if (names.has('Cap_Old_DebitPaid') && !names.has('Cap_DebitPaid')) { await client.execute(`ALTER TABLE Com_Main RENAME COLUMN Cap_Old_DebitPaid TO Cap_DebitPaid`); names.delete('Cap_Old_DebitPaid'); names.add('Cap_DebitPaid'); console.log('✅ Com_Main.Cap_Old_DebitPaid renamed to Cap_DebitPaid (legacy local.db)') }
    if (names.has('Cap_Old_Credit') && !names.has('Cap_Credit')) { await client.execute(`ALTER TABLE Com_Main RENAME COLUMN Cap_Old_Credit TO Cap_Credit`); names.delete('Cap_Old_Credit'); names.add('Cap_Credit'); console.log('✅ Com_Main.Cap_Old_Credit renamed to Cap_Credit (legacy local.db)') }
    if (names.has('Cap_Old_CreditPaid') && !names.has('Cap_CreditPaid')) { await client.execute(`ALTER TABLE Com_Main RENAME COLUMN Cap_Old_CreditPaid TO Cap_CreditPaid`); names.delete('Cap_Old_CreditPaid'); names.add('Cap_CreditPaid'); console.log('✅ Com_Main.Cap_Old_CreditPaid renamed to Cap_CreditPaid (legacy local.db)') }
    if (!names.has('Cap_Debit')) { await client.execute(`ALTER TABLE Com_Main ADD COLUMN Cap_Debit REAL DEFAULT 0`); console.log('✅ Com_Main.Cap_Debit column added (legacy local.db)') }
    if (!names.has('Cap_DebitExpense')) { await client.execute(`ALTER TABLE Com_Main ADD COLUMN Cap_DebitExpense REAL DEFAULT 0`); console.log('✅ Com_Main.Cap_DebitExpense column added (legacy local.db)') }
    if (!names.has('Cap_DebitPaid')) { await client.execute(`ALTER TABLE Com_Main ADD COLUMN Cap_DebitPaid REAL DEFAULT 0`); console.log('✅ Com_Main.Cap_DebitPaid column added (legacy local.db)') }
    if (!names.has('Cap_Credit')) { await client.execute(`ALTER TABLE Com_Main ADD COLUMN Cap_Credit REAL DEFAULT 0`); console.log('✅ Com_Main.Cap_Credit column added (legacy local.db)') }
    if (!names.has('Cap_CreditIncome')) { await client.execute(`ALTER TABLE Com_Main ADD COLUMN Cap_CreditIncome REAL DEFAULT 0`); console.log('✅ Com_Main.Cap_CreditIncome column added (legacy local.db)') }
    if (!names.has('Cap_CreditPaid')) { await client.execute(`ALTER TABLE Com_Main ADD COLUMN Cap_CreditPaid REAL DEFAULT 0`); console.log('✅ Com_Main.Cap_CreditPaid column added (legacy local.db)') }
    // Backfill all derived cols where NULL (covers hierarchy keys + IDDateF/L + 6 date fields; Quarter removed; IDWeek Sat-start)
    await client.execute(`
      UPDATE Com_Main SET
        IDWeek  = CAST(SUBSTR(CAST(IDDate AS TEXT),1,6) AS INTEGER) * 10 + CAST(((CAST(SUBSTR(CAST(IDDate AS TEXT),7,2) AS INTEGER) + ((CAST(strftime('%w', SUBSTR(CAST(IDDate AS TEXT),1,4) || '-' || SUBSTR(CAST(IDDate AS TEXT),5,2) || '-01') AS INTEGER) + 1) % 7) + 6) / 7) AS INTEGER),
        IDMonth = CAST(SUBSTR(CAST(IDDate AS TEXT),1,6) AS INTEGER),
        IDQuarter = CAST(SUBSTR(CAST(IDDate AS TEXT),1,4) AS INTEGER) * 10 + CASE WHEN CAST(SUBSTR(CAST(IDDate AS TEXT),5,2) AS INTEGER) BETWEEN 1 AND 3 THEN 1 WHEN CAST(SUBSTR(CAST(IDDate AS TEXT),5,2) AS INTEGER) BETWEEN 4 AND 6 THEN 2 WHEN CAST(SUBSTR(CAST(IDDate AS TEXT),5,2) AS INTEGER) BETWEEN 7 AND 9 THEN 3 ELSE 4 END,
        IDYear  = CAST(SUBSTR(CAST(IDDate AS TEXT),1,4) AS INTEGER),
        IDDateF = CAST(SUBSTR(CAST(IDDate AS TEXT),1,6) || '01' AS INTEGER),
        IDDateL = CAST(strftime('%Y%m%d', date(SUBSTR(CAST(IDDate AS TEXT),1,4) || '-' || SUBSTR(CAST(IDDate AS TEXT),5,2) || '-01', '+1 month', '-1 day')) AS INTEGER),
        Date    = SUBSTR(CAST(IDDate AS TEXT),7,2)||'/'||SUBSTR(CAST(IDDate AS TEXT),5,2)||'/'||SUBSTR(CAST(IDDate AS TEXT),1,4),
        SDate   = SUBSTR(CAST(IDDate AS TEXT),7,2)||'/'||SUBSTR(CAST(IDDate AS TEXT),5,2)||'/'||SUBSTR(CAST(IDDate AS TEXT),3,2),
        Month   = SUBSTR(CAST(IDDate AS TEXT),5,2)||'/'||SUBSTR(CAST(IDDate AS TEXT),1,4),
        MDay    = SUBSTR(CAST(IDDate AS TEXT),7,2)||'/'||SUBSTR(CAST(IDDate AS TEXT),5,2),
        Week    = ((CAST(strftime('%w', SUBSTR(CAST(IDDate AS TEXT),1,4)||'-'||SUBSTR(CAST(IDDate AS TEXT),5,2)||'-'||SUBSTR(CAST(IDDate AS TEXT),7,2)) AS INTEGER)+1)%7)+1,
        WDay    = CASE CAST(strftime('%w', SUBSTR(CAST(IDDate AS TEXT),1,4)||'-'||SUBSTR(CAST(IDDate AS TEXT),5,2)||'-'||SUBSTR(CAST(IDDate AS TEXT),7,2)) AS INTEGER) WHEN 6 THEN 'Sat' WHEN 0 THEN 'Sun' WHEN 1 THEN 'Mon' WHEN 2 THEN 'Tue' WHEN 3 THEN 'Wed' WHEN 4 THEN 'Thu' ELSE 'Fri' END
      WHERE IDMonth IS NULL OR Date IS NULL OR Week IS NULL OR IDDateF IS NULL
    `)
    console.log('✅ Com_Main derived columns backfilled')
    // Ensure indexes/triggers for legacy DBs — drop old triggers then recreate with IDDateF/L
    // Dedupe any pre-existing duplicate IDDate rows (keep lowest IDMain) before enforcing the unique index
    await client.execute(`DELETE FROM Com_Main WHERE IDMain IN (SELECT c1.IDMain FROM Com_Main c1 JOIN Com_Main c2 ON c2.IDDate = c1.IDDate AND c2.IDMain < c1.IDMain)`)
    await client.execute(`CREATE UNIQUE INDEX IF NOT EXISTS idx_Com_Main_IDDate_uq ON Com_Main (IDDate)`)
    await client.execute(`CREATE INDEX IF NOT EXISTS idx_Com_Main_IDDate ON Com_Main (IDDate)`)
    await client.execute(`CREATE INDEX IF NOT EXISTS idx_Com_Main_IDWeek ON Com_Main (IDWeek)`)
    await client.execute(`CREATE INDEX IF NOT EXISTS idx_Com_Main_IDMonth ON Com_Main (IDMonth)`)
    await client.execute(`CREATE INDEX IF NOT EXISTS idx_Com_Main_IDQuarter ON Com_Main (IDQuarter)`)
    await client.execute(`CREATE INDEX IF NOT EXISTS idx_Com_Main_IDYear ON Com_Main (IDYear)`)
    await client.execute(`CREATE INDEX IF NOT EXISTS idx_Com_Main_IDDateF ON Com_Main (IDDateF)`)
    await client.execute(`CREATE INDEX IF NOT EXISTS idx_Com_Main_IDDateL ON Com_Main (IDDateL)`)
    await client.execute(`DROP TRIGGER IF EXISTS Com_Main_after_insert`)
    await client.execute(`DROP TRIGGER IF EXISTS Com_Main_after_update`)
    await client.execute(`CREATE TRIGGER Com_Main_after_insert AFTER INSERT ON Com_Main BEGIN UPDATE Com_Main SET IDWeek = CAST(SUBSTR(CAST(NEW.IDDate AS TEXT),1,6) AS INTEGER) * 10 + CAST(((CAST(SUBSTR(CAST(NEW.IDDate AS TEXT),7,2) AS INTEGER) + ((CAST(strftime('%w', SUBSTR(CAST(NEW.IDDate AS TEXT),1,4) || '-' || SUBSTR(CAST(NEW.IDDate AS TEXT),5,2) || '-01') AS INTEGER) + 1) % 7) + 6) / 7) AS INTEGER), IDMonth = CAST(SUBSTR(CAST(NEW.IDDate AS TEXT),1,6) AS INTEGER), IDQuarter = CAST(SUBSTR(CAST(NEW.IDDate AS TEXT),1,4) AS INTEGER) * 10 + CASE WHEN CAST(SUBSTR(CAST(NEW.IDDate AS TEXT),5,2) AS INTEGER) BETWEEN 1 AND 3 THEN 1 WHEN CAST(SUBSTR(CAST(NEW.IDDate AS TEXT),5,2) AS INTEGER) BETWEEN 4 AND 6 THEN 2 WHEN CAST(SUBSTR(CAST(NEW.IDDate AS TEXT),5,2) AS INTEGER) BETWEEN 7 AND 9 THEN 3 ELSE 4 END, IDYear = CAST(SUBSTR(CAST(NEW.IDDate AS TEXT),1,4) AS INTEGER), IDDateF = CAST(SUBSTR(CAST(NEW.IDDate AS TEXT),1,6) || '01' AS INTEGER), IDDateL = CAST(strftime('%Y%m%d', date(SUBSTR(CAST(NEW.IDDate AS TEXT),1,4) || '-' || SUBSTR(CAST(NEW.IDDate AS TEXT),5,2) || '-01', '+1 month', '-1 day')) AS INTEGER), Date = SUBSTR(CAST(NEW.IDDate AS TEXT),7,2)||'/'||SUBSTR(CAST(NEW.IDDate AS TEXT),5,2)||'/'||SUBSTR(CAST(NEW.IDDate AS TEXT),1,4), SDate = SUBSTR(CAST(NEW.IDDate AS TEXT),7,2)||'/'||SUBSTR(CAST(NEW.IDDate AS TEXT),5,2)||'/'||SUBSTR(CAST(NEW.IDDate AS TEXT),3,2), Month = SUBSTR(CAST(NEW.IDDate AS TEXT),5,2)||'/'||SUBSTR(CAST(NEW.IDDate AS TEXT),1,4), MDay = SUBSTR(CAST(NEW.IDDate AS TEXT),7,2)||'/'||SUBSTR(CAST(NEW.IDDate AS TEXT),5,2), Week = ((CAST(strftime('%w', SUBSTR(CAST(NEW.IDDate AS TEXT),1,4)||'-'||SUBSTR(CAST(NEW.IDDate AS TEXT),5,2)||'-'||SUBSTR(CAST(NEW.IDDate AS TEXT),7,2)) AS INTEGER)+1)%7)+1, WDay = CASE CAST(strftime('%w', SUBSTR(CAST(NEW.IDDate AS TEXT),1,4)||'-'||SUBSTR(CAST(NEW.IDDate AS TEXT),5,2)||'-'||SUBSTR(CAST(NEW.IDDate AS TEXT),7,2)) AS INTEGER) WHEN 6 THEN 'Sat' WHEN 0 THEN 'Sun' WHEN 1 THEN 'Mon' WHEN 2 THEN 'Tue' WHEN 3 THEN 'Wed' WHEN 4 THEN 'Thu' ELSE 'Fri' END WHERE IDMain = NEW.IDMain; END`)
    await client.execute(`CREATE TRIGGER Com_Main_after_update AFTER UPDATE OF IDDate ON Com_Main BEGIN UPDATE Com_Main SET IDWeek = CAST(SUBSTR(CAST(NEW.IDDate AS TEXT),1,6) AS INTEGER) * 10 + CAST(((CAST(SUBSTR(CAST(NEW.IDDate AS TEXT),7,2) AS INTEGER) + ((CAST(strftime('%w', SUBSTR(CAST(NEW.IDDate AS TEXT),1,4) || '-' || SUBSTR(CAST(NEW.IDDate AS TEXT),5,2) || '-01') AS INTEGER) + 1) % 7) + 6) / 7) AS INTEGER), IDMonth = CAST(SUBSTR(CAST(NEW.IDDate AS TEXT),1,6) AS INTEGER), IDQuarter = CAST(SUBSTR(CAST(NEW.IDDate AS TEXT),1,4) AS INTEGER) * 10 + CASE WHEN CAST(SUBSTR(CAST(NEW.IDDate AS TEXT),5,2) AS INTEGER) BETWEEN 1 AND 3 THEN 1 WHEN CAST(SUBSTR(CAST(NEW.IDDate AS TEXT),5,2) AS INTEGER) BETWEEN 4 AND 6 THEN 2 WHEN CAST(SUBSTR(CAST(NEW.IDDate AS TEXT),5,2) AS INTEGER) BETWEEN 7 AND 9 THEN 3 ELSE 4 END, IDYear = CAST(SUBSTR(CAST(NEW.IDDate AS TEXT),1,4) AS INTEGER), IDDateF = CAST(SUBSTR(CAST(NEW.IDDate AS TEXT),1,6) || '01' AS INTEGER), IDDateL = CAST(strftime('%Y%m%d', date(SUBSTR(CAST(NEW.IDDate AS TEXT),1,4) || '-' || SUBSTR(CAST(NEW.IDDate AS TEXT),5,2) || '-01', '+1 month', '-1 day')) AS INTEGER), Date = SUBSTR(CAST(NEW.IDDate AS TEXT),7,2)||'/'||SUBSTR(CAST(NEW.IDDate AS TEXT),5,2)||'/'||SUBSTR(CAST(NEW.IDDate AS TEXT),1,4), SDate = SUBSTR(CAST(NEW.IDDate AS TEXT),7,2)||'/'||SUBSTR(CAST(NEW.IDDate AS TEXT),5,2)||'/'||SUBSTR(CAST(NEW.IDDate AS TEXT),3,2), Month = SUBSTR(CAST(NEW.IDDate AS TEXT),5,2)||'/'||SUBSTR(CAST(NEW.IDDate AS TEXT),1,4), MDay = SUBSTR(CAST(NEW.IDDate AS TEXT),7,2)||'/'||SUBSTR(CAST(NEW.IDDate AS TEXT),5,2), Week = ((CAST(strftime('%w', SUBSTR(CAST(NEW.IDDate AS TEXT),1,4)||'-'||SUBSTR(CAST(NEW.IDDate AS TEXT),5,2)||'-'||SUBSTR(CAST(NEW.IDDate AS TEXT),7,2)) AS INTEGER)+1)%7)+1, WDay = CASE CAST(strftime('%w', SUBSTR(CAST(NEW.IDDate AS TEXT),1,4)||'-'||SUBSTR(CAST(NEW.IDDate AS TEXT),5,2)||'-'||SUBSTR(CAST(NEW.IDDate AS TEXT),7,2)) AS INTEGER) WHEN 6 THEN 'Sat' WHEN 0 THEN 'Sun' WHEN 1 THEN 'Mon' WHEN 2 THEN 'Tue' WHEN 3 THEN 'Wed' WHEN 4 THEN 'Thu' ELSE 'Fri' END WHERE IDMain = NEW.IDMain; END`)
  } catch (e) {
    console.warn('⚠️ Com_Main derived ensure skipped:', e)
  }

  // ── Com_MainCash: ensure IDWeek/IDMonth/IDDateF/IDDateL/IDQuarter/IDYear + backfill (legacy local.db) ──
  try {
    const infoCash: any = await client.execute(`PRAGMA table_info(Com_MainCash)`)
    const colsCash = (infoCash.rows ?? infoCash) as any[]
    const namesCash = new Set(colsCash.map((c: any) => c.name ?? c[1]))
    if (namesCash.has('Exp_EmpPaid') && !namesCash.has('Emp_Paid')) {
      await client.execute(`ALTER TABLE Com_MainCash RENAME COLUMN Exp_EmpPaid TO Emp_Paid`)
      namesCash.delete('Exp_EmpPaid'); namesCash.add('Emp_Paid')
      console.log('✅ Com_MainCash.Exp_EmpPaid renamed to Emp_Paid (legacy local.db)')
    }
    if (!namesCash.has('IDWeek')) { await client.execute(`ALTER TABLE Com_MainCash ADD COLUMN IDWeek INTEGER`); console.log('✅ Com_MainCash.IDWeek column added (legacy local.db)') }
    if (!namesCash.has('IDMonth')) { await client.execute(`ALTER TABLE Com_MainCash ADD COLUMN IDMonth INTEGER`); console.log('✅ Com_MainCash.IDMonth column added (legacy local.db)') }
    if (!namesCash.has('IDDateF')) { await client.execute(`ALTER TABLE Com_MainCash ADD COLUMN IDDateF INTEGER`); console.log('✅ Com_MainCash.IDDateF column added (legacy local.db)') }
    if (!namesCash.has('IDDateL')) { await client.execute(`ALTER TABLE Com_MainCash ADD COLUMN IDDateL INTEGER`); console.log('✅ Com_MainCash.IDDateL column added (legacy local.db)') }
    if (!namesCash.has('IDQuarter')) { await client.execute(`ALTER TABLE Com_MainCash ADD COLUMN IDQuarter INTEGER`); console.log('✅ Com_MainCash.IDQuarter column added (legacy local.db)') }
    if (!namesCash.has('IDYear')) { await client.execute(`ALTER TABLE Com_MainCash ADD COLUMN IDYear INTEGER`); console.log('✅ Com_MainCash.IDYear column added (legacy local.db)') }
    if (namesCash.has('Old_DebitPaid') && !namesCash.has('Cap_DebitPaid')) { await client.execute(`ALTER TABLE Com_MainCash RENAME COLUMN Old_DebitPaid TO Cap_DebitPaid`); namesCash.delete('Old_DebitPaid'); namesCash.add('Cap_DebitPaid'); console.log('✅ Com_MainCash.Old_DebitPaid renamed to Cap_DebitPaid (legacy local.db)') }
    if (namesCash.has('Old_CreditPaid') && !namesCash.has('Cap_CreditCash')) { await client.execute(`ALTER TABLE Com_MainCash RENAME COLUMN Old_CreditPaid TO Cap_CreditCash`); namesCash.delete('Old_CreditPaid'); namesCash.add('Cap_CreditCash'); console.log('✅ Com_MainCash.Old_CreditPaid renamed to Cap_CreditCash (legacy local.db)') }
    if (namesCash.has('Cap_Old_DebitPaid') && !namesCash.has('Cap_DebitPaid')) { await client.execute(`ALTER TABLE Com_MainCash RENAME COLUMN Cap_Old_DebitPaid TO Cap_DebitPaid`); namesCash.delete('Cap_Old_DebitPaid'); namesCash.add('Cap_DebitPaid'); console.log('✅ Com_MainCash.Cap_Old_DebitPaid renamed to Cap_DebitPaid (legacy local.db)') }
    if (namesCash.has('Cap_Old_CreditPaid') && !namesCash.has('Cap_CreditCash')) { await client.execute(`ALTER TABLE Com_MainCash RENAME COLUMN Cap_Old_CreditPaid TO Cap_CreditCash`); namesCash.delete('Cap_Old_CreditPaid'); namesCash.add('Cap_CreditCash'); console.log('✅ Com_MainCash.Cap_Old_CreditPaid renamed to Cap_CreditCash (legacy local.db)') }
    if (namesCash.has('Cap_CreditPaid') && !namesCash.has('Cap_CreditCash')) { await client.execute(`ALTER TABLE Com_MainCash RENAME COLUMN Cap_CreditPaid TO Cap_CreditCash`); namesCash.delete('Cap_CreditPaid'); namesCash.add('Cap_CreditCash'); console.log('✅ Com_MainCash.Cap_CreditPaid renamed to Cap_CreditCash (legacy local.db)') }
    if (!namesCash.has('Cap_DebitPaid')) { await client.execute(`ALTER TABLE Com_MainCash ADD COLUMN Cap_DebitPaid REAL DEFAULT 0`); console.log('✅ Com_MainCash.Cap_DebitPaid column added (legacy local.db)') }
    if (!namesCash.has('Cap_CreditCash')) { await client.execute(`ALTER TABLE Com_MainCash ADD COLUMN Cap_CreditCash REAL DEFAULT 0`); console.log('✅ Com_MainCash.Cap_CreditCash column added (legacy local.db)') }
    if (!namesCash.has('Cap_IncomeCash')) { await client.execute(`ALTER TABLE Com_MainCash ADD COLUMN Cap_IncomeCash REAL DEFAULT 0`); console.log('✅ Com_MainCash.Cap_IncomeCash column added (legacy local.db)') }
    if (!namesCash.has('Stake_InvestCash')) { await client.execute(`ALTER TABLE Com_MainCash ADD COLUMN Stake_InvestCash REAL DEFAULT 0`); console.log('✅ Com_MainCash.Stake_InvestCash column added (legacy local.db)') }
    if (namesCash.has('Stake_InvestWithdrawal') && !namesCash.has('Stake_InvestPaid')) {
      await client.execute(`ALTER TABLE Com_MainCash RENAME COLUMN Stake_InvestWithdrawal TO Stake_InvestPaid`)
      namesCash.delete('Stake_InvestWithdrawal'); namesCash.add('Stake_InvestPaid')
      console.log('✅ Com_MainCash.Stake_InvestWithdrawal renamed to Stake_InvestPaid (legacy local.db)')
    }
    if (!namesCash.has('Stake_InvestPaid')) { await client.execute(`ALTER TABLE Com_MainCash ADD COLUMN Stake_InvestPaid REAL DEFAULT 0`); console.log('✅ Com_MainCash.Stake_InvestPaid column added (legacy local.db)') }
    if (!namesCash.has('Cash_DepositCash')) { await client.execute(`ALTER TABLE Com_MainCash ADD COLUMN Cash_DepositCash REAL DEFAULT 0`); console.log('✅ Com_MainCash.Cash_DepositCash column added (legacy local.db)') }
    if (!namesCash.has('Cash_DepositPaid')) { await client.execute(`ALTER TABLE Com_MainCash ADD COLUMN Cash_DepositPaid REAL DEFAULT 0`); console.log('✅ Com_MainCash.Cash_DepositPaid column added (legacy local.db)') }
    await client.execute(`
      UPDATE Com_MainCash SET
        IDWeek  = CAST(SUBSTR(CAST(IDPaid AS TEXT),1,6) AS INTEGER) * 10 + CAST(((CAST(SUBSTR(CAST(IDPaid AS TEXT),7,2) AS INTEGER) + ((CAST(strftime('%w', SUBSTR(CAST(IDPaid AS TEXT),1,4) || '-' || SUBSTR(CAST(IDPaid AS TEXT),5,2) || '-01') AS INTEGER) + 1) % 7) + 6) / 7) AS INTEGER),
        IDMonth = CAST(SUBSTR(CAST(IDPaid AS TEXT),1,6) AS INTEGER),
        IDDateF = CAST(SUBSTR(CAST(IDPaid AS TEXT),1,6) || '01' AS INTEGER),
        IDDateL = CAST(strftime('%Y%m%d', date(SUBSTR(CAST(IDPaid AS TEXT),1,4) || '-' || SUBSTR(CAST(IDPaid AS TEXT),5,2) || '-01', '+1 month', '-1 day')) AS INTEGER),
        IDQuarter = CAST(SUBSTR(CAST(IDPaid AS TEXT),1,4) AS INTEGER) * 10 + CASE WHEN CAST(SUBSTR(CAST(IDPaid AS TEXT),5,2) AS INTEGER) BETWEEN 1 AND 3 THEN 1 WHEN CAST(SUBSTR(CAST(IDPaid AS TEXT),5,2) AS INTEGER) BETWEEN 4 AND 6 THEN 2 WHEN CAST(SUBSTR(CAST(IDPaid AS TEXT),5,2) AS INTEGER) BETWEEN 7 AND 9 THEN 3 ELSE 4 END,
        IDYear  = CAST(SUBSTR(CAST(IDPaid AS TEXT),1,4) AS INTEGER)
      WHERE IDMonth IS NULL OR IDDateF IS NULL OR IDYear IS NULL
    `)
    console.log('✅ Com_MainCash derived columns backfilled')
    await client.execute(`CREATE INDEX IF NOT EXISTS idx_Com_MainCash_IDPaid ON Com_MainCash (IDPaid)`)
    await client.execute(`CREATE INDEX IF NOT EXISTS idx_Com_MainCash_IDWeek ON Com_MainCash (IDWeek)`)
    await client.execute(`CREATE INDEX IF NOT EXISTS idx_Com_MainCash_IDMonth ON Com_MainCash (IDMonth)`)
    await client.execute(`CREATE INDEX IF NOT EXISTS idx_Com_MainCash_IDDateF ON Com_MainCash (IDDateF)`)
    await client.execute(`CREATE INDEX IF NOT EXISTS idx_Com_MainCash_IDDateL ON Com_MainCash (IDDateL)`)
    await client.execute(`CREATE INDEX IF NOT EXISTS idx_Com_MainCash_IDQuarter ON Com_MainCash (IDQuarter)`)
    await client.execute(`CREATE INDEX IF NOT EXISTS idx_Com_MainCash_IDYear ON Com_MainCash (IDYear)`)
    await client.execute(`DROP TRIGGER IF EXISTS Com_MainCash_after_insert`)
    await client.execute(`DROP TRIGGER IF EXISTS Com_MainCash_after_update`)
    await client.execute(`CREATE TRIGGER Com_MainCash_after_insert AFTER INSERT ON Com_MainCash BEGIN UPDATE Com_MainCash SET IDWeek = CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT),1,6) AS INTEGER) * 10 + CAST(((CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT),7,2) AS INTEGER) + ((CAST(strftime('%w', SUBSTR(CAST(NEW.IDPaid AS TEXT),1,4) || '-' || SUBSTR(CAST(NEW.IDPaid AS TEXT),5,2) || '-01') AS INTEGER) + 1) % 7) + 6) / 7) AS INTEGER), IDMonth = CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT),1,6) AS INTEGER), IDDateF = CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT),1,6) || '01' AS INTEGER), IDDateL = CAST(strftime('%Y%m%d', date(SUBSTR(CAST(NEW.IDPaid AS TEXT),1,4) || '-' || SUBSTR(CAST(NEW.IDPaid AS TEXT),5,2) || '-01', '+1 month', '-1 day')) AS INTEGER), IDQuarter = CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT),1,4) AS INTEGER) * 10 + CASE WHEN CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT),5,2) AS INTEGER) BETWEEN 1 AND 3 THEN 1 WHEN CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT),5,2) AS INTEGER) BETWEEN 4 AND 6 THEN 2 WHEN CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT),5,2) AS INTEGER) BETWEEN 7 AND 9 THEN 3 ELSE 4 END, IDYear = CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT),1,4) AS INTEGER) WHERE IDMainCash = NEW.IDMainCash; END`)
    await client.execute(`CREATE TRIGGER Com_MainCash_after_update AFTER UPDATE OF IDPaid ON Com_MainCash BEGIN UPDATE Com_MainCash SET IDWeek = CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT),1,6) AS INTEGER) * 10 + CAST(((CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT),7,2) AS INTEGER) + ((CAST(strftime('%w', SUBSTR(CAST(NEW.IDPaid AS TEXT),1,4) || '-' || SUBSTR(CAST(NEW.IDPaid AS TEXT),5,2) || '-01') AS INTEGER) + 1) % 7) + 6) / 7) AS INTEGER), IDMonth = CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT),1,6) AS INTEGER), IDDateF = CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT),1,6) || '01' AS INTEGER), IDDateL = CAST(strftime('%Y%m%d', date(SUBSTR(CAST(NEW.IDPaid AS TEXT),1,4) || '-' || SUBSTR(CAST(NEW.IDPaid AS TEXT),5,2) || '-01', '+1 month', '-1 day')) AS INTEGER), IDQuarter = CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT),1,4) AS INTEGER) * 10 + CASE WHEN CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT),5,2) AS INTEGER) BETWEEN 1 AND 3 THEN 1 WHEN CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT),5,2) AS INTEGER) BETWEEN 4 AND 6 THEN 2 WHEN CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT),5,2) AS INTEGER) BETWEEN 7 AND 9 THEN 3 ELSE 4 END, IDYear = CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT),1,4) AS INTEGER) WHERE IDMainCash = NEW.IDMainCash; END`)
  } catch (e) {
    console.warn('⚠️ Com_MainCash derived ensure skipped:', e)
  }

  // ── Exp_Monthly: ensure IDD/IDCashier/IDPaid (legacy local.db for IDD/IDC/IDP required) ──
  try {
    const expInfo: any = await client.execute(`PRAGMA table_info(Exp_Monthly)`)
    const expCols = (expInfo.rows ?? expInfo) as any[]
    const expNames = new Set(expCols.map((c: any) => c.name ?? c[1]))
    if (!expNames.has('IDD')) {
      await client.execute(`ALTER TABLE Exp_Monthly ADD COLUMN IDD INTEGER NOT NULL DEFAULT 0`)
      console.log('✅ Exp_Monthly.IDD column added (legacy local.db)')
    }
    if (!expNames.has('IDCashier')) {
      await client.execute(`ALTER TABLE Exp_Monthly ADD COLUMN IDCashier INTEGER NOT NULL DEFAULT 0`)
      console.log('✅ Exp_Monthly.IDCashier column added (legacy local.db)')
    }
    if (!expNames.has('IDPaid')) {
      await client.execute(`ALTER TABLE Exp_Monthly ADD COLUMN IDPaid INTEGER NOT NULL DEFAULT 0`)
      console.log('✅ Exp_Monthly.IDPaid column added (legacy local.db)')
    }
  } catch (e) {
    console.warn('⚠️ Exp_Monthly ensure skipped:', e)
  }

  // ── Work_Customer: Work=1 customers for Work Order customer dropdown ──
  try {
    // Drop first to ensure latest schema (CREATE VIEW IF NOT EXISTS won't update stale views)
    await client.execute(`DROP VIEW IF EXISTS Work_Customer`)
    await client.execute(`
      CREATE VIEW Work_Customer AS
      SELECT
        IDCustomer,
        COALESCE(
          NULLIF(TRIM(CustomerName), ''),
          TRIM(COALESCE(FirstName, '') || ' ' || COALESCE(LastName, ''))
        ) AS CustomerName,
        Phone1,
        Phone2,
        City,
        Address,
        LocLatitude,
        LocLongitude,
        IDDirector
      FROM Com_Customer
      WHERE Work = 1
      ORDER BY FirstName, LastName
    `)
    console.log('\u2705 Work_Customer view created')
  } catch (error) {
    console.error('\u274C Failed to create Work_Customer view:', error)
  }

  // ── Prod_Margin: Product listing with margin rates for work order lookup ──
  try {
    await client.execute(`DROP VIEW IF EXISTS Prod_Margin`)
    await client.execute(`
      CREATE VIEW Prod_Margin AS
      SELECT
        Prod_Product.IDProduct AS IDProduct,
        Prod_Product.IDP AS IDP,
        Prod_Product.Barcode AS Barcode,
        RTRIM(Prod_Item.Cat_PartA || ' ' || IFNULL(Prod_Item.Cat_PartB || ' ', '') || IFNULL(Prod_Product.Company || ' ', '') || IFNULL(Prod_Product.Model, '')) AS Description,
        CAST(Prod_Product.M_Rate AS NUMERIC) AS M_Rate,
        CAST(Prod_Product.P_Rate AS NUMERIC) AS P_Rate,
        CAST(Prod_Product.S_Rate AS NUMERIC) AS S_Rate
      FROM Prod_Item
      INNER JOIN Prod_Product
        ON Prod_Item.IDItem = Prod_Product.IDItem
    `)
    console.log('\u2705 Prod_Margin view created')
  } catch (error) {
    console.error('\u274C Failed to create Prod_Margin view:', error)
  }

  try {
    await client.execute(`DROP VIEW IF EXISTS Work_IDMainFinal`)
    await client.execute(`
      CREATE VIEW Work_IDMainFinal AS
      SELECT
        IDDate,
        CAST(SUBSTR(IDDate, 1, 4) AS INTEGER) AS Year,
        CAST(SUBSTR(IDDate, 5, 2) AS INTEGER) AS Month,
        IDDate AS WDay,
        SUBSTR(IDDate, 7, 2) || '/' || SUBSTR(IDDate, 5, 2) || '/' || SUBSTR(IDDate, 3, 2) AS SDate,
        Work_Work, Work_WorkVat, Work_WorkPaid,
        Work_WorkExp, Work_WorkExpPaid, Work_WorkCost
      FROM Com_Main
      WHERE IDDate <= strftime('%Y%m%d', 'now')
      ORDER BY IDDate DESC
    `)
    console.log('\u2705 Work_IDMainFinal view created')
  } catch (error) {
    console.error('\u274C Failed to create Work_IDMainFinal view:', error)
  }

  // ── Com_Main_Year: Year-level aggregation ────────────────────────
  try {
    const sumLines = buildSumLines()
    await client.execute(`DROP VIEW IF EXISTS Com_Main_Year`)
    await client.execute(`
      CREATE VIEW Com_Main_Year AS
      SELECT
        CAST(SUBSTR(CAST(IDDate AS TEXT), 1, 4) AS INTEGER) AS Year,
${sumLines}
      FROM Com_Main
      WHERE IDDate > 0
      GROUP BY CAST(SUBSTR(CAST(IDDate AS TEXT), 1, 4) AS INTEGER)
      ORDER BY Year DESC
    `)
    console.log('\u2705 Com_Main_Year view ready')
  } catch (error) {
    console.error('\u274C Failed to create Com_Main_Year view:', error)
  }

  // ── Com_Main_Month: Year+Month-level aggregation ──────────────────
  try {
    const sumLines = buildSumLines()
    await client.execute(`DROP VIEW IF EXISTS Com_Main_Month`)
    await client.execute(`
      CREATE VIEW Com_Main_Month AS
      SELECT
        CAST(SUBSTR(CAST(IDDate AS TEXT), 1, 4) AS INTEGER) AS Year,
        CAST(SUBSTR(CAST(IDDate AS TEXT), 5, 2) AS INTEGER) AS Month,
${sumLines}
      FROM Com_Main
      WHERE IDDate > 0
      GROUP BY CAST(SUBSTR(CAST(IDDate AS TEXT), 1, 4) AS INTEGER),
               CAST(SUBSTR(CAST(IDDate AS TEXT), 5, 2) AS INTEGER)
      ORDER BY Year DESC, Month ASC
    `)
    console.log('\u2705 Com_Main_Month view ready')
  } catch (error) {
    console.error('\u274C Failed to create Com_Main_Month view:', error)
  }

  // ── Com_MainCash_Year: Year-level aggregation (LEFT JOIN Com_Main -> Com_MainCash) ─
  try {
    const cashLines = buildCashSumLines('mc')
    await client.execute(`DROP VIEW IF EXISTS Com_MainCash_Year`)
    await client.execute(`
      CREATE VIEW Com_MainCash_Year AS
      SELECT
        CAST(SUBSTR(CAST(cm.IDDate AS TEXT), 1, 4) AS INTEGER) AS Year,
${cashLines},
${CASH_DERIVED_LINES.join(',\n')}
      FROM Com_Main cm
      LEFT JOIN Com_MainCash mc ON mc.IDPaid = cm.IDDate
      WHERE cm.IDDate > 0
      GROUP BY CAST(SUBSTR(CAST(cm.IDDate AS TEXT), 1, 4) AS INTEGER)
      ORDER BY Year DESC
    `)
    console.log('\u2705 Com_MainCash_Year view ready')
  } catch (error) {
    console.error('\u274C Failed to create Com_MainCash_Year view:', error)
  }

  // ── Com_MainCash_Month: Year+Month-level aggregation (LEFT JOIN) ───
  try {
    const cashLines = buildCashSumLines('mc')
    await client.execute(`DROP VIEW IF EXISTS Com_MainCash_Month`)
    await client.execute(`
      CREATE VIEW Com_MainCash_Month AS
      SELECT
        CAST(SUBSTR(CAST(cm.IDDate AS TEXT), 1, 4) AS INTEGER) AS Year,
        CAST(SUBSTR(CAST(cm.IDDate AS TEXT), 5, 2) AS INTEGER) AS Month,
${cashLines},
${CASH_DERIVED_LINES.join(',\n')}
      FROM Com_Main cm
      LEFT JOIN Com_MainCash mc ON mc.IDPaid = cm.IDDate
      WHERE cm.IDDate > 0
      GROUP BY CAST(SUBSTR(CAST(cm.IDDate AS TEXT), 1, 4) AS INTEGER),
               CAST(SUBSTR(CAST(cm.IDDate AS TEXT), 5, 2) AS INTEGER)
      ORDER BY Year DESC, Month ASC
    `)
    console.log('\u2705 Com_MainCash_Month view ready')
  } catch (error) {
    console.error('\u274C Failed to create Com_MainCash_Month view:', error)
  }

  // ── Sw_Dashboard: Flattened Switchboard menu tree for the dashboard ──
  try {
    await client.execute(`DROP VIEW IF EXISTS Sw_Dashboard`)
    await client.execute(`
      CREATE VIEW Sw_Dashboard AS
      SELECT
        g.GroupName || ' (' || g.IDGroup || ') - ' || it.ItemLabel || ' (' || it.IDItem || ') - ' || sub.Sublabel || ' (' || sub.IDSub || ')' AS "Group - Item - SubItem",
        g.GroupOrder || ' - ' || it.ItemOrder || ' - ' || sub.SubOrder AS "Order",
        g.GroupHref AS "Group-Href",
        it.ItemHref AS "Item-Href",
        sub.SubHref AS "Sub-Href",
        it.ItemIcon AS "Item-Icon",
        sub.SubIcon AS "Sub-Icon",
        CASE
          WHEN sub.IDSub IS NOT NULL THEN 3
          WHEN it.IDItem  IS NOT NULL THEN 2
          ELSE 1
        END AS MenuLevel
      FROM \`sw_menu-group\` g
      LEFT JOIN \`sw_menu-items\` it ON it.group_ID = g.IDGroup
      LEFT JOIN \`sw_menu-items-sub\` sub ON sub.ItemID = it.IDItem
      ORDER BY g.GroupOrder, it.ItemOrder, sub.SubOrder
    `)
    console.log('\u2705 Sw_Dashboard view ready')
  } catch (error) {
    console.error('\u274C Failed to create Sw_Dashboard view:', error)
  }
}

/**
 * Create the Quotation tables in a legacy local.db if they are missing.
 * D1/production databases are handled by the canonical migrations instead.
 */
export async function ensureQuotationTables() {
  if (!client) return
  if (!dbUrl.startsWith('file:') && !dbUrl.startsWith('libsql:')) {
    console.log('\u2139\uFE0F D1 database detected \u2014 skipping runtime Quotation table creation (use D1 migrations)')
    return
  }

  try {
    const info: any = await client.execute(`PRAGMA table_info(Quotation)`)
    const cols = (info.rows ?? info) as any[]
    const columnNames = new Set(cols.map((c: any) => String(c.name ?? c[1])))

    if (cols.length > 0) {
      // ── Quotation: ensure Customer_Address / Customer_TRN columns (legacy local.db) ──
      if (!columnNames.has('Customer_Address')) {
        await client.execute(`ALTER TABLE Quotation ADD COLUMN Customer_Address TEXT`)
        console.log('\u2705 Quotation.Customer_Address column added (legacy local.db)')
      }
      if (!columnNames.has('Customer_TRN')) {
        await client.execute(`ALTER TABLE Quotation ADD COLUMN Customer_TRN TEXT`)
        console.log('\u2705 Quotation.Customer_TRN column added (legacy local.db)')
      }
      return
    }

    const statements = [
      `CREATE TABLE IF NOT EXISTS Quotation_Settings (
        IDSetting   INTEGER PRIMARY KEY CHECK (IDSetting = 1),
        CompanyName TEXT    NOT NULL DEFAULT '',
        Phone       TEXT,
        Address     TEXT,
        Email       TEXT,
        TRN         TEXT,
        Website     TEXT,
        DefaultVAT  REAL    NOT NULL DEFAULT 5.0,
        FooterNote  TEXT,
        UpdatedAt   INTEGER
      )`,
      `CREATE TABLE IF NOT EXISTS Quotation_Status (
        IDStatus    INTEGER PRIMARY KEY AUTOINCREMENT,
        Label       TEXT    NOT NULL,
        Description TEXT,
        SortOrder   INTEGER NOT NULL DEFAULT 0
      )`,
      `CREATE TABLE Quotation (
        IDQuotation  INTEGER PRIMARY KEY AUTOINCREMENT,
        Qtn_No       TEXT    NOT NULL,
        Version      INTEGER NOT NULL DEFAULT 1,
        Is_Latest    INTEGER NOT NULL DEFAULT 1,
        IDD          INTEGER NOT NULL,
        ValidUntil   INTEGER,
        IDCustomer   INTEGER NOT NULL,
        Customer_Address TEXT,
        Customer_TRN     TEXT,
        IDSalesman   INTEGER,
        IDLogin      INTEGER NOT NULL DEFAULT 10,
        IDStatus     INTEGER NOT NULL DEFAULT 1,
        Currency     TEXT    NOT NULL DEFAULT 'AED',
        VAT_Percent  REAL    NOT NULL DEFAULT 5.0,
        Sub_Total    REAL    NOT NULL DEFAULT 0.0,
        Vat_Amount   REAL    NOT NULL DEFAULT 0.0,
        Total_Amount REAL    NOT NULL DEFAULT 0.0,
        Notes        TEXT,
        Terms        TEXT,
        CreatedAt    INTEGER,
        UpdatedAt    INTEGER,
        Is_Deleted   INTEGER NOT NULL DEFAULT 0,
        UNIQUE (Qtn_No, Version),
        FOREIGN KEY (IDCustomer) REFERENCES Com_Customer(IDCustomer),
        FOREIGN KEY (IDSalesman) REFERENCES Com_Resources(IDResources),
        FOREIGN KEY (IDStatus)   REFERENCES Quotation_Status(IDStatus)
      )`,
      `CREATE TABLE Quotation_Item (
        IDQuotationItem INTEGER PRIMARY KEY AUTOINCREMENT,
        IDQuotation     INTEGER NOT NULL,
        SortOrder       INTEGER NOT NULL DEFAULT 0,
        Description     TEXT    NOT NULL DEFAULT '',
        Qty             REAL    NOT NULL DEFAULT 0.0,
        Price           REAL    NOT NULL DEFAULT 0.0,
        Total           REAL    NOT NULL DEFAULT 0.0,
        FOREIGN KEY (IDQuotation) REFERENCES Quotation(IDQuotation) ON DELETE CASCADE
      )`,
      `CREATE INDEX IF NOT EXISTS idx_Quotation_Qtn_No   ON Quotation (Qtn_No)`,
      `CREATE INDEX IF NOT EXISTS idx_Quotation_Latest   ON Quotation (Is_Latest)`,
      `CREATE INDEX IF NOT EXISTS idx_Quotation_IDD      ON Quotation (IDD)`,
      `CREATE INDEX IF NOT EXISTS idx_Quotation_Customer ON Quotation (IDCustomer)`,
      `CREATE INDEX IF NOT EXISTS idx_QuotationItem_Qtn  ON Quotation_Item (IDQuotation)`,
      `INSERT OR IGNORE INTO Quotation_Status (IDStatus, Label, Description, SortOrder) VALUES(1,'Draft','Editable, not yet sent',1)`,
      `INSERT OR IGNORE INTO Quotation_Status (IDStatus, Label, Description, SortOrder) VALUES(2,'Sent','Sent to the customer',2)`,
      `INSERT OR IGNORE INTO Quotation_Status (IDStatus, Label, Description, SortOrder) VALUES(3,'Accepted','Customer accepted the quotation',3)`,
      `INSERT OR IGNORE INTO Quotation_Status (IDStatus, Label, Description, SortOrder) VALUES(4,'Rejected','Customer rejected the quotation',4)`,
      `INSERT OR IGNORE INTO Quotation_Status (IDStatus, Label, Description, SortOrder) VALUES(5,'Expired','Validity period passed',5)`,
      `INSERT OR IGNORE INTO Quotation_Settings (IDSetting, CompanyName, Phone, Address, Email, TRN, Website, DefaultVAT, FooterNote, UpdatedAt) VALUES(1,'WasRef Demo Trading','+971 50 000 0000','Demo Address, Sharjah, UAE','demo@example.com','DEMO-TRN-000',NULL,5.0,'Thank you for your business',NULL)`,
    ]

    for (const sql of statements) {
      await client.execute(sql)
    }
    console.log('\u2705 Quotation tables ready (local.db)')
  } catch (e) {
    console.warn('\u26A0\uFE0F Quotation tables ensure skipped:', e)
  }
}

/**
 * Create the Com_CustomerImportSession table in a legacy local.db if missing.
 * D1/production databases are handled by the canonical migrations instead.
 */
export async function ensureCustomerImportTable() {
  if (!client) return
  if (!dbUrl.startsWith('file:') && !dbUrl.startsWith('libsql:')) {
    console.log('\u2139\uFE0F D1 database detected \u2014 skipping runtime Com_CustomerImportSession creation (use D1 migrations)')
    return
  }

  try {
    await client.execute(`CREATE TABLE IF NOT EXISTS Com_CustomerImportSession (
      State       TEXT    PRIMARY KEY,
      IDLogin     INTEGER NOT NULL DEFAULT 0,
      Status      TEXT    NOT NULL DEFAULT 'pending',
      AccessToken TEXT,
      ErrorMessage TEXT,
      ExpiresAt   INTEGER NOT NULL,
      CreatedAt   INTEGER DEFAULT (strftime('%s', 'now'))
    )`)
    await client.execute(
      `CREATE INDEX IF NOT EXISTS idx_Com_CustomerImportSession_ExpiresAt
         ON Com_CustomerImportSession (ExpiresAt)`
    )
    console.log('\u2705 Com_CustomerImportSession table ready (local.db)')
  } catch (e) {
    console.warn('\u26A0\uFE0F Com_CustomerImportSession ensure skipped:', e)
  }
}
//#endregion

//#region apps/api/src/slices/Total_Cash/Total_Cash.handlers.ts
/**
 * Total_Cash hierarchy handlers — read-only aggregation from Com_MainCash via Com_Main.
 *
 * Provides:
 * - getTotalCashHierarchy(): grand total + year/month nesting via Com_MainCash_Year / Com_MainCash_Month views
 * - getTotalCashDays(year, month): per-day Com_Main rows LEFT JOIN Com_MainCash for a specific month
 *
 * All queries use raw SQL (client.execute) — no Drizzle ORM.
 * Derived columns (Work_Paid, Sale_Paid, Sale_PurchasePaid, Bulk_SalePaid) are computed in SQL,
 * never read from Com_MainCash storage (D1 stores DEFAULT 0 for them).
 */
//#endregion

import { client } from '../../db/dbcontext.js'
import type {
  CashBulkItemDTO,
  CashCapItemDTO,
  CashDayDetailDTO,
  CashExpItemDTO,
  CashBulkProdItemDTO,
  CashProdItemDTO,
  CashPurchItemDTO,
  CashSaleItemDTO,
  CashWorkOrderSummaryDTO,
  ComMainCashTotalsDTO,
  DayCashDTO,
  MonthCashHierarchyDTO,
  TotalCashHierarchyDTO,
  YearCashHierarchyDTO,
} from './Total_Cash.types.js'

// ── Column Inventory ────────────────────────────────────────────────────────────────

/**
 * All 32 numeric columns from the Com_MainCash hierarchy (29 stored + 3 derived).
 * Order matches ComMainCashTotalsDTO: Work(3), Sales(5), Bulk(4), Expenses(4),
 * Product Bulk(2), Product(3), Capital(11).
 *
 * The 3 derived columns (Work_Paid, Sale_Paid, Bulk_SalePaid)
 * appear here because the SQL views and grand-total/day queries compute them.
 */
const COM_MAINCASH_COLUMNS: readonly string[] = [
  // Work (3)
  'Work_Cash', 'Work_ExpPaid', 'Work_Paid',
  // Sales (5)
  'Sale_Cash', 'Sale_ExpPaid', 'Sale_PurchasePaid', 'Sale_PurchaseExpPaid',
  'Sale_Paid',
  // Bulk (4)
  'Bulk_SaleCash', 'Bulk_SaleExpPaid', 'Bulk_PurchasePaid', 'Bulk_SalePaid',
  // Expenses (5)
  'Exp_DailyPaid', 'Emp_Paid', 'Exp_MonthlyPaid', 'Exp_YearlyPaid',
  // Product Bulk (2)
  'Bulk_ProdOpenStockPaid', 'Bulk_ProdCorrectionPaid',
  // Product (3)
  'Prod_OpenStockPaid', 'Prod_DamagePaid', 'Prod_CorrectionPaid',
  // Capital (11)
  'Cap_DebitPaid', 'Cap_CreditCash', 'Cap_AssetPaid', 'Cap_ExpensePaid',
  'Stake_InvestCash', 'Stake_InvestPaid', 'Stake_Paid',
]

/**
 * The 30 stored columns that actually exist in the Com_MainCash table.
 * Used to build the SUM(COALESCE(...)) part of SQL queries.
 */
const STORED_CASH_COLUMNS: readonly string[] = [
  // Capital (11)
  'Cap_DebitPaid', 'Cap_CreditCash', 'Cap_AssetPaid', 'Cap_ExpensePaid',
  'Stake_InvestCash', 'Stake_InvestPaid', 'Stake_Paid',
  // Expenses (5)
  'Exp_DailyPaid', 'Emp_Paid', 'Exp_MonthlyPaid', 'Exp_YearlyPaid',
  // Product (3)
  'Prod_OpenStockPaid', 'Prod_DamagePaid', 'Prod_CorrectionPaid',
  // Product Bulk (2)
  'Bulk_ProdOpenStockPaid', 'Bulk_ProdCorrectionPaid',
  // Sales (4 stored)
  'Sale_Cash', 'Sale_ExpPaid', 'Sale_PurchasePaid', 'Sale_PurchaseExpPaid',
  // Work (2 stored)
  'Work_Cash', 'Work_ExpPaid',
  // Bulk (3 stored)
  'Bulk_SaleCash', 'Bulk_SaleExpPaid', 'Bulk_PurchasePaid',
]

// ── Helpers ─────────────────────────────────────────────────────────────────────────

/**
 * Convert a raw SQL row value to a number, mapping NULL → 0.
 */
function toNumber(value: unknown): number {
  if (value == null) return 0
  const n = Number(value)
  return Number.isNaN(n) ? 0 : n
}

/**
 * Map a raw SQL row (Record<string, unknown>) to a fully-typed ComMainCashTotalsDTO.
 * Every numeric column is coerced via toNumber(); missing columns default to 0.
 */
function mapRowToTotals(row: Record<string, unknown>): ComMainCashTotalsDTO {
  const t: Record<string, number> = {}
  for (const col of COM_MAINCASH_COLUMNS) {
    t[col] = toNumber(row[col])
  }
  return t as unknown as ComMainCashTotalsDTO
}

/**
 * Build the stored-column SUM lines for grand-total / day-detail queries.
 * Format: SUM(COALESCE(mc.Col, 0)) AS Col
 */
function buildCashSumLines(alias: string = 'mc'): string {
  const prefix = alias ? `${alias}.` : ''
  return STORED_CASH_COLUMNS
    .map((col) => `    SUM(COALESCE(${prefix}${col}, 0)) AS ${col}`)
    .join(',\n')
}

/**
 * Build the 4 derived column expressions for grand-total / day-detail queries.
 */
function buildCashDerivedLines(alias: string = 'mc'): string {
  const p = alias ? `${alias}.` : ''
  return [
    `    SUM(COALESCE(${p}Work_Cash, 0)) + SUM(COALESCE(${p}Work_ExpPaid, 0))           AS Work_Paid`,
    `    SUM(COALESCE(${p}Sale_Cash, 0)) + SUM(COALESCE(${p}Sale_ExpPaid, 0))           AS Sale_Paid`,
    `    SUM(COALESCE(${p}Sale_PurchasePaid, 0)) + SUM(COALESCE(${p}Sale_PurchaseExpPaid, 0)) AS Sale_PurchasePaid`,
    `    SUM(COALESCE(${p}Bulk_SaleCash, 0)) + SUM(COALESCE(${p}Bulk_SaleExpPaid, 0))   AS Bulk_SalePaid`,
  ].join(',\n')
}

/**
 * Build the full SELECT clause for grand-total queries.
 */
function buildCashGrandTotalSelect(): string {
  return `${buildCashSumLines('mc')},\n${buildCashDerivedLines('mc')}`
}

/**
 * Build the full SELECT clause for day-detail queries.
 */
function buildCashDayDetailSelect(): string {
  return `${buildCashSumLines('mc')},\n${buildCashDerivedLines('mc')}`
}

// ── Grand Total ─────────────────────────────────────────────────────────────────────

/**
 * Query the grand total across all dates by LEFT JOINing Com_MainCash to Com_Main.
 * Returns a single ComMainCashTotalsDTO with every column summed.
 * Dates with no cash rows contribute 0s via COALESCE.
 */
async function queryGrandTotal(): Promise<ComMainCashTotalsDTO> {
  const selectLines = buildCashGrandTotalSelect()
  const result = await client.execute(`
    SELECT ${selectLines}
    FROM Com_Main cm
    LEFT JOIN Com_MainCash mc ON mc.IDPaid = cm.IDDate
    WHERE cm.IDDate > 0
  `)
  const row = result.rows?.[0]
  if (!row) {
    // Return all zeros when Com_Main is empty
    return mapRowToTotals({})
  }
  return mapRowToTotals(row)
}

// ── Year Aggregation ────────────────────────────────────────────────────────────────

/**
 * Query the Com_MainCash_Year view for year-level aggregation.
 * Returns raw rows with Year + 37 summed columns.
 */
async function queryYearAggregation(): Promise<YearCashHierarchyDTO[]> {
  const result = await client.execute(`SELECT * FROM Com_MainCash_Year`)
  const rows = result.rows ?? []

  return rows.map((row) => ({
    year: toNumber(row.Year),
    totals: mapRowToTotals(row),
    months: [],
  }))
}

// ── Month Aggregation ─────────────────────────────────────────────────────────────────

/**
 * Query the Com_MainCash_Month view for month-level aggregation.
 * Returns raw rows with Year, Month + 37 summed columns.
 */
async function queryMonthAggregation(): Promise<MonthCashHierarchyDTO[]> {
  const result = await client.execute(`SELECT * FROM Com_MainCash_Month`)
  const rows = result.rows ?? []

  return rows.map((row) => ({
    year: toNumber(row.Year),
    month: toNumber(row.Month),
    totals: mapRowToTotals(row),
  }))
}

// ── Hierarchy Assembly ────────────────────────────────────────────────────────────────

/**
 * Assemble the full Total_Cash > Year > Month hierarchy.
 * Runs three raw SQL queries and nests months under their matching years.
 */
export async function getTotalCashHierarchy(): Promise<TotalCashHierarchyDTO> {
  const [total, years, months] = await Promise.all([
    queryGrandTotal(),
    queryYearAggregation(),
    queryMonthAggregation(),
  ])

  // Nest months under years by matching year values
  const yearMap = new Map<number, YearCashHierarchyDTO>()
  for (const y of years) {
    yearMap.set(y.year, y)
  }

  for (const m of months) {
    const yearNode = yearMap.get(m.year)
    if (yearNode) {
      yearNode.months.push(m)
    }
  }

  return {
    total,
    years: Array.from(yearMap.values()),
  }
}

// ── Day Detail ──────────────────────────────────────────────────────────────────────

/**
 * Format IDDate (YYYYMMDD integer) as DD/MM/YYYY string.
 */
function formatDateFromIDDate(idDate: number): string {
  const str = String(idDate)
  if (str.length !== 8) return str
  return `${str.slice(6, 8)}/${str.slice(4, 6)}/${str.slice(0, 4)}`
}

/**
 * Get day-of-week abbreviation from IDDate (YYYYMMDD).
 */
function getDayOfWeek(idDate: number): string {
  const str = String(idDate)
  if (str.length !== 8) return ''
  const year = parseInt(str.slice(0, 4), 10)
  const month = parseInt(str.slice(4, 6), 10) - 1
  const day = parseInt(str.slice(6, 8), 10)
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  return days[new Date(year, month, day).getDay()]
}

/**
 * Get per-day Com_Main rows LEFT JOIN Com_MainCash for a specific year and month.
 * Returns DayCashDTO[] with idDate, date, wDay, and all 37 numeric totals.
 * GROUP BY cm.IDDate because multiple cashiers may exist per date.
 * Dates with no cash data return 0s (not null) via COALESCE.
 * Note: Date and WDay columns are not available in D1's Com_Main;
 * they are computed from IDDate in JavaScript.
 */
export async function getTotalCashDays(
  year: number,
  month: number,
): Promise<DayCashDTO[]> {
  const selectLines = buildCashDayDetailSelect()
  const result = await client.execute({
    sql: `
      SELECT cm.IDDate, ${selectLines}
      FROM Com_Main cm
      LEFT JOIN Com_MainCash mc ON mc.IDPaid = cm.IDDate
      WHERE cm.IDDate > 0
        AND CAST(SUBSTR(CAST(cm.IDDate AS TEXT), 1, 4) AS INTEGER) = ?
        AND CAST(SUBSTR(CAST(cm.IDDate AS TEXT), 5, 2) AS INTEGER) = ?
      GROUP BY cm.IDDate
      ORDER BY cm.IDDate ASC
    `,
    args: [year, month],
  })

  const rows = result.rows ?? []

  return rows.map((row) => {
    const idDate = toNumber(row.IDDate)
    return {
      idDate,
      date: formatDateFromIDDate(idDate),
      wDay: getDayOfWeek(idDate),
      totals: mapRowToTotals(row),
    }
  })
}

// ── Day Detail ──────────────────────────────────────────────────────────────────────

/**
 * Get all domain records for a specific day, with cash/paid amounts only.
 * Queries Work_Work, Sale_Sale, Bulk, and all expense/capital/purchase/product tables
 * for the given idDate. Each domain returns records with id, name, amount, paid fields.
 */
export async function getTotalCashDayDetail(idDate: number): Promise<CashDayDetailDTO> {
  // ── Work: join Work_Cash (has IDPaid) → Work_Work → Com_Customer ──
  const workResult = await client.execute({
    sql: `
      SELECT w.IDWork, w.IDD, w.IDCustomer, c.CustomerName,
             COALESCE(wc.Work_Cash, 0) AS workCash,
             COALESCE(wc.Work_ExpPaid, 0) AS workExpPaid,
             COALESCE(wc.Work_Cash, 0) + COALESCE(wc.Work_ExpPaid, 0) AS workPaid
      FROM Work_Cash wc
      JOIN Work_Work w ON w.IDWork = wc.IDWork
      LEFT JOIN Com_Customer c ON c.IDCustomer = w.IDCustomer
      WHERE wc.IDPaid = ?
    `,
    args: [idDate],
  })

  // ── Sales: join Sale_SalePaymentCash / Sale_SaleExpCash (has IDPaid) → Sale_Sale → Com_Customer ──
  // Payment cash and expense cash are split across two log tables after rename.
  const salePaymentCashResult = await client.execute({
    sql: `
      SELECT s.IDSale, cm.CustomerName, COALESCE(sc.Sale_Cash, 0) AS saleCash
      FROM Sale_SalePaymentCash sc
      JOIN Sale_SalePayment sp ON sp.IDSalePayment = sc.IDSalePayment
      JOIN Sale_Sale s ON s.IDSale = sp.IDSale
      LEFT JOIN Com_Customer cm ON cm.IDCustomer = s.IDCustomer
      WHERE sc.IDPaid = ?
    `,
    args: [idDate],
  })
  const saleExpCashResult = await client.execute({
    sql: `
      SELECT s.IDSale, cm.CustomerName, COALESCE(ec.Sale_ExpPaid, 0) AS saleExpPaid
      FROM Sale_SaleExpCash ec
      JOIN Sale_SaleExp e ON e.IDSaleExpense = ec.IDSaleExpense
      JOIN Sale_Sale s ON s.IDSale = e.IDSale
      LEFT JOIN Com_Customer cm ON cm.IDCustomer = s.IDCustomer
      WHERE ec.IDPaid = ?
    `,
    args: [idDate],
  })
  // Merge payment and expense cash per sale
  const saleMap = new Map<number, { customerName: string; saleCash: number; saleExpPaid: number }>()
  for (const row of salePaymentCashResult.rows ?? []) {
    const idSale = toNumber(row.IDSale)
    const entry = saleMap.get(idSale) ?? { customerName: String(row.CustomerName ?? ''), saleCash: 0, saleExpPaid: 0 }
    entry.customerName = String(row.CustomerName ?? entry.customerName)
    entry.saleCash += toNumber(row.saleCash)
    saleMap.set(idSale, entry)
  }
  for (const row of saleExpCashResult.rows ?? []) {
    const idSale = toNumber(row.IDSale)
    const entry = saleMap.get(idSale) ?? { customerName: String(row.CustomerName ?? ''), saleCash: 0, saleExpPaid: 0 }
    entry.customerName = String(row.CustomerName ?? entry.customerName)
    entry.saleExpPaid += toNumber(row.saleExpPaid)
    saleMap.set(idSale, entry)
  }
  const saleRows = Array.from(saleMap.entries()).map(([idSale, v]) => ({
    IDSale: idSale,
    CustomerName: v.customerName,
    saleCash: v.saleCash,
    saleExpPaid: v.saleExpPaid,
    salePaid: v.saleCash + v.saleExpPaid,
  }))

  // ── Bulk Sales: removed — Bulk domain dropped → empty result
  const bulkResult = { rows: [] } as unknown as Awaited<ReturnType<typeof client.execute>>

  // ── Work Orders Result ──────
  const workOrders: CashWorkOrderSummaryDTO[] = (workResult.rows ?? []).map((row) => ({
    idWork: toNumber(row.IDWork),
    idd: toNumber(row.IDD),
    iddFormatted: String(row.IDD ?? ''),
    idCustomer: toNumber(row.IDCustomer),
    customerName: String(row.CustomerName ?? ''),
    workCash: toNumber(row.workCash),
    workExpPaid: toNumber(row.workExpPaid),
    workPaid: toNumber(row.workPaid),
  }))

  // ── Sales Result ──────
  const sales: CashSaleItemDTO[] = saleRows.map((row) => ({
    idSale: toNumber(row.IDSale),
    customerName: String(row.CustomerName ?? ''),
    saleCash: toNumber(row.saleCash),
    saleExpPaid: toNumber(row.saleExpPaid),
    salePaid: toNumber(row.salePaid),
  }))

  // ── Bulk Result ──────
  const bulkSales: CashBulkItemDTO[] = (bulkResult.rows ?? []).map((row) => ({
    idBulk: toNumber(row.IDBulk),
    customerName: String(row.CustomerName ?? ''),
    bulkSaleCash: toNumber(row.bulkSaleCash),
    bulkSaleExpPaid: toNumber(row.bulkSaleExpPaid),
    bulkSalePaid: toNumber(row.bulkSalePaid),
  }))

  // ── Expenses (3 tables) — use IDD, join Com_Supplier for party name ──
  const expResults = await Promise.all([
    client.execute({ sql: `SELECT e.IDDaily AS id, COALESCE(s.SupplierName, '') AS partyName, COALESCE(e.Total, e.Amount, 0) AS amount, COALESCE(e.Paid, 0) AS paid FROM Exp_Daily e LEFT JOIN Com_Supplier s ON s.IDSupplier = e.IDSupplier WHERE e.IDD = ?`, args: [idDate] }),
    client.execute({ sql: `SELECT e.IDMonthly AS id, COALESCE(e.Description, '') AS partyName, COALESCE(e.Total, e.Salary + e.OverTime, 0) AS amount, 0 AS paid FROM Exp_Monthly e WHERE e.IDD = ?`, args: [idDate] }),
    client.execute({ sql: `SELECT e.IDYearly AS id, COALESCE(s.SupplierName, '') AS partyName, COALESCE(e.Total, e.Amount - e.Discount + e.VAmount, e.Amount, 0) AS amount, COALESCE(e.Paid, 0) AS paid FROM Exp_Yearly e LEFT JOIN Com_Supplier s ON s.IDSupplier = e.IDSupplier WHERE e.IDD = ?`, args: [idDate] }),
  ])

  const expenses: CashExpItemDTO[] = [
    ...(expResults[0].rows ?? []).map((r) => ({ type: 'daily' as const, id: toNumber(r.id), partyName: String(r.partyName ?? ''), amount: toNumber(r.amount), paid: toNumber(r.paid) })),
    ...(expResults[1].rows ?? []).map((r) => ({ type: 'monthly' as const, id: toNumber(r.id), partyName: String(r.partyName ?? ''), amount: toNumber(r.amount), paid: toNumber(r.paid) })),
    ...(expResults[2].rows ?? []).map((r) => ({ type: 'yearly' as const, id: toNumber(r.id), partyName: String(r.partyName ?? ''), amount: toNumber(r.amount), paid: toNumber(r.paid) })),
  ]

  // ── Capital (2 tables) — use IDD, adapt column names per actual schema ──
  const capResults = await Promise.all([
    client.execute({ sql: `SELECT a.IDAsset AS id, COALESCE(s.SupplierName, '') AS partyName, COALESCE(a.Total, a.Amount - a.Discount + a.VAmount, a.Amount, 0) AS amount, COALESCE(a.Paid, 0) AS paid FROM Cap_Asset a LEFT JOIN Com_Supplier s ON s.IDSupplier = a.IDSupplier WHERE a.IDD = ?`, args: [idDate] }),
    client.execute({ sql: `SELECT e.IDExpense AS id, COALESCE(s.SupplierName, '') AS partyName, COALESCE(e.Total, e.Amount - e.Discount + e.VAmount, e.Amount, 0) AS amount, COALESCE(e.Paid, 0) AS paid FROM Cap_Expense e LEFT JOIN Com_Supplier s ON s.IDSupplier = e.IDSupplier WHERE e.IDD = ?`, args: [idDate] }),
  ])

  const capitalTypes = ['asset', 'expense'] as const
  const capitals: CashCapItemDTO[] = capResults.flatMap((res, i) =>
    (res.rows ?? []).map((r) => ({
      type: capitalTypes[i],
      id: toNumber(r.id),
      partyName: String(r.partyName ?? ''),
      amount: toNumber(r.amount),
      paid: toNumber(r.paid),
    }))
  )

  // ── Purchase: use IDD, join Com_Supplier for supplier name ──
  const purchResult = await client.execute({
    sql: `SELECT p.IDPurchase AS id, COALESCE(s.SupplierName, '') AS supplierName, COALESCE(p.Purch_Amount - p.Discount, p.Purch_Amount, 0) AS amount, COALESCE(p.Purch_Paid, 0) AS paid FROM Sale_Purchase p LEFT JOIN Com_Supplier s ON s.IDSupplier = p.IDSupplier WHERE p.IDD = ?`,
    args: [idDate],
  })
  const purchases: CashPurchItemDTO[] = (purchResult.rows ?? []).map((r) => ({
    type: 'purchase',
    id: toNumber(r.id),
    supplierName: String(r.supplierName ?? ''),
    amount: toNumber(r.amount),
    paid: toNumber(r.paid),
  }))

  // ── Product (3 tables) — use IDD, join Com_Supplier for supplier name ──
  const prodResults = await Promise.all([
    client.execute({ sql: `SELECT o.IDOpenStock AS id, COALESCE(s.SupplierName, '') AS supplierName, COALESCE(o.TAM - o.Discount, o.TAM, 0) AS amount, COALESCE(o.Paid, 0) AS paid FROM Prod_OpenStock o LEFT JOIN Com_Supplier s ON s.IDSupplier = o.IDSupplier WHERE o.IDD = ?`, args: [idDate] }),
    client.execute({ sql: `SELECT d.IDDamage AS id, COALESCE(s.SupplierName, '') AS supplierName, COALESCE(d.TAM - d.Discount, d.TAM, 0) AS amount, COALESCE(d.Paid, 0) AS paid FROM Prod_Damage d LEFT JOIN Com_Supplier s ON s.IDSupplier = d.IDSupplier WHERE d.IDD = ?`, args: [idDate] }),
    client.execute({ sql: `SELECT c.IDCorrection AS id, COALESCE(s.SupplierName, '') AS supplierName, COALESCE(c.TAM - c.Discount, c.TAM, 0) AS amount, COALESCE(c.Paid, 0) AS paid FROM Prod_Correction c LEFT JOIN Com_Supplier s ON s.IDSupplier = c.IDSupplier WHERE c.IDD = ?`, args: [idDate] }),
  ])

  const prodTypes = ['openstock', 'damage', 'correction'] as const
  const products: CashProdItemDTO[] = prodResults.flatMap((res, i) =>
    (res.rows ?? []).map((r) => ({
      type: prodTypes[i],
      id: toNumber(r.id),
      supplierName: String(r.supplierName ?? ''),
      amount: toNumber(r.amount),
      paid: toNumber(r.paid),
    }))
  )

  // ── Product Bulk (2 tables) — use IDD, join Com_Supplier for supplier name ──
  const bulkProdResults = await Promise.all([
    client.execute({ sql: `SELECT o.IDOpenStock AS id, COALESCE(s.SupplierName, '') AS supplierName, COALESCE(o.TAM - o.Discount, o.TAM, 0) AS amount, COALESCE(o.Paid, 0) AS paid FROM Bulk_ProdOpenStock o LEFT JOIN Com_Supplier s ON s.IDSupplier = o.IDSupplier WHERE o.IDD = ?`, args: [idDate] }),
    client.execute({ sql: `SELECT c.IDCorrection AS id, COALESCE(s.SupplierName, '') AS supplierName, COALESCE(c.TAM - c.Discount, c.TAM, 0) AS amount, COALESCE(c.Paid, 0) AS paid FROM Bulk_ProdCorrection c LEFT JOIN Com_Supplier s ON s.IDSupplier = c.IDSupplier WHERE c.IDD = ?`, args: [idDate] }),
  ])

  const bulkProdTypes = ['openstock', 'correction'] as const
  const productBulks: CashBulkProdItemDTO[] = bulkProdResults.flatMap((res, i) =>
    (res.rows ?? []).map((r) => ({
      type: bulkProdTypes[i],
      id: toNumber(r.id),
      supplierName: String(r.supplierName ?? ''),
      amount: toNumber(r.amount),
      paid: toNumber(r.paid),
    }))
  )

  const dateStr = formatDateFromIDDate(idDate)
  const dayStr = getDayOfWeek(idDate)

  return {
    idDate,
    date: dateStr,
    wDay: dayStr,
    workOrders,
    sales,
    bulkSales,
    expenses,
    capitals,
    purchases,
    products,
    productBulks,
  }
}

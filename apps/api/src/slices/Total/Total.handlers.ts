//#region apps/api/src/slices/Total/Total.handlers.ts
/**
 * Total hierarchy handlers — read-only aggregation from Com_Main.
 *
 * Provides:
 * - getTotalHierarchy(): grand total + year/month nesting via Com_Main_Year / Com_Main_Month views
 * - getTotalDays(year, month): per-day Com_Main rows for a specific month
 *
 * All queries use raw SQL (client.execute) — no Drizzle ORM.
 */
//#endregion

import { client } from '../../db/dbcontext.js'
import type {
  ComMainTotalsDTO,
  DayDTO,
  MonthHierarchyDTO,
  TotalHierarchyDTO,
  YearHierarchyDTO,
} from './Total.types.js'

// ── Column Inventory ────────────────────────────────────────────────────────────────

/**
 * All numeric columns from Com_Main, in group order.
 */
const COM_MAIN_COLUMNS: readonly string[] = [
  // Capital (23)
  'Cap_Debit', 'Cap_DebitExpense', 'Cap_DebitPaid',
  'Cap_Credit', 'Cap_CreditIncome', 'Cap_CreditPaid',
  'Cap_Asset', 'Cap_AssetVat', 'Cap_AssetPaid',
  'Cap_Expense', 'Cap_ExpenseVat', 'Cap_ExpensePaid',
  'Cap_Income', 'Cap_IncomeVat', 'Cap_IncomePaid',
  'Stake_Invest', 'Stake_InvestWithdrawal', 'Stake_InvestorProfit', 'Stake_PartnerProfit', 'Stake_OwnerProfit', 'Stake_Paid',
  'Cash_DepositIN', 'Cash_DepositOut',
  // Expenses (13 -> 21 with Emp detail)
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

// ── Helpers ─────────────────────────────────────────────────────────────────────────

/**
 * Convert a raw SQL row value to a number, mapping NULL → 0.
 */
export function toNumber(value: unknown): number {
  if (value == null) return 0
  const n = Number(value)
  return Number.isNaN(n) ? 0 : n
}

/**
 * Map a raw SQL row (Record<string, unknown>) to a fully-typed ComMainTotalsDTO.
 * Every numeric column is coerced via toNumber(); missing columns default to 0.
 */
function mapRowToTotals(row: Record<string, unknown>): ComMainTotalsDTO {
  const t: Record<string, number> = {}
  for (const col of COM_MAIN_COLUMNS) {
    t[col] = toNumber(row[col])
  }
  return t as unknown as ComMainTotalsDTO
}

/**
 * Build the grand-total SELECT clause: SUM(COALESCE(col, 0)) AS col for every column.
 */
function buildGrandTotalSelect(): string {
  return COM_MAIN_COLUMNS
    .map((col) => `SUM(COALESCE(${col}, 0)) AS ${col}`)
    .join(', ')
}

/**
 * Build the day-detail SELECT clause: all 67 columns verbatim.
 */
function buildDayDetailSelect(): string {
  return COM_MAIN_COLUMNS.join(', ')
}

/**
 * Build an aggregated day-detail SELECT clause: MAX(COALESCE(col, 0)) AS col for every column.
 * Used when grouping by IDDate to handle duplicate Com_Main rows.
 * MAX() is correct (not SUM()) because triggers UPDATE all rows with the same IDDate,
 * so every duplicate row carries the same cumulative value for each column.
 */
function buildDayDetailAggSelect(): string {
  return COM_MAIN_COLUMNS
    .map((col) => `MAX(COALESCE(${col}, 0)) AS ${col}`)
    .join(', ')
}

// ── Grand Total ───────────────────────────────────────────────────────────────────────

/**
 * Query Com_Main directly for the grand total across all days.
 * Returns a single ComMainTotalsDTO with every column summed.
 */
async function queryGrandTotal(): Promise<ComMainTotalsDTO> {
  const sumLines = buildGrandTotalSelect()
  const result = await client.execute(
    `SELECT ${sumLines} FROM Com_Main WHERE IDDate > 0`
  )
  const row = result.rows?.[0]
  if (!row) {
    // Return all zeros when Com_Main is empty
    return mapRowToTotals({})
  }
  return mapRowToTotals(row)
}

// ── Year Aggregation ────────────────────────────────────────────────────────────────

/**
 * Query the Com_Main_Year view for year-level aggregation.
 * Returns raw rows with Year + 67 summed columns.
 */
async function queryYearAggregation(): Promise<YearHierarchyDTO[]> {
  const result = await client.execute(`SELECT * FROM Com_Main_Year`)
  const rows = result.rows ?? []

  return rows.map((row) => ({
    year: toNumber(row.Year),
    totals: mapRowToTotals(row),
    months: [],
  }))
}

// ── Month Aggregation ─────────────────────────────────────────────────────────────────

/**
 * Query the Com_Main_Month view for month-level aggregation.
 * Returns raw rows with Year, Month + 67 summed columns.
 */
async function queryMonthAggregation(): Promise<MonthHierarchyDTO[]> {
  const result = await client.execute(`SELECT * FROM Com_Main_Month`)
  const rows = result.rows ?? []

  return rows.map((row) => ({
    year: toNumber(row.Year),
    month: toNumber(row.Month),
    totals: mapRowToTotals(row),
  }))
}

// ── Hierarchy Assembly ────────────────────────────────────────────────────────────────

/**
 * Assemble the full Total > Year > Month hierarchy.
 * Runs three raw SQL queries and nests months under their matching years.
 */
export async function getTotalHierarchy(): Promise<TotalHierarchyDTO> {
  const [total, years, months] = await Promise.all([
    queryGrandTotal(),
    queryYearAggregation(),
    queryMonthAggregation(),
  ])

  // Nest months under years by matching year values
  const yearMap = new Map<number, YearHierarchyDTO>()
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
export function formatDateFromIDDate(idDate: number): string {
  const str = String(idDate)
  if (str.length !== 8) return str
  return `${str.slice(6, 8)}/${str.slice(4, 6)}/${str.slice(0, 4)}`
}

/**
 * Get day-of-week abbreviation from IDDate (YYYYMMDD).
 */
export function getDayOfWeek(idDate: number): string {
  const str = String(idDate)
  if (str.length !== 8) return ''
  const year = parseInt(str.slice(0, 4), 10)
  const month = parseInt(str.slice(4, 6), 10) - 1
  const day = parseInt(str.slice(6, 8), 10)
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  return days[new Date(year, month, day).getDay()]
}

/**
 * Get per-day Com_Main rows for a specific year and month.
 * Returns DayDTO[] with idDate, date (DD/MM/YYYY), wDay (abbreviated), and all 67 numeric totals.
 * Note: Date and WDay columns are not available in D1's Com_Main;
 * they are computed from IDDate in JavaScript.
 */
export async function getTotalDays(
  year: number,
  month: number,
): Promise<DayDTO[]> {
  const sumCols = buildDayDetailAggSelect()
  const result = await client.execute({
    sql: `
      SELECT IDDate, ${sumCols}
      FROM Com_Main
      WHERE IDDate > 0
        AND CAST(SUBSTR(CAST(IDDate AS TEXT), 1, 4) AS INTEGER) = ?
        AND CAST(SUBSTR(CAST(IDDate AS TEXT), 5, 2) AS INTEGER) = ?
      GROUP BY IDDate
      ORDER BY IDDate ASC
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

//#region apps/web/src/features/Total_Cash/Total_Cash.types.ts
/**
 * This file contains TypeScript type definitions for the Total Cash hierarchy feature.
 * These types manually mirror the backend API types in apps/api/src/slices/Total_Cash/Total_Cash.types.ts
 * (no shared types package — project convention).
 *
 * Hierarchy shape: Total > Year > Month > Day
 * Columns: 32 numeric fields across 9 financial groups
 *          (Work, Sales, Bulk Sale, Expenses, Capital, Purchase, Purchase Bulk, Product, Product Bulk)
 *
 * Differences from the existing Total feature:
 * - Column group order: Work → Sales → Bulk → Expenses → Capital → Purchase → Purchase Bulk → Product → Product Bulk
 *   (Total uses Capital-first ordering)
 * - 32 columns (Com_MainCash) vs 67 (Com_Main)
 */
//#endregion

// ── Column Groups ──────

/**
 * Single column definition within a financial group.
 * `align` is always 'right' for numeric columns.
 */
export interface TotalColumnDef {
  key: string         // Matches Com_MainCash SQL column name (e.g. 'Stake_Paid')
  label: string        // Short display label (e.g. 'Equity')
  align: 'right'      // Numeric columns are right-aligned
}

/**
 * Column group — bundles related financial columns under a single header.
 * Muted styling for all-zero groups is computed dynamically at render time.
 */
export interface TotalColumnGroup {
  name: string                    // Display name (e.g. 'Capital')
  key: string                     // Group key (e.g. 'capital') for zero-check lookup
  columns: TotalColumnDef[]       // Member columns in render order
}

/**
 * COLUMN_GROUPS — 10 financial groups, 32 numeric columns total.
 * Group display order: Work → Sales → Bulk Sale → Expenses → Capital → Purchase → Purchase Bulk → Product → Product Bulk.
 *
 * - Work           (3)
 * - Sales          (3)
 * - Bulk Sale      (3)
 * - Expenses       (4)
 * - Capital        (11)
 * - Purchase       (2)
 * - Purchase Bulk  (1)
 * - Product        (3)
 * - Product Bulk   (2)
 *
 * Muted styling for all-zero groups is computed dynamically by the page
 * based on the loaded hierarchy data, not stored in this constant.
 */
export const COLUMN_GROUPS: TotalColumnGroup[] = [
  {
    name: 'Work',
    key: 'work',

    columns: [
      { key: 'Work_Cash',    label: 'Cash',    align: 'right' },
      { key: 'Work_ExpPaid', label: 'ExpPaid', align: 'right' },
      { key: 'Work_Paid',    label: 'Paid',    align: 'right' },
    ],
  },
  {
    name: 'Sales',
    key: 'sales',

    columns: [
      { key: 'Sale_Cash',    label: 'Cash',    align: 'right' },
      { key: 'Sale_ExpPaid', label: 'ExpPaid', align: 'right' },
      { key: 'Sale_Paid',    label: 'Paid',    align: 'right' },
    ],
  },
  {
    name: 'Bulk Sale',
    key: 'bulk',

    columns: [
      { key: 'Bulk_SaleCash',    label: 'SaleCash',    align: 'right' },
      { key: 'Bulk_SaleExpPaid', label: 'SaleExpPaid', align: 'right' },
      { key: 'Bulk_SalePaid',    label: 'SalePaid',    align: 'right' },
    ],
  },
  {
    name: 'Expenses',
    key: 'expenses',

    columns: [
      { key: 'Exp_DailyPaid',   label: 'DailyPaid',   align: 'right' },
      { key: 'Emp_Paid',      label: 'Emp Paid' },
      { key: 'Exp_MonthlyPaid', label: 'MonthlyPaid', align: 'right' },
      { key: 'Exp_YearlyPaid',  label: 'YearlyPaid',  align: 'right' },
    ],
  },
  {
    name: 'Capital',
    key: 'capital',

    columns: [
       { key: 'Cap_DebitPaid',      label: 'O.Debit',     align: 'right' },
       { key: 'Cap_CreditCash',     label: 'O.Credit',    align: 'right' },
       { key: 'Cap_AssetPaid',      label: 'AssetPaid',   align: 'right' },
       { key: 'Cap_ExpensePaid',    label: 'Cap.ExpPaid', align: 'right' },
       { key: 'Stake_InvestCash',   label: 'Stake Invest', align: 'right' },
       { key: 'Stake_InvestPaid', label: 'Stake Withdrawal', align: 'right' },
       { key: 'Stake_Paid',         label: 'Stake Paid', align: 'right' },
    ],
  },
  {
    name: 'Purchase',
    key: 'purchase',

    columns: [
      { key: 'Sale_PurchasePaid',    label: 'Paid',    align: 'right' },
      { key: 'Sale_PurchaseExpPaid', label: 'ExpPaid', align: 'right' },
    ],
  },
  {
    name: 'Purchase Bulk',
    key: 'purchaseBulk',

    columns: [
      { key: 'Bulk_PurchasePaid', label: 'Paid', align: 'right' },
    ],
  },
  {
    name: 'Product',
    key: 'product',

    columns: [
      { key: 'Prod_OpenStockPaid',  label: 'OpenStkPaid', align: 'right' },
      { key: 'Prod_DamagePaid',     label: 'DmgPaid',     align: 'right' },
      { key: 'Prod_CorrectionPaid', label: 'Corr.Paid',   align: 'right' },
    ],
  },
  {
    name: 'Product Bulk',
    key: 'prod.bulk',

    columns: [
      { key: 'Bulk_ProdOpenStockPaid',  label: 'OpenStkPaid', align: 'right' },
      { key: 'Bulk_ProdCorrectionPaid', label: 'Corr.Paid',   align: 'right' },
    ],
  },
]

// ── Shared Totals ──────

/**
 * ComMainCashTotalsDTO - Mirrors backend ComMainCashTotalsDTO.
 * Object with all 32 numeric column fields from Com_MainCash.
 * Keys match SQL column names exactly so raw query results map 1:1.
 *
 * Composition: 29 stored columns + 3 derived columns
 * (Work_Paid, Sale_Paid, Bulk_SalePaid)
 * computed in SQL views — never read from D1 storage directly.
 */
export interface ComMainCashTotalsDTO {
  // Capital (11)
  Cap_DebitPaid: number
  Cap_CreditCash: number
  Cap_AssetPaid: number
  Cap_ExpensePaid: number
   Stake_InvestCash: number
  Stake_InvestPaid: number
  Stake_Paid: number
  // Expenses (4)
  Exp_DailyPaid: number
  Emp_Paid: number
  Exp_MonthlyPaid: number
  Exp_YearlyPaid: number
  // Product (3)
  Prod_OpenStockPaid: number
  Prod_DamagePaid: number
  Prod_CorrectionPaid: number
  // Product Bulk (2)
  Bulk_ProdOpenStockPaid: number
  Bulk_ProdCorrectionPaid: number
  // Sales (5) — includes 1 derived column at the end
  Sale_Cash: number
  Sale_ExpPaid: number
  Sale_PurchasePaid: number
  Sale_PurchaseExpPaid: number
  Sale_Paid: number
  // Work (3) — includes 1 derived column at the end
  Work_Cash: number
  Work_ExpPaid: number
  Work_Paid: number
  // Bulk (4) — includes 1 derived column at the end
  Bulk_SaleCash: number
  Bulk_SaleExpPaid: number
  Bulk_PurchasePaid: number
  Bulk_SalePaid: number
}

// ── Hierarchy DTOs ──────

/**
 * MonthCashHierarchyDTO - Mirrors backend MonthCashHierarchyDTO.
 * One row per (year, month) aggregation from Com_MainCash_Month view.
 */
export interface MonthCashHierarchyDTO {
  year: number
  month: number                   // 1-12
  totals: ComMainCashTotalsDTO
}

/**
 * YearCashHierarchyDTO - Mirrors backend YearCashHierarchyDTO.
 * One row per year with its 12 months nested underneath.
 */
export interface YearCashHierarchyDTO {
  year: number
  totals: ComMainCashTotalsDTO
  months: MonthCashHierarchyDTO[]
}

/**
 * TotalCashHierarchyDTO - Mirrors backend TotalCashHierarchyDTO.
 * Top-level response: grand total + all years (with months nested).
 */
export interface TotalCashHierarchyDTO {
  total: ComMainCashTotalsDTO
  years: YearCashHierarchyDTO[]
}

// ── Day DTO ──────

/**
 * DayCashDTO - Mirrors backend DayCashDTO.
 * One row per day from Com_Main (lazy-loaded per month from /api/total-cash/days).
 * Date/wDay labels come from Com_Main (joined), not from Com_MainCash,
 * so every Com_Main date appears even when no cash rows exist.
 */
export interface DayCashDTO {
  idDate: number                  // INTEGER YYYYMMDD
  date: string                    // DD/MM/YYYY
  wDay: string                    // DD/MM/YYYY DayName (e.g. "15/06/2026 Mon")
  totals: ComMainCashTotalsDTO
}

// ── Page State ──────

/**
 * TotalCashPageState - UI state for the TotalCashPage tree table.
 *
 * - `expandedTotal`  — Whether the Total row is expanded (showing year rows)
 * - `expandedYears`  — Set of expanded year row IDs (year number)
 * - `expandedMonths` — Set of expanded month row keys (format: "YYYY-MM", e.g. "2026-06")
 * - `loadingDays`    — Set of month keys currently fetching day detail from the API
 * - `dayCache`       — Map of month key → already-loaded day rows, keyed by buildMonthKey()
 */
export interface TotalCashPageState {
  expandedTotal: boolean
  expandedYears: Set<number>
  expandedMonths: Set<string>
  loadingDays: Set<string>
  dayCache: Map<string, DayCashDTO[]>
  failedMonths: Set<string>
}

// ── Styles ──────

/**
 * TOTAL_CASH_TABLE_STYLES - Tailwind class constants for the TotalCashPage tree table.
 * Mirrors the TOTAL_TABLE_STYLES pattern from the Total feature (kept as a separate
 * constant to avoid cross-feature coupling — project convention is manual duplication).
 *
 * Designed for a manual <table> with horizontal scroll and a sticky left
 * date/level column. Numeric cells use `tabular-nums` for aligned digits.
 */
export const TOTAL_CASH_TABLE_STYLES = {
  // Layout
  container: 'space-y-3 sm:space-y-4 max-w-full overflow-x-hidden',
  pageHeader: '',
  scrollWrapper: 'overflow-auto max-h-[70vh] sm:max-h-[90vh] rounded-md border -mx-2 sm:mx-0 max-w-[100vw] sm:max-w-full',
  table: 'w-full border-collapse table-fixed',
  empty: 'p-8 text-center text-muted-foreground',

  // Scrollable day rows container inside a month expansion
  dayScrollCell: 'p-0 border-b border-r',
  dayScrollWrapper: 'overflow-y-auto max-h-[300px] overflow-x-auto',
  dayScrollTable: 'w-full border-collapse table-fixed',

  // Sticky header wrapper
  theadSticky: 'sticky top-0 z-30',

  // Column group header row (top of <thead>)
  groupHeader: 'text-center p-1.5 sm:p-2 font-semibold border-b border-r bg-muted/40 text-xs sm:text-sm',
  groupHeaderMuted: 'text-center p-1.5 sm:p-2 font-semibold border-b border-r bg-muted/40 text-xs sm:text-sm text-muted-foreground',
  levelHeader: 'sticky left-0 z-20 bg-muted/40 p-1.5 sm:p-2 font-semibold border-b border-r text-left min-w-[120px] sm:min-w-[200px] text-xs sm:text-sm',

  // Column header row (second row of <thead>)
  columnHeader: 'text-right p-1 sm:p-2 font-medium border-b border-r bg-background text-[10px] sm:text-xs whitespace-nowrap',
  columnHeaderSticky: 'sticky left-0 z-20 bg-background text-left p-1.5 sm:p-2 font-medium border-b border-r text-xs min-w-[120px] sm:min-w-[200px]',

  // Body cells
  cellNumeric: 'p-1 sm:p-2 text-right tabular-nums whitespace-nowrap border-b border-r text-xs sm:text-sm',
  cellNumericMuted: 'p-1 sm:p-2 text-right tabular-nums whitespace-nowrap border-b border-r text-muted-foreground text-xs sm:text-sm',
  cellSticky: 'sticky left-0 z-10 p-1 sm:p-2 whitespace-nowrap border-b border-r text-xs sm:text-sm',
  cellPlaceholder: 'p-1 sm:p-2 text-center text-muted-foreground border-b border-r text-xs sm:text-sm',

  // Row variants — level indicates the hierarchy position
  rowTotal: 'font-semibold bg-muted/60',
  rowTotalSticky: 'sticky left-0 z-10 bg-muted/60 font-semibold p-1.5 sm:p-2 cursor-pointer select-none border-b border-r text-xs sm:text-sm',
  rowYear: 'bg-muted/30 font-medium',
  rowYearSticky: 'sticky left-0 z-10 bg-muted/30 font-medium p-1.5 sm:p-2 cursor-pointer select-none border-b border-r text-xs sm:text-sm',
  rowMonth: '',
  rowMonthSticky: 'sticky left-0 z-10 bg-background p-1.5 sm:p-2 pl-4 sm:pl-8 cursor-pointer select-none border-b border-r text-xs sm:text-sm',
  rowDay: 'text-muted-foreground',
  rowDaySticky: 'sticky left-0 z-10 bg-background p-1.5 sm:p-2 pl-6 sm:pl-12 text-muted-foreground border-b border-r text-xs sm:text-sm',

  // Toggle indicator (▶ / ▼)
  toggle: 'inline-block w-3 sm:w-4 text-[10px] sm:text-xs',

  // Spinner placeholder for loading day cells
  loadingCell: 'p-1 sm:p-2 text-center text-muted-foreground italic border-b border-r text-xs sm:text-sm',
} as const

// ── Cash Day Detail Types ──────

/**
 * CashDayDetailDTO - All domain records for a single day (cash/paid only).
 */
export interface CashDayDetailDTO {
  idDate: number
  date: string
  wDay: string
  workOrders: CashWorkOrderDTO[]
  sales: CashSaleItemDTO[]
  bulkSales: CashBulkItemDTO[]
  expenses: CashExpItemDTO[]
  capitals: CashCapItemDTO[]
  purchases: CashPurchItemDTO[]
  products: CashProdItemDTO[]
  productBulks: CashBulkProdItemDTO[]
}

export interface CashWorkOrderDTO {
  idWork: number; idd: number; iddFormatted: string; idCustomer: number
  customerName: string; workCash: number; workExpPaid: number; workPaid: number
}

export interface CashSaleItemDTO {
  idSale: number; customerName: string; saleCash: number; saleExpPaid: number; salePaid: number
}

export interface CashBulkItemDTO {
  idBulk: number; customerName: string; bulkSaleCash: number; bulkSaleExpPaid: number; bulkSalePaid: number
}

export interface CashExpItemDTO {
  type: string; id: number; partyName: string; amount: number; paid: number
}

export interface CashCapItemDTO {
  type: string; id: number; partyName: string; amount: number; paid: number
}

export interface CashPurchItemDTO {
  type: string; id: number; supplierName: string; amount: number; paid: number
}

export interface CashProdItemDTO {
  type: string; id: number; supplierName: string; amount: number; paid: number
}

export interface CashBulkProdItemDTO {
  type: string; id: number; supplierName: string; amount: number; paid: number
}

// ── Modal State Types ──────

export interface CashDayDetailModalState {
  isOpen: boolean; idDate: number | null; loading: boolean; error: string | null
}

export interface CashWorkDetailModalState {
  isOpen: boolean; idWork: number | null; loading: boolean; error: string | null
}

export interface CashSaleDetailModalState {
  isOpen: boolean; idSale: number | null; loading: boolean; error: string | null
}

export interface CashBulkDetailModalState {
  isOpen: boolean; idBulk: number | null; loading: boolean; error: string | null
}

export interface CashExpDailyModalState { isOpen: boolean; idDaily: number | null; loading: boolean; error: string | null }
export interface CashExpMonthlyModalState { isOpen: boolean; idMonthly: number | null; loading: boolean; error: string | null }
export interface CashExpYearlyModalState { isOpen: boolean; idYearly: number | null; loading: boolean; error: string | null }

export interface CashCapAssetModalState { isOpen: boolean; idAsset: number | null; loading: boolean; error: string | null }
export interface CashCapEquityModalState { isOpen: boolean; idEquity: number | null; loading: boolean; error: string | null }
export interface CashCapExpenseModalState { isOpen: boolean; idExpense: number | null; loading: boolean; error: string | null }

export interface CashPurchDetailModalState { isOpen: boolean; idPurchase: number | null; loading: boolean; error: string | null }
export interface CashPurchBulkDetailModalState { isOpen: boolean; idPurchase: number | null; loading: boolean; error: string | null }
export interface CashProdOpenStockModalState { isOpen: boolean; idOpenStock: number | null; loading: boolean; error: string | null }
export interface CashProdDamageModalState { isOpen: boolean; idDamage: number | null; loading: boolean; error: string | null }
export interface CashProdCorrectionModalState { isOpen: boolean; idCorrection: number | null; loading: boolean; error: string | null }
export interface CashBulkProdOpenStockModalState { isOpen: boolean; idOpenStock: number | null; loading: boolean; error: string | null }
export interface CashBulkProdCorrectionModalState { isOpen: boolean; idCorrection: number | null; loading: boolean; error: string | null }

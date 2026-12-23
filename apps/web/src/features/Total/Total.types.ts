//#region apps/web/src/features/Total/Total.types.ts
/**
 * This file contains TypeScript type definitions for the Total hierarchy feature.
 * These types manually mirror the backend API types in apps/api/src/slices/Total/Total.types.ts
 * (no shared types package — project convention).
 *
 * Hierarchy shape: Total > Year > Month > Day
 * Columns: 61 numeric fields across 6 financial groups (Work, Sales, Bulk, Expenses, Product, Capital)
 */
//#endregion

// ── Column Groups ──────

/**
 * Single column definition within a financial group.
 * `align` is always 'right' for numeric columns.
 */
export interface TotalColumnDef {
  key: string         // Matches Com_Main SQL column name (e.g. 'Cap_Equity')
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
 * COLUMN_GROUPS — 9 financial groups, 61 numeric columns total.
 * Group display order: Work → Sales → Bulk Sale → Expenses → Capital → Purchase → Purchase Bulk → Product → Product Bulk.
 *
 * - Work           (7)
 * - Sales          (6)
 * - Bulk Sale      (6)
 * - Expenses       (11)
 * - Capital        (17)
 * - Purchase       (6)
 * - Purchase Bulk  (3)
 * - Product        (6)
 * - Product Bulk      (4)
 *
 * Muted styling for all-zero groups is computed dynamically by the page
 * based on the loaded hierarchy data, not stored in this constant.
 */
export const COLUMN_GROUPS: TotalColumnGroup[] = [
  {
    name: 'Work',
    key: 'work',

    columns: [
      { key: 'Work_Work',      label: 'Work',      align: 'right' },
      { key: 'Work_WorkPaid',  label: 'WorkPaid',  align: 'right' },
      { key: 'Work_WorkVat',   label: 'WorkVat',   align: 'right' },
      { key: 'Work_WorkExp',   label: 'WorkExp',   align: 'right' },
      { key: 'Work_WorkExpPaid', label: 'WorkExpPaid', align: 'right' },
      { key: 'Work_WorkCost',  label: 'WorkCost',  align: 'right' },
    ],
  },
  {
    name: 'Sales',
    key: 'sales',

    columns: [
      { key: 'Sale_Sale',         label: 'Sale',          align: 'right' },
      { key: 'Sale_SalePaid',     label: 'SalePaid',      align: 'right' },
      { key: 'Sale_SaleVat',      label: 'Vat',           align: 'right' },
      { key: 'Sale_SaleCost',     label: 'Cost',          align: 'right' },
      { key: 'Sale_SaleExp',      label: 'Exp',           align: 'right' },
      { key: 'Sale_SaleExpPaid',  label: 'ExpPaid',       align: 'right' },
    ],
  },
  {
    name: 'Bulk Sale',
    key: 'bulk',

    columns: [
      { key: 'Bulk_Sale',         label: 'Sale',        align: 'right' },
      { key: 'Bulk_SalePaid',     label: 'SalePaid',    align: 'right' },
      { key: 'Bulk_SaleVat',      label: 'SaleVat',     align: 'right' },
      { key: 'Bulk_SaleExp',      label: 'SaleExp',     align: 'right' },
      { key: 'Bulk_SaleExpPaid',  label: 'SaleExpPaid', align: 'right' },
      { key: 'Bulk_SaleCost',     label: 'SaleCost',    align: 'right' },
    ],
  },
  {
    name: 'Expenses',
    key: 'expenses',

    columns: [
      { key: 'Exp_Daily',         label: 'Daily',         align: 'right' },
      { key: 'Exp_DailyVat',      label: 'DailyVat',      align: 'right' },
      { key: 'Exp_DailyPaid',     label: 'DailyPaid',     align: 'right' },
      { key: 'Emp_Salary',        label: 'EmpSalary',     align: 'right' },
      { key: 'Emp_OverTime',      label: 'OverTime',      align: 'right' },
      { key: 'Emp_Old_Balance',   label: 'OldBal',        align: 'right' },
      { key: 'Emp_Extra',         label: 'Extra',         align: 'right' },
      { key: 'Emp_Producer',      label: 'Producer',      align: 'right' },
      { key: 'Emp_Director',      label: 'Director',      align: 'right' },
      { key: 'Emp_Executor',      label: 'Executor',      align: 'right' },
      { key: 'Emp_Helper',        label: 'Helper',        align: 'right' },
      { key: 'Emp_Commission',    label: 'Commission',    align: 'right' },
      { key: 'Emp_Paid',          label: 'EmpPaid',       align: 'right' },
      { key: 'Exp_Monthly',       label: 'Monthly',       align: 'right' },
      { key: 'Exp_MonthlyVat',    label: 'MonthVat',      align: 'right' },
      { key: 'Exp_MonthlyPaid',   label: 'MonthPaid',     align: 'right' },
      { key: 'Exp_Yearly',        label: 'Yearly',        align: 'right' },
      { key: 'Exp_YearlyVat',     label: 'YearVat',       align: 'right' },
      { key: 'Exp_YearlyPaid',    label: 'YearPaid',      align: 'right' },
    ],
  },
  {
    name: 'Capital',
    key: 'capital',

    columns: [
      { key: 'Cap_Debit',         label: 'O.Debit',       align: 'right' },
      { key: 'Cap_DebitPaid',     label: 'O.Deb.Paid',    align: 'right' },
      { key: 'Cap_Credit',        label: 'O.Credit',      align: 'right' },
      { key: 'Cap_CreditPaid',    label: 'O.Cred.Paid',   align: 'right' },
      { key: 'Cap_Asset',         label: 'Asset',         align: 'right' },
      { key: 'Cap_AssetVat',      label: 'AssetVat',      align: 'right' },
      { key: 'Cap_AssetPaid',     label: 'AssetPaid',     align: 'right' },
      { key: 'Stake_Invest',      label: 'Stake Invest',  align: 'right' },
      { key: 'Stake_InvestWithdrawal', label: 'Stake Withdrawal', align: 'right' },
      { key: 'Stake_InvestorProfit', label: 'Inv.Prof', align: 'right' },
      { key: 'Stake_PartnerProfit', label: 'Part.Prof', align: 'right' },
      { key: 'Stake_OwnerProfit', label: 'Owner.Prof', align: 'right' },
      { key: 'Stake_Paid',       label: 'Stake.Paid',    align: 'right' },
      { key: 'Cap_Expense',       label: 'Cap.Exp',       align: 'right' },
      { key: 'Cap_ExpenseVat',    label: 'Cap.ExpVat',    align: 'right' },
      { key: 'Cap_ExpensePaid',   label: 'Cap.ExpPaid',   align: 'right' },
    ],
  },
  {
    name: 'Purchase',
    key: 'purchase',

    columns: [
      { key: 'Sale_Purchase',     label: 'Purchase',      align: 'right' },
      { key: 'Sale_PurchasePaid', label: 'Paid',          align: 'right' },
      { key: 'Sale_PurchaseVat',  label: 'Vat',           align: 'right' },
      { key: 'Sale_PurchaseFOC',  label: 'FOC',           align: 'right' },
      { key: 'Sale_PurchaseExp',  label: 'Exp',           align: 'right' },
      { key: 'Sale_PurchaseExpPaid', label: 'ExpPaid',    align: 'right' },
    ],
  },
  {
    name: 'Purchase Bulk',
    key: 'purchaseBulk',

    columns: [
      { key: 'Bulk_Purchase',     label: 'Purchase',    align: 'right' },
      { key: 'Bulk_PurchasePaid', label: 'Paid',        align: 'right' },
      { key: 'Bulk_PurchaseVat',  label: 'Vat',         align: 'right' },
    ],
  },
  {
    name: 'Product',
    key: 'product',

    columns: [
      { key: 'Prod_OpenStock',      label: 'OpenStock',    align: 'right' },
      { key: 'Prod_OpenStockPaid',  label: 'OpenStkPaid',  align: 'right' },
      { key: 'Prod_Damage',         label: 'Damage',       align: 'right' },
      { key: 'Prod_DamagePaid',     label: 'DmgPaid',      align: 'right' },
      { key: 'Prod_Correction',     label: 'Correction',   align: 'right' },
      { key: 'Prod_CorrectionPaid', label: 'Corr.Paid',    align: 'right' },
    ],
  },
  {
    name: 'Product Bulk',
    key: 'bulkProd',

    columns: [
      { key: 'Bulk_ProdOpenStock',      label: 'OpenStock',   align: 'right' },
      { key: 'Bulk_ProdOpenStockPaid',  label: 'OpenStkPaid', align: 'right' },
      { key: 'Bulk_ProdCorrection',     label: 'Correction',  align: 'right' },
      { key: 'Bulk_ProdCorrectionPaid', label: 'Corr.Paid',   align: 'right' },
    ],
  },
]

// ── Shared Totals ──────

/**
 * ComMainTotalsDTO - Mirrors backend ComMainTotalsDTO.
 * Object with all numeric column fields from Com_Main.
 * Keys match SQL column names exactly so raw query results map 1:1.
 */
export interface ComMainTotalsDTO {
  // Capital
  Cap_Debit: number
  Cap_DebitExpense: number
  Cap_DebitPaid: number
  Cap_Credit: number
  Cap_CreditIncome: number
  Cap_CreditPaid: number
  Cap_Asset: number
  Cap_AssetVat: number
  Cap_AssetPaid: number
  Cap_Expense: number
  Cap_ExpenseVat: number
  Cap_ExpensePaid: number
  Cap_Income: number
  Cap_IncomeVat: number
  Cap_IncomePaid: number
  Stake_Invest: number
  Stake_InvestWithdrawal: number
  Stake_InvestorProfit: number
  Stake_PartnerProfit: number
  Stake_OwnerProfit: number
  Stake_Paid: number
  Cash_DepositIN: number
  Cash_DepositOut: number
  // Expenses
  Exp_Daily: number
  Exp_DailyVat: number
  Exp_DailyPaid: number
  Emp_Salary: number
  Emp_OverTime: number
  Emp_Old_Balance: number
  Emp_Extra: number
  Emp_Producer: number
  Emp_Director: number
  Emp_Executor: number
  Emp_Helper: number
  Emp_Commission: number
  Emp_Paid: number
  Exp_Monthly: number
  Exp_MonthlyVat: number
  Exp_MonthlyPaid: number
  Exp_Yearly: number
  Exp_YearlyVat: number
  Exp_YearlyPaid: number
  // Production
  Prod_OpenStock: number
  Prod_OpenStockPaid: number
  Prod_Damage: number
  Prod_DamagePaid: number
  Prod_Correction: number
  Prod_CorrectionPaid: number
  // Sales
  Sale_Sale: number
  Sale_SalePaid: number
  Sale_SaleVat: number
  Sale_SaleCost: number
  Sale_SaleExp: number
  Sale_SaleExpPaid: number
  Sale_Purchase: number
  Sale_PurchasePaid: number
  Sale_PurchaseVat: number
  Sale_PurchaseFOC: number
  Sale_PurchaseExp: number
  Sale_PurchaseExpPaid: number
  Bulk_Purchase: number
  Bulk_PurchasePaid: number
  Bulk_PurchaseVat: number
  // Product Bulk
  Bulk_ProdOpenStock: number
  Bulk_ProdOpenStockPaid: number
  Bulk_ProdCorrection: number
  Bulk_ProdCorrectionPaid: number
  // Work
  Work_Work: number
  Work_WorkPaid: number
  Work_WorkVat: number
  Work_WorkExp: number
  Work_WorkExpPaid: number
  Work_WorkCost: number
  // Bulk
  Bulk_Sale: number
  Bulk_SalePaid: number
  Bulk_SaleVat: number
  Bulk_SaleExp: number
  Bulk_SaleExpPaid: number
  Bulk_SaleCost: number
}

// ── Hierarchy DTOs ──────

/**
 * MonthHierarchyDTO - Mirrors backend MonthHierarchyDTO.
 * One row per (year, month) aggregation from Com_Main_Month view.
 */
export interface MonthHierarchyDTO {
  year: number
  month: number                   // 1-12
  totals: ComMainTotalsDTO
}

/**
 * YearHierarchyDTO - Mirrors backend YearHierarchyDTO.
 * One row per year with its 12 months nested underneath.
 */
export interface YearHierarchyDTO {
  year: number
  totals: ComMainTotalsDTO
  months: MonthHierarchyDTO[]
}

/**
 * TotalHierarchyDTO - Mirrors backend TotalHierarchyDTO.
 * Top-level response: grand total + all years (with months nested).
 */
export interface TotalHierarchyDTO {
  total: ComMainTotalsDTO
  years: YearHierarchyDTO[]
}

// ── Day DTO ──────

/**
 * DayDTO - Mirrors backend DayDTO.
 * One row per day from Com_Main (lazy-loaded per month from /api/total/days).
 */
export interface DayDTO {
  idDate: number                  // INTEGER YYYYMMDD
  date: string                    // DD/MM/YYYY
  wDay: string                    // DD/MM/YYYY DayName (e.g. "15/06/2026 Mon")
  totals: ComMainTotalsDTO
}

// ── Page State ──────

/**
 * TotalPageState - UI state for the TotalPage tree table.
 */
export interface TotalPageState {
  expandedTotal: boolean
  expandedYears: Set<number>
  expandedMonths: Set<string>
  loadingDays: Set<string>
  dayCache: Map<string, DayDTO[]>
  failedMonths: Set<string>
}

// ── Styles ──────

/**
 * TOTAL_TABLE_STYLES - Tailwind class constants for the TotalPage tree table.
 */
export const TOTAL_TABLE_STYLES = {
  container: 'space-y-3 sm:space-y-4 max-w-full overflow-x-hidden',
  pageHeader: '',
  scrollWrapper: 'overflow-auto max-h-[70vh] sm:max-h-[90vh] rounded-md border -mx-2 sm:mx-0 max-w-[100vw] sm:max-w-full',
  table: 'w-full border-collapse table-fixed',
  empty: 'p-8 text-center text-muted-foreground',
  dayScrollCell: 'p-0 border-b border-r',
  dayScrollWrapper: 'overflow-y-auto max-h-[300px] overflow-x-auto',
  dayScrollTable: 'w-full border-collapse table-fixed',
  theadSticky: 'sticky top-0 z-30',
  groupHeader: 'text-center p-1.5 sm:p-2 font-semibold border-b border-r bg-muted/40 text-xs sm:text-sm',
  groupHeaderMuted: 'text-center p-1.5 sm:p-2 font-semibold border-b border-r bg-muted/40 text-xs sm:text-sm text-muted-foreground',
  levelHeader: 'sticky left-0 z-20 bg-muted/40 p-1.5 sm:p-2 font-semibold border-b border-r text-left min-w-[120px] sm:min-w-[200px] text-xs sm:text-sm',
  columnHeader: 'text-right p-1 sm:p-2 font-medium border-b border-r bg-background text-[10px] sm:text-xs whitespace-nowrap',
  columnHeaderSticky: 'sticky left-0 z-20 bg-background text-left p-1.5 sm:p-2 font-medium border-b border-r text-xs min-w-[120px] sm:min-w-[200px]',
  cellNumeric: 'p-1 sm:p-2 text-right tabular-nums whitespace-nowrap border-b border-r text-xs sm:text-sm',
  cellNumericMuted: 'p-1 sm:p-2 text-right tabular-nums whitespace-nowrap border-b border-r text-muted-foreground text-xs sm:text-sm',
  cellSticky: 'sticky left-0 z-10 p-1 sm:p-2 whitespace-nowrap border-b border-r text-xs sm:text-sm',
  cellPlaceholder: 'p-1 sm:p-2 text-center text-muted-foreground border-b border-r text-xs sm:text-sm',
  rowTotal: 'font-semibold bg-muted/60',
  rowTotalSticky: 'sticky left-0 z-10 bg-muted/60 font-semibold p-1.5 sm:p-2 cursor-pointer select-none border-b border-r text-xs sm:text-sm',
  rowYear: 'bg-muted/30 font-medium',
  rowYearSticky: 'sticky left-0 z-10 bg-muted/30 font-medium p-1.5 sm:p-2 cursor-pointer select-none border-b border-r text-xs sm:text-sm',
  rowMonth: '',
  rowMonthSticky: 'sticky left-0 z-10 bg-background p-1.5 sm:p-2 pl-4 sm:pl-8 cursor-pointer select-none border-b border-r text-xs sm:text-sm',
  rowDay: 'text-muted-foreground',
  rowDaySticky: 'sticky left-0 z-10 bg-background p-1.5 sm:p-2 pl-6 sm:pl-12 text-muted-foreground border-b border-r text-xs sm:text-sm',
  toggle: 'inline-block w-3 sm:w-4 text-[10px] sm:text-xs',
  loadingCell: 'p-1 sm:p-2 text-center text-muted-foreground italic border-b border-r text-xs sm:text-sm',
} as const

// ── Modal State ──────

/**
 * DayDetailModalState - UI state for the day-detail modal.
 */
export interface DayDetailModalState {
  isOpen: boolean
  idDate: number | null
  loading: boolean
  error: string | null
}

/**
 * WorkOrderDetailModalState - UI state for the work-order-detail modal.
 */
export interface WorkOrderDetailModalState {
  isOpen: boolean
  idWork: number | null
  loading: boolean
  error: string | null
}

/**
 * SaleDetailModalState - UI state for the sale detail sheet modal.
 */
export interface SaleDetailModalState {
  isOpen: boolean
  idSale: number | null
  loading: boolean
  error: string | null
}

/**
 * BulkDetailModalState - UI state for the bulk detail sheet modal.
 */
export interface BulkDetailModalState {
  isOpen: boolean
  idBulk: number | null
  loading: boolean
  error: string | null
}

/** Expense modal states — one per sub-domain */
export interface ExpDailyDetailModalState { isOpen: boolean; idDaily: number | null; loading: boolean; error: string | null }
export interface ExpMonthlyDetailModalState { isOpen: boolean; idMonthly: number | null; loading: boolean; error: string | null }
export interface ExpYearlyDetailModalState { isOpen: boolean; idYearly: number | null; loading: boolean; error: string | null }

/** Capital modal states — one per sub-domain */
export interface TotalCapAssetDetailModalState { isOpen: boolean; idAsset: number | null; loading: boolean; error: string | null }
export interface TotalCapEquityDetailModalState { isOpen: boolean; idEquity: number | null; loading: boolean; error: string | null }
export interface TotalCapExpenseDetailModalState { isOpen: boolean; idExpense: number | null; loading: boolean; error: string | null }

/** Purchase modal states */
export interface PurchDetailModalState { isOpen: boolean; idPurchase: number | null; loading: boolean; error: string | null }
export interface PurchBulkDetailModalState { isOpen: boolean; idPurchase: number | null; loading: boolean; error: string | null }

/** Product modal states */
export interface ProdOpenStockDetailModalState { isOpen: boolean; idOpenStock: number | null; loading: boolean; error: string | null }
export interface ProdDamageDetailModalState { isOpen: boolean; idDamage: number | null; loading: boolean; error: string | null }
export interface ProdCorrectionDetailModalState { isOpen: boolean; idCorrection: number | null; loading: boolean; error: string | null }

/** Product Bulk modal states */
export interface BulkProdOpenStockDetailModalState { isOpen: boolean; idOpenStock: number | null; loading: boolean; error: string | null }
export interface BulkProdCorrectionDetailModalState { isOpen: boolean; idCorrection: number | null; loading: boolean; error: string | null }

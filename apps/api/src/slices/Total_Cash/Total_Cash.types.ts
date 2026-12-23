//#region apps/api/src/slices/Total_Cash/Total_Cash.types.ts
/**
 * This file contains TypeScript type definitions for the Total_Cash hierarchical
 * aggregation feature, including:
 * - ComMainCashTotalsDTO: All 32 numeric columns from Com_MainCash
 * - TotalCashHierarchyDTO / YearCashHierarchyDTO / MonthCashHierarchyDTO: Nested aggregation
 * - DayCashDTO: Per-day breakdown row
 * - ApiResponse: Standard API response wrapper
 * - COLUMN_GROUPS: Column ordering constant for 7 financial groups
 *                    (Work -> Sales -> Bulk -> Expenses -> Product Bulk -> Product -> Capital)
 */
//#endregion

// ── Column Groups ───────────────────────────────────────────────────────────────────

/**
 * Single column definition inside a COLUMN_GROUPS group.
 * `key` MUST match the SQL column name (and the matching DTO field).
 */
export interface ColumnDef {
  key: string
  label: string
}

/**
 * One financial group (e.g. Work, Sales, Capital).
 * `key` is a stable lowercase identifier used for lookups; `name` is the display label.
 */
export interface ColumnGroup {
  key: string
  name: string
  columns: ColumnDef[]
}

/**
 * Ordered list of all 7 financial groups, with all 32 numeric columns.
 * User-specified order: Work -> Sales -> Bulk -> Expenses -> Product Bulk -> Product -> Capital
 * Used by both API and frontend to keep column ordering consistent.
 */
export const COLUMN_GROUPS: ColumnGroup[] = [
  {
    key: 'work',
    name: 'Work',
    columns: [
      { key: 'Work_Cash',      label: 'Cash' },
      { key: 'Work_ExpPaid',   label: 'Exp Paid' },
      { key: 'Work_Paid',      label: 'Paid' },
    ],
  },
  {
    key: 'sales',
    name: 'Sales',
    columns: [
      { key: 'Sale_Cash',          label: 'Cash' },
      { key: 'Sale_ExpPaid',       label: 'Exp Paid' },
      { key: 'Sale_PurchasePaid',     label: 'Purch Paid' },
      { key: 'Sale_PurchaseExpPaid',  label: 'Purch Exp Paid' },
      { key: 'Sale_Paid',          label: 'Paid' },
    ],
  },
  {
    key: 'bulk',
    name: 'Bulk',
    columns: [
      { key: 'Bulk_SaleCash',      label: 'Sale Cash' },
      { key: 'Bulk_SaleExpPaid',   label: 'Sale Exp Paid' },
      { key: 'Bulk_PurchasePaid',  label: 'Purchase Paid' },
      { key: 'Bulk_SalePaid',      label: 'Sale Paid' },
    ],
  },
  {
    key: 'expenses',
    name: 'Expenses',
    columns: [
      { key: 'Exp_DailyPaid',   label: 'Daily Paid' },
      { key: 'Emp_Paid',      label: 'Emp Paid' },
      { key: 'Exp_MonthlyPaid', label: 'Monthly Paid' },
      { key: 'Exp_YearlyPaid',  label: 'Yearly Paid' },
    ],
  },
  {
    key: 'productBulk',
    name: 'Product Bulk',
    columns: [
      { key: 'Bulk_ProdOpenStockPaid',   label: 'Open Stock Paid' },
      { key: 'Bulk_ProdCorrectionPaid',  label: 'Correction Paid' },
    ],
  },
  {
    key: 'product',
    name: 'Product',
    columns: [
      { key: 'Prod_OpenStockPaid',   label: 'Open Stock Paid' },
      { key: 'Prod_DamagePaid',      label: 'Damage Paid' },
      { key: 'Prod_CorrectionPaid',  label: 'Correction Paid' },
    ],
  },
  {
    key: 'capital',
    name: 'Capital',
    columns: [
       { key: 'Cap_DebitPaid',        label: 'Old Debit Paid' },
       { key: 'Cap_CreditCash',       label: 'Old Credit Paid' },
       { key: 'Cap_AssetPaid',        label: 'Asset Paid' },
       { key: 'Cap_ExpensePaid',      label: 'Expense Paid' },
        { key: 'Stake_InvestCash',    label: 'Stake Invest' },
        { key: 'Stake_InvestPaid',     label: 'Stake Withdrawal' },
        { key: 'Stake_Paid',           label: 'Stake Paid' },
    ],
  },
]

// ── Shared Totals ───────────────────────────────────────────────────────────────────

/**
 * ComMainCashTotals DTO - All 32 numeric columns from Com_MainCash.
 * Keys match SQL column names exactly (PascalCase_underscore).
 * Used as the totals object inside TotalCashHierarchy / YearCashHierarchy /
 * MonthCashHierarchy / DayCashDTO.
 *
 * Composition: 29 stored columns + 3 derived columns (Work_Paid, Sale_Paid,
 *              Bulk_SalePaid) that are computed in SQL views.
 */
export interface ComMainCashTotalsDTO {
  // Work (3)
  Work_Cash: number
  Work_ExpPaid: number
  Work_Paid: number

  // Sales (5)
  Sale_Cash: number
  Sale_ExpPaid: number
  Sale_PurchasePaid: number
  Sale_PurchaseExpPaid: number
  Sale_Paid: number

  // Bulk (4)
  Bulk_SaleCash: number
  Bulk_SaleExpPaid: number
  Bulk_PurchasePaid: number
  Bulk_SalePaid: number

  // Expenses (4)
  Exp_DailyPaid: number
  Emp_Paid: number
  Exp_MonthlyPaid: number
  Exp_YearlyPaid: number

  // Product Bulk (2)
  Bulk_ProdOpenStockPaid: number
  Bulk_ProdCorrectionPaid: number

  // Product (3)
  Prod_OpenStockPaid: number
  Prod_DamagePaid: number
  Prod_CorrectionPaid: number

  // Capital (7)
  Cap_DebitPaid: number
  Cap_CreditCash: number
  Cap_AssetPaid: number
  Cap_ExpensePaid: number
  Stake_InvestCash: number
  Stake_InvestPaid: number
  Stake_Paid: number
}

// ── Hierarchy DTOs ──────────────────────────────────────────────────────────────────

/**
 * Month cash hierarchy node - a single month under a year.
 */
export interface MonthCashHierarchyDTO {
  year: number
  month: number
  totals: ComMainCashTotalsDTO
}

/**
 * Year cash hierarchy node - a single year under Total_Cash,
 * with its aggregated totals and nested months.
 */
export interface YearCashHierarchyDTO {
  year: number
  totals: ComMainCashTotalsDTO
  months: MonthCashHierarchyDTO[]
}

/**
 * Top-level Total_Cash hierarchy - the grand total across all years,
 * with the full list of years (each carrying their own months).
 */
export interface TotalCashHierarchyDTO {
  total: ComMainCashTotalsDTO
  years: YearCashHierarchyDTO[]
}

// ── Day DTOs ────────────────────────────────────────────────────────────────────────

/**
 * Day-level cash DTO - a single row from Com_Main LEFT JOIN Com_MainCash
 * for a given month.
 * `idDate` is the YYYYMMDD integer primary key from Com_Main;
 * `date` and `wDay` are pre-formatted text fields from Com_Main.
 */
export interface DayCashDTO {
  idDate: number
  date: string
  wDay: string
  totals: ComMainCashTotalsDTO
}

// ── Day Detail DTOs ──────────────────────────────────────────────────────────────────

/**
 * CashWorkOrderSummaryDTO — A work order row with cash/paid fields for the day detail.
 */
export interface CashWorkOrderSummaryDTO {
  idWork: number
  idd: number
  iddFormatted: string
  idCustomer: number
  customerName: string
  workCash: number
  workExpPaid: number
  workPaid: number
}

/**
 * CashSaleItemDTO — A sale row with cash/paid fields.
 */
export interface CashSaleItemDTO {
  idSale: number
  customerName: string
  saleCash: number
  saleExpPaid: number
  salePaid: number
}

/**
 * CashBulkItemDTO — A bulk sale row with cash/paid fields.
 */
export interface CashBulkItemDTO {
  idBulk: number
  customerName: string
  bulkSaleCash: number
  bulkSaleExpPaid: number
  bulkSalePaid: number
}

/**
 * CashExpItemDTO — An expense row with paid fields.
 */
export interface CashExpItemDTO {
  type: string           // 'daily' | 'monthly' | 'yearly'
  id: number
  partyName: string
  amount: number
  paid: number
}

/**
 * CashCapItemDTO — A capital row with paid fields.
 */
export interface CashCapItemDTO {
  type: string           // 'asset' | 'expense'
  id: number
  partyName: string
  amount: number
  paid: number
}

/**
 * CashPurchItemDTO — A purchase row with paid fields.
 */
export interface CashPurchItemDTO {
  type: string           // 'purchase' | 'bulk'
  id: number
  supplierName: string
  amount: number
  paid: number
}

/**
 * CashProdItemDTO — A product row with paid fields.
 */
export interface CashProdItemDTO {
  type: string           // 'openstock' | 'damage' | 'correction'
  id: number
  supplierName: string
  amount: number
  paid: number
}

/**
 * CashBulkProdItemDTO — A product bulk row with paid fields.
 */
export interface CashBulkProdItemDTO {
  type: string           // 'openstock' | 'correction'
  id: number
  supplierName: string
  amount: number
  paid: number
}

/**
 * CashDayDetailDTO — Composite day-detail response.
 * Contains all domain records for a single day, with cash/paid amounts only.
 */
export interface CashDayDetailDTO {
  idDate: number
  date: string
  wDay: string
  workOrders: CashWorkOrderSummaryDTO[]
  sales: CashSaleItemDTO[]
  bulkSales: CashBulkItemDTO[]
  expenses: CashExpItemDTO[]
  capitals: CashCapItemDTO[]
  purchases: CashPurchItemDTO[]
  products: CashProdItemDTO[]
  productBulks: CashBulkProdItemDTO[]
}



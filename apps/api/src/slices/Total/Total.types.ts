//#region apps/api/src/slices/Total/Total.types.ts
/**
 * This file contains TypeScript type definitions for the Total hierarchical
 * aggregation feature, including:
 * - ComMainTotalsDTO: All 67 numeric columns from Com_Main
 * - TotalHierarchyDTO / YearHierarchyDTO / MonthHierarchyDTO: Nested aggregation
 * - DayDTO: Per-day breakdown row
 * - ApiResponse: Standard API response wrapper
 * - COLUMN_GROUPS: Column ordering constant for 7 financial groups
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
 * One financial group (e.g. Capital, Expenses).
 * `key` is a stable lowercase identifier used for lookups; `name` is the display label.
 */
export interface ColumnGroup {
  key: string
  name: string
  columns: ColumnDef[]
}

/**
 * Ordered list of all 6 financial groups, with all 61 numeric columns.
 * Used by both API and frontend to keep column ordering consistent.
 */
export const COLUMN_GROUPS: ColumnGroup[] = [
  {
    key: 'capital',
    name: 'Capital',
    columns: [
      { key: 'Cap_Debit',           label: 'Old Debit' },
      { key: 'Cap_DebitPaid',       label: 'Old Debit Paid' },
      { key: 'Cap_Credit',          label: 'Old Credit' },
      { key: 'Cap_CreditPaid',      label: 'Old Credit Paid' },
      { key: 'Cap_Asset',           label: 'Asset' },
      { key: 'Cap_AssetVat',        label: 'Asset VAT' },
      { key: 'Cap_AssetPaid',       label: 'Asset Paid' },
      { key: 'Stake_Invest',        label: 'Stake Invest' },
      { key: 'Stake_InvestWithdrawal', label: 'Stake Withdrawal' },
      { key: 'Stake_InvestorProfit', label: 'Investor Profit' },
      { key: 'Stake_PartnerProfit', label: 'Partner Profit' },
      { key: 'Stake_OwnerProfit',   label: 'Owner Profit' },
      { key: 'Stake_Paid',          label: 'Stake Paid' },
      { key: 'Cap_Expense',         label: 'Expense' },
      { key: 'Cap_ExpenseVat',      label: 'Expense VAT' },
      { key: 'Cap_ExpensePaid',     label: 'Expense Paid' },
    ],
  },
  {
    key: 'expenses',
    name: 'Expenses',
    columns: [
      { key: 'Exp_Daily',       label: 'Daily' },
      { key: 'Exp_DailyVat',    label: 'Daily VAT' },
      { key: 'Exp_DailyPaid',   label: 'Daily Paid' },
      { key: 'Emp_Salary',      label: 'Emp Salary' },
      { key: 'Emp_OverTime',    label: 'Emp OverTime' },
      { key: 'Emp_Old_Balance', label: 'Emp Old Bal' },
      { key: 'Emp_Extra',       label: 'Emp Extra' },
      { key: 'Emp_Producer',    label: 'Emp Producer' },
      { key: 'Emp_Director',    label: 'Emp Director' },
      { key: 'Emp_Executor',    label: 'Emp Executor' },
      { key: 'Emp_Helper',      label: 'Emp Helper' },
      { key: 'Emp_Commission',  label: 'Emp Commission' },
      { key: 'Emp_Paid',        label: 'Emp Paid' },
      { key: 'Exp_Monthly',     label: 'Monthly' },
      { key: 'Exp_MonthlyVat',  label: 'Monthly VAT' },
      { key: 'Exp_MonthlyPaid', label: 'Monthly Paid' },
      { key: 'Exp_Yearly',      label: 'Yearly' },
      { key: 'Exp_YearlyVat',   label: 'Yearly VAT' },
      { key: 'Exp_YearlyPaid',  label: 'Yearly Paid' },
    ],
  },
  {
    key: 'production',
    name: 'Production',
    columns: [
      { key: 'Prod_OpenStock',       label: 'Open Stock' },
      { key: 'Prod_OpenStockPaid',   label: 'Open Stock Paid' },
      { key: 'Prod_Damage',          label: 'Damage' },
      { key: 'Prod_DamagePaid',      label: 'Damage Paid' },
      { key: 'Prod_Correction',      label: 'Correction' },
      { key: 'Prod_CorrectionPaid',  label: 'Correction Paid' },
    ],
  },
  {
    key: 'sales',
    name: 'Sales',
    columns: [
      { key: 'Sale_Sale',          label: 'Sale' },
      { key: 'Sale_SalePaid',      label: 'Sale Paid' },
      { key: 'Sale_SaleVat',       label: 'VAT' },
      { key: 'Sale_SaleCost',      label: 'Cost' },
      { key: 'Sale_SaleExp',       label: 'Exp' },
      { key: 'Sale_SaleExpPaid',   label: 'Exp Paid' },
      { key: 'Sale_Purchase',      label: 'Purchase' },
      { key: 'Sale_PurchasePaid',  label: 'Purchase Paid' },
      { key: 'Sale_PurchaseVat',      label: 'Purch VAT' },
      { key: 'Sale_PurchaseFOC',      label: 'Purch FOC' },
      { key: 'Sale_PurchaseExp',      label: 'Purch Exp' },
      { key: 'Sale_PurchaseExpPaid',  label: 'Purch Exp Paid' },
      { key: 'Bulk_Purchase',     label: 'Bulk Purch' },
      { key: 'Bulk_PurchasePaid', label: 'Bulk Purch Paid' },
      { key: 'Bulk_PurchaseVat',     label: 'Bulk Purch VAT' },
    ],
  },
  {
    key: 'bulkProd',
    name: 'Product Bulk',
    columns: [
      { key: 'Bulk_ProdOpenStock',       label: 'Open Stock' },
      { key: 'Bulk_ProdOpenStockPaid',   label: 'Open Stock Paid' },
      { key: 'Bulk_ProdCorrection',      label: 'Correction' },
      { key: 'Bulk_ProdCorrectionPaid',  label: 'Correction Paid' },
    ],
  },
  {
    key: 'work',
    name: 'Work',
    columns: [
      { key: 'Work_Work',       label: 'Work' },
      { key: 'Work_WorkPaid',   label: 'Work Paid' },
      { key: 'Work_WorkVat',    label: 'Work VAT' },
      { key: 'Work_WorkExp',    label: 'Work Exp' },
      { key: 'Work_WorkExpPaid',label: 'Work Exp Paid' },
      { key: 'Work_WorkCost',   label: 'Work Cost' },
    ],
  },
  {
    key: 'bulk',
    name: 'Bulk',
    columns: [
      { key: 'Bulk_Sale',         label: 'Sale' },
      { key: 'Bulk_SalePaid',     label: 'Sale Paid' },
      { key: 'Bulk_SaleVat',      label: 'Sale VAT' },
      { key: 'Bulk_SaleExp',      label: 'Sale Exp' },
      { key: 'Bulk_SaleExpPaid',  label: 'Sale Exp Paid' },
      { key: 'Bulk_SaleCost',     label: 'Sale Cost' },
    ],
  },
]

// ── Shared Totals ───────────────────────────────────────────────────────────────────

/**
 * ComMainTotals DTO - All 61 numeric columns from Com_Main.
 * Keys match SQL column names exactly (PascalCase_underscore).
 * Used as the totals object inside TotalHierarchy / YearHierarchy / MonthHierarchy / DayDTO.
 */
export interface ComMainTotalsDTO {
  // Capital (23)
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

  // Expenses (11 + 12 Emp detail = 21, but Exp_Emp removed)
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

  // Production (6)
  Prod_OpenStock: number
  Prod_OpenStockPaid: number
  Prod_Damage: number
  Prod_DamagePaid: number
  Prod_Correction: number
  Prod_CorrectionPaid: number

  // Sales (20)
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

  // Product Bulk (4)
  Bulk_ProdOpenStock: number
  Bulk_ProdOpenStockPaid: number
  Bulk_ProdCorrection: number
  Bulk_ProdCorrectionPaid: number

  // Work (7)
  Work_Work: number
  Work_WorkPaid: number
  Work_WorkVat: number
  Work_WorkExp: number
  Work_WorkExpPaid: number
  Work_WorkCost: number

  // Bulk (7)
  Bulk_Sale: number
  Bulk_SalePaid: number
  Bulk_SaleVat: number
  Bulk_SaleExp: number
  Bulk_SaleExpPaid: number
  Bulk_SaleCost: number

}

// ── Hierarchy DTOs ──────────────────────────────────────────────────────────────────

/**
 * Month hierarchy node - a single month under a year.
 */
export interface MonthHierarchyDTO {
  year: number
  month: number
  totals: ComMainTotalsDTO
}

/**
 * Year hierarchy node - a single year under Total,
 * with its aggregated totals and nested months.
 */
export interface YearHierarchyDTO {
  year: number
  totals: ComMainTotalsDTO
  months: MonthHierarchyDTO[]
}

/**
 * Top-level Total hierarchy - the grand total across all years,
 * with the full list of years (each carrying their own months).
 */
export interface TotalHierarchyDTO {
  total: ComMainTotalsDTO
  years: YearHierarchyDTO[]
}

// ── Day DTOs ────────────────────────────────────────────────────────────────────────

/**
 * Day-level DTO - a single row from Com_Main for a given month.
 * `idDate` is the YYYYMMDD integer primary key;
 * `date` and `wDay` are pre-formatted text fields from Com_Main.
 */
export interface DayDTO {
  idDate: number
  date: string
  wDay: string
  totals: ComMainTotalsDTO
}

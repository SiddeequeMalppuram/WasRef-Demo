//#region apps/web/src/features/Exp/Exp.types.ts
/**
 * Expense-specific type definitions for the standalone Exp feature.
 * Mirrors apps/api/src/slices/Exp/Exp.types.ts.
 *
 * Covers 3 sub-domains (Daily, Monthly, Yearly) plus unified day-level table.
 */
//#endregion

// ── Unified Day-Item DTO ──────

/** Expense type discriminator for the merged Expenses table */
export type ExpType = 'daily' | 'monthly' | 'yearly'

/** Unified day-item row for the merged Expenses table (one row per expense record) */
export interface ExpItemDTO {
  type: ExpType
  id: number
  idd: number
  partyName: string
  amount: number
  discount: number
  paid: number
  vat: number
  vAmount: number
  finalized: number
}

/** Day-level detail with all expense items for a single IDDate */
export interface ExpensesDetailDTO {
  idDate: number
  date: string
  wDay: string
  items: ExpItemDTO[]
}

// ── Lookup ──────

/** Lookup data for categories, descriptions, and sub-descriptions */
export interface ExpLookup {
  idCategory?: number
  idDescription?: number
  idDescriptionSub?: number
  category?: string
  description?: string
  descriptionSub?: string
}

// ── Exp_Daily Types ──────

/** Full daily expense record (master) */
export interface ExpDailyDetailDTO {
  idDaily: number; idd: number; iddFormatted: string; idPaid: number
  idLogin: number; loginName: string; idCashier: number; cashierName: string
  idCategory: number
  idSupplier: number; categoryName: string
  supplierName: string; billNo: string | null
  amount: number; vAmount: number; discount: number; total: number; paid: number; balance: number; vat: number
  finalized: number; pending: number; return_: number; pay: number
}

/** Input for creating a daily expense record */
export interface CreateExpDailyInput {
  idCategory?: number | null
  idd: number
  idPaid: number
  idLogin?: number
  idBatch?: number
  idCashier?: number
  idSupplier: number
  billNo?: string | null
  vat?: number
  amount?: number
  vAmount?: number
  discount?: number
  total?: number
  paid?: number
  balance?: number
  finalized?: number
  pending?: number
  return_?: number
  pay?: number
}

/** Input for updating a daily expense record (PATCH) */
export interface UpdateExpDailyInput {
  idd?: number; idPaid?: number; idCashier?: number; idCategory?: number | null; idSupplier?: number; billNo?: string | null
  vat?: number; amount?: number; vAmount?: number; discount?: number; total?: number; paid?: number; balance?: number; finalized?: number
}

/** Daily sub-item detail (description, qty, rate, amount, vat) */
export interface ExpDailySubDetailDTO {
  idDailySub: number; idDaily: number; idDescriptionSub: number; descriptionName: string
  vatSub: number; vAmountSub: number; qty: number; rate: number; amountSub: number
}

/** Input for creating a daily sub item */
export interface CreateExpDailySubInput {
  idDaily: number; idDescriptionSub: number; vatSub?: number; vAmountSub?: number
  qty?: number; rate?: number; amountSub?: number
}

/** Input for updating a daily sub item (PATCH) */
export interface UpdateExpDailySubInput {
  idDescriptionSub?: number; vatSub?: number; vAmountSub?: number
  qty?: number; rate?: number; amountSub?: number
}

/** Daily cash payment record */
export interface ExpDailyCashDTO {
  idDailyCash: number; idDaily: number; idLogin: number; idCashier: number; idPaid: number; paid: number
}

/** Input for creating a daily cash payment */
export interface CreateExpDailyCashInput {
  idDaily: number; idLogin: number; idCashier: number; idPaid?: number; paid?: number
}

/** Input for updating a daily cash payment (PATCH) */
export interface UpdateExpDailyCashInput { paid?: number }

// ── Exp_Monthly Types (category/sub/cash model — mirrors Exp_Daily) ──────

/** Full monthly expense record (master — aggregate keyed by IDMonth; no Finalized column) */
export interface ExpMonthlyDetailDTO {
  idMonthly: number; idMonth: number; idMonthFormatted: string
  idd: number; iddFormatted: string
  idCashier: number; cashierName: string
  idPaid: number; idPaidFormatted: string
  idLogin: number; loginName: string
  idCategory: number; categoryName: string
  amount: number; vAmount: number; discount: number; total: number; paid: number; balance: number
}

/** Input for creating a monthly expense record */
export interface CreateExpMonthlyInput {
  idMonth: number
  idd?: number | null
  idCashier?: number | null
  idPaid?: number | null
  idLogin?: number
  idCategory?: number | null
  amount?: number
  vAmount?: number
  discount?: number
  total?: number
  paid?: number
  balance?: number
}

/** Input for updating a monthly expense record (PATCH) */
export interface UpdateExpMonthlyInput {
  idd?: number | null
  idCashier?: number | null
  idPaid?: number | null
  idCategory?: number | null
  amount?: number
  vAmount?: number
  discount?: number
  total?: number
  paid?: number
  balance?: number
}

/** Monthly sub-item detail (line: supplier/bill/description/vat/amounts/paid per IDD) */
export interface ExpMonthlySubDetailDTO {
  idMonthlySub: number; idMonthly: number; idd: number; iddFormatted: string
  idPaid: number; idCashier: number; cashierName: string
  idSupplier: number; supplierName: string; idLogin: number
  billNo: string | null
  idDescription: number; descriptionName: string
  vat: number; amountSub: number; vAmountSub: number; discountSub: number
  totalSub: number; paidSub: number; balanceSub: number
  finalized: number
}

/** Input for creating a monthly sub item */
export interface CreateExpMonthlySubInput {
  idMonthly: number
  idd: number
  idPaid: number
  idCashier?: number
  idSupplier: number
  idLogin?: number
  billNo?: string | null
  idDescription: number
  vat?: number
  amountSub?: number
  vAmountSub?: number
  discountSub?: number
  totalSub?: number
  paidSub?: number
  balanceSub?: number
  finalized?: number
}

/** Input for updating a monthly sub item (PATCH) */
export interface UpdateExpMonthlySubInput {
  idPaid?: number; idCashier?: number; idSupplier?: number; billNo?: string | null
  idDescription?: number; vat?: number; amountSub?: number; vAmountSub?: number
  discountSub?: number; totalSub?: number; paidSub?: number; balanceSub?: number
  finalized?: number
}

/** Monthly cash payment log record */
export interface ExpMonthlyCashDTO {
  idMonthlyCash: number; idMonthlySub: number
  idd: number; idUpdate: number; idPaid: number; idLogin: number; idCashier: number
  monthlyPaid: number
}

/** Input for creating a monthly cash payment */
export interface CreateExpMonthlyCashInput {
  idMonthlySub: number; idLogin: number; idCashier: number; idPaid?: number; monthlyPaid?: number
}

/** Input for updating a monthly cash payment (PATCH) */
export interface UpdateExpMonthlyCashInput { monthlyPaid?: number }

// ── Exp_Yearly Types (category/sub/cash model — mirrors Exp_Monthly, year-based IDYear) ──────

/** Full yearly expense record (master — aggregate keyed by IDYear; no Finalized column) */
export interface ExpYearlyDetailDTO {
  idYearly: number; idYear: number; idYearFormatted: string
  idd: number; iddFormatted: string
  idCashier: number; cashierName: string
  idPaid: number; idPaidFormatted: string
  idLogin: number; loginName: string
  idCategory: number; categoryName: string
  amount: number; vAmount: number; discount: number; total: number; paid: number; balance: number
}

/** Input for creating a yearly expense record */
export interface CreateExpYearlyInput {
  idYear: number
  idd?: number | null
  idCashier?: number | null
  idPaid?: number | null
  idLogin?: number
  idCategory?: number | null
  amount?: number
  vAmount?: number
  discount?: number
  total?: number
  paid?: number
  balance?: number
}

/** Input for updating a yearly expense record (PATCH) */
export interface UpdateExpYearlyInput {
  idd?: number | null
  idCashier?: number | null
  idPaid?: number | null
  idCategory?: number | null
  amount?: number
  vAmount?: number
  discount?: number
  total?: number
  paid?: number
  balance?: number
}

/** Yearly sub-item detail (line: supplier/bill/description/vat/amounts/paid per IDD) */
export interface ExpYearlySubDetailDTO {
  idYearlySub: number; idYearly: number; idd: number; iddFormatted: string
  idPaid: number; idCashier: number; cashierName: string
  idSupplier: number; supplierName: string; idLogin: number
  billNo: string | null
  idDescription: number; descriptionName: string
  vat: number; amountSub: number; vAmountSub: number; discountSub: number
  totalSub: number; paidSub: number; balanceSub: number
  finalized: number
}

/** Input for creating a yearly sub item */
export interface CreateExpYearlySubInput {
  idYearly: number
  idd: number
  idPaid: number
  idCashier?: number
  idSupplier: number
  idLogin?: number
  billNo?: string | null
  idDescription: number
  vat?: number
  amountSub?: number
  vAmountSub?: number
  discountSub?: number
  totalSub?: number
  paidSub?: number
  balanceSub?: number
  finalized?: number
}

/** Input for updating a yearly sub item (PATCH) */
export interface UpdateExpYearlySubInput {
  idPaid?: number; idCashier?: number; idSupplier?: number; billNo?: string | null
  idDescription?: number; vat?: number; amountSub?: number; vAmountSub?: number
  discountSub?: number; totalSub?: number; paidSub?: number; balanceSub?: number
  finalized?: number
}

/** Yearly cash payment log record */
export interface ExpYearlyCashDTO {
  idYearlyCash: number; idYearlySub: number
  idd: number; idUpdate: number; idPaid: number; idLogin: number; idCashier: number
  yearlyPaid: number
}

/** Input for creating a yearly cash payment */
export interface CreateExpYearlyCashInput {
  idYearlySub: number; idLogin: number; idCashier: number; idPaid?: number; yearlyPaid?: number
}

/** Input for updating a yearly cash payment (PATCH) */
export interface UpdateExpYearlyCashInput { yearlyPaid?: number }

// ── Exp_Employee Types ──────

export interface ExpEmployeeDetailDTO {
  idEmployee: number
  idd: number
  iddFormatted: string
  idLogin: number
  loginName: string
  idResources: number
  resourcesName: string
  description: string | null
  producer: number
  director: number
  executor: number
  helper: number
  commission: number
  extra: number
  oldBalance: number
  finalized: number
}

export interface CreateExpEmployeeInput {
  idd: number
  idLogin?: number
  idResources: number
  description?: string | null
  producer?: number
  director?: number
  executor?: number
  helper?: number
  commission?: number
  extra?: number
  oldBalance?: number
  finalized?: number
}

export interface UpdateExpEmployeeInput {
  idd?: number
  idResources?: number
  description?: string | null
  producer?: number
  director?: number
  executor?: number
  helper?: number
  commission?: number
  extra?: number
  oldBalance?: number
  finalized?: number
}

export interface ExpEmployeeCashDTO {
  idEmployeeCash: number
  idLogin: number
  idBatch: number
  idCashier: number
  idPaid: number
  idEmployee: number
  paid: number
}

export interface CreateExpEmployeeCashInput {
  idEmployee: number
  idLogin: number
  idBatch?: number
  idCashier: number
  idPaid?: number
  paid?: number
}

export interface UpdateExpEmployeeCashInput {
  paid?: number
}

// ── Exp_EmpSalary Types ──────

export interface ExpEmpSalaryDetailDTO {
  idEmpSalary: number
  idd: number
  iddFormatted: string
  idLogin: number
  loginName: string
  idResources: number
  resourcesName: string
  description: string | null
  startIdd: number | null
  endIdd: number | null
  days: number
  salary: number
  finalized: number
}

export interface CreateExpEmpSalaryInput {
  idd: number
  idLogin?: number
  idResources: number
  description?: string | null
  startIdd?: number | null
  endIdd?: number | null
  salary?: number
  finalized?: number
}

export interface UpdateExpEmpSalaryInput {
  idd?: number
  idResources?: number
  description?: string | null
  startIdd?: number | null
  endIdd?: number | null
  salary?: number
  finalized?: number
}

// ── Exp_EmpOverTime Types ──────

export interface ExpEmpOverTimeDetailDTO {
  idEmpOverTime: number
  idd: number
  iddFormatted: string
  idLogin: number
  loginName: string
  idResources: number
  resourcesName: string
  description: string | null
  hours: number
  overTime: number
  finalized: number
}

export interface CreateExpEmpOverTimeInput {
  idd: number
  idLogin?: number
  idResources: number
  description?: string | null
  hours?: number
  overTime?: number
  finalized?: number
}

export interface UpdateExpEmpOverTimeInput {
  idd?: number
  idResources?: number
  description?: string | null
  hours?: number
  overTime?: number
  finalized?: number
}

// ── Exp_EmpPaid Types ──────

export interface ExpEmpPaidDetailDTO {
  idEmpPaid: number
  idd: number
  iddFormatted: string
  idLogin: number
  loginName: string
  idPaid: number
  idCashier: number
  cashierName: string
  idResources: number
  resourcesName: string
  description: string | null
  paid: number
  finalized: number
}

export interface CreateExpEmpPaidInput {
  idd: number
  idLogin?: number
  idPaid: number
  idCashier?: number
  idResources: number
  description?: string | null
  paid?: number
  finalized?: number
}

export interface UpdateExpEmpPaidInput {
  idd?: number
  idPaid?: number
  idCashier?: number
  idResources?: number
  description?: string | null
  paid?: number
  finalized?: number
}

// ── Exp_EmpCash Types (append-only event log for Exp_EmpPaid) ──────

export interface ExpEmpCashDetailDTO {
  idEmpCash: number
  idEmpPaid: number
  idd: number
  idUpdate: number
  idPaid: number
  idLogin: number
  loginName: string
  idCashier: number
  cashierName: string
  empPaid: number
}

// ── Exp_EmployeeIDD Types (now sourced from Com_Main Emp_* columns) ──────

/** Per-day aggregate sourced from Com_Main Emp_* columns (IDDate is PK) — Balance = Total - Paid */
export interface ExpEmployeeIDDDTO {
  idd: number
  salary: number
  overTime: number
  oldBalance: number
  extra: number
  producer: number
  director: number
  executor: number
  helper: number
  commission: number
  paid: number
}

export interface ExpEmployeeColumnDef { key: string; label: string; align: 'left' | 'center' | 'right' }

export const EXP_EMPLOYEE_COLUMNS: ExpEmployeeColumnDef[] = [
  { key: 'idEmployee', label: '#', align: 'left' },
  { key: 'resourcesName', label: 'Employee', align: 'left' },
  { key: 'description', label: 'Description', align: 'left' },
  { key: 'amount', label: 'Amount', align: 'right' },
  { key: 'paid', label: 'Paid', align: 'right' },
  { key: 'finalized', label: 'Finalized', align: 'center' },
]

export const EXP_EMPLOYEE_CASH_COLUMNS: ExpEmployeeColumnDef[] = [
  { key: 'idEmployeeCash', label: '#', align: 'left' },
  { key: 'paid', label: 'Paid', align: 'right' },
]

// ── Column Definitions ──────

/** Column definition for expense tables (key, label, alignment, optional compute function) */
export interface ExpColumnDef { key: string; label: string; align: 'left' | 'center' | 'right'; compute?: (row: Record<string, unknown>) => number }

/** Unified day-level columns for the merged Expenses table */
export const EXPENSES_COLUMNS: ExpColumnDef[] = [
  { key: 'type',      label: 'Type',     align: 'left' },
  { key: 'id',        label: '#',        align: 'left' },
  { key: 'partyName', label: 'Party',    align: 'left' },
  { key: 'amount',    label: 'Amount',   align: 'right' },
  { key: 'discount',  label: 'Disc',     align: 'right' },
  { key: 'paid',      label: 'Paid',     align: 'right' },
  { key: 'vat',       label: 'VAT%',     align: 'right' },
  { key: 'vAmount',   label: 'VAT Amt',  align: 'right' },
  { key: 'finalized', label: 'Finalized', align: 'right' },
]

export const EXP_DAILY_SUB_COLUMNS: ExpColumnDef[] = [
  { key: 'action',          label: 'Action',      align: 'left' },
  { key: 'descriptionName', label: 'Description', align: 'left' },
  { key: 'qty',             label: 'Qty',         align: 'right' },
  { key: 'rate',            label: 'Rate',        align: 'right' },
  { key: 'amount',          label: 'Amount',      align: 'right' },
  { key: 'vat',             label: 'VAT%',        align: 'right' },
  { key: 'vAmountSub',      label: 'VAT Amt',     align: 'right' },
]

export const EXP_MONTHLY_OVERTIME_COLUMNS: ExpColumnDef[] = [
  { key: 'action',      label: 'Action',      align: 'left' },
  { key: 'description', label: 'Description', align: 'left' },
  { key: 'qty',         label: 'Qty',         align: 'right' },
  { key: 'rate',        label: 'Rate',        align: 'right' },
  { key: 'amount',      label: 'Amount',      align: 'right' },
]

export const EXP_YEARLY_SUB_COLUMNS: ExpColumnDef[] = [
  { key: 'action',          label: 'Action',      align: 'left' },
  { key: 'descriptionName', label: 'Description', align: 'left' },
  { key: 'qty',             label: 'Qty',         align: 'right' },
  { key: 'rate',            label: 'Rate',        align: 'right' },
  { key: 'amount',          label: 'Amount',      align: 'right' },
  { key: 'discount',        label: 'Disc',        align: 'right' },
  { key: 'vat',             label: 'VAT%',        align: 'right' },
  { key: 'vAmountSub',      label: 'VAT Amt',     align: 'right' },
]
// ── Main Table Columns (Com_Main expense columns) ──────

/** Com_Main expense columns for the ExpPage main table. Keys match SQL column names; labels strip the `Exp_` prefix. */
export const EXPENSE_MAIN_COLUMNS: ExpColumnDef[] = [
  { key: 'idDate',       label: 'IDDate',     align: 'left' },
  { key: 'Exp_Daily',    label: 'Amount',     align: 'right', compute: (r) => (Number(r.Exp_Daily) || 0) + (Number(r.Exp_DailyVat) || 0) },
  { key: 'Exp_DailyPaid', label: 'Paid',      align: 'right' },
  { key: 'Exp_Emp',       label: 'Amount',    align: 'right', compute: (r) => (Number(r.Emp_Salary) || 0) + (Number(r.Emp_OverTime) || 0) + (Number(r.Emp_Extra) || 0) + (Number(r.Emp_Producer) || 0) + (Number(r.Emp_Director) || 0) + (Number(r.Emp_Executor) || 0) + (Number(r.Emp_Helper) || 0) + (Number(r.Emp_Commission) || 0) },
  { key: 'Exp_EmpPaid',   label: 'Paid',      align: 'right', compute: (r) => Number(r.Emp_Paid) || 0 },
  { key: 'Exp_Monthly',    label: 'Amount',    align: 'right', compute: (r) => (Number(r.Exp_Monthly) || 0) + (Number(r.Exp_MonthlyVat) || 0) },
  { key: 'Exp_MonthlyPaid', label: 'Paid',     align: 'right' },
  { key: 'Exp_Yearly',      label: 'Amount',   align: 'right', compute: (r) => (Number(r.Exp_Yearly) || 0) + (Number(r.Exp_YearlyVat) || 0) },
  { key: 'Exp_YearlyPaid',  label: 'Paid',     align: 'right' },
]

/** A colored column group (Daily / Emp / Monthly / Yearly) in the ExpPage main table. */
export interface ExpMainColumnGroup {
  key: string          // stable group key
  name: string         // display label for the group band
  headerClass: string  // Tailwind bg color class for the group header band
  columns: ExpColumnDef[]
}

/** Colored groups for the ExpPage main table. Columns reuse EXPENSE_MAIN_COLUMNS definitions. */
export const EXPENSE_MAIN_GROUPS: ExpMainColumnGroup[] = [
  {
    key: 'daily',
    name: 'Daily',
    headerClass: 'bg-sky-500/25',
    columns: [
      { key: 'Exp_Daily',    label: 'Amount',     align: 'center', compute: (r) => (Number(r.Exp_Daily) || 0) + (Number(r.Exp_DailyVat) || 0) },
      { key: 'Exp_DailyPaid', label: 'Paid',      align: 'center' },
      { key: 'Exp_DailyBal', label: 'Balance',    align: 'center', compute: (r) => ((Number(r.Exp_Daily) || 0) + (Number(r.Exp_DailyVat) || 0)) - (Number(r.Exp_DailyPaid) || 0) },
    ],
  },
  {
    key: 'emp',
    name: 'Emp',
    headerClass: 'bg-violet-500/25',
    columns: [
      { key: 'Exp_Emp',     label: 'Amount', align: 'center', compute: (r) => (Number(r.Emp_Salary) || 0) + (Number(r.Emp_OverTime) || 0) + (Number(r.Emp_Extra) || 0) + (Number(r.Emp_Producer) || 0) + (Number(r.Emp_Director) || 0) + (Number(r.Emp_Executor) || 0) + (Number(r.Emp_Helper) || 0) + (Number(r.Emp_Commission) || 0) },
      { key: 'Exp_EmpPaid', label: 'Paid',   align: 'center', compute: (r) => Number(r.Emp_Paid) || 0 },
      { key: 'Exp_EmpBal',  label: 'Balance', align: 'center', compute: (r) => ((Number(r.Emp_Salary) || 0) + (Number(r.Emp_OverTime) || 0) + (Number(r.Emp_Extra) || 0) + (Number(r.Emp_Producer) || 0) + (Number(r.Emp_Director) || 0) + (Number(r.Emp_Executor) || 0) + (Number(r.Emp_Helper) || 0) + (Number(r.Emp_Commission) || 0)) - (Number(r.Emp_Paid) || 0) },
    ],
  },
  {
    key: 'monthly',
    name: 'Monthly',
    headerClass: 'bg-emerald-500/25',
    columns: [
      { key: 'Exp_Monthly',    label: 'Amount',    align: 'center', compute: (r) => (Number(r.Exp_Monthly) || 0) + (Number(r.Exp_MonthlyVat) || 0) },
      { key: 'Exp_MonthlyPaid', label: 'Paid',     align: 'center' },
      { key: 'Exp_MonthlyBal', label: 'Balance',   align: 'center', compute: (r) => ((Number(r.Exp_Monthly) || 0) + (Number(r.Exp_MonthlyVat) || 0)) - (Number(r.Exp_MonthlyPaid) || 0) },
    ],
  },
  {
    key: 'yearly',
    name: 'Yearly',
    headerClass: 'bg-amber-500/25',
    columns: [
      { key: 'Exp_Yearly',      label: 'Amount',   align: 'center', compute: (r) => (Number(r.Exp_Yearly) || 0) + (Number(r.Exp_YearlyVat) || 0) },
      { key: 'Exp_YearlyPaid',  label: 'Paid',     align: 'center' },
      { key: 'Exp_YearlyBal',  label: 'Balance',   align: 'center', compute: (r) => ((Number(r.Exp_Yearly) || 0) + (Number(r.Exp_YearlyVat) || 0)) - (Number(r.Exp_YearlyPaid) || 0) },
    ],
  },
]

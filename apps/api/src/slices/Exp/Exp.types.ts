//#region apps/api/src/slices/Exp/Exp.types.ts
/**
 * Expense type definitions for the standalone Exp slice.
 *
 * Covers 3 sub-domains:
 * - Exp_Daily   (daily operational expenses)
 * - Exp_Monthly (salary/overhead)
 * - Exp_Yearly  (annual contracts)
 *
 * Each has: detail DTO, update input, sub-item DTO/inputs, payment/cash DTO/inputs.
 * Mirrors apps/api/src/slices/Total/TotalExp/TotalExp.types.ts.
 */
//#endregion

// ── Unified Day-Item DTO ──────

export type ExpType = 'daily' | 'monthly' | 'yearly'

export interface ExpItemDTO {
  type: ExpType
  id: number                      // primary key of the expense row
  idd: number                     // date
  partyName: string               // supplier name (daily/yearly) or resource name (monthly)
  amount: number                  // TAM or (Salary+Extra+OverTime) for monthly
  discount: number                // 0 for monthly
  paid: number
  vat: number                     // VAT%
  vAmount: number                 // VAT amount
  finalized: number               // Finalized
}

export interface ExpensesDetailDTO {
  idDate: number
  date: string
  wDay: string
  items: ExpItemDTO[]
}

// ── Exp_Daily Types ──────

export interface ExpDailyDetailDTO {
  idDaily: number
  idd: number
  iddFormatted: string
  idPaid: number
  idLogin: number
  loginName: string
  idCashier: number
  cashierName: string
  idCategory: number
  idSupplier: number
  categoryName: string
  supplierName: string
  billNo: string | null
  amount: number
  vAmount: number
  discount: number
  total: number
  paid: number
  balance: number
  vat: number
  finalized: number
  pending: number
  return_: number
  pay: number
}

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

export interface UpdateExpDailyInput {
  idd?: number
  idPaid?: number
  idCashier?: number
  idCategory?: number | null
  idSupplier?: number
  billNo?: string | null
  vat?: number
  amount?: number
  vAmount?: number
  discount?: number
  total?: number
  paid?: number
  balance?: number
  finalized?: number
}

export interface CreateExpDailyCategoryInput {
  category: string
}

export interface UpdateExpDailyCategoryInput {
  category?: string
}

export interface CreateExpDailyDescriptionSubInput {
  descriptionSub: string
}

export interface UpdateExpDailyDescriptionSubInput {
  descriptionSub?: string
}

export interface ExpDailySubDetailDTO {
  idDailySub: number
  idDaily: number
  idDescriptionSub: number
  descriptionName: string
  vatSub: number
  vAmountSub: number
  qty: number
  rate: number
  amountSub: number
}

export interface CreateExpDailySubInput {
  idDaily: number
  idDescriptionSub: number
  vatSub?: number
  vAmountSub?: number
  qty?: number
  rate?: number
  amountSub?: number
}

export interface UpdateExpDailySubInput {
  idDescriptionSub?: number
  vatSub?: number
  vAmountSub?: number
  qty?: number
  rate?: number
  amountSub?: number
}

export interface ExpDailyCashDTO {
  idDailyCash: number
  idDaily: number
  idLogin: number
  idCashier: number
  idPaid: number
  paid: number
}

export interface CreateExpDailyCashInput {
  idDaily: number
  idLogin: number
  idCashier: number
  idPaid?: number
  paid?: number
}

export interface UpdateExpDailyCashInput {
  paid?: number
}

// ── Exp_Monthly Types (category/sub/cash model — mirrors Exp_Daily) ──────

export interface ExpMonthlyDetailDTO {
  idMonthly: number
  idMonth: number
  idMonthFormatted: string
  idd: number
  iddFormatted: string
  idCashier: number
  cashierName: string
  idPaid: number
  idPaidFormatted: string
  idLogin: number
  loginName: string
  idCategory: number
  categoryName: string
  amount: number
  vAmount: number
  discount: number
  total: number
  paid: number
  balance: number
}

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

export interface ExpMonthlySubDetailDTO {
  idMonthlySub: number
  idMonthly: number
  idd: number
  iddFormatted: string
  idPaid: number
  idCashier: number
  cashierName: string
  idSupplier: number
  supplierName: string
  idLogin: number
  billNo: string | null
  idDescription: number
  descriptionName: string
  vat: number
  amountSub: number
  vAmountSub: number
  discountSub: number
  totalSub: number
  paidSub: number
  balanceSub: number
  finalized: number
}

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

export interface UpdateExpMonthlySubInput {
  idPaid?: number
  idCashier?: number
  idSupplier?: number
  billNo?: string | null
  idDescription?: number
  vat?: number
  amountSub?: number
  vAmountSub?: number
  discountSub?: number
  totalSub?: number
  paidSub?: number
  balanceSub?: number
  finalized?: number
}

export interface ExpMonthlyCashDTO {
  idMonthlyCash: number
  idMonthlySub: number
  idd: number
  idUpdate: number
  idPaid: number
  idLogin: number
  idCashier: number
  monthlyPaid: number
}

export interface CreateExpMonthlyCashInput {
  idMonthlySub: number
  idLogin: number
  idCashier: number
  idPaid?: number
  monthlyPaid?: number
}

export interface UpdateExpMonthlyCashInput {
  monthlyPaid?: number
}

export interface CreateExpMonthlyCategoryInput {
  category: string
}

export interface UpdateExpMonthlyCategoryInput {
  category?: string
}

export interface CreateExpMonthlyDescriptionSubInput {
  descriptionSub: string
}

export interface UpdateExpMonthlyDescriptionSubInput {
  descriptionSub?: string
}

// ── Exp_Yearly Types (category/sub/cash model — mirrors Exp_Monthly, year-based IDYear) ──────

export interface ExpYearlyDetailDTO {
  idYearly: number
  idYear: number
  idYearFormatted: string
  idd: number
  iddFormatted: string
  idCashier: number
  cashierName: string
  idPaid: number
  idPaidFormatted: string
  idLogin: number
  loginName: string
  idCategory: number
  categoryName: string
  amount: number
  vAmount: number
  discount: number
  total: number
  paid: number
  balance: number
}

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

export interface ExpYearlySubDetailDTO {
  idYearlySub: number
  idYearly: number
  idd: number
  iddFormatted: string
  idPaid: number
  idCashier: number
  cashierName: string
  idSupplier: number
  supplierName: string
  idLogin: number
  billNo: string | null
  idDescription: number
  descriptionName: string
  vat: number
  amountSub: number
  vAmountSub: number
  discountSub: number
  totalSub: number
  paidSub: number
  balanceSub: number
  finalized: number
}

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

export interface UpdateExpYearlySubInput {
  idPaid?: number
  idCashier?: number
  idSupplier?: number
  billNo?: string | null
  idDescription?: number
  vat?: number
  amountSub?: number
  vAmountSub?: number
  discountSub?: number
  totalSub?: number
  paidSub?: number
  balanceSub?: number
  finalized?: number
}

export interface ExpYearlyCashDTO {
  idYearlyCash: number
  idYearlySub: number
  idd: number
  idUpdate: number
  idPaid: number
  idLogin: number
  idCashier: number
  yearlyPaid: number
}

export interface CreateExpYearlyCashInput {
  idYearlySub: number
  idLogin: number
  idCashier: number
  idPaid?: number
  yearlyPaid?: number
}

export interface UpdateExpYearlyCashInput {
  yearlyPaid?: number
}

export interface CreateExpYearlyCategoryInput {
  category: string
}

export interface UpdateExpYearlyCategoryInput {
  category?: string
}

export interface CreateExpYearlyDescriptionSubInput {
  descriptionSub: string
}

export interface UpdateExpYearlyDescriptionSubInput {
  descriptionSub?: string
}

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

/** Per-day aggregate sourced from Com_Main Emp_* columns (IDDate is PK) — OldBalance = Amount - Paid, Balance = Total - Paid */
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

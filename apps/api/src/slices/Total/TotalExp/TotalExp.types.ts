//#region apps/api/src/slices/Total/TotalExp/TotalExp.types.ts
/**
 * Expense-specific type definitions.
 *
 * Covers 3 sub-domains:
 * - Exp_Daily   (daily operational expenses)
 * - Exp_Monthly (salary/overhead)
 * - Exp_Yearly  (annual contracts)
 *
 * Each has: detail DTO, update input, sub-item DTO/inputs, payment/cash DTO/inputs.
 * Plus a unified ExpItemDTO for the day-level merged table.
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
  idSupplier: number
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

export interface UpdateExpDailyInput {
  idd?: number
  idPaid?: number
  idSupplier?: number
  vat?: number
  amount?: number
  vAmount?: number
  discount?: number
  total?: number
  paid?: number
  balance?: number
  finalized?: number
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

export interface UpdateExpMonthlyInput {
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

// ── Exp_Yearly Types ──────

export interface ExpYearlyDetailDTO {
  idYearly: number
  idd: number
  iddFormatted: string
  idPaid: number
  idLogin: number
  loginName: string
  idCashier: number
  cashierName: string
  idSupplier: number
  supplierName: string
  billNo: string | null
  vat: number
  amount: number
  vAmount: number
  discount: number
  total: number
  paid: number
  balance: number
  finalized: number
  pending: number
  return_: number
  pay: number
}

export interface UpdateExpYearlyInput {
  idd?: number
  idPaid?: number
  idCashier?: number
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

export interface ExpYearlySubDetailDTO {
  idYearlySub: number
  idYearly: number
  idDescriptionSub: number
  descriptionName: string
  vat: number
  vAmountSub: number
  qty: number
  rate: number
  amount: number
  evAmountSub?: number | null
}

export interface CreateExpYearlySubInput {
  idYearly: number
  idDescriptionSub: number
  vat?: number
  vAmountSub?: number
  qty?: number
  rate?: number
  amount?: number
  evAmountSub?: number | null
}

export interface UpdateExpYearlySubInput {
  idDescriptionSub?: number
  vat?: number
  vAmountSub?: number
  qty?: number
  rate?: number
  amount?: number
  evAmountSub?: number | null
}

export interface ExpYearlyCashDTO {
  idYearlyCash: number
  idYearly: number
  idd: number
  idUpdate: number
  idPaid: number
  idLogin: number
  idCashier: number
  yearlyPaid: number
  paid: number
}

export interface CreateExpYearlyCashInput {
  idYearly: number
  idd?: number
  idUpdate?: number
  idLogin: number
  idCashier: number
  idPaid?: number
  yearlyPaid?: number
  paid?: number
}

export interface UpdateExpYearlyCashInput {
  yearlyPaid?: number
  paid?: number
}

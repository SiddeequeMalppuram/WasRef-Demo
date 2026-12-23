//#region apps/web/src/features/Total/TotalDayDetail/TotalExp/TotalExp.types.ts
/**
 * Expense-specific type definitions for the frontend.
 * Mirrors apps/api/src/slices/Total/TotalExp/TotalExp.types.ts
 *
 * Covers 3 sub-domains (Daily, Monthly, Yearly) plus unified day-level table.
 */
//#endregion

// ── Unified Day-Item DTO ──────

export type ExpType = 'daily' | 'monthly' | 'yearly'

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

export interface ExpensesDetailDTO {
  idDate: number
  date: string
  wDay: string
  items: ExpItemDTO[]
}

// ── Exp_Daily Types ──────

export interface ExpDailyDetailDTO {
  idDaily: number; idd: number; iddFormatted: string; idPaid: number
  idLogin: number; loginName: string; idCashier: number; cashierName: string
  idSupplier: number; supplierName: string; billNo: string | null
  amount: number; vAmount: number; discount: number; total: number; paid: number; balance: number; vat: number
  finalized: number; pending: number; return_: number; pay: number
}

export interface UpdateExpDailyInput {
  idd?: number; idPaid?: number; idSupplier?: number; vat?: number; amount?: number; vAmount?: number; discount?: number; total?: number; paid?: number; balance?: number; finalized?: number
}

export interface ExpDailySubDetailDTO {
  idDailySub: number; idDaily: number; idDescriptionSub: number; descriptionName: string
  vatSub: number; vAmountSub: number; qty: number; rate: number; amountSub: number
}

export interface CreateExpDailySubInput {
  idDaily: number; idDescriptionSub: number; vatSub?: number; vAmountSub?: number
  qty?: number; rate?: number; amountSub?: number
}

export interface UpdateExpDailySubInput {
  idDescriptionSub?: number; vatSub?: number; vAmountSub?: number
  qty?: number; rate?: number; amountSub?: number
}

export interface ExpDailyCashDTO {
  idDailyCash: number; idDaily: number; idLogin: number; idCashier: number; idPaid: number; paid: number
}

export interface CreateExpDailyCashInput {
  idDaily: number; idLogin: number; idCashier: number; idPaid?: number; paid?: number
}

export interface UpdateExpDailyCashInput { paid?: number }

// ── Exp_Monthly Types ──────

export interface ExpMonthlyDetailDTO {
  idMonthly: number; idd: number; iddFormatted: string
  idLogin: number; loginName: string; idCashier: number; cashierName: string
  idResources: number; resourcesName: string; idMonth: number
  description: string | null; mExp: number; empl: number
  salary: number; extra: number; overTime: number; vat: number; vAmount: number
  finalized: number
}

export interface UpdateExpMonthlyInput {
  idd?: number; idResources?: number; salary?: number; extra?: number
  overTime?: number; vat?: number; vAmount?: number; finalized?: number
}

export interface ExpMonthlyOverTimeDetailDTO {
  idOverTime: number; idMonthly: number; idDescription: number; descriptionName: string
  qty: number; rate: number; discount: number; amount: number
}

export interface CreateExpMonthlyOverTimeInput {
  idMonthly: number; idDescription: number; qty?: number; rate?: number; discount?: number; amount?: number
}

export interface UpdateExpMonthlyOverTimeInput {
  idDescription?: number; qty?: number; rate?: number; discount?: number; amount?: number
}

export interface ExpMonthlyPaidDTO {
  idMonthlyPaid: number; idMonthly: number; paid: number
  idLogin: number; idCashier: number; idPaid: number; description: string | null
}

export interface CreateExpMonthlyPaidInput {
  idMonthly: number; idLogin: number; idCashier: number; idPaid?: number; paid?: number; description?: string | null
}

export interface UpdateExpMonthlyPaidInput { paid?: number; description?: string | null }

// ── Exp_Yearly Types ──────

export interface ExpYearlyDetailDTO {
  idYearly: number; idd: number; iddFormatted: string; idPaid: number
  idLogin: number; loginName: string; idCashier: number; cashierName: string
  idSupplier: number; supplierName: string; billNo: string | null
  tam: number; discount: number; vat: number; vAmount: number; paid: number
  finalized: number; pending: number; return_: number; pay: number
}

export interface UpdateExpYearlyInput {
  idd?: number; idPaid?: number; idSupplier?: number; tam?: number; discount?: number
  vat?: number; vAmount?: number; paid?: number; finalized?: number
}

export interface ExpYearlySubDetailDTO {
  idYearlySub: number; idYearly: number; idDescription: number; descriptionName: string
  vat: number; vAmountSub: number; qty: number; rate: number; discount: number; amount: number
}

export interface CreateExpYearlySubInput {
  idYearly: number; idDescription: number; vat?: number; vAmountSub?: number
  qty?: number; rate?: number; discount?: number; amount?: number
}

export interface UpdateExpYearlySubInput {
  idDescription?: number; vat?: number; vAmountSub?: number
  qty?: number; rate?: number; discount?: number; amount?: number
}

export interface ExpYearlyCashDTO {
  idYearlyCash: number; idYearly: number; idLogin: number; idCashier: number; idPaid: number; paid: number
}

export interface CreateExpYearlyCashInput {
  idYearly: number; idLogin: number; idCashier: number; idPaid?: number; paid?: number
}

export interface UpdateExpYearlyCashInput { paid?: number }

// ── Modal State Types ──────

export interface ExpDailyDetailModalState { isOpen: boolean; idDaily: number | null; loading: boolean; error: string | null }
export interface ExpMonthlyDetailModalState { isOpen: boolean; idMonthly: number | null; loading: boolean; error: string | null }
export interface ExpYearlyDetailModalState { isOpen: boolean; idYearly: number | null; loading: boolean; error: string | null }

// ── Column Definitions ──────

export interface ExpColumnDef { key: string; label: string; align: 'left' | 'center' | 'right' }

/** Unified day-level columns for the merged Expenses table in DayDetailModal */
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
  { key: 'action',          label: 'Action',    align: 'left' },
  { key: 'descriptionName', label: 'Description', align: 'left' },
  { key: 'qty',             label: 'Qty',       align: 'right' },
  { key: 'rate',            label: 'Rate',      align: 'right' },
  { key: 'amountSub',       label: 'Amount',    align: 'right' },
  { key: 'vatSub',          label: 'VAT%',      align: 'right' },
  { key: 'vAmountSub',      label: 'VAT Amt',   align: 'right' },
]

export const EXP_MONTHLY_OVERTIME_COLUMNS: ExpColumnDef[] = [
  { key: 'action',          label: 'Action',    align: 'left' },
  { key: 'descriptionName', label: 'Description', align: 'left' },
  { key: 'qty',             label: 'Qty',       align: 'right' },
  { key: 'rate',            label: 'Rate',      align: 'right' },
  { key: 'amount',          label: 'Amount',    align: 'right' },
  { key: 'discount',        label: 'Disc',      align: 'right' },
]

export const EXP_YEARLY_SUB_COLUMNS: ExpColumnDef[] = [
  { key: 'action',          label: 'Action',    align: 'left' },
  { key: 'descriptionName', label: 'Description', align: 'left' },
  { key: 'qty',             label: 'Qty',       align: 'right' },
  { key: 'rate',            label: 'Rate',      align: 'right' },
  { key: 'amount',          label: 'Amount',    align: 'right' },
  { key: 'discount',        label: 'Disc',      align: 'right' },
  { key: 'vat',             label: 'VAT%',      align: 'right' },
  { key: 'vAmountSub',      label: 'VAT Amt',   align: 'right' },
]

//#region apps/web/src/features/Exp/TabExp/shared/utils.ts
/**
 * Shared helpers for the TabExp compact forms.
 *
 * Keeps the sub-line recalculation rules identical to the desktop tables
 * (ExpDailySubTable / ExpMonthlySubTable) so the mobile payloads stay in sync.
 */
//#endregion

/** Parse a possibly formatted numeric value ("1,200.50") into a number. */
export function parseNum(v: unknown): number {
  return Number(String(v ?? '').replace(/,/g, '')) || 0
}

/** 10000 + 12 + 01 style IDD label (DD/MM/YY). */
export function iddOptionLabel(idd: number): string {
  const s = String(idd ?? '')
  if (s.length !== 8) return s
  return `${s.slice(6, 8)}/${s.slice(4, 6)}/${s.slice(2, 4)}`
}

/** Month bounds (StartIDD / EndIDD) for a given IDD. */
export function monthBounds(idd: number): { startIdd: number; endIdd: number } {
  const y = Math.floor(idd / 10000)
  const m = Math.floor((idd % 10000) / 100)
  const startIdd = y * 10000 + m * 100 + 1
  const days = new Date(y, m, 0).getDate()
  const endIdd = y * 10000 + m * 100 + days
  return { startIdd, endIdd }
}

// -- Exp_Daily sub line --------

export interface DailySubForm {
  idDescriptionSub: number
  qty: number
  rate: number
  amountSub: number
  vatSub: number
  vAmountSub: number
}

/** Round to the default 2-decimal money format (avoids float noise like 80.00000000001). */
export function round2(v: number): number {
  return Math.round((Number(v) || 0) * 100) / 100
}

export function blankDailySub(vat = 0): DailySubForm {
  return { idDescriptionSub: 0, qty: 1, rate: 0, amountSub: 0, vatSub: vat, vAmountSub: 0 }
}

export function recalcDailySub(prev: DailySubForm): DailySubForm {
  const amountSub = round2(prev.qty * prev.rate)
  return { ...prev, amountSub, vAmountSub: round2((amountSub * prev.vatSub) / 100) }
}

export function recalcDailySubAmount(prev: DailySubForm, amountSub: number): DailySubForm {
  const rate = prev.qty > 0 ? round2(amountSub / prev.qty) : 0
  return { ...prev, amountSub: round2(amountSub), rate, vAmountSub: round2((amountSub * prev.vatSub) / 100) }
}

export function dailySubTotal(sub: DailySubForm): number {
  return sub.amountSub + sub.vAmountSub
}

// -- Exp_Monthly / Exp_Yearly sub line --------

export interface MonthlySubForm {
  idSupplier: number
  idDescription: number
  billNo: string
  vat: number
  amountSub: number
  vAmountSub: number
  discountSub: number
  totalSub: number
  paidSub: number
  balanceSub: number
  finalized: boolean
}

export function blankMonthlySub(vat = 0): MonthlySubForm {
  return {
    idSupplier: 0,
    idDescription: 0,
    billNo: '',
    vat,
    amountSub: 0,
    vAmountSub: 0,
    discountSub: 0,
    totalSub: 0,
    paidSub: 0,
    balanceSub: 0,
    finalized: false,
  }
}

export function recalcMonthlySub(prev: MonthlySubForm): MonthlySubForm {
  const vAmountSub = (prev.amountSub * prev.vat) / 100
  const totalSub = prev.amountSub + vAmountSub - prev.discountSub
  const balanceSub = totalSub - prev.paidSub
  return { ...prev, vAmountSub, totalSub, balanceSub }
}

// -- Exp_Employee master --------

export function employeeAmount(master: {
  producer: number
  director: number
  executor: number
  helper: number
  commission: number
  extra: number
}): number {
  return (
    master.producer +
    master.director +
    master.executor +
    master.helper +
    master.commission +
    master.extra
  )
}

/** Total for a Com_Main Emp_* per-day aggregate row. */
export function empIddTotal(rec: {
  salary: number
  overTime: number
  extra: number
  producer: number
  director: number
  executor: number
  helper: number
  commission: number
}): number {
  return (
    (rec.salary ?? 0) +
    (rec.overTime ?? 0) +
    (rec.extra ?? 0) +
    (rec.producer ?? 0) +
    (rec.director ?? 0) +
    (rec.executor ?? 0) +
    (rec.helper ?? 0) +
    (rec.commission ?? 0)
  )
}

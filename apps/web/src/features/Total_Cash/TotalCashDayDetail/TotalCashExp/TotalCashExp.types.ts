//#region apps/web/src/features/Total_Cash/TotalCashDayDetail/TotalCashExp/TotalCashExp.types.ts
/**
 * Type definitions for the Total Cash expense drill-down.
 */
//#endregion

export const CASH_EXP_COLUMNS = [
  { key: 'type', label: 'Type', align: 'left' as const },
  { key: 'partyName', label: 'Party', align: 'left' as const },
  { key: 'amount', label: 'Amount', align: 'right' as const },
  { key: 'paid', label: 'Paid', align: 'right' as const },
]

export interface CashExpDTO {
  id: number
  type: string
  partyName: string
  amount: number
  paid: number
  date: string
}

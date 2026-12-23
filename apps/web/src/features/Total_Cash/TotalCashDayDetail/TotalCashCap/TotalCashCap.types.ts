//#region apps/web/src/features/Total_Cash/TotalCashDayDetail/TotalCashCap/TotalCashCap.types.ts
/**
 * Type definitions for the Total Cash capital drill-down.
 */
//#endregion

export const CASH_CAP_COLUMNS = [
  { key: 'type', label: 'Type', align: 'left' as const },
  { key: 'partyName', label: 'Party', align: 'left' as const },
  { key: 'amount', label: 'Amount', align: 'right' as const },
  { key: 'paid', label: 'Paid', align: 'right' as const },
]

export interface CashCapDTO {
  id: number
  type: string
  partyName: string
  amount: number
  paid: number
  date: string
}

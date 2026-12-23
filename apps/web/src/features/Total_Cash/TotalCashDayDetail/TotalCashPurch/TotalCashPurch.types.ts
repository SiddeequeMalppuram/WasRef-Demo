//#region apps/web/src/features/Total_Cash/TotalCashDayDetail/TotalCashPurch/TotalCashPurch.types.ts
/**
 * Type definitions for the Total Cash purchase drill-down.
 */
//#endregion

export const CASH_PURCH_COLUMNS = [
  { key: 'supplierName', label: 'Supplier', align: 'left' as const },
  { key: 'amount', label: 'Amount', align: 'right' as const },
  { key: 'paid', label: 'Paid', align: 'right' as const },
]

export interface CashPurchDTO {
  id: number
  supplierName: string
  amount: number
  paid: number
  date: string
}

//#region apps/web/src/features/Total_Cash/TotalCashDayDetail/TotalCashPurchBulk/TotalCashPurchBulk.types.ts
/**
 * Type definitions for the Total Cash bulk purchase drill-down.
 */
//#endregion

export const CASH_PURCH_BULK_COLUMNS = [
  { key: 'supplierName', label: 'Supplier', align: 'left' as const },
  { key: 'amount', label: 'Amount', align: 'right' as const },
  { key: 'paid', label: 'Paid', align: 'right' as const },
]

export interface CashPurchBulkDTO {
  id: number
  supplierName: string
  amount: number
  paid: number
  date: string
}

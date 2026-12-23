//#region apps/web/src/features/Total_Cash/TotalCashDayDetail/TotalCashProd/TotalCashProd.types.ts
/**
 * Type definitions for the Total Cash product drill-down.
 */
//#endregion

export const CASH_PROD_COLUMNS = [
  { key: 'type', label: 'Type', align: 'left' as const },
  { key: 'supplierName', label: 'Supplier', align: 'left' as const },
  { key: 'amount', label: 'Amount', align: 'right' as const },
  { key: 'paid', label: 'Paid', align: 'right' as const },
]

export interface CashProdDTO {
  id: number
  type: string
  supplierName: string
  amount: number
  paid: number
  date: string
}

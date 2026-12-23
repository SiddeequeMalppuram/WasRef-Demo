//#region apps/web/src/features/Total_Cash/TotalCashDayDetail/TotalCashBulkSale/TotalCashBulkSale.types.ts
/**
 * Type definitions for the Total Cash bulk sale drill-down.
 */
//#endregion

export const CASH_BULK_COLUMNS = [
  { key: 'idBulk', label: 'ID', align: 'left' as const },
  { key: 'customerName', label: 'Customer', align: 'left' as const },
  { key: 'bulkSaleCash', label: 'Cash', align: 'right' as const },
  { key: 'bulkSaleExpPaid', label: 'Exp Paid', align: 'right' as const },
  { key: 'bulkSalePaid', label: 'Paid', align: 'right' as const },
]

export interface CashBulkItemDTO {
  idBulk: number
  customerName: string
  bulkSaleCash: number
  bulkSaleExpPaid: number
  bulkSalePaid: number
}

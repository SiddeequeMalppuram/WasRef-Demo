//#region apps/web/src/features/Total_Cash/TotalCashDayDetail/TotalCashSale/TotalCashSale.types.ts
/**
 * Type definitions for the Total Cash sale drill-down.
 */
//#endregion

export const CASH_SALE_COLUMNS = [
  { key: 'idSale', label: 'ID', align: 'left' as const },
  { key: 'customerName', label: 'Customer', align: 'left' as const },
  { key: 'saleCash', label: 'Cash', align: 'right' as const },
  { key: 'saleExpPaid', label: 'Exp Paid', align: 'right' as const },
  { key: 'salePaid', label: 'Paid', align: 'right' as const },
]

export interface CashSaleItemDTO {
  idSale: number
  customerName: string
  saleCash: number
  saleExpPaid: number
  salePaid: number
}

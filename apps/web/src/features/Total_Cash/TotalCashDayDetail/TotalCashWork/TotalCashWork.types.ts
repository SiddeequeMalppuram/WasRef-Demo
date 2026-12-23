//#region apps/web/src/features/Total_Cash/TotalCashDayDetail/TotalCashWork/TotalCashWork.types.ts
/**
 * Type definitions for the Total Cash work order drill-down.
 */
//#endregion

export const CASH_WORK_COLUMNS = [
  { key: 'idWork', label: 'ID', align: 'left' as const },
  { key: 'customerName', label: 'Customer', align: 'left' as const },
  { key: 'workCash', label: 'Cash', align: 'right' as const },
  { key: 'workExpPaid', label: 'Exp Paid', align: 'right' as const },
  { key: 'workPaid', label: 'Paid', align: 'right' as const },
]

export interface CashWorkOrderDTO {
  idWork: number
  idd: number
  iddFormatted: string
  idCustomer: number
  customerName: string
  workCash: number
  workExpPaid: number
  workPaid: number
}

//#region apps/web/src/features/Total_Cash/TotalCashDayDetail/TotalCashBulkSale/TotalCashBulkSale.api.ts
/**
 * API client for Total Cash bulk sale drill-down.
 * Fetches single bulk sale detail with cash/paid fields.
 */
//#endregion

import { fetchAPI } from '@/core/lib/Aib.api'
import type { CashBulkItemDTO } from './TotalCashBulkSale.types'

export async function getCashBulkDetail(idBulk: number): Promise<CashBulkItemDTO> {
  return fetchAPI<CashBulkItemDTO>(`/api/total-cash/bulk-detail?idBulk=${idBulk}`)
}

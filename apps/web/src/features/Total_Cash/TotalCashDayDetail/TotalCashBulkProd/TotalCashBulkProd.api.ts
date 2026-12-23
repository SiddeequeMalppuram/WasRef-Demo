//#region apps/web/src/features/Total_Cash/TotalCashDayDetail/TotalCashBulkProd/TotalCashBulkProd.api.ts
/**
 * API client for Total Cash bulk product detail.
 * Fetches bulk product detail by type and id with cash/paid fields.
 */
//#endregion

import { fetchAPI } from '@/core/lib/Aib.api'
import type { CashBulkProdDTO } from './TotalCashBulkProd.types'

export async function getCashBulkProdDetail(type: string, id: number): Promise<CashBulkProdDTO> {
  return fetchAPI<CashBulkProdDTO>(`/api/total-cash/bulk-prod-detail?type=${type}&id=${id}`)
}

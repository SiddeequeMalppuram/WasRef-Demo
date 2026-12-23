//#region apps/web/src/features/Total_Cash/TotalCashDayDetail/TotalCashPurchBulk/TotalCashPurchBulk.api.ts
/**
 * API client for Total Cash bulk purchase detail.
 * Fetches single bulk purchase with cash/paid fields.
 */
//#endregion

import { fetchAPI } from '@/core/lib/Aib.api'
import type { CashPurchBulkDTO } from './TotalCashPurchBulk.types'

export async function getCashPurchBulkDetail(id: number): Promise<CashPurchBulkDTO> {
  return fetchAPI<CashPurchBulkDTO>(`/api/total-cash/purch-bulk-detail?id=${id}`)
}

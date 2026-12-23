//#region apps/web/src/features/Total_Cash/TotalCashDayDetail/TotalCashPurch/TotalCashPurch.api.ts
/**
 * API client for Total Cash purchase detail.
 * Fetches single purchase with cash/paid fields.
 */
//#endregion

import { fetchAPI } from '@/core/lib/Aib.api'
import type { CashPurchDTO } from './TotalCashPurch.types'

export async function getCashPurchDetail(id: number): Promise<CashPurchDTO> {
  return fetchAPI<CashPurchDTO>(`/api/total-cash/purch-detail?id=${id}`)
}

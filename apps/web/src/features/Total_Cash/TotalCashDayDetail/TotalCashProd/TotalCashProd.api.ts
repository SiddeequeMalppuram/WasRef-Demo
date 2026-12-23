//#region apps/web/src/features/Total_Cash/TotalCashDayDetail/TotalCashProd/TotalCashProd.api.ts
/**
 * API client for Total Cash product detail.
 * Fetches product detail by type and id with cash/paid fields.
 */
//#endregion

import { fetchAPI } from '@/core/lib/Aib.api'
import type { CashProdDTO } from './TotalCashProd.types'

export async function getCashProdDetail(type: string, id: number): Promise<CashProdDTO> {
  return fetchAPI<CashProdDTO>(`/api/total-cash/prod-detail?type=${type}&id=${id}`)
}

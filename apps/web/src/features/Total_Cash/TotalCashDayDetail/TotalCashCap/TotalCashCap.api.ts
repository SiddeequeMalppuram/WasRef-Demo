//#region apps/web/src/features/Total_Cash/TotalCashDayDetail/TotalCashCap/TotalCashCap.api.ts
/**
 * API client for Total Cash capital drill-down.
 * Fetches capital detail by type and id with cash/paid fields.
 */
//#endregion

import { fetchAPI } from '@/core/lib/Aib.api'
import type { CashCapDTO } from './TotalCashCap.types'

export async function getCashCapDetail(type: string, id: number): Promise<CashCapDTO> {
  return fetchAPI<CashCapDTO>(`/api/total-cash/cap-detail?type=${type}&id=${id}`)
}

//#region apps/web/src/features/Total_Cash/TotalCashDayDetail/TotalCashExp/TotalCashExp.api.ts
/**
 * API client for Total Cash expense drill-down.
 * Fetches expense detail by type and id with cash/paid fields.
 */
//#endregion

import { fetchAPI } from '@/core/lib/Aib.api'
import type { CashExpDTO } from './TotalCashExp.types'

export async function getCashExpDetail(type: string, id: number): Promise<CashExpDTO> {
  return fetchAPI<CashExpDTO>(`/api/total-cash/exp-detail?type=${type}&id=${id}`)
}

//#region apps/web/src/features/Total_Cash/TotalCashDayDetail/TotalCashWork/TotalCashWork.api.ts
/**
 * API client for Total Cash work order drill-down.
 * Fetches single work order detail with cash/paid fields.
 */
//#endregion

import { fetchAPI } from '@/core/lib/Aib.api'
import type { CashWorkOrderDTO } from './TotalCashWork.types'

export async function getCashWorkDetail(idWork: number): Promise<CashWorkOrderDTO> {
  return fetchAPI<CashWorkOrderDTO>(`/api/total-cash/work-detail?idWork=${idWork}`)
}

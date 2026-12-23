//#region apps/web/src/features/Total_Cash/TotalCashDayDetail/TotalCashSale/TotalCashSale.api.ts
/**
 * API client for Total Cash sale drill-down.
 * Fetches single sale detail with cash/paid fields.
 */
//#endregion

import { fetchAPI } from '@/core/lib/Aib.api'
import type { CashSaleItemDTO } from './TotalCashSale.types'

export async function getCashSaleDetail(idSale: number): Promise<CashSaleItemDTO> {
  return fetchAPI<CashSaleItemDTO>(`/api/total-cash/sale-detail?idSale=${idSale}`)
}

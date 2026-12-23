//#region apps/web/src/features/Total/TotalDayDetail/TotalCap/TotalCap.api.ts
/**
 * Capital-specific API client.
 * Covers unified day-detail + 8 sub-domain detail/update sets + lookups.
 */
//#endregion

import { fetchAPI } from '@/core/lib/Aib.api'

import type {
  CapitalsDetailDTO,
  CapAssetDetailDTO, UpdateCapAssetInput,
  CapEquityDetailDTO, UpdateCapEquityInput,
  CapExpenseDetailDTO, UpdateCapExpenseInput,
} from './TotalCap.types'

// ── Unified Day-Detail ──────

export async function getCapitalsDayDetail(idDate: number): Promise<CapitalsDetailDTO> {
  return fetchAPI<CapitalsDetailDTO>(`/api/total/capital/day?idDate=${idDate}`)
}

// ── Cap_Asset API ──────

export async function getCapAssetDetail(idAsset: number): Promise<CapAssetDetailDTO> {
  return fetchAPI<CapAssetDetailDTO>(`/api/total/cap-asset-detail?idAsset=${idAsset}`)
}
export async function updateCapAsset(id: number, input: UpdateCapAssetInput): Promise<CapAssetDetailDTO> {
  return fetchAPI<CapAssetDetailDTO>(`/api/total/cap-asset/${id}`, { method: 'PUT', body: JSON.stringify(input) })
}

// ── Cap_Equity API ──────

export async function getCapEquityDetail(idEquity: number): Promise<CapEquityDetailDTO> {
  return fetchAPI<CapEquityDetailDTO>(`/api/total/cap-equity-detail?idEquity=${idEquity}`)
}
export async function updateCapEquity(id: number, input: UpdateCapEquityInput): Promise<CapEquityDetailDTO> {
  return fetchAPI<CapEquityDetailDTO>(`/api/total/cap-equity/${id}`, { method: 'PUT', body: JSON.stringify(input) })
}

// ── Cap_Expense API ──────

export async function getCapExpenseDetail(idExpense: number): Promise<CapExpenseDetailDTO> {
  return fetchAPI<CapExpenseDetailDTO>(`/api/total/cap-expense-detail?idExpense=${idExpense}`)
}
export async function updateCapExpense(id: number, input: UpdateCapExpenseInput): Promise<CapExpenseDetailDTO> {
  return fetchAPI<CapExpenseDetailDTO>(`/api/total/cap-expense/${id}`, { method: 'PUT', body: JSON.stringify(input) })
}

// ── Lookups ──────

type IdName = { idCategory?: number; idDescription?: number; category?: string; description?: string }

export async function getCapAssetCategories(): Promise<IdName[]> { return fetchAPI('/api/total/cap-asset-categories') }
export async function getCapAssetDescriptions(): Promise<IdName[]> { return fetchAPI('/api/total/cap-asset-descriptions') }
export async function getCapEquityCategories(): Promise<IdName[]> { return fetchAPI('/api/total/cap-equity-categories') }
export async function getCapEquityDescriptions(): Promise<IdName[]> { return fetchAPI('/api/total/cap-equity-descriptions') }
export async function getCapExpenseCategories(): Promise<IdName[]> { return fetchAPI('/api/total/cap-expense-categories') }
export async function getCapExpenseDescriptions(): Promise<IdName[]> { return fetchAPI('/api/total/cap-expense-descriptions') }

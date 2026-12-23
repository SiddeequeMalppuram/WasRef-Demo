//#region apps/web/src/features/Total_Cash/Total_Cash.api.ts
/**
 * This file provides the API client for the Total Cash hierarchy feature, including:
 * - getTotalCashHierarchy: Fetch Total + Year + Month aggregation from /api/total-cash/hierarchy
 * - getTotalCashDays: Fetch lazy-loaded day rows for a given (year, month) from /api/total-cash/days
 * - Helper function for API calls with error handling and auth header
 */
//#endregion

import { fetchAPI } from '@/core/lib/Aib.api'

import type {
  TotalCashHierarchyDTO,
  DayCashDTO,
  CashDayDetailDTO,
} from './Total_Cash.types'

// ── Hierarchy API ─────────────────────────────────────────────────────────────

/**
 * Get the full Total Cash hierarchy (grand total + all years with months nested).
 */
export async function getTotalCashHierarchy(): Promise<TotalCashHierarchyDTO> {
  return fetchAPI<TotalCashHierarchyDTO>('/api/total-cash/hierarchy')
}

// ── Day Detail API ────────────────────────────────────────────────────────────

/**
 * Get day-level rows for a specific year/month (lazy-loaded per month expansion).
 */
export async function getTotalCashDays(year: number, month: number): Promise<DayCashDTO[]> {
  return fetchAPI<DayCashDTO[]>(`/api/total-cash/days?year=${year}&month=${month}`)
}

// ── Day Detail API ───────────────────────────────────────────────────────────

/**
 * Get all domain records for a specific day with cash/paid amounts.
 */
export async function getTotalCashDayDetail(idDate: number): Promise<CashDayDetailDTO> {
  return fetchAPI<CashDayDetailDTO>(`/api/total-cash/day-detail?idDate=${idDate}`)
}

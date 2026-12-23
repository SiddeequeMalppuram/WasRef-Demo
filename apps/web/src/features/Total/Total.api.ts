//#region apps/web/src/features/Total/Total.api.ts
/**
 * This file provides the API client for the Total hierarchy feature, including:
 * - getTotalHierarchy: Fetch Total + Year + Month aggregation from /api/total/hierarchy
 * - getTotalDays: Fetch lazy-loaded day rows for a given (year, month) from /api/total/days
 * - getDayDetail: Fetch a day's work-order list from /api/total/day-detail
 * - getWorkOrderDetail: Fetch a work order with its sub-items from /api/total/work-order-detail
 * - Helper function for API calls with error handling and auth header
 */
//#endregion

import { fetchAPI } from '@/core/lib/Aib.api'

import type {
  TotalHierarchyDTO,
  DayDTO,
} from './Total.types'

// ── Hierarchy API ─────────────────────────────────────────────────────────────

/**
 * Get the full Total hierarchy (grand total + all years with months nested).
 */
export async function getTotalHierarchy(): Promise<TotalHierarchyDTO> {
  return fetchAPI<TotalHierarchyDTO>('/api/total/hierarchy')
}

// ── Day Detail API ────────────────────────────────────────────────────────────

/**
 * Get day-level rows for a specific year/month (lazy-loaded per month expansion).
 */
export async function getTotalDays(year: number, month: number): Promise<DayDTO[]> {
  return fetchAPI<DayDTO[]>(`/api/total/days?year=${year}&month=${month}`)
}


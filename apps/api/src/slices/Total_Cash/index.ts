//#region apps/api/src/slices/Total_Cash/index.ts
/**
 * Total_Cash hierarchy router — read-only endpoints for Com_MainCash aggregation.
 *
 * Endpoints:
 * - GET /api/total-cash/hierarchy → TotalCashHierarchyDTO (grand total + years + months)
 * - GET /api/total-cash/days      → DayCashDTO[] (per-day rows for a given year/month)
 */
//#endregion

import { Hono } from 'hono'
import { cacheStrategies } from '../../middleware/cache.js'
import { getTotalCashHierarchy, getTotalCashDays, getTotalCashDayDetail } from './Total_Cash.handlers.js'
import type { ApiResponse } from '../Abstracts/Aib.types.js'
import type { CashDayDetailDTO, DayCashDTO, TotalCashHierarchyDTO } from './Total_Cash.types.js'

export const totalCashRouter = new Hono()

// GET /api/total-cash/hierarchy — grand total + year/month nesting
// ── Hierarchy ───────────────────────────────────────────────────────────────────────
totalCashRouter.get('/hierarchy', cacheStrategies.realtime, async (c) => {
  try {
    const data = await getTotalCashHierarchy()
    return c.json<ApiResponse<TotalCashHierarchyDTO>>({ success: true, data })
  } catch (error) {
    console.error('Error fetching total cash hierarchy:', error)
    return c.json<ApiResponse<TotalCashHierarchyDTO>>(
      { success: false, error: 'Failed to fetch total cash hierarchy' },
      500,
    )
  }
})

// GET /api/total-cash/days?year=Y&month=M — day-level rows for a specific month
// ── Days ────────────────────────────────────────────────────────────────────────────────
totalCashRouter.get('/days', cacheStrategies.realtime, async (c) => {
  try {
    const year = parseInt(c.req.query('year') ?? '')
    const month = parseInt(c.req.query('month') ?? '')

    if (Number.isNaN(year) || Number.isNaN(month)) {
      return c.json<ApiResponse<DayCashDTO[]>>(
        { success: false, error: 'Missing or invalid year/month parameters' },
        400,
      )
    }

    const data = await getTotalCashDays(year, month)
    return c.json<ApiResponse<DayCashDTO[]>>({ success: true, data })
  } catch (error) {
    console.error('Error fetching total cash days:', error)
    return c.json<ApiResponse<DayCashDTO[]>>(
      { success: false, error: 'Failed to fetch total cash days' },
      500,
    )
  }
})

// GET /api/total-cash/day-detail?idDate=N — all domain records for a day (cash/paid only)
// ── Day Detail ─────────────────────────────────────────────────────────────────────────
totalCashRouter.get('/day-detail', cacheStrategies.realtime, async (c) => {
  try {
    const idDate = parseInt(c.req.query('idDate') ?? '')

    if (Number.isNaN(idDate)) {
      return c.json<ApiResponse<CashDayDetailDTO>>(
        { success: false, error: 'Missing or invalid idDate parameter' },
        400,
      )
    }

    const data = await getTotalCashDayDetail(idDate)
    return c.json<ApiResponse<CashDayDetailDTO>>({ success: true, data })
  } catch (error) {
    console.error('Error fetching total cash day detail:', error)
    const message = error instanceof Error ? error.message : 'Failed to fetch total cash day detail'
    return c.json<ApiResponse<CashDayDetailDTO>>(
      { success: false, error: message },
      500,
    )
  }
})

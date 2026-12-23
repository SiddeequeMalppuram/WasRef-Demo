//#region apps/api/src/slices/Exp/Exp.router.ts
/**
 * Consolidated Exp router — all /exp-* endpoints served from a single Hono instance.
 * Mounted at /api/exp (app.ts + worker.ts).
 */
//#endregion

import { Hono } from 'hono'
import { cacheStrategies } from '../../middleware/cache.js'
import {
  getExpensesDayDetail,
  getExpDailyDetail,
  getExpDailyByDay,
  createExpDaily,
  updateExpDaily,
  deleteExpDaily,
  getExpDailySubs,
  createExpDailySub,
  updateExpDailySub,
  deleteExpDailySub,
  getExpDailyCash,
  createExpDailyCash,
  updateExpDailyCash,
  deleteExpDailyCash,
  getExpMonthlyDetail,
  getExpMonthlyByDay,
  createExpMonthly,
  updateExpMonthly,
  deleteExpMonthly,
  getExpMonthlySubs,
  createExpMonthlySub,
  updateExpMonthlySub,
  deleteExpMonthlySub,
  getExpMonthlyCash,
  createExpMonthlyCash,
  updateExpMonthlyCash,
  deleteExpMonthlyCash,
  getExpYearlyDetail,
  getExpYearlyByDay,
  createExpYearly,
  updateExpYearly,
  deleteExpYearly,
  getExpYearlySubs,
  createExpYearlySub,
  updateExpYearlySub,
  deleteExpYearlySub,
  getExpYearlyCash,
  createExpYearlyCash,
  updateExpYearlyCash,
  deleteExpYearlyCash,
  getExpYearlyCategories,
  createExpYearlyCategory,
  updateExpYearlyCategory,
  getExpYearlyDescriptionSubs,
  createExpYearlyDescriptionSub,
  updateExpYearlyDescriptionSub,
  getExpEmployeesByDay,
  getExpEmployeeDetail,
  getExpEmployeeIDDs,
  createExpEmployee,
  updateExpEmployee,
  deleteExpEmployee,
  getExpEmpSalariesByDay,
  getExpEmpSalaryDetail,
  createExpEmpSalary,
  updateExpEmpSalary,
  deleteExpEmpSalary,
  getExpEmpOverTimesByDay,
  getExpEmpOverTimeDetail,
  createExpEmpOverTime,
  updateExpEmpOverTime,
  deleteExpEmpOverTime,
  getExpEmpPaidsByDay,
  getExpEmpPaidDetail,
  createExpEmpPaid,
  updateExpEmpPaid,
  deleteExpEmpPaid,
  getExpEmpPaidDescriptions,
  getExpEmpCashByDay,
  getExpEmpCashByPaidId,
  getExpEmployeeCash,
  createExpEmployeeCash,
  updateExpEmployeeCash,
  deleteExpEmployeeCash,
  getExpDailyCategories,
  createExpDailyCategory,
  updateExpDailyCategory,
  getExpDailyDescriptionSubs,
  createExpDailyDescriptionSub,
  updateExpDailyDescriptionSub,
  getExpYearlyCategories,
  getExpYearlyDescriptionSubs,
  getExpMonthlyCategories,
  createExpMonthlyCategory,
  updateExpMonthlyCategory,
  getExpMonthlyDescriptionSubs,
  createExpMonthlyDescriptionSub,
  updateExpMonthlyDescriptionSub,
} from './Exp.handlers.js'
import type { ApiResponse } from '../Abstracts/Aib.types.js'
import type {
  ExpensesDetailDTO,
  ExpDailyDetailDTO,
  CreateExpDailyInput,
  UpdateExpDailyInput,
  CreateExpDailyCategoryInput,
  UpdateExpDailyCategoryInput,
  CreateExpDailyDescriptionSubInput,
  UpdateExpDailyDescriptionSubInput,
  ExpDailySubDetailDTO,
  CreateExpDailySubInput,
  UpdateExpDailySubInput,
  ExpDailyCashDTO,
  CreateExpDailyCashInput,
  UpdateExpDailyCashInput,
  ExpMonthlyDetailDTO,
  CreateExpMonthlyInput,
  UpdateExpMonthlyInput,
  ExpMonthlySubDetailDTO,
  CreateExpMonthlySubInput,
  UpdateExpMonthlySubInput,
  ExpMonthlyCashDTO,
  CreateExpMonthlyCashInput,
  UpdateExpMonthlyCashInput,
  CreateExpMonthlyCategoryInput,
  UpdateExpMonthlyCategoryInput,
  CreateExpMonthlyDescriptionSubInput,
  UpdateExpMonthlyDescriptionSubInput,
  ExpYearlyDetailDTO,
  CreateExpYearlyInput,
  UpdateExpYearlyInput,
  ExpYearlySubDetailDTO,
  CreateExpYearlySubInput,
  UpdateExpYearlySubInput,
  ExpYearlyCashDTO,
  CreateExpYearlyCashInput,
  UpdateExpYearlyCashInput,
  CreateExpYearlyCategoryInput,
  UpdateExpYearlyCategoryInput,
  CreateExpYearlyDescriptionSubInput,
  UpdateExpYearlyDescriptionSubInput,
  ExpEmployeeDetailDTO,
  CreateExpEmployeeInput,
  UpdateExpEmployeeInput,
  ExpEmpSalaryDetailDTO,
  CreateExpEmpSalaryInput,
  UpdateExpEmpSalaryInput,
  ExpEmpOverTimeDetailDTO,
  CreateExpEmpOverTimeInput,
  UpdateExpEmpOverTimeInput,
  ExpEmpPaidDetailDTO,
  CreateExpEmpPaidInput,
  UpdateExpEmpPaidInput,
  ExpEmpCashDetailDTO,
  ExpEmployeeCashDTO,
  CreateExpEmployeeCashInput,
  UpdateExpEmployeeCashInput,
  ExpEmployeeIDDDTO,
} from './Exp.types.js'

const expRouter = new Hono()

// ── Unified day-detail ─────────────────────────────────────────────────────────

expRouter.get('/day', cacheStrategies.realtime, async (c) => {
  try {
    const idDate = parseInt(c.req.query('idDate') ?? '')
    if (Number.isNaN(idDate)) {
      return c.json<ApiResponse<ExpensesDetailDTO>>({ success: false, error: 'Missing or invalid idDate' }, 400)
    }
    const data = await getExpensesDayDetail(idDate)
    return c.json<ApiResponse<ExpensesDetailDTO>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpensesDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

// ═════════════════════════════════════════════════════════════════════════════
//  EXP_DAILY ROUTES
// ═════════════════════════════════════════════════════════════════════════════

expRouter.get('/daily', cacheStrategies.realtime, async (c) => {
  try {
    const idDate = parseInt(c.req.query('idDate') ?? '')
    if (Number.isNaN(idDate)) {
      return c.json<ApiResponse<ExpDailyDetailDTO[]>>({ success: false, error: 'Missing or invalid idDate' }, 400)
    }
    const data = await getExpDailyByDay(idDate)
    return c.json<ApiResponse<ExpDailyDetailDTO[]>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpDailyDetailDTO[]>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.get('/daily/:id', cacheStrategies.realtime, async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const data = await getExpDailyDetail(id)
    return c.json<ApiResponse<ExpDailyDetailDTO>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpDailyDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.post('/daily', async (c) => {
  try {
    const body = await c.req.json() as CreateExpDailyInput
    const data = await createExpDaily(body)
    return c.json<ApiResponse<ExpDailyDetailDTO>>({ success: true, data }, 201)
  } catch (e) {
    return c.json<ApiResponse<ExpDailyDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.patch('/daily/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateExpDailyInput
    const data = await updateExpDaily(id, body)
    return c.json<ApiResponse<ExpDailyDetailDTO>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpDailyDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.delete('/daily/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deleteExpDaily(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (e) {
    return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500)
  }
})

// ── Daily Subs ──────

expRouter.get('/daily-subs', cacheStrategies.realtime, async (c) => {
  try {
    const idDaily = parseInt(c.req.query('idDaily') ?? '')
    if (Number.isNaN(idDaily)) return c.json({ success: false, error: 'Missing idDaily' }, 400)
    const data = await getExpDailySubs(idDaily)
    return c.json<ApiResponse<ExpDailySubDetailDTO[]>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpDailySubDetailDTO[]>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.post('/daily-subs', async (c) => {
  try {
    const body = await c.req.json() as CreateExpDailySubInput
    const data = await createExpDailySub(body)
    return c.json<ApiResponse<ExpDailySubDetailDTO>>({ success: true, data }, 201)
  } catch (e) {
    return c.json<ApiResponse<ExpDailySubDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.patch('/daily-subs/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateExpDailySubInput
    const data = await updateExpDailySub(id, body)
    return c.json<ApiResponse<ExpDailySubDetailDTO>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpDailySubDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.delete('/daily-subs/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deleteExpDailySub(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (e) {
    return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500)
  }
})

// ── Daily Cash ──────

expRouter.get('/daily-cash', cacheStrategies.realtime, async (c) => {
  try {
    const idDaily = parseInt(c.req.query('idDaily') ?? '')
    if (Number.isNaN(idDaily)) return c.json({ success: false, error: 'Missing idDaily' }, 400)
    const data = await getExpDailyCash(idDaily)
    return c.json<ApiResponse<ExpDailyCashDTO[]>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpDailyCashDTO[]>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.post('/daily-cash', async (c) => {
  try {
    const body = await c.req.json() as CreateExpDailyCashInput
    const data = await createExpDailyCash(body)
    return c.json<ApiResponse<ExpDailyCashDTO>>({ success: true, data }, 201)
  } catch (e) {
    return c.json<ApiResponse<ExpDailyCashDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.patch('/daily-cash/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateExpDailyCashInput
    const data = await updateExpDailyCash(id, body)
    return c.json<ApiResponse<ExpDailyCashDTO>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpDailyCashDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.delete('/daily-cash/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deleteExpDailyCash(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (e) {
    return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500)
  }
})

// ═════════════════════════════════════════════════════════════════════════════
//  EXP_MONTHLY ROUTES
// ═════════════════════════════════════════════════════════════════════════════

expRouter.get('/monthly', cacheStrategies.realtime, async (c) => {
  try {
    const idDate = parseInt(c.req.query('idDate') ?? '')
    if (Number.isNaN(idDate)) {
      return c.json<ApiResponse<ExpMonthlyDetailDTO[]>>({ success: false, error: 'Missing or invalid idDate' }, 400)
    }
    const data = await getExpMonthlyByDay(idDate)
    return c.json<ApiResponse<ExpMonthlyDetailDTO[]>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpMonthlyDetailDTO[]>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.get('/monthly/:id', cacheStrategies.realtime, async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const data = await getExpMonthlyDetail(id)
    return c.json<ApiResponse<ExpMonthlyDetailDTO>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpMonthlyDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.post('/monthly', async (c) => {
  try {
    const body = await c.req.json() as CreateExpMonthlyInput
    const data = await createExpMonthly(body)
    return c.json<ApiResponse<ExpMonthlyDetailDTO>>({ success: true, data }, 201)
  } catch (e) {
    return c.json<ApiResponse<ExpMonthlyDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.patch('/monthly/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateExpMonthlyInput
    const data = await updateExpMonthly(id, body)
    return c.json<ApiResponse<ExpMonthlyDetailDTO>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpMonthlyDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.delete('/monthly/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deleteExpMonthly(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (e) {
    return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500)
  }
})

// ── Monthly Subs ──────

expRouter.get('/monthly-subs', cacheStrategies.realtime, async (c) => {
  try {
    const id = parseInt(c.req.query('idMonthly') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Missing idMonthly' }, 400)
    const data = await getExpMonthlySubs(id)
    return c.json<ApiResponse<ExpMonthlySubDetailDTO[]>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpMonthlySubDetailDTO[]>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.post('/monthly-subs', async (c) => {
  try {
    const body = await c.req.json() as CreateExpMonthlySubInput
    const data = await createExpMonthlySub(body)
    return c.json<ApiResponse<ExpMonthlySubDetailDTO>>({ success: true, data }, 201)
  } catch (e) {
    return c.json<ApiResponse<ExpMonthlySubDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.patch('/monthly-subs/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateExpMonthlySubInput
    const data = await updateExpMonthlySub(id, body)
    return c.json<ApiResponse<ExpMonthlySubDetailDTO>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpMonthlySubDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.delete('/monthly-subs/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deleteExpMonthlySub(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (e) {
    return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500)
  }
})

// ── Monthly Cash ──────

expRouter.get('/monthly-cash', cacheStrategies.realtime, async (c) => {
  try {
    const idMonthly = parseInt(c.req.query('idMonthly') ?? '')
    if (Number.isNaN(idMonthly)) return c.json({ success: false, error: 'Missing idMonthly' }, 400)
    const data = await getExpMonthlyCash(idMonthly)
    return c.json<ApiResponse<ExpMonthlyCashDTO[]>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpMonthlyCashDTO[]>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.post('/monthly-cash', async (c) => {
  try {
    const body = await c.req.json() as CreateExpMonthlyCashInput
    const data = await createExpMonthlyCash(body)
    return c.json<ApiResponse<ExpMonthlyCashDTO>>({ success: true, data }, 201)
  } catch (e) {
    return c.json<ApiResponse<ExpMonthlyCashDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.patch('/monthly-cash/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateExpMonthlyCashInput
    const data = await updateExpMonthlyCash(id, body)
    return c.json<ApiResponse<ExpMonthlyCashDTO>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpMonthlyCashDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.delete('/monthly-cash/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deleteExpMonthlyCash(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (e) {
    return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500)
  }
})

// ═════════════════════════════════════════════════════════════════════════════
//  EXP_YEARLY ROUTES
// ═════════════════════════════════════════════════════════════════════════════

expRouter.get('/yearly', cacheStrategies.realtime, async (c) => {
  try {
    const idDate = parseInt(c.req.query('idDate') ?? '')
    if (Number.isNaN(idDate)) {
      return c.json<ApiResponse<ExpYearlyDetailDTO[]>>({ success: false, error: 'Missing or invalid idDate' }, 400)
    }
    const data = await getExpYearlyByDay(idDate)
    return c.json<ApiResponse<ExpYearlyDetailDTO[]>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpYearlyDetailDTO[]>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.get('/yearly/:id', cacheStrategies.realtime, async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const data = await getExpYearlyDetail(id)
    return c.json<ApiResponse<ExpYearlyDetailDTO>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpYearlyDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.post('/yearly', async (c) => {
  try {
    const body = await c.req.json() as CreateExpYearlyInput
    const data = await createExpYearly(body)
    return c.json<ApiResponse<ExpYearlyDetailDTO>>({ success: true, data }, 201)
  } catch (e) {
    return c.json<ApiResponse<ExpYearlyDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.patch('/yearly/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateExpYearlyInput
    const data = await updateExpYearly(id, body)
    return c.json<ApiResponse<ExpYearlyDetailDTO>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpYearlyDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.delete('/yearly/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deleteExpYearly(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (e) {
    return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500)
  }
})

// ── Yearly Subs ──────

expRouter.get('/yearly-subs', cacheStrategies.realtime, async (c) => {
  try {
    const id = parseInt(c.req.query('idYearly') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Missing idYearly' }, 400)
    const data = await getExpYearlySubs(id)
    return c.json<ApiResponse<ExpYearlySubDetailDTO[]>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpYearlySubDetailDTO[]>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.post('/yearly-subs', async (c) => {
  try {
    const body = await c.req.json() as CreateExpYearlySubInput
    const data = await createExpYearlySub(body)
    return c.json<ApiResponse<ExpYearlySubDetailDTO>>({ success: true, data }, 201)
  } catch (e) {
    return c.json<ApiResponse<ExpYearlySubDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.patch('/yearly-subs/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateExpYearlySubInput
    const data = await updateExpYearlySub(id, body)
    return c.json<ApiResponse<ExpYearlySubDetailDTO>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpYearlySubDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.delete('/yearly-subs/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deleteExpYearlySub(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (e) {
    return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500)
  }
})

// ── Yearly Cash ──────

expRouter.get('/yearly-cash', cacheStrategies.realtime, async (c) => {
  try {
    const id = parseInt(c.req.query('idYearly') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Missing idYearly' }, 400)
    const data = await getExpYearlyCash(id)
    return c.json<ApiResponse<ExpYearlyCashDTO[]>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpYearlyCashDTO[]>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.post('/yearly-cash', async (c) => {
  try {
    const body = await c.req.json() as CreateExpYearlyCashInput
    const data = await createExpYearlyCash(body)
    return c.json<ApiResponse<ExpYearlyCashDTO>>({ success: true, data }, 201)
  } catch (e) {
    return c.json<ApiResponse<ExpYearlyCashDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.patch('/yearly-cash/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateExpYearlyCashInput
    const data = await updateExpYearlyCash(id, body)
    return c.json<ApiResponse<ExpYearlyCashDTO>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpYearlyCashDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.delete('/yearly-cash/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deleteExpYearlyCash(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (e) {
    return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500)
  }
})

// ═════════════════════════════════════════════════════════════════════════════
//  EXP_EMPLOYEE ROUTES
// ═════════════════════════════════════════════════════════════════════════════

expRouter.get('/employee', cacheStrategies.realtime, async (c) => {
  try {
    const idDate = parseInt(c.req.query('idDate') ?? '')
    if (Number.isNaN(idDate)) return c.json({ success: false, error: 'Missing or invalid idDate' }, 400)
    const data = await getExpEmployeesByDay(idDate)
    return c.json<ApiResponse<ExpEmployeeDetailDTO[]>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpEmployeeDetailDTO[]>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.get('/employee/:id', cacheStrategies.realtime, async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const data = await getExpEmployeeDetail(id)
    return c.json<ApiResponse<ExpEmployeeDetailDTO>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpEmployeeDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.post('/employee', async (c) => {
  try {
    const body = await c.req.json() as CreateExpEmployeeInput
    const data = await createExpEmployee(body)
    return c.json<ApiResponse<ExpEmployeeDetailDTO>>({ success: true, data }, 201)
  } catch (e) {
    return c.json<ApiResponse<ExpEmployeeDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.patch('/employee/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateExpEmployeeInput
    const data = await updateExpEmployee(id, body)
    return c.json<ApiResponse<ExpEmployeeDetailDTO>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpEmployeeDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.delete('/employee/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deleteExpEmployee(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (e) {
    return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500)
  }
})

// ── Employee IDD (per-day aggregate by month) ──────

expRouter.get('/employee-idd', cacheStrategies.realtime, async (c) => {
  try {
    const raw = c.req.query('idDate') ?? c.req.query('idMonth') ?? ''
    const idDate = parseInt(raw)
    if (Number.isNaN(idDate)) return c.json<ApiResponse<ExpEmployeeIDDDTO[]>>({ success: false, error: 'Missing or invalid idDate' }, 400)
    // backward compat: if caller passes YYYYMM (6-digit), expand to single day via idDate; old month range is no longer supported — single day only
    const data = await getExpEmployeeIDDs(idDate)
    return c.json<ApiResponse<ExpEmployeeIDDDTO[]>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpEmployeeIDDDTO[]>>({ success: false, error: (e as Error).message }, 500)
  }
})

// ── Employee Salary ──────

expRouter.get('/emp-salaries', cacheStrategies.realtime, async (c) => {
  try {
    const idDate = parseInt(c.req.query('idDate') ?? '')
    if (Number.isNaN(idDate)) return c.json({ success: false, error: 'Missing or invalid idDate' }, 400)
    const data = await getExpEmpSalariesByDay(idDate)
    return c.json<ApiResponse<ExpEmpSalaryDetailDTO[]>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpEmpSalaryDetailDTO[]>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.get('/emp-salaries/:id', cacheStrategies.realtime, async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const data = await getExpEmpSalaryDetail(id)
    return c.json<ApiResponse<ExpEmpSalaryDetailDTO>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpEmpSalaryDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.post('/emp-salaries', async (c) => {
  try {
    const body = await c.req.json() as CreateExpEmpSalaryInput
    const data = await createExpEmpSalary(body)
    return c.json<ApiResponse<ExpEmpSalaryDetailDTO>>({ success: true, data }, 201)
  } catch (e) {
    return c.json<ApiResponse<ExpEmpSalaryDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.patch('/emp-salaries/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateExpEmpSalaryInput
    const data = await updateExpEmpSalary(id, body)
    return c.json<ApiResponse<ExpEmpSalaryDetailDTO>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpEmpSalaryDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.delete('/emp-salaries/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deleteExpEmpSalary(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (e) {
    return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500)
  }
})

// ── Employee OverTime ──────

expRouter.get('/emp-overtimes', cacheStrategies.realtime, async (c) => {
  try {
    const idDate = parseInt(c.req.query('idDate') ?? '')
    if (Number.isNaN(idDate)) return c.json({ success: false, error: 'Missing or invalid idDate' }, 400)
    const data = await getExpEmpOverTimesByDay(idDate)
    return c.json<ApiResponse<ExpEmpOverTimeDetailDTO[]>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpEmpOverTimeDetailDTO[]>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.get('/emp-overtimes/:id', cacheStrategies.realtime, async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const data = await getExpEmpOverTimeDetail(id)
    return c.json<ApiResponse<ExpEmpOverTimeDetailDTO>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpEmpOverTimeDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.post('/emp-overtimes', async (c) => {
  try {
    const body = await c.req.json() as CreateExpEmpOverTimeInput
    const data = await createExpEmpOverTime(body)
    return c.json<ApiResponse<ExpEmpOverTimeDetailDTO>>({ success: true, data }, 201)
  } catch (e) {
    return c.json<ApiResponse<ExpEmpOverTimeDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.patch('/emp-overtimes/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateExpEmpOverTimeInput
    const data = await updateExpEmpOverTime(id, body)
    return c.json<ApiResponse<ExpEmpOverTimeDetailDTO>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpEmpOverTimeDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.delete('/emp-overtimes/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deleteExpEmpOverTime(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (e) {
    return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500)
  }
})

// ── Employee Paid ──────

expRouter.get('/emp-paids', cacheStrategies.realtime, async (c) => {
  try {
    const idDate = parseInt(c.req.query('idDate') ?? '')
    if (Number.isNaN(idDate)) return c.json({ success: false, error: 'Missing or invalid idDate' }, 400)
    const data = await getExpEmpPaidsByDay(idDate)
    return c.json<ApiResponse<ExpEmpPaidDetailDTO[]>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpEmpPaidDetailDTO[]>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.get('/emp-paids/:id', cacheStrategies.realtime, async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const data = await getExpEmpPaidDetail(id)
    return c.json<ApiResponse<ExpEmpPaidDetailDTO>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpEmpPaidDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.post('/emp-paids', async (c) => {
  try {
    const body = await c.req.json() as CreateExpEmpPaidInput
    const data = await createExpEmpPaid(body)
    return c.json<ApiResponse<ExpEmpPaidDetailDTO>>({ success: true, data }, 201)
  } catch (e) {
    return c.json<ApiResponse<ExpEmpPaidDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.patch('/emp-paids/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateExpEmpPaidInput
    const data = await updateExpEmpPaid(id, body)
    return c.json<ApiResponse<ExpEmpPaidDetailDTO>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpEmpPaidDetailDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.delete('/emp-paids/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deleteExpEmpPaid(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (e) {
    return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.get('/emp-paid-descriptions', cacheStrategies.realtime, async (c) => {
  try {
    const data = await getExpEmpPaidDescriptions()
    return c.json<ApiResponse<string[]>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<string[]>>({ success: false, error: (e as Error).message }, 500)
  }
})

// ── Exp_EmpCash (append-only event log) ──────

expRouter.get('/emp-cash', cacheStrategies.realtime, async (c) => {
  try {
    const idDate = parseInt(c.req.query('idDate') ?? '')
    if (Number.isNaN(idDate)) return c.json({ success: false, error: 'Missing or invalid idDate' }, 400)
    const data = await getExpEmpCashByDay(idDate)
    return c.json<ApiResponse<ExpEmpCashDetailDTO[]>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpEmpCashDetailDTO[]>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.get('/emp-cash/by-paid/:idEmpPaid', cacheStrategies.realtime, async (c) => {
  try {
    const idEmpPaid = parseInt(c.req.param('idEmpPaid') ?? '')
    if (Number.isNaN(idEmpPaid)) return c.json({ success: false, error: 'Invalid idEmpPaid' }, 400)
    const data = await getExpEmpCashByPaidId(idEmpPaid)
    return c.json<ApiResponse<ExpEmpCashDetailDTO[]>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpEmpCashDetailDTO[]>>({ success: false, error: (e as Error).message }, 500)
  }
})

// ── Employee Cash ──────

expRouter.get('/employee-cash', cacheStrategies.realtime, async (c) => {
  try {
    const idEmployee = parseInt(c.req.query('idEmployee') ?? '')
    if (Number.isNaN(idEmployee)) return c.json({ success: false, error: 'Missing idEmployee' }, 400)
    const data = await getExpEmployeeCash(idEmployee)
    return c.json<ApiResponse<ExpEmployeeCashDTO[]>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpEmployeeCashDTO[]>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.post('/employee-cash', async (c) => {
  try {
    const body = await c.req.json() as CreateExpEmployeeCashInput
    const data = await createExpEmployeeCash(body)
    return c.json<ApiResponse<ExpEmployeeCashDTO>>({ success: true, data }, 201)
  } catch (e) {
    return c.json<ApiResponse<ExpEmployeeCashDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.patch('/employee-cash/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateExpEmployeeCashInput
    const data = await updateExpEmployeeCash(id, body)
    return c.json<ApiResponse<ExpEmployeeCashDTO>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<ExpEmployeeCashDTO>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.delete('/employee-cash/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deleteExpEmployeeCash(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (e) {
    return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500)
  }
})

// ═════════════════════════════════════════════════════════════════════════════
//  LOOKUPS
// ═════════════════════════════════════════════════════════════════════════════

expRouter.get('/daily-categories', cacheStrategies.static, async (c) => {
  try { const data = await getExpDailyCategories(); return c.json<ApiResponse<typeof data>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})

expRouter.post('/daily-categories', async (c) => {
  try {
    const body = await c.req.json() as CreateExpDailyCategoryInput
    const data = await createExpDailyCategory(body)
    return c.json<ApiResponse<typeof data>>({ success: true, data }, 201)
  } catch (e) {
    return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.patch('/daily-categories/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json<ApiResponse<never>>({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateExpDailyCategoryInput
    const data = await updateExpDailyCategory(id, body)
    return c.json<ApiResponse<typeof data>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.get('/daily-description-subs', cacheStrategies.static, async (c) => {
  try { const data = await getExpDailyDescriptionSubs(); return c.json<ApiResponse<typeof data>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})

expRouter.post('/daily-description-subs', async (c) => {
  try {
    const body = await c.req.json() as CreateExpDailyDescriptionSubInput
    const data = await createExpDailyDescriptionSub(body)
    return c.json<ApiResponse<typeof data>>({ success: true, data }, 201)
  } catch (e) {
    return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.patch('/daily-description-subs/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json<ApiResponse<never>>({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateExpDailyDescriptionSubInput
    const data = await updateExpDailyDescriptionSub(id, body)
    return c.json<ApiResponse<typeof data>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.get('/yearly-categories', cacheStrategies.static, async (c) => {
  try { const data = await getExpYearlyCategories(); return c.json<ApiResponse<typeof data>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})

expRouter.post('/yearly-categories', async (c) => {
  try {
    const body = await c.req.json() as CreateExpYearlyCategoryInput
    const data = await createExpYearlyCategory(body)
    return c.json<ApiResponse<typeof data>>({ success: true, data }, 201)
  } catch (e) {
    return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.patch('/yearly-categories/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json<ApiResponse<never>>({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateExpYearlyCategoryInput
    const data = await updateExpYearlyCategory(id, body)
    return c.json<ApiResponse<typeof data>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.get('/yearly-description-subs', cacheStrategies.static, async (c) => {
  try { const data = await getExpYearlyDescriptionSubs(); return c.json<ApiResponse<typeof data>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})

expRouter.post('/yearly-description-subs', async (c) => {
  try {
    const body = await c.req.json() as CreateExpYearlyDescriptionSubInput
    const data = await createExpYearlyDescriptionSub(body)
    return c.json<ApiResponse<typeof data>>({ success: true, data }, 201)
  } catch (e) {
    return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.patch('/yearly-description-subs/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json<ApiResponse<never>>({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateExpYearlyDescriptionSubInput
    const data = await updateExpYearlyDescriptionSub(id, body)
    return c.json<ApiResponse<typeof data>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.get('/monthly-categories', cacheStrategies.static, async (c) => {
  try { const data = await getExpMonthlyCategories(); return c.json<ApiResponse<typeof data>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})

expRouter.post('/monthly-categories', async (c) => {
  try {
    const body = await c.req.json() as CreateExpMonthlyCategoryInput
    const data = await createExpMonthlyCategory(body)
    return c.json<ApiResponse<typeof data>>({ success: true, data }, 201)
  } catch (e) {
    return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.patch('/monthly-categories/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json<ApiResponse<never>>({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateExpMonthlyCategoryInput
    const data = await updateExpMonthlyCategory(id, body)
    return c.json<ApiResponse<typeof data>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.get('/monthly-description-subs', cacheStrategies.static, async (c) => {
  try { const data = await getExpMonthlyDescriptionSubs(); return c.json<ApiResponse<typeof data>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})

expRouter.post('/monthly-description-subs', async (c) => {
  try {
    const body = await c.req.json() as CreateExpMonthlyDescriptionSubInput
    const data = await createExpMonthlyDescriptionSub(body)
    return c.json<ApiResponse<typeof data>>({ success: true, data }, 201)
  } catch (e) {
    return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500)
  }
})

expRouter.patch('/monthly-description-subs/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json<ApiResponse<never>>({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateExpMonthlyDescriptionSubInput
    const data = await updateExpMonthlyDescriptionSub(id, body)
    return c.json<ApiResponse<typeof data>>({ success: true, data })
  } catch (e) {
    return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500)
  }
})

export default expRouter

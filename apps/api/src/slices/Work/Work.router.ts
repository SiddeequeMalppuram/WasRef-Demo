//#region src/slices/Work/Work.router.ts
/**
 * Consolidated Work router — all /work-* endpoints
 * served from a single Hono instance.
 */
//#endregion

import { Hono } from 'hono'
import { cacheResponse } from '../../middleware/memory-cache'
import { metrics } from '../../telemetry/metrics.js'
import {
  getWorkStatuses,
  getWorkStatusById,
  createWorkStatus,
  updateWorkStatus,
  deleteWorkStatus,
  getWorkStages,
  getWorkStageById,
  createWorkStage,
  updateWorkStage,
  deleteWorkStage,
  getWorkCategories,
  getWorkCategoryById,
  createWorkCategory,
  updateWorkCategory,
  deleteWorkCategory,
  getWorkDescriptions,
  getWorkDescriptionById,
  createWorkDescription,
  updateWorkDescription,
  deleteWorkDescription,
  getIDMain,
  getWorkMainFinal,
  getWorkOrders,
  getWorkOrdersByIDD,
  getWorkWorks,
  getWorkWorkById,
  createWorkWork,
  updateWorkWork,
  deleteWorkWork,
  getWorkCashByWorkId,
  getWorkCashById,
  createWorkCash,
  updateWorkCash,
  deleteWorkCash,
  getWorkWorkSubs,
  getAllWorkWorkSubs,
  getWorkWorkSubById,
  createWorkWorkSub,
  updateWorkWorkSub,
  deleteWorkWorkSub,
  getWorkWorkExpenses,
  getAllWorkWorkExpenses,
  getWorkWorkExpenseById,
  createWorkWorkExpense,
  updateWorkWorkExpense,
  deleteWorkWorkExpense,
  getWorkProducts,
  getAllWorkProducts,
  getWorkProductById,
  createWorkProduct,
  updateWorkProduct,
  deleteWorkProduct,
  getWorkPayments,
  getAllWorkPayments,
  getWorkPaymentById,
  createWorkPayment,
  updateWorkPayment,
  deleteWorkPayment,
  getChangedSince,
} from './Work.handlers.js'
import type { ApiResponse, ChangedSinceResponse } from '../Abstracts/Aib.types.js'
import type {
  CreateWorkStatusInput,
  UpdateWorkStatusInput,
  CreateWorkStageInput,
  UpdateWorkStageInput,
  CreateWorkCategoryInput,
  UpdateWorkCategoryInput,
  CreateWorkDescriptionInput,
  UpdateWorkDescriptionInput,
  WorkWorkQueryParams,
  CreateWorkWorkInput,
  UpdateWorkWorkInput,
  CreateWorkCashInput,
  UpdateWorkCashInput,
  CreateWorkWorkSubInput,
  UpdateWorkWorkSubInput,
  CreateWorkWorkExpenseInput,
  UpdateWorkWorkExpenseInput,
  CreateWorkProductInput,
  UpdateWorkProductInput,
  CreateWorkPaymentInput,
  UpdateWorkPaymentInput,
} from './Work.types.js'

const workRouter = new Hono()

// ══════════════════════════════════════════════════════════════════════════════════════════════
// /work-* routes
// ══════════════════════════════════════════════════════════════════════════════════════════════

// ── Work Status Endpoints ─────────────────────────────────────────────────────────────────────

workRouter.get('/work-statuses', async (c) => {
  try {
    const data = await getWorkStatuses()
    return c.json<ApiResponse<any[]>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any[]>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.get('/work-statuses/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const data = await getWorkStatusById(id)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work status not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.post('/work-statuses', async (c) => {
  try {
    const body = await c.req.json() as CreateWorkStatusInput
    const data = await createWorkStatus(body)
    return c.json<ApiResponse<any>>({ success: true, data }, 201)
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.patch('/work-statuses/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const body = await c.req.json() as UpdateWorkStatusInput
    const data = await updateWorkStatus(id, body)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work status not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.delete('/work-statuses/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const data = await deleteWorkStatus(id)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work status not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

// ── Work Stage Endpoints ─────────────────────────────────────────────────────────────────────

workRouter.get('/work-stages', cacheResponse(600), async (c) => {
  try {
    const data = await getWorkStages()
    return c.json<ApiResponse<any[]>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any[]>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.get('/work-stages/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const data = await getWorkStageById(id)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work stage not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.post('/work-stages', async (c) => {
  try {
    const body = await c.req.json() as CreateWorkStageInput
    const data = await createWorkStage(body)
    return c.json<ApiResponse<any>>({ success: true, data }, 201)
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.patch('/work-stages/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const body = await c.req.json() as UpdateWorkStageInput
    const data = await updateWorkStage(id, body)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work stage not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.delete('/work-stages/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const data = await deleteWorkStage(id)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work stage not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

// ── Work Category Endpoints ───────────────────────────────────────────────────────────────────

workRouter.get('/work-categories', async (c) => {
  try {
    const data = await getWorkCategories()
    return c.json<ApiResponse<any[]>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any[]>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.get('/work-categories/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const data = await getWorkCategoryById(id)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work category not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.post('/work-categories', async (c) => {
  try {
    const body = await c.req.json() as CreateWorkCategoryInput
    const data = await createWorkCategory(body)
    return c.json<ApiResponse<any>>({ success: true, data }, 201)
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.patch('/work-categories/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const body = await c.req.json() as UpdateWorkCategoryInput
    const data = await updateWorkCategory(id, body)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work category not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.delete('/work-categories/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const data = await deleteWorkCategory(id)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work category not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

// ── Work Description Endpoints ─────────────────────────────────────────────────────────────────

workRouter.get('/work-descriptions', async (c) => {
  try {
    const data = await getWorkDescriptions()
    return c.json<ApiResponse<any[]>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any[]>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.get('/work-descriptions/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const data = await getWorkDescriptionById(id)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work description not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.post('/work-descriptions', async (c) => {
  try {
    const body = await c.req.json() as CreateWorkDescriptionInput
    const data = await createWorkDescription(body)
    return c.json<ApiResponse<any>>({ success: true, data }, 201)
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.patch('/work-descriptions/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const body = await c.req.json() as UpdateWorkDescriptionInput
    const data = await updateWorkDescription(id, body)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work description not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.delete('/work-descriptions/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const data = await deleteWorkDescription(id)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work description not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

// ── Work Work Endpoints ───────────────────────────────────────────────────────────────────────

workRouter.get('/work-works', async (c) => {
  try {
    const params = c.req.query() as WorkWorkQueryParams
    const activeOnly = c.req.query('active') === '1' || c.req.query('active') === 'true'
    const data = await getWorkWorks(params, activeOnly)
    return c.json<ApiResponse<any[]>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any[]>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.get('/work-works/changed-since', async (c) => {
  try {
    const since = parseInt(c.req.query('since') || '0')
    const activeOnly = c.req.query('active') === '1' || c.req.query('active') === 'true'
    const data = await getChangedSince(since, activeOnly)
    return c.json<ApiResponse<{ changedIds: number[]; since: number; count: number }>>({
      success: true,
      data: {
        changedIds: data.map((r) => r.idWork),
        since,
        count: data.length,
      },
    })
  } catch (error) {
    return c.json<ApiResponse<{ changedIds: number[]; since: number; count: number }>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.get('/work-works/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const activeOnly = c.req.query('active') === '1' || c.req.query('active') === 'true'
    const data = await getWorkWorkById(id, activeOnly)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work order not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.post('/work-works', async (c) => {
  try {
    const body = await c.req.json() as CreateWorkWorkInput
    const data = await createWorkWork(body)
    metrics.workOrdersCreated.inc()
    return c.json<ApiResponse<any>>({ success: true, data }, 201)
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.patch('/work-works/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const rawBody = await c.req.json()
    const body = rawBody as UpdateWorkWorkInput
    const data = await updateWorkWork(id, body)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work order not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error: any) {
    const errorMessage = error?.message || String(error)
    return c.json<ApiResponse<any>>({ success: false, error: errorMessage }, 500)
  }
})

workRouter.delete('/work-works/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const data = await deleteWorkWork(id)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work order not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

// ── Work Cash Endpoints ───────────────────────────────────────────────────────────────────────

workRouter.get('/work-works/:id/cash', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const data = await getWorkCashByWorkId(id)
    return c.json<ApiResponse<any[]>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any[]>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.get('/work-cash/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const data = await getWorkCashById(id)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work cash not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.post('/work-works/:id/cash', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const body = await c.req.json() as CreateWorkCashInput
    const data = await createWorkCash({ ...body, idWork: id })
    return c.json<ApiResponse<any>>({ success: true, data }, 201)
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.patch('/work-cash/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const body = await c.req.json() as UpdateWorkCashInput
    const data = await updateWorkCash(id, body)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work cash not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.delete('/work-cash/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const data = await deleteWorkCash(id)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work cash not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

// ── Work WorkSub Endpoints ─────────────────────────────────────────────────────────────────────

workRouter.get('/work-works/:id/subs', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const data = await getWorkWorkSubs(id)
    return c.json<ApiResponse<any[]>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any[]>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.get('/work-subs/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const data = await getWorkWorkSubById(id)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work sub-item not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.post('/work-subs', async (c) => {
  try {
    const body = await c.req.json() as CreateWorkWorkSubInput
    const data = await createWorkWorkSub(body)
    return c.json<ApiResponse<any>>({ success: true, data }, 201)
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.patch('/work-subs/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const body = await c.req.json() as UpdateWorkWorkSubInput
    const data = await updateWorkWorkSub(id, body)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work sub-item not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.delete('/work-subs/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const data = await deleteWorkWorkSub(id)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work sub-item not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.get('/work-subs', async (c) => {
  try {
    const data = await getAllWorkWorkSubs()
    return c.json<ApiResponse<any[]>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any[]>>({ success: false, error: String(error) }, 500)
  }
})

// ── Work WorkExpense Endpoints ────────────────────────────────────────────────────────────────

workRouter.get('/work-works/:id/expenses', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const data = await getWorkWorkExpenses(id)
    return c.json<ApiResponse<any[]>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any[]>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.get('/work-expenses/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const data = await getWorkWorkExpenseById(id)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work expense not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.post('/work-expenses', async (c) => {
  try {
    const body = await c.req.json() as CreateWorkWorkExpenseInput
    const data = await createWorkWorkExpense(body)
    return c.json<ApiResponse<any>>({ success: true, data }, 201)
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.patch('/work-expenses/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const body = await c.req.json() as UpdateWorkWorkExpenseInput
    const data = await updateWorkWorkExpense(id, body)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work expense not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.delete('/work-expenses/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const data = await deleteWorkWorkExpense(id)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work expense not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.get('/work-expenses', async (c) => {
  try {
    const data = await getAllWorkWorkExpenses()
    return c.json<ApiResponse<any[]>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any[]>>({ success: false, error: String(error) }, 500)
  }
})

// ── Work Product Endpoints ──────────────────────────────────────────────────────────────────────

workRouter.get('/work-works/:id/products', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const data = await getWorkProducts(id)
    return c.json<ApiResponse<any[]>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any[]>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.get('/work-products/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const data = await getWorkProductById(id)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work product not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.post('/work-products', async (c) => {
  try {
    const body = await c.req.json() as CreateWorkProductInput
    const data = await createWorkProduct(body)
    return c.json<ApiResponse<any>>({ success: true, data }, 201)
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.patch('/work-products/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const body = await c.req.json() as UpdateWorkProductInput
    const data = await updateWorkProduct(id, body)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work product not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.delete('/work-products/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const data = await deleteWorkProduct(id)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work product not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.get('/work-products', async (c) => {
  try {
    const data = await getAllWorkProducts()
    return c.json<ApiResponse<any[]>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any[]>>({ success: false, error: String(error) }, 500)
  }
})

// ── Work Payment Endpoints ─────────────────────────────────────────────────────────────────────

workRouter.get('/work-works/:id/payments', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const data = await getWorkPayments(id)
    return c.json<ApiResponse<any[]>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any[]>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.get('/work-payments/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const data = await getWorkPaymentById(id)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work payment not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.post('/work-payments', async (c) => {
  try {
    const body = await c.req.json() as CreateWorkPaymentInput
    const data = await createWorkPayment(body)
    return c.json<ApiResponse<any>>({ success: true, data }, 201)
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.patch('/work-payments/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const body = await c.req.json() as UpdateWorkPaymentInput
    const data = await updateWorkPayment(id, body)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work payment not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.delete('/work-payments/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0')
    const data = await deleteWorkPayment(id)
    if (!data) {
      return c.json<ApiResponse<any>>({ success: false, error: 'Work payment not found' }, 404)
    }
    return c.json<ApiResponse<any>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.get('/work-payments', async (c) => {
  try {
    const data = await getAllWorkPayments()
    return c.json<ApiResponse<any[]>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any[]>>({ success: false, error: String(error) }, 500)
  }
})

// ── ID Main Endpoints ──────────────────────────────────────────────────────────────────────

workRouter.get('/id-main', async (c) => {
  try {
    const data = await getIDMain()
    return c.json<ApiResponse<any[]>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any[]>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.get('/work-main-final', async (c) => {
  try {
    const data = await getWorkMainFinal()
    return c.json<ApiResponse<any[]>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any[]>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.get('/work-orders', async (c) => {
  try {
    const data = await getWorkOrders()
    return c.json<ApiResponse<any[]>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any[]>>({ success: false, error: String(error) }, 500)
  }
})

workRouter.get('/work-orders-by-idd', async (c) => {
  try {
    const data = await getWorkOrdersByIDD()
    return c.json<ApiResponse<any[]>>({ success: true, data })
  } catch (error) {
    return c.json<ApiResponse<any[]>>({ success: false, error: String(error) }, 500)
  }
})

export default workRouter

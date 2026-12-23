//#region apps/api/src/slices/Total/index.ts
/**
 * Total hierarchy router — read-only aggregation + work-order update.
 *
 * Endpoints:
 * - GET  /api/total/hierarchy         → TotalHierarchyDTO (grand total + years + months)
 * - GET  /api/total/days              → DayDTO[] (per-day rows for a given year/month)
 * - GET  /api/total/day-detail        → DayDetailDTO (work orders for a specific day)
 * - GET  /api/total/work-order-detail → WorkOrderDetailDTO (work order + sub-items)
 * - PUT  /api/total/work-order/:idWork → WorkOrderSummaryDTO (update editable fields)
 */
//#endregion

import { Hono } from 'hono'
import { cacheStrategies } from '../../middleware/cache.js'
import { getTotalHierarchy, getTotalDays } from './Total.handlers.js'
import { getDayDetail, getWorkOrderDetail, updateWorkOrder, createWorkSub, updateWorkSub, deleteWorkSub } from './TotalWork/TotalWork.handlers.js'
import { getSalesDayDetail, getSaleDetail, updateSale, getSaleSubs, createSaleSub, updateSaleSub, deleteSaleSub, getSalePayments, createSalePayment, updateSalePayment, deleteSalePayment } from './TotalSale/TotalSale.handlers.js'
import { getBulkDayDetail, getBulkDetail, updateBulk, getBulkSaleSubs, createBulkSaleSub, updateBulkSaleSub, deleteBulkSaleSub, getBulkSaleExpenses, createBulkSaleExpense, updateBulkSaleExpense, deleteBulkSaleExpense, getBulkSalePayments, createBulkSalePayment, updateBulkSalePayment, deleteBulkSalePayment } from './TotalBulk/TotalBulk.handlers.js'
import type { ApiResponse } from '../Abstracts/Aib.types.js'
import type { DayDTO, TotalHierarchyDTO } from './Total.types.js'
import type { DayDetailDTO, WorkOrderDetailDTO, WorkOrderSummaryDTO, WorkSubDetailDTO, UpdateWorkOrderInput, UpdateWorkSubInput, CreateWorkSubInput } from './TotalWork/TotalWork.types.js'
import type { SalesDetailDTO, SaleDetailDTO, UpdateSaleInput, SaleSubDetailDTO, CreateSaleSubInput, UpdateSaleSubInput, SalePaymentDTO, CreateSalePaymentInput, UpdateSalePaymentInput } from './TotalSale/TotalSale.types.js'
import type { BulkDetailDTO, BulkSaleDetailDTO, UpdateBulkInput, BulkSaleSubDetailDTO, CreateBulkSaleSubInput, UpdateBulkSaleSubInput, BulkSaleExpenseDTO, CreateBulkSaleExpenseInput, UpdateBulkSaleExpenseInput, BulkSalePaymentDTO, CreateBulkSalePaymentInput, UpdateBulkSalePaymentInput } from './TotalBulk/TotalBulk.types.js'
import { getExpensesDayDetail, getExpDailyDetail, updateExpDaily, getExpDailySubs, createExpDailySub, updateExpDailySub, deleteExpDailySub, getExpDailyCash, createExpDailyCash, updateExpDailyCash, deleteExpDailyCash, getExpMonthlyDetail, updateExpMonthly, getExpMonthlySubs, createExpMonthlySub, updateExpMonthlySub, deleteExpMonthlySub, getExpMonthlyCash, createExpMonthlyCash, updateExpMonthlyCash, deleteExpMonthlyCash, getExpYearlyDetail, updateExpYearly, getExpYearlySubs, createExpYearlySub, updateExpYearlySub, deleteExpYearlySub, getExpYearlyCash, createExpYearlyCash, updateExpYearlyCash, deleteExpYearlyCash, getExpDailyCategories, getExpDailyDescriptionSubs, getExpYearlyCategories, getExpYearlyDescriptions, getExpMonthlyCategories, getExpMonthlyDescriptionSubs } from './TotalExp/TotalExp.handlers.js'
import { getCapitalsDayDetail, getCapAssetDetail, updateCapAsset, getCapExpenseDetail, updateCapExpense, getCapAssetCategories, getCapAssetDescriptions, getCapExpenseCategories, getCapExpenseDescriptions } from './TotalCap/TotalCap.handlers.js'
import { getPurchasesDayDetail, getPurchaseDetail, updatePurchase, getPurchaseSubs, createPurchaseSub, updatePurchaseSub, deletePurchaseSub, getPurchaseExpenses, createPurchaseExpense, updatePurchaseExpense, deletePurchaseExpense, getPurchasePayments, createPurchasePayment, updatePurchasePayment, deletePurchasePayment, getPurchaseCash, createPurchaseCash, updatePurchaseCash, deletePurchaseCash, getPurchaseBulkDetail, updatePurchaseBulk, getPurchaseBulkSubs, createPurchaseBulkSub, updatePurchaseBulkSub, deletePurchaseBulkSub, getPurchaseBulkCash, createPurchaseBulkCash, updatePurchaseBulkCash, deletePurchaseBulkCash, getPurchaseBulkPayments, createPurchaseBulkPayment, updatePurchaseBulkPayment, deletePurchaseBulkPayment } from './TotalPurch/TotalPurch.handlers.js'
import { getProdsDayDetail, getProdOpenStockDetail, updateProdOpenStock, getProdOpenStockSubs, createProdOpenStockSub, updateProdOpenStockSub, deleteProdOpenStockSub, getProdOpenStockCash, createProdOpenStockCash, updateProdOpenStockCash, deleteProdOpenStockCash, getProdDamageDetail, updateProdDamage, getProdDamageSubs, createProdDamageSub, updateProdDamageSub, deleteProdDamageSub, getProdDamageCash, createProdDamageCash, updateProdDamageCash, deleteProdDamageCash, getProdCorrectionDetail, updateProdCorrection, getProdCorrectionSubs, createProdCorrectionSub, updateProdCorrectionSub, deleteProdCorrectionSub, getProdCorrectionCash, createProdCorrectionCash, updateProdCorrectionCash, deleteProdCorrectionCash } from './TotalProd/TotalProd.handlers.js'
import { getBulkProdsDayDetail, getBulkProdOpenStockDetail, updateBulkProdOpenStock, getBulkProdOpenStockSubs, createBulkProdOpenStockSub, updateBulkProdOpenStockSub, deleteBulkProdOpenStockSub, getBulkProdOpenStockCash, createBulkProdOpenStockCash, updateBulkProdOpenStockCash, deleteBulkProdOpenStockCash, getBulkProdCorrectionDetail, updateBulkProdCorrection, getBulkProdCorrectionSubs, createBulkProdCorrectionSub, updateBulkProdCorrectionSub, deleteBulkProdCorrectionSub, getBulkProdCorrectionCash, createBulkProdCorrectionCash, updateBulkProdCorrectionCash, deleteBulkProdCorrectionCash } from './TotalBulkProd/TotalBulkProd.handlers.js'
import type { ExpensesDetailDTO, ExpDailyDetailDTO, UpdateExpDailyInput, ExpDailySubDetailDTO, CreateExpDailySubInput, UpdateExpDailySubInput, ExpDailyCashDTO, CreateExpDailyCashInput, UpdateExpDailyCashInput, ExpMonthlyDetailDTO, UpdateExpMonthlyInput, ExpMonthlySubDetailDTO, CreateExpMonthlySubInput, UpdateExpMonthlySubInput, ExpMonthlyCashDTO, CreateExpMonthlyCashInput, UpdateExpMonthlyCashInput, ExpYearlyDetailDTO, UpdateExpYearlyInput, ExpYearlySubDetailDTO, CreateExpYearlySubInput, UpdateExpYearlySubInput, ExpYearlyCashDTO, CreateExpYearlyCashInput, UpdateExpYearlyCashInput } from './TotalExp/TotalExp.types.js'
import type { CapitalsDetailDTO, CapAssetDetailDTO, UpdateCapAssetInput, CapExpenseDetailDTO, UpdateCapExpenseInput } from './TotalCap/TotalCap.types.js'
import type { PurchasesDetailDTO, PurchaseDetailDTO, UpdatePurchaseInput, PurchaseSubDetailDTO, CreatePurchaseSubInput, UpdatePurchaseSubInput, PurchaseExpenseDTO, CreatePurchaseExpenseInput, UpdatePurchaseExpenseInput, PurchasePaymentDTO, CreatePurchasePaymentInput, UpdatePurchasePaymentInput, PurchaseCashDTO, CreatePurchaseCashInput, UpdatePurchaseCashInput, PurchaseBulkDetailDTO, UpdatePurchaseBulkInput, PurchaseBulkSubDetailDTO, CreatePurchaseBulkSubInput, UpdatePurchaseBulkSubInput, PurchaseBulkCashDTO, CreatePurchaseBulkCashInput, UpdatePurchaseBulkCashInput, PurchaseBulkPaymentDTO, CreatePurchaseBulkPaymentInput, UpdatePurchaseBulkPaymentInput } from './TotalPurch/TotalPurch.types.js'
import type { ProdsDetailDTO, ProdOpenStockDetailDTO, UpdateProdOpenStockInput, ProdOpenStockSubDTO, CreateProdOpenStockSubInput, UpdateProdOpenStockSubInput, ProdOpenStockCashDTO, CreateProdOpenStockCashInput, UpdateProdOpenStockCashInput, ProdDamageDetailDTO, UpdateProdDamageInput, ProdDamageSubDTO, CreateProdDamageSubInput, UpdateProdDamageSubInput, ProdDamageCashDTO, CreateProdDamageCashInput, UpdateProdDamageCashInput, ProdCorrectionDetailDTO, UpdateProdCorrectionInput, ProdCorrectionSubDTO, CreateProdCorrectionSubInput, UpdateProdCorrectionSubInput, ProdCorrectionCashDTO, CreateProdCorrectionCashInput, UpdateProdCorrectionCashInput } from './TotalProd/TotalProd.types.js'
import type { BulkProdsDetailDTO, BulkProdOpenStockDetailDTO, UpdateBulkProdOpenStockInput, BulkProdOpenStockSubDTO, CreateBulkProdOpenStockSubInput, UpdateBulkProdOpenStockSubInput, BulkProdOpenStockCashDTO, CreateBulkProdOpenStockCashInput, UpdateBulkProdOpenStockCashInput, BulkProdCorrectionDetailDTO, UpdateBulkProdCorrectionInput, BulkProdCorrectionSubDTO, CreateBulkProdCorrectionSubInput, UpdateBulkProdCorrectionSubInput, BulkProdCorrectionCashDTO, CreateBulkProdCorrectionCashInput, UpdateBulkProdCorrectionCashInput } from './TotalBulkProd/TotalBulkProd.types.js'

export const totalRouter = new Hono()

// GET /api/total/hierarchy — grand total + year/month nesting
// ── Hierarchy ───────────────────────────────────────────────────────────────────────
totalRouter.get('/hierarchy', cacheStrategies.realtime, async (c) => {
  try {
    const data = await getTotalHierarchy()
    return c.json<ApiResponse<TotalHierarchyDTO>>({ success: true, data })
  } catch (error) {
    console.error('Error fetching total hierarchy:', error)
    return c.json<ApiResponse<TotalHierarchyDTO>>(
      { success: false, error: 'Failed to fetch total hierarchy' },
      500,
    )
  }
})

// GET /api/total/days?year=Y&month=M — day-level rows for a specific month
// ── Day Detail ────────────────────────────────────────────────────────────────────────
totalRouter.get('/days', cacheStrategies.realtime, async (c) => {
  try {
    const year = parseInt(c.req.query('year') ?? '')
    const month = parseInt(c.req.query('month') ?? '')

    if (Number.isNaN(year) || Number.isNaN(month)) {
      return c.json<ApiResponse<DayDTO[]>>(
        { success: false, error: 'Missing or invalid year/month parameters' },
        400,
      )
    }

    const data = await getTotalDays(year, month)
    return c.json<ApiResponse<DayDTO[]>>({ success: true, data })
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    console.error('Error fetching total days:', msg)
    return c.json<ApiResponse<DayDTO[]>>(
      { success: false, error: msg },
      500,
    )
  }
})

// GET /api/total/day-detail?idDate=N — work orders for a specific day
// ── Day Detail ──────
totalRouter.get('/day-detail', cacheStrategies.realtime, async (c) => {
  try {
    const idDate = parseInt(c.req.query('idDate') ?? '')

    if (Number.isNaN(idDate)) {
      return c.json<ApiResponse<DayDetailDTO>>(
        { success: false, error: 'Missing or invalid idDate parameter' },
        400,
      )
    }

    const data = await getDayDetail(idDate)
    return c.json<ApiResponse<DayDetailDTO>>({ success: true, data })
  } catch (error) {
    console.error('Error fetching day detail:', error)
    const message = error instanceof Error ? error.message : 'Failed to fetch day detail'
    return c.json<ApiResponse<DayDetailDTO>>(
      { success: false, error: message },
      500,
    )
  }
})

// GET /api/total/work-order-detail?idWork=N — work order with sub-items
// ── Work Order Detail ──────
totalRouter.get('/work-order-detail', cacheStrategies.realtime, async (c) => {
  try {
    const idWork = parseInt(c.req.query('idWork') ?? '')

    if (Number.isNaN(idWork)) {
      return c.json<ApiResponse<WorkOrderDetailDTO>>(
        { success: false, error: 'Missing or invalid idWork parameter' },
        400,
      )
    }

    const data = await getWorkOrderDetail(idWork)
    return c.json<ApiResponse<WorkOrderDetailDTO>>({ success: true, data })
  } catch (error) {
    console.error('Error fetching work order detail:', error)
    const message = error instanceof Error ? error.message : 'Failed to fetch work order detail'
    return c.json<ApiResponse<WorkOrderDetailDTO>>(
      { success: false, error: message },
      500,
    )
  }
})

// PUT /api/total/work-order/:idWork — update editable work-order fields
// ── Work Order Update ──────
totalRouter.put('/work-order/:idWork', async (c) => {
  try {
    const idWork = parseInt(c.req.param('idWork') ?? '')
    if (Number.isNaN(idWork)) {
      return c.json<ApiResponse<WorkOrderSummaryDTO>>(
        { success: false, error: 'Invalid idWork parameter' },
        400,
      )
    }

    const body = await c.req.json() as UpdateWorkOrderInput

    // Validate numeric fields
    const numericFields: (keyof UpdateWorkOrderInput)[] = [
      'idStatus', 'idStage', 'tam', 'discount', 'cashIN', 'paid',
      'vAmount', 'pAmount', 'workExp', 'workExpPaid', 'finalized',
    ]
    for (const field of numericFields) {
      const value = body[field]
      if (value !== undefined && (typeof value !== 'number' || Number.isNaN(value))) {
        return c.json<ApiResponse<WorkOrderSummaryDTO>>(
          { success: false, error: `Field "${field}" must be a valid number` },
          400,
        )
      }
    }

    const data = await updateWorkOrder(idWork, body)
    return c.json<ApiResponse<WorkOrderSummaryDTO>>({ success: true, data })
  } catch (error) {
    console.error('Error updating work order:', error)
    const message = error instanceof Error ? error.message : 'Failed to update work order'
    return c.json<ApiResponse<WorkOrderSummaryDTO>>(
      { success: false, error: message },
      500,
    )
  }
})

// POST /api/total/work-sub — create a new work sub-item
// ── Work Sub Create ──────
totalRouter.post('/work-sub', async (c) => {
  try {
    const body = await c.req.json() as CreateWorkSubInput

    if (!body.idWork || typeof body.idWork !== 'number' || Number.isNaN(body.idWork)) {
      return c.json<ApiResponse<WorkSubDetailDTO>>(
        { success: false, error: 'Invalid or missing idWork' },
        400,
      )
    }
    if (!body.idCategory || typeof body.idCategory !== 'number' || Number.isNaN(body.idCategory)) {
      return c.json<ApiResponse<WorkSubDetailDTO>>(
        { success: false, error: 'Invalid or missing idCategory' },
        400,
      )
    }

    const data = await createWorkSub(body)
    return c.json<ApiResponse<WorkSubDetailDTO>>({ success: true, data }, 201)
  } catch (error) {
    console.error('Error creating work sub-item:', error)
    const message = error instanceof Error ? error.message : 'Failed to create work sub-item'
    return c.json<ApiResponse<WorkSubDetailDTO>>(
      { success: false, error: message },
      500,
    )
  }
})

// PATCH /api/total/work-sub/:id — update a work sub-item
// ── Work Sub Update ──────
totalRouter.patch('/work-sub/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) {
      return c.json<ApiResponse<WorkSubDetailDTO>>(
        { success: false, error: 'Invalid id parameter' },
        400,
      )
    }

    const body = await c.req.json() as UpdateWorkSubInput

    // Validate numeric fields
    const numericFields: (keyof UpdateWorkSubInput)[] = [
      'idCategory', 'qty', 'rate', 'amount', 'discount', 'pAmount', 'vat', 'vAmountSub',
    ]
    for (const field of numericFields) {
      const value = body[field]
      if (value !== undefined && (typeof value !== 'number' || Number.isNaN(value))) {
        return c.json<ApiResponse<WorkSubDetailDTO>>(
          { success: false, error: `Field "${field}" must be a valid number` },
          400,
        )
      }
    }

    const data = await updateWorkSub(id, body)
    return c.json<ApiResponse<WorkSubDetailDTO>>({ success: true, data })
  } catch (error) {
    console.error('Error updating work sub-item:', error)
    const message = error instanceof Error ? error.message : 'Failed to update work sub-item'
    return c.json<ApiResponse<WorkSubDetailDTO>>(
      { success: false, error: message },
      500,
    )
  }
})

// DELETE /api/total/work-sub/:id — delete a work sub-item
// ── Work Sub Delete ──────
totalRouter.delete('/work-sub/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) {
      return c.json<ApiResponse<void>>(
        { success: false, error: 'Invalid id parameter' },
        400,
      )
    }

    await deleteWorkSub(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (error) {
    console.error('Error deleting work sub-item:', error)
    const message = error instanceof Error ? error.message : 'Failed to delete work sub-item'
    return c.json<ApiResponse<void>>(
      { success: false, error: message },
      500,
    )
  }
})

// ── Domain Day Detail Routes ────────────────────────────────────────────────────────

/**
 * Generic handler factory for domain day-detail routes.
 * Validates idDate, calls the handler, and returns the standard ApiResponse envelope.
 */
function createDomainDayDetailRoute<T>(
  path: string,
  handler: (idDate: number) => Promise<T>,
) {
  totalRouter.get(path, cacheStrategies.realtime, async (c) => {
    try {
      const idDate = parseInt(c.req.query('idDate') ?? '')

      if (Number.isNaN(idDate)) {
        return c.json<ApiResponse<T>>(
          { success: false, error: 'Missing or invalid idDate parameter' },
          400,
        )
      }

      const data = await handler(idDate)
      return c.json<ApiResponse<T>>({ success: true, data })
    } catch (error) {
      console.error(`Error fetching ${path}:`, error)
      const message = error instanceof Error ? error.message : `Failed to fetch ${path}`
      return c.json<ApiResponse<T>>(
        { success: false, error: message },
        500,
      )
    }
})

// ── Sale Sub Routes ──────────────────────────────────────────────────────────────────

// GET /api/total/sale-subs?idSale=N — all sub-items for a sale
totalRouter.get('/sale-subs', cacheStrategies.realtime, async (c) => {
  try {
    const idSale = parseInt(c.req.query('idSale') ?? '')
    if (Number.isNaN(idSale)) return c.json({ success: false, error: 'Missing idSale' }, 400)
    const data = await getSaleSubs(idSale)
    return c.json<ApiResponse<SaleSubDetailDTO[]>>({ success: true, data })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to fetch sale subs'
    return c.json<ApiResponse<SaleSubDetailDTO[]>>({ success: false, error: message }, 500)
  }
})

// POST /api/total/sale-subs — create a sale sub-item
totalRouter.post('/sale-subs', async (c) => {
  try {
    const body = await c.req.json() as CreateSaleSubInput
    if (!body.idSale || !body.idProduct) return c.json({ success: false, error: 'idSale and idProduct required' }, 400)
    const data = await createSaleSub(body)
    return c.json<ApiResponse<SaleSubDetailDTO>>({ success: true, data }, 201)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create sale sub'
    return c.json<ApiResponse<SaleSubDetailDTO>>({ success: false, error: message }, 500)
  }
})

// PATCH /api/total/sale-subs/:id — update a sale sub-item
totalRouter.patch('/sale-subs/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateSaleSubInput
    const data = await updateSaleSub(id, body)
    return c.json<ApiResponse<SaleSubDetailDTO>>({ success: true, data })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to update sale sub'
    return c.json<ApiResponse<SaleSubDetailDTO>>({ success: false, error: message }, 500)
  }
})

// DELETE /api/total/sale-subs/:id — delete a sale sub-item
totalRouter.delete('/sale-subs/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deleteSaleSub(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to delete sale sub'
    return c.json<ApiResponse<void>>({ success: false, error: message }, 500)
  }
})

// ── Sale Payment Routes ──────────────────────────────────────────────────────────────

// GET /api/total/sale-payments?idSale=N — all payments for a sale
totalRouter.get('/sale-payments', cacheStrategies.realtime, async (c) => {
  try {
    const idSale = parseInt(c.req.query('idSale') ?? '')
    if (Number.isNaN(idSale)) return c.json({ success: false, error: 'Missing idSale' }, 400)
    const data = await getSalePayments(idSale)
    return c.json<ApiResponse<SalePaymentDTO[]>>({ success: true, data })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to fetch sale payments'
    return c.json<ApiResponse<SalePaymentDTO[]>>({ success: false, error: message }, 500)
  }
})

// POST /api/total/sale-payments — create a sale payment
totalRouter.post('/sale-payments', async (c) => {
  try {
    const body = await c.req.json() as CreateSalePaymentInput
    if (!body.idSale) return c.json({ success: false, error: 'idSale required' }, 400)
    const data = await createSalePayment(body)
    return c.json<ApiResponse<SalePaymentDTO>>({ success: true, data }, 201)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create sale payment'
    return c.json<ApiResponse<SalePaymentDTO>>({ success: false, error: message }, 500)
  }
})

// PATCH /api/total/sale-payments/:id — update a sale payment
totalRouter.patch('/sale-payments/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateSalePaymentInput
    const data = await updateSalePayment(id, body)
    return c.json<ApiResponse<SalePaymentDTO>>({ success: true, data })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to update sale payment'
    return c.json<ApiResponse<SalePaymentDTO>>({ success: false, error: message }, 500)
  }
})

// DELETE /api/total/sale-payments/:id — delete a sale payment
totalRouter.delete('/sale-payments/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deleteSalePayment(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to delete sale payment'
    return c.json<ApiResponse<void>>({ success: false, error: message }, 500)
  }
})
}

createDomainDayDetailRoute<SalesDetailDTO>('/sales/day', getSalesDayDetail)
createDomainDayDetailRoute<BulkDetailDTO>('/bulk/day', getBulkDayDetail)
createDomainDayDetailRoute<ExpensesDetailDTO>('/expenses/day', getExpensesDayDetail)
createDomainDayDetailRoute<CapitalsDetailDTO>('/capital/day', getCapitalsDayDetail)
createDomainDayDetailRoute<PurchasesDetailDTO>('/purchases/day', getPurchasesDayDetail)
createDomainDayDetailRoute<ProdsDetailDTO>('/prod/day', getProdsDayDetail)
createDomainDayDetailRoute<BulkProdsDetailDTO>('/bulk-prod/day', getBulkProdsDayDetail)

// ── Sale Detail Routes ────────────────────────────────────────────────────────────────

// GET /api/total/sale-detail?idSale=N — full sale record with JOINed names
totalRouter.get('/sale-detail', cacheStrategies.realtime, async (c) => {
  try {
    const idSale = parseInt(c.req.query('idSale') ?? '')

    if (Number.isNaN(idSale)) {
      return c.json<ApiResponse<SaleDetailDTO>>(
        { success: false, error: 'Missing or invalid idSale parameter' },
        400,
      )
    }

    const data = await getSaleDetail(idSale)
    return c.json<ApiResponse<SaleDetailDTO>>({ success: true, data })
  } catch (error) {
    console.error('Error fetching sale detail:', error)
    const message = error instanceof Error ? error.message : 'Failed to fetch sale detail'
    return c.json<ApiResponse<SaleDetailDTO>>(
      { success: false, error: message },
      500,
    )
  }
})

// PUT /api/total/sale/:idSale — update editable sale fields
totalRouter.put('/sale/:idSale', async (c) => {
  try {
    const idSale = parseInt(c.req.param('idSale') ?? '')
    if (Number.isNaN(idSale)) {
      return c.json<ApiResponse<SaleDetailDTO>>(
        { success: false, error: 'Invalid idSale parameter' },
        400,
      )
    }

    const body = await c.req.json() as UpdateSaleInput

    // Validate numeric fields
    const numericFields: (keyof UpdateSaleInput)[] = [
      'idd', 'idCustomer', 'saleAmount', 'discount', 'cashIN', 'paid',
      'vat', 'vAmount', 'pAmount', 'saleExp', 'saleExpPaid', 'finalized',
    ]
    for (const field of numericFields) {
      const value = body[field]
      if (value !== undefined && (typeof value !== 'number' || Number.isNaN(value))) {
        return c.json<ApiResponse<SaleDetailDTO>>(
          { success: false, error: `Field "${field}" must be a valid number` },
          400,
        )
      }
    }

    const data = await updateSale(idSale, body)
    return c.json<ApiResponse<SaleDetailDTO>>({ success: true, data })
  } catch (error) {
    console.error('Error updating sale:', error)
    const message = error instanceof Error ? error.message : 'Failed to update sale'
    return c.json<ApiResponse<SaleDetailDTO>>(
      { success: false, error: message },
      500,
    )
  }
})

// ── Bulk Detail Routes ────────────────────────────────────────────────────────────────

// GET /api/total/bulk-detail?idBSale=N — full bulk sale record with JOINed names
totalRouter.get('/bulk-detail', cacheStrategies.realtime, async (c) => {
  try {
    const idBSale = parseInt(c.req.query('idBSale') ?? '')
    const id = Number.isNaN(idBSale) ? parseInt(c.req.query('idBulk') ?? '') : idBSale
    if (Number.isNaN(id)) {
      return c.json<ApiResponse<BulkSaleDetailDTO>>(
        { success: false, error: 'Missing or invalid idBSale parameter' },
        400,
      )
    }
    const data = await getBulkDetail(id)
    return c.json<ApiResponse<BulkSaleDetailDTO>>({ success: true, data })
  } catch (error) {
    console.error('Error fetching bulk detail:', error)
    const message = error instanceof Error ? error.message : 'Failed to fetch bulk detail'
    return c.json<ApiResponse<BulkSaleDetailDTO>>(
      { success: false, error: message },
      500,
    )
  }
})

// PUT /api/total/bulk/:idBSale — update editable bulk sale fields
totalRouter.put('/bulk/:idBSale', async (c) => {
  try {
    const idBSale = parseInt(c.req.param('idBSale') ?? '')
    if (Number.isNaN(idBSale)) {
      return c.json<ApiResponse<BulkSaleDetailDTO>>(
        { success: false, error: 'Invalid idBSale parameter' },
        400,
      )
    }
    const body = await c.req.json() as UpdateBulkInput
    const numericFields: (keyof UpdateBulkInput)[] = [
      'idd', 'idPaid', 'idCustomer', 'idStatus', 'bSaleAmount', 'vatAmount', 'discount', 'finalAmount', 'bSalePaid', 'bSaleCredit', 'bSaleExp', 'bSaleExpPaid', 'bSaleCost', 'finalized',
    ]
    for (const field of numericFields) {
      const value = body[field]
      if (value !== undefined && (typeof value !== 'number' || Number.isNaN(value))) {
        return c.json<ApiResponse<BulkSaleDetailDTO>>(
          { success: false, error: `Field "${field}" must be a valid number` },
          400,
        )
      }
    }
    const data = await updateBulk(idBSale, body)
    return c.json<ApiResponse<BulkSaleDetailDTO>>({ success: true, data })
  } catch (error) {
    console.error('Error updating bulk sale:', error)
    const message = error instanceof Error ? error.message : 'Failed to update bulk sale'
    return c.json<ApiResponse<BulkSaleDetailDTO>>(
      { success: false, error: message },
      500,
    )
  }
})

// ── Bulk Sale Sub Routes ──────────────────────────────────────────────────────────────

// GET /api/total/bulk-subs?idBSale=N — all sub-items for a bulk sale
totalRouter.get('/bulk-subs', cacheStrategies.realtime, async (c) => {
  try {
    const raw = c.req.query('idBSale') ?? c.req.query('idBulk') ?? ''
    const idBSale = parseInt(raw)
    if (Number.isNaN(idBSale)) return c.json({ success: false, error: 'Missing idBSale' }, 400)
    const data = await getBulkSaleSubs(idBSale)
    return c.json<ApiResponse<BulkSaleSubDetailDTO[]>>({ success: true, data })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to fetch bulk subs'
    return c.json<ApiResponse<BulkSaleSubDetailDTO[]>>({ success: false, error: message }, 500)
  }
})

// POST /api/total/bulk-subs — create a bulk sale sub-item
totalRouter.post('/bulk-subs', async (c) => {
  try {
    const body = await c.req.json() as CreateBulkSaleSubInput
    if (!body.idBSale || !body.idBProduct) return c.json({ success: false, error: 'idBSale and idBProduct required' }, 400)
    const data = await createBulkSaleSub(body)
    return c.json<ApiResponse<BulkSaleSubDetailDTO>>({ success: true, data }, 201)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create bulk sub'
    return c.json<ApiResponse<BulkSaleSubDetailDTO>>({ success: false, error: message }, 500)
  }
})

// PATCH /api/total/bulk-subs/:id — update a bulk sale sub-item
totalRouter.patch('/bulk-subs/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateBulkSaleSubInput
    const data = await updateBulkSaleSub(id, body)
    return c.json<ApiResponse<BulkSaleSubDetailDTO>>({ success: true, data })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to update bulk sub'
    return c.json<ApiResponse<BulkSaleSubDetailDTO>>({ success: false, error: message }, 500)
  }
})

// DELETE /api/total/bulk-subs/:id — delete a bulk sale sub-item
totalRouter.delete('/bulk-subs/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deleteBulkSaleSub(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to delete bulk sub'
    return c.json<ApiResponse<void>>({ success: false, error: message }, 500)
  }
})

// ── Bulk Sale Expense Routes ────────────────────────────────────────────────────────

// GET /api/total/bulk-expenses?idBSale=N — all expenses for a bulk sale
totalRouter.get('/bulk-expenses', cacheStrategies.realtime, async (c) => {
  try {
    const raw = c.req.query('idBSale') ?? c.req.query('idBulk') ?? ''
    const idBSale = parseInt(raw)
    if (Number.isNaN(idBSale)) return c.json({ success: false, error: 'Missing idBSale' }, 400)
    const data = await getBulkSaleExpenses(idBSale)
    return c.json<ApiResponse<BulkSaleExpenseDTO[]>>({ success: true, data })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to fetch bulk expenses'
    return c.json<ApiResponse<BulkSaleExpenseDTO[]>>({ success: false, error: message }, 500)
  }
})

// POST /api/total/bulk-expenses — create a bulk sale expense
totalRouter.post('/bulk-expenses', async (c) => {
  try {
    const body = await c.req.json() as CreateBulkSaleExpenseInput
    if (!body.idBSale || !body.idSupplier) return c.json({ success: false, error: 'idBSale and idSupplier required' }, 400)
    const data = await createBulkSaleExpense(body)
    return c.json<ApiResponse<BulkSaleExpenseDTO>>({ success: true, data }, 201)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create bulk expense'
    return c.json<ApiResponse<BulkSaleExpenseDTO>>({ success: false, error: message }, 500)
  }
})

// PATCH /api/total/bulk-expenses/:id — update a bulk sale expense
totalRouter.patch('/bulk-expenses/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateBulkSaleExpenseInput
    const data = await updateBulkSaleExpense(id, body)
    return c.json<ApiResponse<BulkSaleExpenseDTO>>({ success: true, data })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to update bulk expense'
    return c.json<ApiResponse<BulkSaleExpenseDTO>>({ success: false, error: message }, 500)
  }
})

// DELETE /api/total/bulk-expenses/:id — delete a bulk sale expense
totalRouter.delete('/bulk-expenses/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deleteBulkSaleExpense(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to delete bulk expense'
    return c.json<ApiResponse<void>>({ success: false, error: message }, 500)
  }
})

// ── Bulk Sale Payment Routes ───────────────────────────────────────────────────────

// GET /api/total/bulk-payments?idBSale=N — all payments for a bulk sale
totalRouter.get('/bulk-payments', cacheStrategies.realtime, async (c) => {
  try {
    const raw = c.req.query('idBSale') ?? c.req.query('idBulk') ?? ''
    const idBSale = parseInt(raw)
    if (Number.isNaN(idBSale)) return c.json({ success: false, error: 'Missing idBSale' }, 400)
    const data = await getBulkSalePayments(idBSale)
    return c.json<ApiResponse<BulkSalePaymentDTO[]>>({ success: true, data })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to fetch bulk payments'
    return c.json<ApiResponse<BulkSalePaymentDTO[]>>({ success: false, error: message }, 500)
  }
})

// POST /api/total/bulk-payments — create a bulk payment
totalRouter.post('/bulk-payments', async (c) => {
  try {
    const body = await c.req.json() as CreateBulkSalePaymentInput
    if (!body.idBSale) return c.json({ success: false, error: 'idBSale required' }, 400)
    const data = await createBulkSalePayment(body)
    return c.json<ApiResponse<BulkSalePaymentDTO>>({ success: true, data }, 201)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create bulk payment'
    return c.json<ApiResponse<BulkSalePaymentDTO>>({ success: false, error: message }, 500)
  }
})

// PATCH /api/total/bulk-payments/:id — update a bulk payment
totalRouter.patch('/bulk-payments/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateBulkSalePaymentInput
    const data = await updateBulkSalePayment(id, body)
    return c.json<ApiResponse<BulkSalePaymentDTO>>({ success: true, data })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to update bulk payment'
    return c.json<ApiResponse<BulkSalePaymentDTO>>({ success: false, error: message }, 500)
  }
})

// DELETE /api/total/bulk-payments/:id — delete a bulk payment
totalRouter.delete('/bulk-payments/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deleteBulkSalePayment(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to delete bulk payment'
    return c.json<ApiResponse<void>>({ success: false, error: message }, 500)
  }
})

// ── Bulk Legacy Lookup/Product Routes (deprecated — return empty for backward compat) ──

// GET /api/total/bulk-products?idBulk=N — deprecated (Bulk_SaleProduct removed)
totalRouter.get('/bulk-products', cacheStrategies.realtime, async (c) => {
  return c.json<ApiResponse<never[]>>({ success: true, data: [] as never[] })
})
totalRouter.post('/bulk-products', async (c) => {
  return c.json<ApiResponse<never>>({ success: false, error: 'Bulk_SaleProduct removed — use /bulk-subs' }, 410)
})
totalRouter.patch('/bulk-products/:id', async (c) => {
  return c.json<ApiResponse<never>>({ success: false, error: 'Bulk_SaleProduct removed — use /bulk-subs' }, 410)
})
totalRouter.delete('/bulk-products/:id', async (c) => {
  return c.json<ApiResponse<void>>({ success: true })
})

// GET /api/total/bulk-categories — deprecated (Bulk_Category removed)
totalRouter.get('/bulk-categories', cacheStrategies.static, async (c) => {
  return c.json<ApiResponse<never[]>>({ success: true, data: [] as never[] })
})

// GET /api/total/bulk-descriptions — deprecated (Bulk_Description removed)
totalRouter.get('/bulk-descriptions', cacheStrategies.static, async (c) => {
  return c.json<ApiResponse<never[]>>({ success: true, data: [] as never[] })
})




// ═══════════════════════════════════════════════════════════════════════════════════
//  EXPENSE ROUTES
// ═══════════════════════════════════════════════════════════════════════════════════

// ── Exp_Daily Routes ──────

totalRouter.get('/exp-daily-detail', cacheStrategies.realtime, async (c) => {
  try {
    const idDaily = parseInt(c.req.query('idDaily') ?? '')
    if (Number.isNaN(idDaily)) return c.json({ success: false, error: 'Missing idDaily' }, 400)
    const data = await getExpDailyDetail(idDaily)
    return c.json<ApiResponse<ExpDailyDetailDTO>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<ExpDailyDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.put('/exp-daily/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const body = await c.req.json() as UpdateExpDailyInput
    const data = await updateExpDaily(id, body)
    return c.json<ApiResponse<ExpDailyDetailDTO>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<ExpDailyDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.get('/exp-daily-subs', cacheStrategies.realtime, async (c) => {
  try {
    const idDaily = parseInt(c.req.query('idDaily') ?? '')
    if (Number.isNaN(idDaily)) return c.json({ success: false, error: 'Missing idDaily' }, 400)
    const data = await getExpDailySubs(idDaily)
    return c.json<ApiResponse<ExpDailySubDetailDTO[]>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<ExpDailySubDetailDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.post('/exp-daily-subs', async (c) => {
  try {
    const body = await c.req.json() as CreateExpDailySubInput
    if (!body.idDaily) return c.json({ success: false, error: 'idDaily required' }, 400)
    const data = await createExpDailySub(body)
    return c.json<ApiResponse<ExpDailySubDetailDTO>>({ success: true, data }, 201)
  } catch (e) { return c.json<ApiResponse<ExpDailySubDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.patch('/exp-daily-subs/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const data = await updateExpDailySub(id, await c.req.json() as UpdateExpDailySubInput)
    return c.json<ApiResponse<ExpDailySubDetailDTO>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<ExpDailySubDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.delete('/exp-daily-subs/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deleteExpDailySub(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.get('/exp-daily-cash', cacheStrategies.realtime, async (c) => {
  try {
    const idDaily = parseInt(c.req.query('idDaily') ?? '')
    if (Number.isNaN(idDaily)) return c.json({ success: false, error: 'Missing idDaily' }, 400)
    const data = await getExpDailyCash(idDaily)
    return c.json<ApiResponse<ExpDailyCashDTO[]>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<ExpDailyCashDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.post('/exp-daily-cash', async (c) => {
  try {
    const body = await c.req.json() as CreateExpDailyCashInput
    if (!body.idDaily) return c.json({ success: false, error: 'idDaily required' }, 400)
    const data = await createExpDailyCash(body)
    return c.json<ApiResponse<ExpDailyCashDTO>>({ success: true, data }, 201)
  } catch (e) { return c.json<ApiResponse<ExpDailyCashDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.patch('/exp-daily-cash/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const data = await updateExpDailyCash(id, await c.req.json() as UpdateExpDailyCashInput)
    return c.json<ApiResponse<ExpDailyCashDTO>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<ExpDailyCashDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.delete('/exp-daily-cash/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deleteExpDailyCash(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})

// ── Exp_Monthly Routes ──────

totalRouter.get('/exp-monthly-detail', cacheStrategies.realtime, async (c) => {
  try {
    const id = parseInt(c.req.query('idMonthly') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Missing idMonthly' }, 400)
    const data = await getExpMonthlyDetail(id)
    return c.json<ApiResponse<ExpMonthlyDetailDTO>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<ExpMonthlyDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.put('/exp-monthly/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const data = await updateExpMonthly(id, await c.req.json() as UpdateExpMonthlyInput)
    return c.json<ApiResponse<ExpMonthlyDetailDTO>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<ExpMonthlyDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.get('/exp-monthly-subs', cacheStrategies.realtime, async (c) => {
  try {
    const id = parseInt(c.req.query('idMonthly') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Missing idMonthly' }, 400)
    const data = await getExpMonthlySubs(id)
    return c.json<ApiResponse<ExpMonthlySubDetailDTO[]>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<ExpMonthlySubDetailDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.post('/exp-monthly-subs', async (c) => {
  try {
    const data = await createExpMonthlySub(await c.req.json() as CreateExpMonthlySubInput)
    return c.json<ApiResponse<ExpMonthlySubDetailDTO>>({ success: true, data }, 201)
  } catch (e) { return c.json<ApiResponse<ExpMonthlySubDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.patch('/exp-monthly-subs/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const data = await updateExpMonthlySub(id, await c.req.json() as UpdateExpMonthlySubInput)
    return c.json<ApiResponse<ExpMonthlySubDetailDTO>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<ExpMonthlySubDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.delete('/exp-monthly-subs/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deleteExpMonthlySub(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.get('/exp-monthly-cash', cacheStrategies.realtime, async (c) => {
  try {
    const id = parseInt(c.req.query('idMonthly') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Missing idMonthly' }, 400)
    const data = await getExpMonthlyCash(id)
    return c.json<ApiResponse<ExpMonthlyCashDTO[]>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<ExpMonthlyCashDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.post('/exp-monthly-cash', async (c) => {
  try {
    const data = await createExpMonthlyCash(await c.req.json() as CreateExpMonthlyCashInput)
    return c.json<ApiResponse<ExpMonthlyCashDTO>>({ success: true, data }, 201)
  } catch (e) { return c.json<ApiResponse<ExpMonthlyCashDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.patch('/exp-monthly-cash/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const data = await updateExpMonthlyCash(id, await c.req.json() as UpdateExpMonthlyCashInput)
    return c.json<ApiResponse<ExpMonthlyCashDTO>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<ExpMonthlyCashDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.delete('/exp-monthly-cash/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deleteExpMonthlyCash(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})

// ── Exp_Yearly Routes ──────

totalRouter.get('/exp-yearly-detail', cacheStrategies.realtime, async (c) => {
  try {
    const id = parseInt(c.req.query('idYearly') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Missing idYearly' }, 400)
    const data = await getExpYearlyDetail(id)
    return c.json<ApiResponse<ExpYearlyDetailDTO>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<ExpYearlyDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.put('/exp-yearly/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const data = await updateExpYearly(id, await c.req.json() as UpdateExpYearlyInput)
    return c.json<ApiResponse<ExpYearlyDetailDTO>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<ExpYearlyDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.get('/exp-yearly-subs', cacheStrategies.realtime, async (c) => {
  try {
    const id = parseInt(c.req.query('idYearly') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Missing idYearly' }, 400)
    const data = await getExpYearlySubs(id)
    return c.json<ApiResponse<ExpYearlySubDetailDTO[]>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<ExpYearlySubDetailDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.post('/exp-yearly-subs', async (c) => {
  try { const data = await createExpYearlySub(await c.req.json() as CreateExpYearlySubInput); return c.json<ApiResponse<ExpYearlySubDetailDTO>>({ success: true, data }, 201) }
  catch (e) { return c.json<ApiResponse<ExpYearlySubDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.patch('/exp-yearly-subs/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const data = await updateExpYearlySub(id, await c.req.json() as UpdateExpYearlySubInput)
    return c.json<ApiResponse<ExpYearlySubDetailDTO>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<ExpYearlySubDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.delete('/exp-yearly-subs/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteExpYearlySub(id); return c.json<ApiResponse<void>>({ success: true }) }
  catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.get('/exp-yearly-cash', cacheStrategies.realtime, async (c) => {
  try {
    const id = parseInt(c.req.query('idYearly') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Missing idYearly' }, 400)
    const data = await getExpYearlyCash(id)
    return c.json<ApiResponse<ExpYearlyCashDTO[]>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<ExpYearlyCashDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.post('/exp-yearly-cash', async (c) => {
  try { const data = await createExpYearlyCash(await c.req.json() as CreateExpYearlyCashInput); return c.json<ApiResponse<ExpYearlyCashDTO>>({ success: true, data }, 201) }
  catch (e) { return c.json<ApiResponse<ExpYearlyCashDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.patch('/exp-yearly-cash/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const data = await updateExpYearlyCash(id, await c.req.json() as UpdateExpYearlyCashInput)
    return c.json<ApiResponse<ExpYearlyCashDTO>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<ExpYearlyCashDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.delete('/exp-yearly-cash/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteExpYearlyCash(id); return c.json<ApiResponse<void>>({ success: true }) }
  catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.get('/exp-monthly-categories', cacheStrategies.static, async (c) => {
  try { const data = await getExpMonthlyCategories(); return c.json<ApiResponse<typeof data>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.post('/exp-monthly-categories', async (c) => {
  try { const body = await c.req.json<{ category: string }>(); const data = await createExpMonthlyCategory(body); return c.json<ApiResponse<typeof data>>({ success: true, data }, 201) }
  catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.patch('/exp-monthly-categories/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json<ApiResponse<never>>({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json<{ category?: string }>(); const data = await updateExpMonthlyCategory(id, body); return c.json<ApiResponse<typeof data>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.get('/exp-monthly-description-subs', cacheStrategies.static, async (c) => {
  try { const data = await getExpMonthlyDescriptionSubs(); return c.json<ApiResponse<typeof data>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.post('/exp-monthly-description-subs', async (c) => {
  try { const body = await c.req.json<{ descriptionSub: string }>(); const data = await createExpMonthlyDescriptionSub(body); return c.json<ApiResponse<typeof data>>({ success: true, data }, 201) }
  catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.patch('/exp-monthly-description-subs/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json<ApiResponse<never>>({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json<{ descriptionSub?: string }>(); const data = await updateExpMonthlyDescriptionSub(id, body); return c.json<ApiResponse<typeof data>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})

// ── Capital Detail Routes ────────────────────────────────────────────────────────────

// Cap_Asset
totalRouter.get('/cap-asset-detail', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.query('idAsset') ?? ''); if (Number.isNaN(id)) return c.json<ApiResponse<CapAssetDetailDTO>>({ success: false, error: 'Invalid idAsset' }, 400); const data = await getCapAssetDetail(id); return c.json<ApiResponse<CapAssetDetailDTO>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<CapAssetDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.put('/cap-asset/:idAsset', async (c) => {
  try { const id = parseInt(c.req.param('idAsset') ?? ''); if (Number.isNaN(id)) return c.json<ApiResponse<CapAssetDetailDTO>>({ success: false, error: 'Invalid idAsset' }, 400); const body = await c.req.json<UpdateCapAssetInput>(); const data = await updateCapAsset(id, body); return c.json<ApiResponse<CapAssetDetailDTO>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<CapAssetDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

// Cap_Expense
totalRouter.get('/cap-expense-detail', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.query('idExpense') ?? ''); if (Number.isNaN(id)) return c.json<ApiResponse<CapExpenseDetailDTO>>({ success: false, error: 'Invalid idExpense' }, 400); const data = await getCapExpenseDetail(id); return c.json<ApiResponse<CapExpenseDetailDTO>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<CapExpenseDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.put('/cap-expense/:idExpense', async (c) => {
  try { const id = parseInt(c.req.param('idExpense') ?? ''); if (Number.isNaN(id)) return c.json<ApiResponse<CapExpenseDetailDTO>>({ success: false, error: 'Invalid idExpense' }, 400); const body = await c.req.json<UpdateCapExpenseInput>(); const data = await updateCapExpense(id, body); return c.json<ApiResponse<CapExpenseDetailDTO>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<CapExpenseDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

// ── Capital Lookup Routes ──────

totalRouter.get('/cap-asset-categories', cacheStrategies.static, async (c) => {
  try { const data = await getCapAssetCategories(); return c.json<ApiResponse<typeof data>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.get('/cap-asset-descriptions', cacheStrategies.static, async (c) => {
  try { const data = await getCapAssetDescriptions(); return c.json<ApiResponse<typeof data>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.get('/cap-expense-categories', cacheStrategies.static, async (c) => {
  try { const data = await getCapExpenseCategories(); return c.json<ApiResponse<typeof data>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.get('/cap-expense-descriptions', cacheStrategies.static, async (c) => {
  try { const data = await getCapExpenseDescriptions(); return c.json<ApiResponse<typeof data>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
// ═══════════════════════════════════════════════════════════════════════════════════
//  PURCHASE ROUTES
// ═══════════════════════════════════════════════════════════════════════════════════

// ── Purchase Detail ──────

totalRouter.get('/purch-detail', cacheStrategies.realtime, async (c) => {
  try {
    const idPurchase = parseInt(c.req.query('idPurchase') ?? '')
    if (Number.isNaN(idPurchase)) return c.json({ success: false, error: 'Invalid idPurchase' }, 400)
    const data = await getPurchaseDetail(idPurchase)
    return c.json<ApiResponse<PurchaseDetailDTO>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<PurchaseDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.put('/purch/:idPurchase', async (c) => {
  try {
    const id = parseInt(c.req.param('idPurchase') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid idPurchase' }, 400)
    const body = await c.req.json<UpdatePurchaseInput>()
    const data = await updatePurchase(id, body)
    return c.json<ApiResponse<PurchaseDetailDTO>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<PurchaseDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

// ── Purchase Sub-Items ──────

totalRouter.get('/purch-subs', cacheStrategies.realtime, async (c) => {
  try {
    const idPurchase = parseInt(c.req.query('idPurchase') ?? '')
    if (Number.isNaN(idPurchase)) return c.json({ success: false, error: 'Missing idPurchase' }, 400)
    const data = await getPurchaseSubs(idPurchase)
    return c.json<ApiResponse<PurchaseSubDetailDTO[]>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<PurchaseSubDetailDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.post('/purch-subs', async (c) => {
  try {
    const body = await c.req.json<CreatePurchaseSubInput>()
    if (!body.idPurchase || !body.idProduct) return c.json({ success: false, error: 'idPurchase and idProduct required' }, 400)
    const data = await createPurchaseSub(body)
    return c.json<ApiResponse<PurchaseSubDetailDTO>>({ success: true, data }, 201)
  } catch (e) { return c.json<ApiResponse<PurchaseSubDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.patch('/purch-subs/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const data = await updatePurchaseSub(id, await c.req.json<UpdatePurchaseSubInput>())
    return c.json<ApiResponse<PurchaseSubDetailDTO>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<PurchaseSubDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.delete('/purch-subs/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deletePurchaseSub(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})

// ── Purchase Expenses ──────

totalRouter.get('/purch-expenses', cacheStrategies.realtime, async (c) => {
  try {
    const idPurchase = parseInt(c.req.query('idPurchase') ?? '')
    if (Number.isNaN(idPurchase)) return c.json({ success: false, error: 'Missing idPurchase' }, 400)
    const data = await getPurchaseExpenses(idPurchase)
    return c.json<ApiResponse<PurchaseExpenseDTO[]>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<PurchaseExpenseDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.post('/purch-expenses', async (c) => {
  try {
    const data = await createPurchaseExpense(await c.req.json<CreatePurchaseExpenseInput>())
    return c.json<ApiResponse<PurchaseExpenseDTO>>({ success: true, data }, 201)
  } catch (e) { return c.json<ApiResponse<PurchaseExpenseDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.patch('/purch-expenses/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const data = await updatePurchaseExpense(id, await c.req.json<UpdatePurchaseExpenseInput>())
    return c.json<ApiResponse<PurchaseExpenseDTO>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<PurchaseExpenseDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.delete('/purch-expenses/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deletePurchaseExpense(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})

// ── Purchase Payments ──────

totalRouter.get('/purch-payments', cacheStrategies.realtime, async (c) => {
  try {
    const idPurchase = parseInt(c.req.query('idPurchase') ?? '')
    if (Number.isNaN(idPurchase)) return c.json({ success: false, error: 'Missing idPurchase' }, 400)
    const data = await getPurchasePayments(idPurchase)
    return c.json<ApiResponse<PurchasePaymentDTO[]>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<PurchasePaymentDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.post('/purch-payments', async (c) => {
  try {
    const data = await createPurchasePayment(await c.req.json<CreatePurchasePaymentInput>())
    return c.json<ApiResponse<PurchasePaymentDTO>>({ success: true, data }, 201)
  } catch (e) { return c.json<ApiResponse<PurchasePaymentDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.patch('/purch-payments/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const data = await updatePurchasePayment(id, await c.req.json<UpdatePurchasePaymentInput>())
    return c.json<ApiResponse<PurchasePaymentDTO>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<PurchasePaymentDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.delete('/purch-payments/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deletePurchasePayment(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})

// ── Purchase Cash ──────

totalRouter.get('/purch-cash', cacheStrategies.realtime, async (c) => {
  try {
    const idPurchase = parseInt(c.req.query('idPurchase') ?? '')
    if (Number.isNaN(idPurchase)) return c.json({ success: false, error: 'Missing idPurchase' }, 400)
    const data = await getPurchaseCash(idPurchase)
    return c.json<ApiResponse<PurchaseCashDTO[]>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<PurchaseCashDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.post('/purch-cash', async (c) => {
  try {
    const data = await createPurchaseCash(await c.req.json<CreatePurchaseCashInput>())
    return c.json<ApiResponse<PurchaseCashDTO>>({ success: true, data }, 201)
  } catch (e) { return c.json<ApiResponse<PurchaseCashDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.patch('/purch-cash/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const data = await updatePurchaseCash(id, await c.req.json<UpdatePurchaseCashInput>())
    return c.json<ApiResponse<PurchaseCashDTO>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<PurchaseCashDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.delete('/purch-cash/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deletePurchaseCash(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})

// ── Purchase Bulk Detail ──────

totalRouter.get('/purch-bulk-detail', cacheStrategies.realtime, async (c) => {
  try {
    const idPurchase = parseInt(c.req.query('idPurchase') ?? '')
    if (Number.isNaN(idPurchase)) return c.json({ success: false, error: 'Invalid idPurchase' }, 400)
    const data = await getPurchaseBulkDetail(idPurchase)
    return c.json<ApiResponse<PurchaseBulkDetailDTO>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<PurchaseBulkDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.put('/purch-bulk/:idPurchase', async (c) => {
  try {
    const id = parseInt(c.req.param('idPurchase') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid idPurchase' }, 400)
    const body = await c.req.json<UpdatePurchaseBulkInput>()
    const data = await updatePurchaseBulk(id, body)
    return c.json<ApiResponse<PurchaseBulkDetailDTO>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<PurchaseBulkDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

// ── Purchase Bulk Sub-Items ──────

totalRouter.get('/purch-bulk-subs', cacheStrategies.realtime, async (c) => {
  try {
    const idPurchase = parseInt(c.req.query('idPurchase') ?? '')
    if (Number.isNaN(idPurchase)) return c.json({ success: false, error: 'Missing idPurchase' }, 400)
    const data = await getPurchaseBulkSubs(idPurchase)
    return c.json<ApiResponse<PurchaseBulkSubDetailDTO[]>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<PurchaseBulkSubDetailDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.post('/purch-bulk-subs', async (c) => {
  try {
    const body = await c.req.json<CreatePurchaseBulkSubInput>()
    if (!body.idPurchase || !body.idBulkProduct) return c.json({ success: false, error: 'idPurchase and idBulkProduct required' }, 400)
    const data = await createPurchaseBulkSub(body)
    return c.json<ApiResponse<PurchaseBulkSubDetailDTO>>({ success: true, data }, 201)
  } catch (e) { return c.json<ApiResponse<PurchaseBulkSubDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.patch('/purch-bulk-subs/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const data = await updatePurchaseBulkSub(id, await c.req.json<UpdatePurchaseBulkSubInput>())
    return c.json<ApiResponse<PurchaseBulkSubDetailDTO>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<PurchaseBulkSubDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.delete('/purch-bulk-subs/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deletePurchaseBulkSub(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})

// ── Purchase Bulk Cash ──────

totalRouter.get('/purch-bulk-cash', cacheStrategies.realtime, async (c) => {
  try {
    const idPurchase = parseInt(c.req.query('idPurchase') ?? '')
    if (Number.isNaN(idPurchase)) return c.json({ success: false, error: 'Missing idPurchase' }, 400)
    const data = await getPurchaseBulkCash(idPurchase)
    return c.json<ApiResponse<PurchaseBulkCashDTO[]>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<PurchaseBulkCashDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.post('/purch-bulk-cash', async (c) => {
  try {
    const data = await createPurchaseBulkCash(await c.req.json<CreatePurchaseBulkCashInput>())
    return c.json<ApiResponse<PurchaseBulkCashDTO>>({ success: true, data }, 201)
  } catch (e) { return c.json<ApiResponse<PurchaseBulkCashDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.patch('/purch-bulk-cash/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const data = await updatePurchaseBulkCash(id, await c.req.json<UpdatePurchaseBulkCashInput>())
    return c.json<ApiResponse<PurchaseBulkCashDTO>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<PurchaseBulkCashDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.delete('/purch-bulk-cash/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deletePurchaseBulkCash(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})

// ── Purchase Bulk Payments ──────

totalRouter.get('/purch-bulk-payments', cacheStrategies.realtime, async (c) => {
  try {
    const idPurchase = parseInt(c.req.query('idPurchase') ?? '')
    if (Number.isNaN(idPurchase)) return c.json({ success: false, error: 'Missing idPurchase' }, 400)
    const data = await getPurchaseBulkPayments(idPurchase)
    return c.json<ApiResponse<PurchaseBulkPaymentDTO[]>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<PurchaseBulkPaymentDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.post('/purch-bulk-payments', async (c) => {
  try {
    const data = await createPurchaseBulkPayment(await c.req.json<CreatePurchaseBulkPaymentInput>())
    return c.json<ApiResponse<PurchaseBulkPaymentDTO>>({ success: true, data }, 201)
  } catch (e) { return c.json<ApiResponse<PurchaseBulkPaymentDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.patch('/purch-bulk-payments/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    const data = await updatePurchaseBulkPayment(id, await c.req.json<UpdatePurchaseBulkPaymentInput>())
    return c.json<ApiResponse<PurchaseBulkPaymentDTO>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<PurchaseBulkPaymentDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.delete('/purch-bulk-payments/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') ?? '')
    if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400)
    await deletePurchaseBulkPayment(id)
    return c.json<ApiResponse<void>>({ success: true })
  } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})

// ═══════════════════════════════════════════════════════════════════════════════════
//  PROD ROUTES
// ═══════════════════════════════════════════════════════════════════════════════════

// ── Prod OpenStock Detail ──────

totalRouter.get('/prod-openstock-detail', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.query('idOpenStock') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid idOpenStock' }, 400); const data = await getProdOpenStockDetail(id); return c.json<ApiResponse<ProdOpenStockDetailDTO>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<ProdOpenStockDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

totalRouter.put('/prod-openstock/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json<UpdateProdOpenStockInput>(); const data = await updateProdOpenStock(id, body); return c.json<ApiResponse<ProdOpenStockDetailDTO>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<ProdOpenStockDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

// Prod OpenStock Subs
totalRouter.get('/prod-openstock-subs', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.query('idOpenStock') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Missing idOpenStock' }, 400); const data = await getProdOpenStockSubs(id); return c.json<ApiResponse<ProdOpenStockSubDTO[]>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<ProdOpenStockSubDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.post('/prod-openstock-subs', async (c) => {
  try { const body = await c.req.json<CreateProdOpenStockSubInput>(); if (!body.idOpenStock || !body.idProduct) return c.json({ success: false, error: 'idOpenStock and idProduct required' }, 400); const data = await createProdOpenStockSub(body); return c.json<ApiResponse<ProdOpenStockSubDTO>>({ success: true, data }, 201) }
  catch (e) { return c.json<ApiResponse<ProdOpenStockSubDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.patch('/prod-openstock-subs/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const data = await updateProdOpenStockSub(id, await c.req.json<UpdateProdOpenStockSubInput>()); return c.json<ApiResponse<ProdOpenStockSubDTO>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<ProdOpenStockSubDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.delete('/prod-openstock-subs/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteProdOpenStockSub(id); return c.json<ApiResponse<void>>({ success: true }) }
  catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})

// Prod OpenStock Cash
totalRouter.get('/prod-openstock-cash', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.query('idOpenStock') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Missing idOpenStock' }, 400); const data = await getProdOpenStockCash(id); return c.json<ApiResponse<ProdOpenStockCashDTO[]>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<ProdOpenStockCashDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.post('/prod-openstock-cash', async (c) => {
  try { const data = await createProdOpenStockCash(await c.req.json<CreateProdOpenStockCashInput>()); return c.json<ApiResponse<ProdOpenStockCashDTO>>({ success: true, data }, 201) }
  catch (e) { return c.json<ApiResponse<ProdOpenStockCashDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.patch('/prod-openstock-cash/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const data = await updateProdOpenStockCash(id, await c.req.json<UpdateProdOpenStockCashInput>()); return c.json<ApiResponse<ProdOpenStockCashDTO>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<ProdOpenStockCashDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.delete('/prod-openstock-cash/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteProdOpenStockCash(id); return c.json<ApiResponse<void>>({ success: true }) }
  catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})

// ── Prod Damage Detail ──────

totalRouter.get('/prod-damage-detail', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.query('idDamage') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid idDamage' }, 400); const data = await getProdDamageDetail(id); return c.json<ApiResponse<ProdDamageDetailDTO>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<ProdDamageDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.put('/prod-damage/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json<UpdateProdDamageInput>(); const data = await updateProdDamage(id, body); return c.json<ApiResponse<ProdDamageDetailDTO>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<ProdDamageDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

// Prod Damage Subs
totalRouter.get('/prod-damage-subs', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.query('idDamage') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Missing idDamage' }, 400); const data = await getProdDamageSubs(id); return c.json<ApiResponse<ProdDamageSubDTO[]>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<ProdDamageSubDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.post('/prod-damage-subs', async (c) => {
  try { const body = await c.req.json<CreateProdDamageSubInput>(); if (!body.idDamage || !body.idProduct) return c.json({ success: false, error: 'idDamage and idProduct required' }, 400); const data = await createProdDamageSub(body); return c.json<ApiResponse<ProdDamageSubDTO>>({ success: true, data }, 201) }
  catch (e) { return c.json<ApiResponse<ProdDamageSubDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.patch('/prod-damage-subs/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const data = await updateProdDamageSub(id, await c.req.json<UpdateProdDamageSubInput>()); return c.json<ApiResponse<ProdDamageSubDTO>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<ProdDamageSubDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.delete('/prod-damage-subs/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteProdDamageSub(id); return c.json<ApiResponse<void>>({ success: true }) }
  catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})

// Prod Damage Cash
totalRouter.get('/prod-damage-cash', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.query('idDamage') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Missing idDamage' }, 400); const data = await getProdDamageCash(id); return c.json<ApiResponse<ProdDamageCashDTO[]>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<ProdDamageCashDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.post('/prod-damage-cash', async (c) => {
  try { const data = await createProdDamageCash(await c.req.json<CreateProdDamageCashInput>()); return c.json<ApiResponse<ProdDamageCashDTO>>({ success: true, data }, 201) }
  catch (e) { return c.json<ApiResponse<ProdDamageCashDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.patch('/prod-damage-cash/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const data = await updateProdDamageCash(id, await c.req.json<UpdateProdDamageCashInput>()); return c.json<ApiResponse<ProdDamageCashDTO>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<ProdDamageCashDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.delete('/prod-damage-cash/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteProdDamageCash(id); return c.json<ApiResponse<void>>({ success: true }) }
  catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})

// ── Prod Correction Detail ──────

totalRouter.get('/prod-correction-detail', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.query('idCorrection') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid idCorrection' }, 400); const data = await getProdCorrectionDetail(id); return c.json<ApiResponse<ProdCorrectionDetailDTO>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<ProdCorrectionDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.put('/prod-correction/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json<UpdateProdCorrectionInput>(); const data = await updateProdCorrection(id, body); return c.json<ApiResponse<ProdCorrectionDetailDTO>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<ProdCorrectionDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

// Prod Correction Subs
totalRouter.get('/prod-correction-subs', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.query('idCorrection') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Missing idCorrection' }, 400); const data = await getProdCorrectionSubs(id); return c.json<ApiResponse<ProdCorrectionSubDTO[]>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<ProdCorrectionSubDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.post('/prod-correction-subs', async (c) => {
  try { const body = await c.req.json<CreateProdCorrectionSubInput>(); if (!body.idCorrection || !body.idProduct) return c.json({ success: false, error: 'idCorrection and idProduct required' }, 400); const data = await createProdCorrectionSub(body); return c.json<ApiResponse<ProdCorrectionSubDTO>>({ success: true, data }, 201) }
  catch (e) { return c.json<ApiResponse<ProdCorrectionSubDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.patch('/prod-correction-subs/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const data = await updateProdCorrectionSub(id, await c.req.json<UpdateProdCorrectionSubInput>()); return c.json<ApiResponse<ProdCorrectionSubDTO>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<ProdCorrectionSubDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.delete('/prod-correction-subs/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteProdCorrectionSub(id); return c.json<ApiResponse<void>>({ success: true }) }
  catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})

// Prod Correction Cash
totalRouter.get('/prod-correction-cash', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.query('idCorrection') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Missing idCorrection' }, 400); const data = await getProdCorrectionCash(id); return c.json<ApiResponse<ProdCorrectionCashDTO[]>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<ProdCorrectionCashDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.post('/prod-correction-cash', async (c) => {
  try { const data = await createProdCorrectionCash(await c.req.json<CreateProdCorrectionCashInput>()); return c.json<ApiResponse<ProdCorrectionCashDTO>>({ success: true, data }, 201) }
  catch (e) { return c.json<ApiResponse<ProdCorrectionCashDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.patch('/prod-correction-cash/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const data = await updateProdCorrectionCash(id, await c.req.json<UpdateProdCorrectionCashInput>()); return c.json<ApiResponse<ProdCorrectionCashDTO>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<ProdCorrectionCashDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.delete('/prod-correction-cash/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteProdCorrectionCash(id); return c.json<ApiResponse<void>>({ success: true }) }
  catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})

// ═══════════════════════════════════════════════════════════════════════════════════
//  PROD BULK ROUTES
// ═══════════════════════════════════════════════════════════════════════════════════

// ── Bulk OpenStock Detail ──────

totalRouter.get('/bulk-prod-openstock-detail', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.query('idOpenStock') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid idOpenStock' }, 400); const data = await getBulkProdOpenStockDetail(id); return c.json<ApiResponse<BulkProdOpenStockDetailDTO>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<BulkProdOpenStockDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.put('/bulk-prod-openstock/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json<UpdateBulkProdOpenStockInput>(); const data = await updateBulkProdOpenStock(id, body); return c.json<ApiResponse<BulkProdOpenStockDetailDTO>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<BulkProdOpenStockDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

// Bulk OpenStock Subs
totalRouter.get('/bulk-prod-openstock-subs', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.query('idOpenStock') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Missing idOpenStock' }, 400); const data = await getBulkProdOpenStockSubs(id); return c.json<ApiResponse<BulkProdOpenStockSubDTO[]>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<BulkProdOpenStockSubDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.post('/bulk-prod-openstock-subs', async (c) => {
  try { const body = await c.req.json<CreateBulkProdOpenStockSubInput>(); if (!body.idOpenStock || !body.idBulkProduct) return c.json({ success: false, error: 'idOpenStock and idBulkProduct required' }, 400); const data = await createBulkProdOpenStockSub(body); return c.json<ApiResponse<BulkProdOpenStockSubDTO>>({ success: true, data }, 201) }
  catch (e) { return c.json<ApiResponse<BulkProdOpenStockSubDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.patch('/bulk-prod-openstock-subs/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const data = await updateBulkProdOpenStockSub(id, await c.req.json<UpdateBulkProdOpenStockSubInput>()); return c.json<ApiResponse<BulkProdOpenStockSubDTO>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<BulkProdOpenStockSubDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.delete('/bulk-prod-openstock-subs/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteBulkProdOpenStockSub(id); return c.json<ApiResponse<void>>({ success: true }) }
  catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})

// Bulk OpenStock Cash
totalRouter.get('/bulk-prod-openstock-cash', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.query('idOpenStock') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Missing idOpenStock' }, 400); const data = await getBulkProdOpenStockCash(id); return c.json<ApiResponse<BulkProdOpenStockCashDTO[]>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<BulkProdOpenStockCashDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.post('/bulk-prod-openstock-cash', async (c) => {
  try { const data = await createBulkProdOpenStockCash(await c.req.json<CreateBulkProdOpenStockCashInput>()); return c.json<ApiResponse<BulkProdOpenStockCashDTO>>({ success: true, data }, 201) }
  catch (e) { return c.json<ApiResponse<BulkProdOpenStockCashDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.patch('/bulk-prod-openstock-cash/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const data = await updateBulkProdOpenStockCash(id, await c.req.json<UpdateBulkProdOpenStockCashInput>()); return c.json<ApiResponse<BulkProdOpenStockCashDTO>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<BulkProdOpenStockCashDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.delete('/bulk-prod-openstock-cash/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteBulkProdOpenStockCash(id); return c.json<ApiResponse<void>>({ success: true }) }
  catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})

// ── Bulk Correction Detail ──────

totalRouter.get('/bulk-prod-correction-detail', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.query('idCorrection') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid idCorrection' }, 400); const data = await getBulkProdCorrectionDetail(id); return c.json<ApiResponse<BulkProdCorrectionDetailDTO>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<BulkProdCorrectionDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.put('/bulk-prod-correction/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json<UpdateBulkProdCorrectionInput>(); const data = await updateBulkProdCorrection(id, body); return c.json<ApiResponse<BulkProdCorrectionDetailDTO>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<BulkProdCorrectionDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

// Bulk Correction Subs
totalRouter.get('/bulk-prod-correction-subs', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.query('idCorrection') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Missing idCorrection' }, 400); const data = await getBulkProdCorrectionSubs(id); return c.json<ApiResponse<BulkProdCorrectionSubDTO[]>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<BulkProdCorrectionSubDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.post('/bulk-prod-correction-subs', async (c) => {
  try { const body = await c.req.json<CreateBulkProdCorrectionSubInput>(); if (!body.idCorrection || !body.idBulkProduct) return c.json({ success: false, error: 'idCorrection and idBulkProduct required' }, 400); const data = await createBulkProdCorrectionSub(body); return c.json<ApiResponse<BulkProdCorrectionSubDTO>>({ success: true, data }, 201) }
  catch (e) { return c.json<ApiResponse<BulkProdCorrectionSubDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.patch('/bulk-prod-correction-subs/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const data = await updateBulkProdCorrectionSub(id, await c.req.json<UpdateBulkProdCorrectionSubInput>()); return c.json<ApiResponse<BulkProdCorrectionSubDTO>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<BulkProdCorrectionSubDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.delete('/bulk-prod-correction-subs/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteBulkProdCorrectionSub(id); return c.json<ApiResponse<void>>({ success: true }) }
  catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})

// Bulk Correction Cash
totalRouter.get('/bulk-prod-correction-cash', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.query('idCorrection') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Missing idCorrection' }, 400); const data = await getBulkProdCorrectionCash(id); return c.json<ApiResponse<BulkProdCorrectionCashDTO[]>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<BulkProdCorrectionCashDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.post('/bulk-prod-correction-cash', async (c) => {
  try { const data = await createBulkProdCorrectionCash(await c.req.json<CreateBulkProdCorrectionCashInput>()); return c.json<ApiResponse<BulkProdCorrectionCashDTO>>({ success: true, data }, 201) }
  catch (e) { return c.json<ApiResponse<BulkProdCorrectionCashDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.patch('/bulk-prod-correction-cash/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const data = await updateBulkProdCorrectionCash(id, await c.req.json<UpdateBulkProdCorrectionCashInput>()); return c.json<ApiResponse<BulkProdCorrectionCashDTO>>({ success: true, data }) }
  catch (e) { return c.json<ApiResponse<BulkProdCorrectionCashDTO>>({ success: false, error: (e as Error).message }, 500) }
})
totalRouter.delete('/bulk-prod-correction-cash/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteBulkProdCorrectionCash(id); return c.json<ApiResponse<void>>({ success: true }) }
  catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})


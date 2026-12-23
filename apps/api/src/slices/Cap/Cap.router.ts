//#region apps/api/src/slices/Cap/Cap.router.ts
/**
 * Consolidated Cap router — all /cap-* endpoints served from a single Hono instance.
 * Mounted at /api/cap (app.ts).
 */
//#endregion

import { Hono } from 'hono'
import { cacheStrategies } from '../../middleware/cache.js'
import {
  getCapitalsDayDetail,
  // Asset
  getCapAssetDetail, getCapAssetByDay, createCapAsset, updateCapAsset, deleteCapAsset,
  getCapAssetSubs, createCapAssetSub, updateCapAssetSub, deleteCapAssetSub,
  getCapAssetCash,
  getCapAssetCategories, createCapAssetCategory, updateCapAssetCategory,
  getCapAssetDescriptionSubs, createCapAssetDescriptionSub, updateCapAssetDescriptionSub,
  // Expense
  getCapExpenseDetail, getCapExpenseByDay, createCapExpense, updateCapExpense, deleteCapExpense,
  getCapExpenseSubs, createCapExpenseSub, updateCapExpenseSub, deleteCapExpenseSub,
  getCapExpenseCash,
  getCapExpenseCategories, createCapExpenseCategory, updateCapExpenseCategory,
  getCapExpenseDescriptionSubs, createCapExpenseDescriptionSub, updateCapExpenseDescriptionSub,
  // Deposit
  getCapDepositDetail, getCapDepositByDay, createCapDeposit, updateCapDeposit, deleteCapDeposit,
  getCapDepositCash, getCapDepositDescriptions,
  // Income
  getCapIncomeDetail, getCapIncomeByDay, createCapIncome, updateCapIncome, deleteCapIncome,
  getCapIncomeSubs, createCapIncomeSub, updateCapIncomeSub, deleteCapIncomeSub,
  getCapIncomeCash,
  getCapIncomeCategories, createCapIncomeCategory, updateCapIncomeCategory,
  getCapIncomeDescriptionSubs, createCapIncomeDescriptionSub, updateCapIncomeDescriptionSub,
  // Credit
  getCapCreditDetail, getCapCreditByDay, createCapCredit, updateCapCredit, deleteCapCredit,
  getCapCreditIncomes, createCapCreditIncome, updateCapCreditIncome, deleteCapCreditIncome,
  getCapCreditPayments, createCapCreditPayment, updateCapCreditPayment, deleteCapCreditPayment,
  getCapCreditCash, getCapCreditCategories, createCapCreditCategory, updateCapCreditCategory,
  // Debit
  getCapDebitDetail, getCapDebitByDay, createCapDebit, updateCapDebit, deleteCapDebit,
  getCapDebitExpenses, createCapDebitExpense, updateCapDebitExpense, deleteCapDebitExpense,
  getCapDebitPayments, createCapDebitPayment, updateCapDebitPayment, deleteCapDebitPayment,
  getCapDebitCash, getCapDebitCategories, createCapDebitCategory, updateCapDebitCategory,
  // Stake
  getCapStakeDetail, getCapStakeByDay, createCapStake, updateCapStake, deleteCapStake,
  getCapStakePaidDetail, getCapStakePaidByDay, createCapStakePaid, updateCapStakePaid, deleteCapStakePaid,
  getCapStakePaidCash, getCapStakePaidCashByDay,
  getCapStakeInvestDetail, getCapStakeInvestByDay, createCapStakeInvest, updateCapStakeInvest, deleteCapStakeInvest,
  getCapStakeInvestCash, getCapStakeInvestCashByDay,
} from './Cap.handlers.js'
import type { ApiResponse } from '../Abstracts/Aib.types.js'
import type {
  CapitalsDetailDTO,
  CapAssetDetailDTO, CreateCapAssetInput, UpdateCapAssetInput, CapAssetSubDetailDTO, CreateCapAssetSubInput, UpdateCapAssetSubInput, CapAssetCashDTO,
  CapExpenseDetailDTO, CreateCapExpenseInput, UpdateCapExpenseInput, CapExpenseSubDetailDTO, CreateCapExpenseSubInput, UpdateCapExpenseSubInput, CapExpenseCashDTO,
  CapDepositDetailDTO, CreateCapDepositInput, UpdateCapDepositInput, CapDepositCashDTO,
  CapIncomeDetailDTO, CreateCapIncomeInput, UpdateCapIncomeInput, CapIncomeSubDetailDTO, CreateCapIncomeSubInput, UpdateCapIncomeSubInput, CapIncomeCashDTO,
  CapCreditDetailDTO, CreateCapCreditInput, UpdateCapCreditInput, CapCreditIncomeDetailDTO, CreateCapCreditIncomeInput, UpdateCapCreditIncomeInput, CapCreditPaymentDetailDTO, CreateCapCreditPaymentInput, UpdateCapCreditPaymentInput, CapCreditCashDTO,
  CapDebitDetailDTO, CreateCapDebitInput, UpdateCapDebitInput, CapDebitExpenseDetailDTO, CreateCapDebitExpenseInput, UpdateCapDebitExpenseInput, CapDebitPaymentDetailDTO, CreateCapDebitPaymentInput, UpdateCapDebitPaymentInput, CapDebitCashDTO,
  CapStakeDetailDTO, CreateCapStakeInput, UpdateCapStakeInput, CapStakePaidDetailDTO, CreateCapStakePaidInput, UpdateCapStakePaidInput, CapStakePaidCashDTO, CapStakeInvestDetailDTO, CreateCapStakeInvestInput, UpdateCapStakeInvestInput, CapStakeInvestCashDTO,
} from './Cap.types.js'

const capRouter = new Hono()

// ── Unified day-detail ────────────────────────────────────────────────

capRouter.get('/day', cacheStrategies.realtime, async (c) => {
  try {
    const idDate = parseInt(c.req.query('idDate') ?? '')
    if (Number.isNaN(idDate)) return c.json<ApiResponse<CapitalsDetailDTO>>({ success: false, error: 'Missing or invalid idDate' }, 400)
    const data = await getCapitalsDayDetail(idDate)
    return c.json<ApiResponse<CapitalsDetailDTO>>({ success: true, data })
  } catch (e) { return c.json<ApiResponse<CapitalsDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})

// ═══════════════════════════════════════════════════════
//  CAP_ASSET ROUTES
// ═══════════════════════════════════════════════════════

capRouter.get('/asset', cacheStrategies.realtime, async (c) => {
  try { const idDate = parseInt(c.req.query('idDate') ?? ''); if (Number.isNaN(idDate)) return c.json({ success: false, error: 'Missing idDate' }, 400); const data = await getCapAssetByDay(idDate); return c.json<ApiResponse<CapAssetDetailDTO[]>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapAssetDetailDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/asset/:id', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const data = await getCapAssetDetail(id); return c.json<ApiResponse<CapAssetDetailDTO>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapAssetDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.post('/asset', async (c) => {
  try { const body = await c.req.json() as CreateCapAssetInput; const data = await createCapAsset(body); return c.json<ApiResponse<CapAssetDetailDTO>>({ success: true, data }, 201) } catch (e) { return c.json<ApiResponse<CapAssetDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.patch('/asset/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json() as UpdateCapAssetInput; const data = await updateCapAsset(id, body); return c.json<ApiResponse<CapAssetDetailDTO>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapAssetDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.delete('/asset/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteCapAsset(id); return c.json<ApiResponse<void>>({ success: true }) } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/asset-subs', cacheStrategies.realtime, async (c) => {
  try { const idAsset = parseInt(c.req.query('idAsset') ?? ''); if (Number.isNaN(idAsset)) return c.json({ success: false, error: 'Missing idAsset' }, 400); const data = await getCapAssetSubs(idAsset); return c.json<ApiResponse<CapAssetSubDetailDTO[]>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapAssetSubDetailDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.post('/asset-subs', async (c) => {
  try { const body = await c.req.json() as CreateCapAssetSubInput; const data = await createCapAssetSub(body); return c.json<ApiResponse<CapAssetSubDetailDTO>>({ success: true, data }, 201) } catch (e) { return c.json<ApiResponse<CapAssetSubDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.patch('/asset-subs/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json() as UpdateCapAssetSubInput; const data = await updateCapAssetSub(id, body); return c.json<ApiResponse<CapAssetSubDetailDTO>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapAssetSubDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.delete('/asset-subs/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteCapAssetSub(id); return c.json<ApiResponse<void>>({ success: true }) } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/asset-cash', cacheStrategies.realtime, async (c) => {
  try { const idAsset = parseInt(c.req.query('idAsset') ?? ''); if (Number.isNaN(idAsset)) return c.json({ success: false, error: 'Missing idAsset' }, 400); const data = await getCapAssetCash(idAsset); return c.json<ApiResponse<CapAssetCashDTO[]>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapAssetCashDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/asset-categories', cacheStrategies.static, async (c) => {
  try { const data = await getCapAssetCategories(); return c.json<ApiResponse<typeof data>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.post('/asset-categories', async (c) => {
  try { const body = await c.req.json() as { category: string }; const data = await createCapAssetCategory(body); return c.json<ApiResponse<typeof data>>({ success: true, data }, 201) } catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.patch('/asset-categories/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json() as { category?: string }; const data = await updateCapAssetCategory(id, body); return c.json<ApiResponse<typeof data>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/asset-description-subs', cacheStrategies.static, async (c) => {
  try { const data = await getCapAssetDescriptionSubs(); return c.json<ApiResponse<typeof data>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.post('/asset-description-subs', async (c) => {
  try { const body = await c.req.json() as { descriptionSub: string }; const data = await createCapAssetDescriptionSub(body); return c.json<ApiResponse<typeof data>>({ success: true, data }, 201) } catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.patch('/asset-description-subs/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json() as { descriptionSub?: string }; const data = await updateCapAssetDescriptionSub(id, body); return c.json<ApiResponse<typeof data>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})

// ═══════════════════════════════════════════════════════
//  CAP_EXPENSE ROUTES
// ═══════════════════════════════════════════════════════

capRouter.get('/expense', cacheStrategies.realtime, async (c) => {
  try { const idDate = parseInt(c.req.query('idDate') ?? ''); if (Number.isNaN(idDate)) return c.json({ success: false, error: 'Missing idDate' }, 400); const data = await getCapExpenseByDay(idDate); return c.json<ApiResponse<CapExpenseDetailDTO[]>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapExpenseDetailDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/expense/:id', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const data = await getCapExpenseDetail(id); return c.json<ApiResponse<CapExpenseDetailDTO>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapExpenseDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.post('/expense', async (c) => {
  try { const body = await c.req.json() as CreateCapExpenseInput; const data = await createCapExpense(body); return c.json<ApiResponse<CapExpenseDetailDTO>>({ success: true, data }, 201) } catch (e) { return c.json<ApiResponse<CapExpenseDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.patch('/expense/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json() as UpdateCapExpenseInput; const data = await updateCapExpense(id, body); return c.json<ApiResponse<CapExpenseDetailDTO>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapExpenseDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.delete('/expense/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteCapExpense(id); return c.json<ApiResponse<void>>({ success: true }) } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/expense-subs', cacheStrategies.realtime, async (c) => {
  try { const idExpense = parseInt(c.req.query('idExpense') ?? ''); if (Number.isNaN(idExpense)) return c.json({ success: false, error: 'Missing idExpense' }, 400); const data = await getCapExpenseSubs(idExpense); return c.json<ApiResponse<CapExpenseSubDetailDTO[]>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapExpenseSubDetailDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.post('/expense-subs', async (c) => {
  try { const body = await c.req.json() as CreateCapExpenseSubInput; const data = await createCapExpenseSub(body); return c.json<ApiResponse<CapExpenseSubDetailDTO>>({ success: true, data }, 201) } catch (e) { return c.json<ApiResponse<CapExpenseSubDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.patch('/expense-subs/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json() as UpdateCapExpenseSubInput; const data = await updateCapExpenseSub(id, body); return c.json<ApiResponse<CapExpenseSubDetailDTO>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapExpenseSubDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.delete('/expense-subs/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteCapExpenseSub(id); return c.json<ApiResponse<void>>({ success: true }) } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/expense-cash', cacheStrategies.realtime, async (c) => {
  try { const idExpense = parseInt(c.req.query('idExpense') ?? ''); if (Number.isNaN(idExpense)) return c.json({ success: false, error: 'Missing idExpense' }, 400); const data = await getCapExpenseCash(idExpense); return c.json<ApiResponse<CapExpenseCashDTO[]>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapExpenseCashDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/expense-categories', cacheStrategies.static, async (c) => {
  try { const data = await getCapExpenseCategories(); return c.json<ApiResponse<typeof data>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.post('/expense-categories', async (c) => {
  try { const body = await c.req.json() as { category: string }; const data = await createCapExpenseCategory(body); return c.json<ApiResponse<typeof data>>({ success: true, data }, 201) } catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.patch('/expense-categories/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json() as { category?: string }; const data = await updateCapExpenseCategory(id, body); return c.json<ApiResponse<typeof data>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/expense-description-subs', cacheStrategies.static, async (c) => {
  try { const data = await getCapExpenseDescriptionSubs(); return c.json<ApiResponse<typeof data>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.post('/expense-description-subs', async (c) => {
  try { const body = await c.req.json() as { descriptionSub: string }; const data = await createCapExpenseDescriptionSub(body); return c.json<ApiResponse<typeof data>>({ success: true, data }, 201) } catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.patch('/expense-description-subs/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json() as { descriptionSub?: string }; const data = await updateCapExpenseDescriptionSub(id, body); return c.json<ApiResponse<typeof data>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})

// ═══════════════════════════════════════════════════════
//  CAP_DEPOSIT ROUTES
// ═══════════════════════════════════════════════════════

capRouter.get('/deposit', cacheStrategies.realtime, async (c) => {
  try { const idDate = parseInt(c.req.query('idDate') ?? ''); if (Number.isNaN(idDate)) return c.json({ success: false, error: 'Missing idDate' }, 400); const data = await getCapDepositByDay(idDate); return c.json<ApiResponse<CapDepositDetailDTO[]>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapDepositDetailDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/deposit/:id', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const data = await getCapDepositDetail(id); return c.json<ApiResponse<CapDepositDetailDTO>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapDepositDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.post('/deposit', async (c) => {
  try { const body = await c.req.json() as CreateCapDepositInput; const data = await createCapDeposit(body); return c.json<ApiResponse<CapDepositDetailDTO>>({ success: true, data }, 201) } catch (e) { return c.json<ApiResponse<CapDepositDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.patch('/deposit/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json() as UpdateCapDepositInput; const data = await updateCapDeposit(id, body); return c.json<ApiResponse<CapDepositDetailDTO>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapDepositDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.delete('/deposit/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteCapDeposit(id); return c.json<ApiResponse<void>>({ success: true }) } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/deposit-cash', cacheStrategies.realtime, async (c) => {
  try { const idDeposit = parseInt(c.req.query('idDeposit') ?? ''); if (Number.isNaN(idDeposit)) return c.json({ success: false, error: 'Missing idDeposit' }, 400); const data = await getCapDepositCash(idDeposit); return c.json<ApiResponse<CapDepositCashDTO[]>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapDepositCashDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/deposit-descriptions', cacheStrategies.realtime, async (c) => {
  try { const data = await getCapDepositDescriptions(); return c.json<ApiResponse<string[]>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<string[]>>({ success: false, error: (e as Error).message }, 500) }
})

// ═══════════════════════════════════════════════════════
//  CAP_INCOME ROUTES
// ═══════════════════════════════════════════════════════

capRouter.get('/income', cacheStrategies.realtime, async (c) => {
  try { const idDate = parseInt(c.req.query('idDate') ?? ''); if (Number.isNaN(idDate)) return c.json({ success: false, error: 'Missing idDate' }, 400); const data = await getCapIncomeByDay(idDate); return c.json<ApiResponse<CapIncomeDetailDTO[]>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapIncomeDetailDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/income/:id', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const data = await getCapIncomeDetail(id); return c.json<ApiResponse<CapIncomeDetailDTO>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapIncomeDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.post('/income', async (c) => {
  try { const body = await c.req.json() as CreateCapIncomeInput; const data = await createCapIncome(body); return c.json<ApiResponse<CapIncomeDetailDTO>>({ success: true, data }, 201) } catch (e) { return c.json<ApiResponse<CapIncomeDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.patch('/income/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json() as UpdateCapIncomeInput; const data = await updateCapIncome(id, body); return c.json<ApiResponse<CapIncomeDetailDTO>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapIncomeDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.delete('/income/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteCapIncome(id); return c.json<ApiResponse<void>>({ success: true }) } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/income-subs', cacheStrategies.realtime, async (c) => {
  try { const idIncome = parseInt(c.req.query('idIncome') ?? ''); if (Number.isNaN(idIncome)) return c.json({ success: false, error: 'Missing idIncome' }, 400); const data = await getCapIncomeSubs(idIncome); return c.json<ApiResponse<CapIncomeSubDetailDTO[]>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapIncomeSubDetailDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.post('/income-subs', async (c) => {
  try { const body = await c.req.json() as CreateCapIncomeSubInput; const data = await createCapIncomeSub(body); return c.json<ApiResponse<CapIncomeSubDetailDTO>>({ success: true, data }, 201) } catch (e) { return c.json<ApiResponse<CapIncomeSubDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.patch('/income-subs/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json() as UpdateCapIncomeSubInput; const data = await updateCapIncomeSub(id, body); return c.json<ApiResponse<CapIncomeSubDetailDTO>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapIncomeSubDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.delete('/income-subs/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteCapIncomeSub(id); return c.json<ApiResponse<void>>({ success: true }) } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/income-cash', cacheStrategies.realtime, async (c) => {
  try { const idIncome = parseInt(c.req.query('idIncome') ?? ''); if (Number.isNaN(idIncome)) return c.json({ success: false, error: 'Missing idIncome' }, 400); const data = await getCapIncomeCash(idIncome); return c.json<ApiResponse<CapIncomeCashDTO[]>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapIncomeCashDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/income-categories', cacheStrategies.static, async (c) => {
  try { const data = await getCapIncomeCategories(); return c.json<ApiResponse<typeof data>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.post('/income-categories', async (c) => {
  try { const body = await c.req.json() as { category: string }; const data = await createCapIncomeCategory(body); return c.json<ApiResponse<typeof data>>({ success: true, data }, 201) } catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.patch('/income-categories/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json() as { category?: string }; const data = await updateCapIncomeCategory(id, body); return c.json<ApiResponse<typeof data>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/income-description-subs', cacheStrategies.static, async (c) => {
  try { const data = await getCapIncomeDescriptionSubs(); return c.json<ApiResponse<typeof data>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.post('/income-description-subs', async (c) => {
  try { const body = await c.req.json() as { descriptionSub: string }; const data = await createCapIncomeDescriptionSub(body); return c.json<ApiResponse<typeof data>>({ success: true, data }, 201) } catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.patch('/income-description-subs/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json() as { descriptionSub?: string }; const data = await updateCapIncomeDescriptionSub(id, body); return c.json<ApiResponse<typeof data>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})

// ═══════════════════════════════════════════════════════
//  CAP_CREDIT ROUTES
// ═══════════════════════════════════════════════════════

capRouter.get('/credit', cacheStrategies.realtime, async (c) => {
  try { const idDate = parseInt(c.req.query('idDate') ?? ''); if (Number.isNaN(idDate)) return c.json({ success: false, error: 'Missing idDate' }, 400); const data = await getCapCreditByDay(idDate); return c.json<ApiResponse<CapCreditDetailDTO[]>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapCreditDetailDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/credit/:id', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const data = await getCapCreditDetail(id); return c.json<ApiResponse<CapCreditDetailDTO>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapCreditDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.post('/credit', async (c) => {
  try { const body = await c.req.json() as CreateCapCreditInput; const data = await createCapCredit(body); return c.json<ApiResponse<CapCreditDetailDTO>>({ success: true, data }, 201) } catch (e) { return c.json<ApiResponse<CapCreditDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.patch('/credit/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json() as UpdateCapCreditInput; const data = await updateCapCredit(id, body); return c.json<ApiResponse<CapCreditDetailDTO>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapCreditDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.delete('/credit/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteCapCredit(id); return c.json<ApiResponse<void>>({ success: true }) } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/credit-incomes', cacheStrategies.realtime, async (c) => {
  try { const idCredit = parseInt(c.req.query('idCredit') ?? ''); if (Number.isNaN(idCredit)) return c.json({ success: false, error: 'Missing idCredit' }, 400); const data = await getCapCreditIncomes(idCredit); return c.json<ApiResponse<CapCreditIncomeDetailDTO[]>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapCreditIncomeDetailDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.post('/credit-incomes', async (c) => {
  try { const body = await c.req.json() as CreateCapCreditIncomeInput; const data = await createCapCreditIncome(body); return c.json<ApiResponse<CapCreditIncomeDetailDTO>>({ success: true, data }, 201) } catch (e) { return c.json<ApiResponse<CapCreditIncomeDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.patch('/credit-incomes/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json() as UpdateCapCreditIncomeInput; const data = await updateCapCreditIncome(id, body); return c.json<ApiResponse<CapCreditIncomeDetailDTO>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapCreditIncomeDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.delete('/credit-incomes/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteCapCreditIncome(id); return c.json<ApiResponse<void>>({ success: true }) } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/credit-payments', cacheStrategies.realtime, async (c) => {
  try { const idCredit = parseInt(c.req.query('idCredit') ?? ''); if (Number.isNaN(idCredit)) return c.json({ success: false, error: 'Missing idCredit' }, 400); const data = await getCapCreditPayments(idCredit); return c.json<ApiResponse<CapCreditPaymentDetailDTO[]>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapCreditPaymentDetailDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.post('/credit-payments', async (c) => {
  try { const body = await c.req.json() as CreateCapCreditPaymentInput; const data = await createCapCreditPayment(body); return c.json<ApiResponse<CapCreditPaymentDetailDTO>>({ success: true, data }, 201) } catch (e) { return c.json<ApiResponse<CapCreditPaymentDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.patch('/credit-payments/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json() as UpdateCapCreditPaymentInput; const data = await updateCapCreditPayment(id, body); return c.json<ApiResponse<CapCreditPaymentDetailDTO>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapCreditPaymentDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.delete('/credit-payments/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteCapCreditPayment(id); return c.json<ApiResponse<void>>({ success: true }) } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/credit-cash', cacheStrategies.realtime, async (c) => {
  try { const idCredit = parseInt(c.req.query('idCredit') ?? ''); if (Number.isNaN(idCredit)) return c.json({ success: false, error: 'Missing idCredit' }, 400); const data = await getCapCreditCash(idCredit); return c.json<ApiResponse<CapCreditCashDTO[]>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapCreditCashDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/credit-categories', cacheStrategies.static, async (c) => {
  try { const data = await getCapCreditCategories(); return c.json<ApiResponse<typeof data>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.post('/credit-categories', async (c) => {
  try { const body = await c.req.json() as { category: string }; const data = await createCapCreditCategory(body); return c.json<ApiResponse<typeof data>>({ success: true, data }, 201) } catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.patch('/credit-categories/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json() as { category?: string }; const data = await updateCapCreditCategory(id, body); return c.json<ApiResponse<typeof data>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})

// ═══════════════════════════════════════════════════════
//  CAP_DEBIT ROUTES
// ═══════════════════════════════════════════════════════

capRouter.get('/debit', cacheStrategies.realtime, async (c) => {
  try { const idDate = parseInt(c.req.query('idDate') ?? ''); if (Number.isNaN(idDate)) return c.json({ success: false, error: 'Missing idDate' }, 400); const data = await getCapDebitByDay(idDate); return c.json<ApiResponse<CapDebitDetailDTO[]>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapDebitDetailDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/debit/:id', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const data = await getCapDebitDetail(id); return c.json<ApiResponse<CapDebitDetailDTO>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapDebitDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.post('/debit', async (c) => {
  try { const body = await c.req.json() as CreateCapDebitInput; const data = await createCapDebit(body); return c.json<ApiResponse<CapDebitDetailDTO>>({ success: true, data }, 201) } catch (e) { return c.json<ApiResponse<CapDebitDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.patch('/debit/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json() as UpdateCapDebitInput; const data = await updateCapDebit(id, body); return c.json<ApiResponse<CapDebitDetailDTO>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapDebitDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.delete('/debit/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteCapDebit(id); return c.json<ApiResponse<void>>({ success: true }) } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/debit-expenses', cacheStrategies.realtime, async (c) => {
  try { const idDebit = parseInt(c.req.query('idDebit') ?? ''); if (Number.isNaN(idDebit)) return c.json({ success: false, error: 'Missing idDebit' }, 400); const data = await getCapDebitExpenses(idDebit); return c.json<ApiResponse<CapDebitExpenseDetailDTO[]>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapDebitExpenseDetailDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.post('/debit-expenses', async (c) => {
  try { const body = await c.req.json() as CreateCapDebitExpenseInput; const data = await createCapDebitExpense(body); return c.json<ApiResponse<CapDebitExpenseDetailDTO>>({ success: true, data }, 201) } catch (e) { return c.json<ApiResponse<CapDebitExpenseDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.patch('/debit-expenses/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json() as UpdateCapDebitExpenseInput; const data = await updateCapDebitExpense(id, body); return c.json<ApiResponse<CapDebitExpenseDetailDTO>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapDebitExpenseDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.delete('/debit-expenses/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteCapDebitExpense(id); return c.json<ApiResponse<void>>({ success: true }) } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/debit-payments', cacheStrategies.realtime, async (c) => {
  try { const idDebit = parseInt(c.req.query('idDebit') ?? ''); if (Number.isNaN(idDebit)) return c.json({ success: false, error: 'Missing idDebit' }, 400); const data = await getCapDebitPayments(idDebit); return c.json<ApiResponse<CapDebitPaymentDetailDTO[]>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapDebitPaymentDetailDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.post('/debit-payments', async (c) => {
  try { const body = await c.req.json() as CreateCapDebitPaymentInput; const data = await createCapDebitPayment(body); return c.json<ApiResponse<CapDebitPaymentDetailDTO>>({ success: true, data }, 201) } catch (e) { return c.json<ApiResponse<CapDebitPaymentDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.patch('/debit-payments/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json() as UpdateCapDebitPaymentInput; const data = await updateCapDebitPayment(id, body); return c.json<ApiResponse<CapDebitPaymentDetailDTO>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapDebitPaymentDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.delete('/debit-payments/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteCapDebitPayment(id); return c.json<ApiResponse<void>>({ success: true }) } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/debit-cash', cacheStrategies.realtime, async (c) => {
  try { const idDebit = parseInt(c.req.query('idDebit') ?? ''); if (Number.isNaN(idDebit)) return c.json({ success: false, error: 'Missing idDebit' }, 400); const data = await getCapDebitCash(idDebit); return c.json<ApiResponse<CapDebitCashDTO[]>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapDebitCashDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/debit-categories', cacheStrategies.static, async (c) => {
  try { const data = await getCapDebitCategories(); return c.json<ApiResponse<typeof data>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.post('/debit-categories', async (c) => {
  try { const body = await c.req.json() as { category: string }; const data = await createCapDebitCategory(body); return c.json<ApiResponse<typeof data>>({ success: true, data }, 201) } catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.patch('/debit-categories/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json() as { category?: string }; const data = await updateCapDebitCategory(id, body); return c.json<ApiResponse<typeof data>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<never>>({ success: false, error: (e as Error).message }, 500) }
})

// ═══════════════════════════════════════════════════════
//  CAP_STAKE ROUTES
// ═══════════════════════════════════════════════════════

capRouter.get('/stake', cacheStrategies.realtime, async (c) => {
  try { const idDate = parseInt(c.req.query('idDate') ?? ''); if (Number.isNaN(idDate)) return c.json({ success: false, error: 'Missing idDate' }, 400); const data = await getCapStakeByDay(idDate); return c.json<ApiResponse<CapStakeDetailDTO[]>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapStakeDetailDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/stake/:id', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const data = await getCapStakeDetail(id); return c.json<ApiResponse<CapStakeDetailDTO>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapStakeDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.post('/stake', async (c) => {
  try { const body = await c.req.json() as CreateCapStakeInput; const data = await createCapStake(body); return c.json<ApiResponse<CapStakeDetailDTO>>({ success: true, data }, 201) } catch (e) { return c.json<ApiResponse<CapStakeDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.patch('/stake/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json() as UpdateCapStakeInput; const data = await updateCapStake(id, body); return c.json<ApiResponse<CapStakeDetailDTO>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapStakeDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.delete('/stake/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteCapStake(id); return c.json<ApiResponse<void>>({ success: true }) } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/stake-paids', cacheStrategies.realtime, async (c) => {
  try { const idDate = parseInt(c.req.query('idDate') ?? ''); if (Number.isNaN(idDate)) return c.json({ success: false, error: 'Missing idDate' }, 400); const data = await getCapStakePaidByDay(idDate); return c.json<ApiResponse<CapStakePaidDetailDTO[]>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapStakePaidDetailDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/stake-paids/:id', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const data = await getCapStakePaidDetail(id); return c.json<ApiResponse<CapStakePaidDetailDTO>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapStakePaidDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.post('/stake-paids', async (c) => {
  try { const body = await c.req.json() as CreateCapStakePaidInput; const data = await createCapStakePaid(body); return c.json<ApiResponse<CapStakePaidDetailDTO>>({ success: true, data }, 201) } catch (e) { return c.json<ApiResponse<CapStakePaidDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.patch('/stake-paids/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json() as UpdateCapStakePaidInput; const data = await updateCapStakePaid(id, body); return c.json<ApiResponse<CapStakePaidDetailDTO>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapStakePaidDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.delete('/stake-paids/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteCapStakePaid(id); return c.json<ApiResponse<void>>({ success: true }) } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/stake-paid-cash', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.query('idStakePaid') ?? c.req.query('idDate') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Missing idStakePaid or idDate' }, 400); const byPaid = c.req.query('idStakePaid'); const data = byPaid ? await getCapStakePaidCash(parseInt(byPaid)) : await getCapStakePaidCashByDay(id); return c.json<ApiResponse<CapStakePaidCashDTO[]>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapStakePaidCashDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/stake-invests', cacheStrategies.realtime, async (c) => {
  try { const idDate = parseInt(c.req.query('idDate') ?? ''); if (Number.isNaN(idDate)) return c.json({ success: false, error: 'Missing idDate' }, 400); const data = await getCapStakeInvestByDay(idDate); return c.json<ApiResponse<CapStakeInvestDetailDTO[]>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapStakeInvestDetailDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/stake-invests/:id', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const data = await getCapStakeInvestDetail(id); return c.json<ApiResponse<CapStakeInvestDetailDTO>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapStakeInvestDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.post('/stake-invests', async (c) => {
  try { const body = await c.req.json() as CreateCapStakeInvestInput; const data = await createCapStakeInvest(body); return c.json<ApiResponse<CapStakeInvestDetailDTO>>({ success: true, data }, 201) } catch (e) { return c.json<ApiResponse<CapStakeInvestDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.patch('/stake-invests/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); const body = await c.req.json() as UpdateCapStakeInvestInput; const data = await updateCapStakeInvest(id, body); return c.json<ApiResponse<CapStakeInvestDetailDTO>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapStakeInvestDetailDTO>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.delete('/stake-invests/:id', async (c) => {
  try { const id = parseInt(c.req.param('id') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Invalid id' }, 400); await deleteCapStakeInvest(id); return c.json<ApiResponse<void>>({ success: true }) } catch (e) { return c.json<ApiResponse<void>>({ success: false, error: (e as Error).message }, 500) }
})
capRouter.get('/stake-invest-cash', cacheStrategies.realtime, async (c) => {
  try { const id = parseInt(c.req.query('idStakeInvest') ?? c.req.query('idDate') ?? ''); if (Number.isNaN(id)) return c.json({ success: false, error: 'Missing idStakeInvest or idDate' }, 400); const byId = c.req.query('idStakeInvest'); const data = byId ? await getCapStakeInvestCash(parseInt(byId!)) : await getCapStakeInvestCashByDay(id); return c.json<ApiResponse<CapStakeInvestCashDTO[]>>({ success: true, data }) } catch (e) { return c.json<ApiResponse<CapStakeInvestCashDTO[]>>({ success: false, error: (e as Error).message }, 500) }
})

export default capRouter

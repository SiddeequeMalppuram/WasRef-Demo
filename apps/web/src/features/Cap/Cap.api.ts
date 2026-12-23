//#region apps/web/src/features/Cap/Cap.api.ts
/**
 * Capital API client (standalone Cap feature).
 * Points at /api/cap-* — the standalone Cap slice (slices/Cap).
 */
//#endregion

import { fetchAPI } from '@/core/lib/Aib.api'

import type {
  CapitalsDetailDTO,
  CapAssetDetailDTO, CreateCapAssetInput, UpdateCapAssetInput,
  CapAssetSubDetailDTO, CreateCapAssetSubInput, UpdateCapAssetSubInput,
  CapAssetCashDTO,
  CapExpenseDetailDTO, CreateCapExpenseInput, UpdateCapExpenseInput,
  CapExpenseSubDetailDTO, CreateCapExpenseSubInput, UpdateCapExpenseSubInput,
  CapExpenseCashDTO,
  CapDepositDetailDTO, CreateCapDepositInput, UpdateCapDepositInput,
  CapDepositCashDTO,
  CapIncomeDetailDTO, CreateCapIncomeInput, UpdateCapIncomeInput,
  CapIncomeSubDetailDTO, CreateCapIncomeSubInput, UpdateCapIncomeSubInput,
  CapIncomeCashDTO,
  CapCreditDetailDTO, CreateCapCreditInput, UpdateCapCreditInput,
  CapCreditIncomeDetailDTO, CreateCapCreditIncomeInput, UpdateCapCreditIncomeInput,
  CapCreditPaymentDetailDTO, CreateCapCreditPaymentInput, UpdateCapCreditPaymentInput,
  CapCreditCashDTO,
  CapDebitDetailDTO, CreateCapDebitInput, UpdateCapDebitInput,
  CapDebitExpenseDetailDTO, CreateCapDebitExpenseInput, UpdateCapDebitExpenseInput,
  CapDebitPaymentDetailDTO, CreateCapDebitPaymentInput, UpdateCapDebitPaymentInput,
  CapDebitCashDTO,
  CapStakeDetailDTO, CreateCapStakeInput, UpdateCapStakeInput,
  CapStakePaidDetailDTO, CreateCapStakePaidInput, UpdateCapStakePaidInput,
  CapStakePaidCashDTO,
  CapStakeInvestDetailDTO, CreateCapStakeInvestInput, UpdateCapStakeInvestInput,
  CapStakeInvestCashDTO,
  CapLookup,
} from './Cap.types'

const API_BASE = '/api/cap'

// ── Unified Day-Detail ──────

export async function getCapitalsDayDetail(idDate: number): Promise<CapitalsDetailDTO> {
  return fetchAPI<CapitalsDetailDTO>(`/day?idDate=${idDate}`, { base: API_BASE })
}

// ── Cap_Asset API ──────

export async function getCapAssetByDay(idDate: number): Promise<CapAssetDetailDTO[]> {
  return fetchAPI<CapAssetDetailDTO[]>(`/asset?idDate=${idDate}`, { base: API_BASE })
}
export async function getCapAssetDetail(idAsset: number): Promise<CapAssetDetailDTO> {
  return fetchAPI<CapAssetDetailDTO>(`/asset/${idAsset}`, { base: API_BASE })
}
export async function createCapAsset(input: CreateCapAssetInput): Promise<CapAssetDetailDTO> {
  return fetchAPI<CapAssetDetailDTO>('/asset', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateCapAsset(id: number, input: UpdateCapAssetInput): Promise<CapAssetDetailDTO> {
  return fetchAPI<CapAssetDetailDTO>(`/asset/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteCapAsset(id: number): Promise<void> {
  return fetchAPI<void>(`/asset/${id}`, { base: API_BASE, method: 'DELETE' })
}
export async function getCapAssetSubs(idAsset: number): Promise<CapAssetSubDetailDTO[]> {
  return fetchAPI<CapAssetSubDetailDTO[]>(`/asset-subs?idAsset=${idAsset}`, { base: API_BASE })
}
export async function createCapAssetSub(input: CreateCapAssetSubInput): Promise<CapAssetSubDetailDTO> {
  return fetchAPI<CapAssetSubDetailDTO>('/asset-subs', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateCapAssetSub(id: number, input: UpdateCapAssetSubInput): Promise<CapAssetSubDetailDTO> {
  return fetchAPI<CapAssetSubDetailDTO>(`/asset-subs/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteCapAssetSub(id: number): Promise<void> {
  return fetchAPI<void>(`/asset-subs/${id}`, { base: API_BASE, method: 'DELETE' })
}
export async function getCapAssetCash(idAsset: number): Promise<CapAssetCashDTO[]> {
  return fetchAPI<CapAssetCashDTO[]>(`/asset-cash?idAsset=${idAsset}`, { base: API_BASE })
}
export async function getCapAssetCategories(): Promise<CapLookup[]> { return fetchAPI<CapLookup[]>('/asset-categories', { base: API_BASE }) }
export async function createCapAssetCategory(input: { category: string }): Promise<CapLookup> {
  return fetchAPI<CapLookup>('/asset-categories', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateCapAssetCategory(id: number, input: { category: string }): Promise<CapLookup> {
  return fetchAPI<CapLookup>(`/asset-categories/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function getCapAssetDescriptionSubs(): Promise<CapLookup[]> { return fetchAPI<CapLookup[]>('/asset-description-subs', { base: API_BASE }) }
export async function createCapAssetDescriptionSub(input: { descriptionSub: string }): Promise<CapLookup> {
  return fetchAPI<CapLookup>('/asset-description-subs', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateCapAssetDescriptionSub(id: number, input: { descriptionSub: string }): Promise<CapLookup> {
  return fetchAPI<CapLookup>(`/asset-description-subs/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}

// ── Cap_Expense API ──────

export async function getCapExpenseByDay(idDate: number): Promise<CapExpenseDetailDTO[]> {
  return fetchAPI<CapExpenseDetailDTO[]>(`/expense?idDate=${idDate}`, { base: API_BASE })
}
export async function getCapExpenseDetail(idExpense: number): Promise<CapExpenseDetailDTO> {
  return fetchAPI<CapExpenseDetailDTO>(`/expense/${idExpense}`, { base: API_BASE })
}
export async function createCapExpense(input: CreateCapExpenseInput): Promise<CapExpenseDetailDTO> {
  return fetchAPI<CapExpenseDetailDTO>('/expense', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateCapExpense(id: number, input: UpdateCapExpenseInput): Promise<CapExpenseDetailDTO> {
  return fetchAPI<CapExpenseDetailDTO>(`/expense/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteCapExpense(id: number): Promise<void> {
  return fetchAPI<void>(`/expense/${id}`, { base: API_BASE, method: 'DELETE' })
}
export async function getCapExpenseSubs(idExpense: number): Promise<CapExpenseSubDetailDTO[]> {
  return fetchAPI<CapExpenseSubDetailDTO[]>(`/expense-subs?idExpense=${idExpense}`, { base: API_BASE })
}
export async function createCapExpenseSub(input: CreateCapExpenseSubInput): Promise<CapExpenseSubDetailDTO> {
  return fetchAPI<CapExpenseSubDetailDTO>('/expense-subs', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateCapExpenseSub(id: number, input: UpdateCapExpenseSubInput): Promise<CapExpenseSubDetailDTO> {
  return fetchAPI<CapExpenseSubDetailDTO>(`/expense-subs/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteCapExpenseSub(id: number): Promise<void> {
  return fetchAPI<void>(`/expense-subs/${id}`, { base: API_BASE, method: 'DELETE' })
}
export async function getCapExpenseCash(idExpense: number): Promise<CapExpenseCashDTO[]> {
  return fetchAPI<CapExpenseCashDTO[]>(`/expense-cash?idExpense=${idExpense}`, { base: API_BASE })
}
export async function getCapExpenseCategories(): Promise<CapLookup[]> { return fetchAPI<CapLookup[]>('/expense-categories', { base: API_BASE }) }
export async function createCapExpenseCategory(input: { category: string }): Promise<CapLookup> {
  return fetchAPI<CapLookup>('/expense-categories', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateCapExpenseCategory(id: number, input: { category: string }): Promise<CapLookup> {
  return fetchAPI<CapLookup>(`/expense-categories/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function getCapExpenseDescriptionSubs(): Promise<CapLookup[]> { return fetchAPI<CapLookup[]>('/expense-description-subs', { base: API_BASE }) }
export async function createCapExpenseDescriptionSub(input: { descriptionSub: string }): Promise<CapLookup> {
  return fetchAPI<CapLookup>('/expense-description-subs', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateCapExpenseDescriptionSub(id: number, input: { descriptionSub: string }): Promise<CapLookup> {
  return fetchAPI<CapLookup>(`/expense-description-subs/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}

// ── Cap_Deposit API ──────

export async function getCapDepositByDay(idDate: number): Promise<CapDepositDetailDTO[]> {
  return fetchAPI<CapDepositDetailDTO[]>(`/deposit?idDate=${idDate}`, { base: API_BASE })
}
export async function getCapDepositDetail(idDeposit: number): Promise<CapDepositDetailDTO> {
  return fetchAPI<CapDepositDetailDTO>(`/deposit/${idDeposit}`, { base: API_BASE })
}
export async function createCapDeposit(input: CreateCapDepositInput): Promise<CapDepositDetailDTO> {
  return fetchAPI<CapDepositDetailDTO>('/deposit', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateCapDeposit(id: number, input: UpdateCapDepositInput): Promise<CapDepositDetailDTO> {
  return fetchAPI<CapDepositDetailDTO>(`/deposit/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteCapDeposit(id: number): Promise<void> {
  return fetchAPI<void>(`/deposit/${id}`, { base: API_BASE, method: 'DELETE' })
}
export async function getCapDepositCash(idDeposit: number): Promise<CapDepositCashDTO[]> {
  return fetchAPI<CapDepositCashDTO[]>(`/deposit-cash?idDeposit=${idDeposit}`, { base: API_BASE })
}
export async function getCapDepositDescriptions(): Promise<string[]> {
  return fetchAPI<string[]>('/deposit-descriptions', { base: API_BASE })
}

// ── Cap_Income API ──────

export async function getCapIncomeByDay(idDate: number): Promise<CapIncomeDetailDTO[]> {
  return fetchAPI<CapIncomeDetailDTO[]>(`/income?idDate=${idDate}`, { base: API_BASE })
}
export async function getCapIncomeDetail(idIncome: number): Promise<CapIncomeDetailDTO> {
  return fetchAPI<CapIncomeDetailDTO>(`/income/${idIncome}`, { base: API_BASE })
}
export async function createCapIncome(input: CreateCapIncomeInput): Promise<CapIncomeDetailDTO> {
  return fetchAPI<CapIncomeDetailDTO>('/income', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateCapIncome(id: number, input: UpdateCapIncomeInput): Promise<CapIncomeDetailDTO> {
  return fetchAPI<CapIncomeDetailDTO>(`/income/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteCapIncome(id: number): Promise<void> {
  return fetchAPI<void>(`/income/${id}`, { base: API_BASE, method: 'DELETE' })
}
export async function getCapIncomeSubs(idIncome: number): Promise<CapIncomeSubDetailDTO[]> {
  return fetchAPI<CapIncomeSubDetailDTO[]>(`/income-subs?idIncome=${idIncome}`, { base: API_BASE })
}
export async function createCapIncomeSub(input: CreateCapIncomeSubInput): Promise<CapIncomeSubDetailDTO> {
  return fetchAPI<CapIncomeSubDetailDTO>('/income-subs', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateCapIncomeSub(id: number, input: UpdateCapIncomeSubInput): Promise<CapIncomeSubDetailDTO> {
  return fetchAPI<CapIncomeSubDetailDTO>(`/income-subs/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteCapIncomeSub(id: number): Promise<void> {
  return fetchAPI<void>(`/income-subs/${id}`, { base: API_BASE, method: 'DELETE' })
}
export async function getCapIncomeCash(idIncome: number): Promise<CapIncomeCashDTO[]> {
  return fetchAPI<CapIncomeCashDTO[]>(`/income-cash?idIncome=${idIncome}`, { base: API_BASE })
}
export async function getCapIncomeCategories(): Promise<CapLookup[]> { return fetchAPI<CapLookup[]>('/income-categories', { base: API_BASE }) }
export async function createCapIncomeCategory(input: { category: string }): Promise<CapLookup> {
  return fetchAPI<CapLookup>('/income-categories', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateCapIncomeCategory(id: number, input: { category: string }): Promise<CapLookup> {
  return fetchAPI<CapLookup>(`/income-categories/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function getCapIncomeDescriptionSubs(): Promise<CapLookup[]> { return fetchAPI<CapLookup[]>('/income-description-subs', { base: API_BASE }) }
export async function createCapIncomeDescriptionSub(input: { descriptionSub: string }): Promise<CapLookup> {
  return fetchAPI<CapLookup>('/income-description-subs', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateCapIncomeDescriptionSub(id: number, input: { descriptionSub: string }): Promise<CapLookup> {
  return fetchAPI<CapLookup>(`/income-description-subs/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}

// ── Cap_Credit API ──────

export async function getCapCreditByDay(idDate: number): Promise<CapCreditDetailDTO[]> {
  return fetchAPI<CapCreditDetailDTO[]>(`/credit?idDate=${idDate}`, { base: API_BASE })
}
export async function getCapCreditDetail(idCredit: number): Promise<CapCreditDetailDTO> {
  return fetchAPI<CapCreditDetailDTO>(`/credit/${idCredit}`, { base: API_BASE })
}
export async function createCapCredit(input: CreateCapCreditInput): Promise<CapCreditDetailDTO> {
  return fetchAPI<CapCreditDetailDTO>('/credit', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateCapCredit(id: number, input: UpdateCapCreditInput): Promise<CapCreditDetailDTO> {
  return fetchAPI<CapCreditDetailDTO>(`/credit/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteCapCredit(id: number): Promise<void> {
  return fetchAPI<void>(`/credit/${id}`, { base: API_BASE, method: 'DELETE' })
}
export async function getCapCreditIncomes(idCredit: number): Promise<CapCreditIncomeDetailDTO[]> {
  return fetchAPI<CapCreditIncomeDetailDTO[]>(`/credit-incomes?idCredit=${idCredit}`, { base: API_BASE })
}
export async function createCapCreditIncome(input: CreateCapCreditIncomeInput): Promise<CapCreditIncomeDetailDTO> {
  return fetchAPI<CapCreditIncomeDetailDTO>('/credit-incomes', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateCapCreditIncome(id: number, input: UpdateCapCreditIncomeInput): Promise<CapCreditIncomeDetailDTO> {
  return fetchAPI<CapCreditIncomeDetailDTO>(`/credit-incomes/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteCapCreditIncome(id: number): Promise<void> {
  return fetchAPI<void>(`/credit-incomes/${id}`, { base: API_BASE, method: 'DELETE' })
}
export async function getCapCreditPayments(idCredit: number): Promise<CapCreditPaymentDetailDTO[]> {
  return fetchAPI<CapCreditPaymentDetailDTO[]>(`/credit-payments?idCredit=${idCredit}`, { base: API_BASE })
}
export async function createCapCreditPayment(input: CreateCapCreditPaymentInput): Promise<CapCreditPaymentDetailDTO> {
  return fetchAPI<CapCreditPaymentDetailDTO>('/credit-payments', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateCapCreditPayment(id: number, input: UpdateCapCreditPaymentInput): Promise<CapCreditPaymentDetailDTO> {
  return fetchAPI<CapCreditPaymentDetailDTO>(`/credit-payments/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteCapCreditPayment(id: number): Promise<void> {
  return fetchAPI<void>(`/credit-payments/${id}`, { base: API_BASE, method: 'DELETE' })
}
export async function getCapCreditCash(idCredit: number): Promise<CapCreditCashDTO[]> {
  return fetchAPI<CapCreditCashDTO[]>(`/credit-cash?idCredit=${idCredit}`, { base: API_BASE })
}
export async function getCapCreditCategories(): Promise<CapLookup[]> { return fetchAPI<CapLookup[]>('/credit-categories', { base: API_BASE }) }
export async function createCapCreditCategory(input: { category: string }): Promise<CapLookup> {
  return fetchAPI<CapLookup>('/credit-categories', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateCapCreditCategory(id: number, input: { category: string }): Promise<CapLookup> {
  return fetchAPI<CapLookup>(`/credit-categories/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}

// ── Cap_Debit API ──────

export async function getCapDebitByDay(idDate: number): Promise<CapDebitDetailDTO[]> {
  return fetchAPI<CapDebitDetailDTO[]>(`/debit?idDate=${idDate}`, { base: API_BASE })
}
export async function getCapDebitDetail(idDebit: number): Promise<CapDebitDetailDTO> {
  return fetchAPI<CapDebitDetailDTO>(`/debit/${idDebit}`, { base: API_BASE })
}
export async function createCapDebit(input: CreateCapDebitInput): Promise<CapDebitDetailDTO> {
  return fetchAPI<CapDebitDetailDTO>('/debit', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateCapDebit(id: number, input: UpdateCapDebitInput): Promise<CapDebitDetailDTO> {
  return fetchAPI<CapDebitDetailDTO>(`/debit/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteCapDebit(id: number): Promise<void> {
  return fetchAPI<void>(`/debit/${id}`, { base: API_BASE, method: 'DELETE' })
}
export async function getCapDebitExpenses(idDebit: number): Promise<CapDebitExpenseDetailDTO[]> {
  return fetchAPI<CapDebitExpenseDetailDTO[]>(`/debit-expenses?idDebit=${idDebit}`, { base: API_BASE })
}
export async function createCapDebitExpense(input: CreateCapDebitExpenseInput): Promise<CapDebitExpenseDetailDTO> {
  return fetchAPI<CapDebitExpenseDetailDTO>('/debit-expenses', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateCapDebitExpense(id: number, input: UpdateCapDebitExpenseInput): Promise<CapDebitExpenseDetailDTO> {
  return fetchAPI<CapDebitExpenseDetailDTO>(`/debit-expenses/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteCapDebitExpense(id: number): Promise<void> {
  return fetchAPI<void>(`/debit-expenses/${id}`, { base: API_BASE, method: 'DELETE' })
}
export async function getCapDebitPayments(idDebit: number): Promise<CapDebitPaymentDetailDTO[]> {
  return fetchAPI<CapDebitPaymentDetailDTO[]>(`/debit-payments?idDebit=${idDebit}`, { base: API_BASE })
}
export async function createCapDebitPayment(input: CreateCapDebitPaymentInput): Promise<CapDebitPaymentDetailDTO> {
  return fetchAPI<CapDebitPaymentDetailDTO>('/debit-payments', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateCapDebitPayment(id: number, input: UpdateCapDebitPaymentInput): Promise<CapDebitPaymentDetailDTO> {
  return fetchAPI<CapDebitPaymentDetailDTO>(`/debit-payments/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteCapDebitPayment(id: number): Promise<void> {
  return fetchAPI<void>(`/debit-payments/${id}`, { base: API_BASE, method: 'DELETE' })
}
export async function getCapDebitCash(idDebit: number): Promise<CapDebitCashDTO[]> {
  return fetchAPI<CapDebitCashDTO[]>(`/debit-cash?idDebit=${idDebit}`, { base: API_BASE })
}
export async function getCapDebitCategories(): Promise<CapLookup[]> { return fetchAPI<CapLookup[]>('/debit-categories', { base: API_BASE }) }
export async function createCapDebitCategory(input: { category: string }): Promise<CapLookup> {
  return fetchAPI<CapLookup>('/debit-categories', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateCapDebitCategory(id: number, input: { category: string }): Promise<CapLookup> {
  return fetchAPI<CapLookup>(`/debit-categories/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}

// ── Cap_Stake API ──────

export async function getCapStakeByDay(idDate: number): Promise<CapStakeDetailDTO[]> {
  return fetchAPI<CapStakeDetailDTO[]>(`/stake?idDate=${idDate}`, { base: API_BASE })
}
export async function getCapStakeDetail(idStake: number): Promise<CapStakeDetailDTO> {
  return fetchAPI<CapStakeDetailDTO>(`/stake/${idStake}`, { base: API_BASE })
}
export async function createCapStake(input: CreateCapStakeInput): Promise<CapStakeDetailDTO> {
  return fetchAPI<CapStakeDetailDTO>('/stake', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateCapStake(id: number, input: UpdateCapStakeInput): Promise<CapStakeDetailDTO> {
  return fetchAPI<CapStakeDetailDTO>(`/stake/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteCapStake(id: number): Promise<void> {
  return fetchAPI<void>(`/stake/${id}`, { base: API_BASE, method: 'DELETE' })
}
export async function getCapStakePaidByDay(idDate: number): Promise<CapStakePaidDetailDTO[]> {
  return fetchAPI<CapStakePaidDetailDTO[]>(`/stake-paids?idDate=${idDate}`, { base: API_BASE })
}
export async function getCapStakePaidDetail(id: number): Promise<CapStakePaidDetailDTO> {
  return fetchAPI<CapStakePaidDetailDTO>(`/stake-paids/${id}`, { base: API_BASE })
}
export async function createCapStakePaid(input: CreateCapStakePaidInput): Promise<CapStakePaidDetailDTO> {
  return fetchAPI<CapStakePaidDetailDTO>('/stake-paids', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateCapStakePaid(id: number, input: UpdateCapStakePaidInput): Promise<CapStakePaidDetailDTO> {
  return fetchAPI<CapStakePaidDetailDTO>(`/stake-paids/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteCapStakePaid(id: number): Promise<void> {
  return fetchAPI<void>(`/stake-paids/${id}`, { base: API_BASE, method: 'DELETE' })
}
export async function getCapStakePaidCashByDay(idDate: number): Promise<CapStakePaidCashDTO[]> {
  return fetchAPI<CapStakePaidCashDTO[]>(`/stake-paid-cash?idDate=${idDate}`, { base: API_BASE })
}
export async function getCapStakePaidCash(idStakePaid: number): Promise<CapStakePaidCashDTO[]> {
  return fetchAPI<CapStakePaidCashDTO[]>(`/stake-paid-cash?idStakePaid=${idStakePaid}`, { base: API_BASE })
}
export async function getCapStakeInvestByDay(idDate: number): Promise<CapStakeInvestDetailDTO[]> {
  return fetchAPI<CapStakeInvestDetailDTO[]>(`/stake-invests?idDate=${idDate}`, { base: API_BASE })
}
export async function getCapStakeInvestDetail(id: number): Promise<CapStakeInvestDetailDTO> {
  return fetchAPI<CapStakeInvestDetailDTO>(`/stake-invests/${id}`, { base: API_BASE })
}
export async function createCapStakeInvest(input: CreateCapStakeInvestInput): Promise<CapStakeInvestDetailDTO> {
  return fetchAPI<CapStakeInvestDetailDTO>('/stake-invests', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateCapStakeInvest(id: number, input: UpdateCapStakeInvestInput): Promise<CapStakeInvestDetailDTO> {
  return fetchAPI<CapStakeInvestDetailDTO>(`/stake-invests/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteCapStakeInvest(id: number): Promise<void> {
  return fetchAPI<void>(`/stake-invests/${id}`, { base: API_BASE, method: 'DELETE' })
}
export async function getCapStakeInvestCashByDay(idDate: number): Promise<CapStakeInvestCashDTO[]> {
  return fetchAPI<CapStakeInvestCashDTO[]>(`/stake-invest-cash?idDate=${idDate}`, { base: API_BASE })
}
export async function getCapStakeInvestCash(idStakeInvest: number): Promise<CapStakeInvestCashDTO[]> {
  return fetchAPI<CapStakeInvestCashDTO[]>(`/stake-invest-cash?idStakeInvest=${idStakeInvest}`, { base: API_BASE })
}

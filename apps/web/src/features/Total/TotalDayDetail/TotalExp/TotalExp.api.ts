//#region apps/web/src/features/Total/TotalDayDetail/TotalExp/TotalExp.api.ts
/**
 * Expense-specific API client.
 * Covers unified day-detail + 4 sub-domain CRUD sets + lookups.
 */
//#endregion

import { fetchAPI } from '@/core/lib/Aib.api'

import type {
  ExpensesDetailDTO,
  ExpDailyDetailDTO, UpdateExpDailyInput,
  ExpDailySubDetailDTO, CreateExpDailySubInput, UpdateExpDailySubInput,
  ExpDailyCashDTO, CreateExpDailyCashInput, UpdateExpDailyCashInput,
  ExpMonthlyDetailDTO, UpdateExpMonthlyInput,
  ExpMonthlyOverTimeDetailDTO, CreateExpMonthlyOverTimeInput, UpdateExpMonthlyOverTimeInput,
  ExpMonthlyPaidDTO, CreateExpMonthlyPaidInput, UpdateExpMonthlyPaidInput,
  ExpYearlyDetailDTO, UpdateExpYearlyInput,
  ExpYearlySubDetailDTO, CreateExpYearlySubInput, UpdateExpYearlySubInput,
  ExpYearlyCashDTO, CreateExpYearlyCashInput, UpdateExpYearlyCashInput,
} from './TotalExp.types'

// ── Unified Day-Detail ──────

export async function getExpensesDayDetail(idDate: number): Promise<ExpensesDetailDTO> {
  return fetchAPI<ExpensesDetailDTO>(`/api/total/expenses/day?idDate=${idDate}`)
}

// ── Exp_Daily API ──────

export async function getExpDailyDetail(idDaily: number): Promise<ExpDailyDetailDTO> {
  return fetchAPI<ExpDailyDetailDTO>(`/api/total/exp-daily-detail?idDaily=${idDaily}`)
}
export async function updateExpDaily(id: number, input: UpdateExpDailyInput): Promise<ExpDailyDetailDTO> {
  return fetchAPI<ExpDailyDetailDTO>(`/api/total/exp-daily/${id}`, { method: 'PUT', body: JSON.stringify(input) })
}
export async function getExpDailySubs(idDaily: number): Promise<ExpDailySubDetailDTO[]> {
  return fetchAPI<ExpDailySubDetailDTO[]>(`/api/total/exp-daily-subs?idDaily=${idDaily}`)
}
export async function createExpDailySub(input: CreateExpDailySubInput): Promise<ExpDailySubDetailDTO> {
  return fetchAPI<ExpDailySubDetailDTO>('/api/total/exp-daily-subs', { method: 'POST', body: JSON.stringify(input) })
}
export async function updateExpDailySub(id: number, input: UpdateExpDailySubInput): Promise<ExpDailySubDetailDTO> {
  return fetchAPI<ExpDailySubDetailDTO>(`/api/total/exp-daily-subs/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteExpDailySub(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/exp-daily-subs/${id}`, { method: 'DELETE' })
}
export async function getExpDailyCash(idDaily: number): Promise<ExpDailyCashDTO[]> {
  return fetchAPI<ExpDailyCashDTO[]>(`/api/total/exp-daily-cash?idDaily=${idDaily}`)
}
export async function createExpDailyCash(input: CreateExpDailyCashInput): Promise<ExpDailyCashDTO> {
  return fetchAPI<ExpDailyCashDTO>('/api/total/exp-daily-cash', { method: 'POST', body: JSON.stringify(input) })
}
export async function updateExpDailyCash(id: number, input: UpdateExpDailyCashInput): Promise<ExpDailyCashDTO> {
  return fetchAPI<ExpDailyCashDTO>(`/api/total/exp-daily-cash/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteExpDailyCash(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/exp-daily-cash/${id}`, { method: 'DELETE' })
}

// ── Exp_Monthly API ──────

export async function getExpMonthlyDetail(idMonthly: number): Promise<ExpMonthlyDetailDTO> {
  return fetchAPI<ExpMonthlyDetailDTO>(`/api/total/exp-monthly-detail?idMonthly=${idMonthly}`)
}
export async function updateExpMonthly(id: number, input: UpdateExpMonthlyInput): Promise<ExpMonthlyDetailDTO> {
  return fetchAPI<ExpMonthlyDetailDTO>(`/api/total/exp-monthly/${id}`, { method: 'PUT', body: JSON.stringify(input) })
}
export async function getExpMonthlyOverTimes(idMonthly: number): Promise<ExpMonthlyOverTimeDetailDTO[]> {
  return fetchAPI<ExpMonthlyOverTimeDetailDTO[]>(`/api/total/exp-monthly-overtimes?idMonthly=${idMonthly}`)
}
export async function createExpMonthlyOverTime(input: CreateExpMonthlyOverTimeInput): Promise<ExpMonthlyOverTimeDetailDTO> {
  return fetchAPI<ExpMonthlyOverTimeDetailDTO>('/api/total/exp-monthly-overtimes', { method: 'POST', body: JSON.stringify(input) })
}
export async function updateExpMonthlyOverTime(id: number, input: UpdateExpMonthlyOverTimeInput): Promise<ExpMonthlyOverTimeDetailDTO> {
  return fetchAPI<ExpMonthlyOverTimeDetailDTO>(`/api/total/exp-monthly-overtimes/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteExpMonthlyOverTime(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/exp-monthly-overtimes/${id}`, { method: 'DELETE' })
}
export async function getExpMonthlyPaids(idMonthly: number): Promise<ExpMonthlyPaidDTO[]> {
  return fetchAPI<ExpMonthlyPaidDTO[]>(`/api/total/exp-monthly-paids?idMonthly=${idMonthly}`)
}
export async function createExpMonthlyPaid(input: CreateExpMonthlyPaidInput): Promise<ExpMonthlyPaidDTO> {
  return fetchAPI<ExpMonthlyPaidDTO>('/api/total/exp-monthly-paids', { method: 'POST', body: JSON.stringify(input) })
}
export async function updateExpMonthlyPaid(id: number, input: UpdateExpMonthlyPaidInput): Promise<ExpMonthlyPaidDTO> {
  return fetchAPI<ExpMonthlyPaidDTO>(`/api/total/exp-monthly-paids/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteExpMonthlyPaid(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/exp-monthly-paids/${id}`, { method: 'DELETE' })
}

// ── Exp_Yearly API ──────

export async function getExpYearlyDetail(idYearly: number): Promise<ExpYearlyDetailDTO> {
  return fetchAPI<ExpYearlyDetailDTO>(`/api/total/exp-yearly-detail?idYearly=${idYearly}`)
}
export async function updateExpYearly(id: number, input: UpdateExpYearlyInput): Promise<ExpYearlyDetailDTO> {
  return fetchAPI<ExpYearlyDetailDTO>(`/api/total/exp-yearly/${id}`, { method: 'PUT', body: JSON.stringify(input) })
}
export async function getExpYearlySubs(idYearly: number): Promise<ExpYearlySubDetailDTO[]> {
  return fetchAPI<ExpYearlySubDetailDTO[]>(`/api/total/exp-yearly-subs?idYearly=${idYearly}`)
}
export async function createExpYearlySub(input: CreateExpYearlySubInput): Promise<ExpYearlySubDetailDTO> {
  return fetchAPI<ExpYearlySubDetailDTO>('/api/total/exp-yearly-subs', { method: 'POST', body: JSON.stringify(input) })
}
export async function updateExpYearlySub(id: number, input: UpdateExpYearlySubInput): Promise<ExpYearlySubDetailDTO> {
  return fetchAPI<ExpYearlySubDetailDTO>(`/api/total/exp-yearly-subs/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteExpYearlySub(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/exp-yearly-subs/${id}`, { method: 'DELETE' })
}
export async function getExpYearlyCash(idYearly: number): Promise<ExpYearlyCashDTO[]> {
  return fetchAPI<ExpYearlyCashDTO[]>(`/api/total/exp-yearly-cash?idYearly=${idYearly}`)
}
export async function createExpYearlyCash(input: CreateExpYearlyCashInput): Promise<ExpYearlyCashDTO> {
  return fetchAPI<ExpYearlyCashDTO>('/api/total/exp-yearly-cash', { method: 'POST', body: JSON.stringify(input) })
}
export async function updateExpYearlyCash(id: number, input: UpdateExpYearlyCashInput): Promise<ExpYearlyCashDTO> {
  return fetchAPI<ExpYearlyCashDTO>(`/api/total/exp-yearly-cash/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteExpYearlyCash(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/exp-yearly-cash/${id}`, { method: 'DELETE' })
}

// ── Lookups ──────

type IdName = { idCategory?: number; idDescription?: number; category?: string; description?: string }

export async function getExpDailyCategories(): Promise<IdName[]> { return fetchAPI('/api/total/exp-daily-categories') }
export async function getExpDailyDescriptionSubs(): Promise<IdName[]> { return fetchAPI('/api/total/exp-daily-description-subs') }
export async function getExpYearlyCategories(): Promise<IdName[]> { return fetchAPI('/api/total/exp-yearly-categories') }
export async function getExpYearlyDescriptions(): Promise<IdName[]> { return fetchAPI('/api/total/exp-yearly-descriptions') }
export async function getExpMonthlyPaidDescriptions(): Promise<IdName[]> { return fetchAPI('/api/total/exp-monthly-paid-descriptions') }

//#region apps/web/src/features/Exp/Exp.api.ts
/**
 * Expense API client (standalone Exp feature).
 * Points at /api/exp-* — the standalone Exp slice (slices/Exp).
 */
//#endregion

import { fetchAPI } from '@/core/lib/Aib.api'

import type {
  ExpensesDetailDTO,
  ExpDailyDetailDTO, CreateExpDailyInput, UpdateExpDailyInput,
  ExpDailySubDetailDTO, CreateExpDailySubInput, UpdateExpDailySubInput,
  ExpDailyCashDTO, CreateExpDailyCashInput, UpdateExpDailyCashInput,
  ExpYearlyDetailDTO, CreateExpYearlyInput, UpdateExpYearlyInput,
  ExpYearlySubDetailDTO, CreateExpYearlySubInput, UpdateExpYearlySubInput,
  ExpYearlyCashDTO, CreateExpYearlyCashInput, UpdateExpYearlyCashInput,
  ExpMonthlyDetailDTO, CreateExpMonthlyInput, UpdateExpMonthlyInput,
  ExpMonthlySubDetailDTO, CreateExpMonthlySubInput, UpdateExpMonthlySubInput,
  ExpMonthlyCashDTO, CreateExpMonthlyCashInput, UpdateExpMonthlyCashInput,
  ExpLookup,
  ExpEmployeeDetailDTO, CreateExpEmployeeInput, UpdateExpEmployeeInput,
  ExpEmpSalaryDetailDTO, CreateExpEmpSalaryInput, UpdateExpEmpSalaryInput,
  ExpEmpOverTimeDetailDTO, CreateExpEmpOverTimeInput, UpdateExpEmpOverTimeInput,
  ExpEmpPaidDetailDTO, CreateExpEmpPaidInput, UpdateExpEmpPaidInput,
  ExpEmpCashDetailDTO,
  ExpEmployeeCashDTO, CreateExpEmployeeCashInput, UpdateExpEmployeeCashInput,
  ExpEmployeeIDDDTO,
} from './Exp.types'

const API_BASE = '/api/exp'

// ── Unified Day-Detail ──────

export async function getExpensesDayDetail(idDate: number): Promise<ExpensesDetailDTO> {
  return fetchAPI<ExpensesDetailDTO>(`/day?idDate=${idDate}`, { base: API_BASE })
}

// ── Exp_Daily API ──────

export async function getExpDailyByDay(idDate: number): Promise<ExpDailyDetailDTO[]> {
  return fetchAPI<ExpDailyDetailDTO[]>(`/daily?idDate=${idDate}`, { base: API_BASE })
}
export async function getExpDailyDetail(idDaily: number): Promise<ExpDailyDetailDTO> {
  return fetchAPI<ExpDailyDetailDTO>(`/daily/${idDaily}`, { base: API_BASE })
}
export async function createExpDaily(input: CreateExpDailyInput): Promise<ExpDailyDetailDTO> {
  return fetchAPI<ExpDailyDetailDTO>('/daily', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateExpDaily(id: number, input: UpdateExpDailyInput): Promise<ExpDailyDetailDTO> {
  return fetchAPI<ExpDailyDetailDTO>(`/daily/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteExpDaily(id: number): Promise<void> {
  return fetchAPI<void>(`/daily/${id}`, { base: API_BASE, method: 'DELETE' })
}
export async function getExpDailySubs(idDaily: number): Promise<ExpDailySubDetailDTO[]> {
  return fetchAPI<ExpDailySubDetailDTO[]>(`/daily-subs?idDaily=${idDaily}`, { base: API_BASE })
}
export async function createExpDailySub(input: CreateExpDailySubInput): Promise<ExpDailySubDetailDTO> {
  return fetchAPI<ExpDailySubDetailDTO>('/daily-subs', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateExpDailySub(id: number, input: UpdateExpDailySubInput): Promise<ExpDailySubDetailDTO> {
  return fetchAPI<ExpDailySubDetailDTO>(`/daily-subs/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteExpDailySub(id: number): Promise<void> {
  return fetchAPI<void>(`/daily-subs/${id}`, { base: API_BASE, method: 'DELETE' })
}
export async function getExpDailyCash(idDaily: number): Promise<ExpDailyCashDTO[]> {
  return fetchAPI<ExpDailyCashDTO[]>(`/daily-cash?idDaily=${idDaily}`, { base: API_BASE })
}
export async function createExpDailyCash(input: CreateExpDailyCashInput): Promise<ExpDailyCashDTO> {
  return fetchAPI<ExpDailyCashDTO>('/daily-cash', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateExpDailyCash(id: number, input: UpdateExpDailyCashInput): Promise<ExpDailyCashDTO> {
  return fetchAPI<ExpDailyCashDTO>(`/daily-cash/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteExpDailyCash(id: number): Promise<void> {
  return fetchAPI<void>(`/daily-cash/${id}`, { base: API_BASE, method: 'DELETE' })
}

// ── Exp_Monthly API ──────

export async function getExpMonthlyByDay(idDate: number): Promise<ExpMonthlyDetailDTO[]> {
  return fetchAPI<ExpMonthlyDetailDTO[]>(`/monthly?idDate=${idDate}`, { base: API_BASE })
}
export async function getExpMonthlyDetail(idMonthly: number): Promise<ExpMonthlyDetailDTO> {
  return fetchAPI<ExpMonthlyDetailDTO>(`/monthly/${idMonthly}`, { base: API_BASE })
}
export async function createExpMonthly(input: CreateExpMonthlyInput): Promise<ExpMonthlyDetailDTO> {
  return fetchAPI<ExpMonthlyDetailDTO>('/monthly', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateExpMonthly(id: number, input: UpdateExpMonthlyInput): Promise<ExpMonthlyDetailDTO> {
  return fetchAPI<ExpMonthlyDetailDTO>(`/monthly/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteExpMonthly(id: number): Promise<void> {
  return fetchAPI<void>(`/monthly/${id}`, { base: API_BASE, method: 'DELETE' })
}
export async function getExpMonthlySubs(idMonthly: number): Promise<ExpMonthlySubDetailDTO[]> {
  return fetchAPI<ExpMonthlySubDetailDTO[]>(`/monthly-subs?idMonthly=${idMonthly}`, { base: API_BASE })
}
export async function createExpMonthlySub(input: CreateExpMonthlySubInput): Promise<ExpMonthlySubDetailDTO> {
  return fetchAPI<ExpMonthlySubDetailDTO>('/monthly-subs', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateExpMonthlySub(id: number, input: UpdateExpMonthlySubInput): Promise<ExpMonthlySubDetailDTO> {
  return fetchAPI<ExpMonthlySubDetailDTO>(`/monthly-subs/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteExpMonthlySub(id: number): Promise<void> {
  return fetchAPI<void>(`/monthly-subs/${id}`, { base: API_BASE, method: 'DELETE' })
}
export async function getExpMonthlyCash(idMonthly: number): Promise<ExpMonthlyCashDTO[]> {
  return fetchAPI<ExpMonthlyCashDTO[]>(`/monthly-cash?idMonthly=${idMonthly}`, { base: API_BASE })
}
export async function createExpMonthlyCash(input: CreateExpMonthlyCashInput): Promise<ExpMonthlyCashDTO> {
  return fetchAPI<ExpMonthlyCashDTO>('/monthly-cash', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateExpMonthlyCash(id: number, input: UpdateExpMonthlyCashInput): Promise<ExpMonthlyCashDTO> {
  return fetchAPI<ExpMonthlyCashDTO>(`/monthly-cash/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteExpMonthlyCash(id: number): Promise<void> {
  return fetchAPI<void>(`/monthly-cash/${id}`, { base: API_BASE, method: 'DELETE' })
}
export async function getExpMonthlyCategories(): Promise<ExpLookup[]> { return fetchAPI<ExpLookup[]>('/monthly-categories', { base: API_BASE }) }
export async function createExpMonthlyCategory(input: { category: string }): Promise<ExpLookup> {
  return fetchAPI<ExpLookup>('/monthly-categories', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateExpMonthlyCategory(id: number, input: { category: string }): Promise<ExpLookup> {
  return fetchAPI<ExpLookup>(`/monthly-categories/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function getExpMonthlyDescriptionSubs(): Promise<ExpLookup[]> { return fetchAPI<ExpLookup[]>('/monthly-description-subs', { base: API_BASE }) }
export async function createExpMonthlyDescriptionSub(input: { descriptionSub: string }): Promise<ExpLookup> {
  return fetchAPI<ExpLookup>('/monthly-description-subs', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateExpMonthlyDescriptionSub(id: number, input: { descriptionSub: string }): Promise<ExpLookup> {
  return fetchAPI<ExpLookup>(`/monthly-description-subs/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}

// ── Exp_Yearly API (category/sub/cash — mirrors Exp_Monthly, year-based IDYear) ──────

export async function getExpYearlyByDay(idDate: number): Promise<ExpYearlyDetailDTO[]> {
  return fetchAPI<ExpYearlyDetailDTO[]>(`/yearly?idDate=${idDate}`, { base: API_BASE })
}
export async function getExpYearlyDetail(idYearly: number): Promise<ExpYearlyDetailDTO> {
  return fetchAPI<ExpYearlyDetailDTO>(`/yearly/${idYearly}`, { base: API_BASE })
}
export async function createExpYearly(input: CreateExpYearlyInput): Promise<ExpYearlyDetailDTO> {
  return fetchAPI<ExpYearlyDetailDTO>('/yearly', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateExpYearly(id: number, input: UpdateExpYearlyInput): Promise<ExpYearlyDetailDTO> {
  return fetchAPI<ExpYearlyDetailDTO>(`/yearly/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteExpYearly(id: number): Promise<void> {
  return fetchAPI<void>(`/yearly/${id}`, { base: API_BASE, method: 'DELETE' })
}
export async function getExpYearlySubs(idYearly: number): Promise<ExpYearlySubDetailDTO[]> {
  return fetchAPI<ExpYearlySubDetailDTO[]>(`/yearly-subs?idYearly=${idYearly}`, { base: API_BASE })
}
export async function createExpYearlySub(input: CreateExpYearlySubInput): Promise<ExpYearlySubDetailDTO> {
  return fetchAPI<ExpYearlySubDetailDTO>('/yearly-subs', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateExpYearlySub(id: number, input: UpdateExpYearlySubInput): Promise<ExpYearlySubDetailDTO> {
  return fetchAPI<ExpYearlySubDetailDTO>(`/yearly-subs/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteExpYearlySub(id: number): Promise<void> {
  return fetchAPI<void>(`/yearly-subs/${id}`, { base: API_BASE, method: 'DELETE' })
}
export async function getExpYearlyCash(idYearly: number): Promise<ExpYearlyCashDTO[]> {
  return fetchAPI<ExpYearlyCashDTO[]>(`/yearly-cash?idYearly=${idYearly}`, { base: API_BASE })
}
export async function createExpYearlyCash(input: CreateExpYearlyCashInput): Promise<ExpYearlyCashDTO> {
  return fetchAPI<ExpYearlyCashDTO>('/yearly-cash', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateExpYearlyCash(id: number, input: UpdateExpYearlyCashInput): Promise<ExpYearlyCashDTO> {
  return fetchAPI<ExpYearlyCashDTO>(`/yearly-cash/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteExpYearlyCash(id: number): Promise<void> {
  return fetchAPI<void>(`/yearly-cash/${id}`, { base: API_BASE, method: 'DELETE' })
}
export async function getExpYearlyCategories(): Promise<ExpLookup[]> { return fetchAPI<ExpLookup[]>('/yearly-categories', { base: API_BASE }) }
export async function createExpYearlyCategory(input: { category: string }): Promise<ExpLookup> {
  return fetchAPI<ExpLookup>('/yearly-categories', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateExpYearlyCategory(id: number, input: { category: string }): Promise<ExpLookup> {
  return fetchAPI<ExpLookup>(`/yearly-categories/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function getExpYearlyDescriptionSubs(): Promise<ExpLookup[]> { return fetchAPI<ExpLookup[]>('/yearly-description-subs', { base: API_BASE }) }
export async function createExpYearlyDescriptionSub(input: { descriptionSub: string }): Promise<ExpLookup> {
  return fetchAPI<ExpLookup>('/yearly-description-subs', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateExpYearlyDescriptionSub(id: number, input: { descriptionSub: string }): Promise<ExpLookup> {
  return fetchAPI<ExpLookup>(`/yearly-description-subs/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
// backward-compat alias (old name used in barrel)
export const getExpYearlyDescriptions = getExpYearlyDescriptionSubs

// ── Lookups ──────

export async function getExpDailyCategories(): Promise<ExpLookup[]> { return fetchAPI<ExpLookup[]>('/daily-categories', { base: API_BASE }) }
export async function createExpDailyCategory(input: { category: string }): Promise<ExpLookup> {
  return fetchAPI<ExpLookup>('/daily-categories', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateExpDailyCategory(id: number, input: { category: string }): Promise<ExpLookup> {
  return fetchAPI<ExpLookup>(`/daily-categories/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}
export async function getExpDailyDescriptionSubs(): Promise<ExpLookup[]> { return fetchAPI<ExpLookup[]>('/daily-description-subs', { base: API_BASE }) }
export async function createExpDailyDescriptionSub(input: { descriptionSub: string }): Promise<ExpLookup> {
  return fetchAPI<ExpLookup>('/daily-description-subs', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}
export async function updateExpDailyDescriptionSub(id: number, input: { descriptionSub: string }): Promise<ExpLookup> {
  return fetchAPI<ExpLookup>(`/daily-description-subs/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}

// ── Exp_Employee API ──────

export async function getExpEmployeesByDay(idDate: number): Promise<ExpEmployeeDetailDTO[]> {
  return fetchAPI<ExpEmployeeDetailDTO[]>(`/employee?idDate=${idDate}`, { base: API_BASE })
}

export async function getExpEmployeeDetail(idEmployee: number): Promise<ExpEmployeeDetailDTO> {
  return fetchAPI<ExpEmployeeDetailDTO>(`/employee/${idEmployee}`, { base: API_BASE })
}

export async function createExpEmployee(input: CreateExpEmployeeInput): Promise<ExpEmployeeDetailDTO> {
  return fetchAPI<ExpEmployeeDetailDTO>('/employee', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}

export async function updateExpEmployee(id: number, input: UpdateExpEmployeeInput): Promise<ExpEmployeeDetailDTO> {
  return fetchAPI<ExpEmployeeDetailDTO>(`/employee/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}

export async function deleteExpEmployee(id: number): Promise<void> {
  return fetchAPI<void>(`/employee/${id}`, { base: API_BASE, method: 'DELETE' })
}

// ── Exp_EmpSalary API ──────

export async function getExpEmpSalariesByDay(idDate: number): Promise<ExpEmpSalaryDetailDTO[]> {
  return fetchAPI<ExpEmpSalaryDetailDTO[]>(`/emp-salaries?idDate=${idDate}`, { base: API_BASE })
}

export async function getExpEmpSalaryDetail(idEmpSalary: number): Promise<ExpEmpSalaryDetailDTO> {
  return fetchAPI<ExpEmpSalaryDetailDTO>(`/emp-salaries/${idEmpSalary}`, { base: API_BASE })
}

export async function createExpEmpSalary(input: CreateExpEmpSalaryInput): Promise<ExpEmpSalaryDetailDTO> {
  return fetchAPI<ExpEmpSalaryDetailDTO>('/emp-salaries', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}

export async function updateExpEmpSalary(id: number, input: UpdateExpEmpSalaryInput): Promise<ExpEmpSalaryDetailDTO> {
  return fetchAPI<ExpEmpSalaryDetailDTO>(`/emp-salaries/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}

export async function deleteExpEmpSalary(id: number): Promise<void> {
  return fetchAPI<void>(`/emp-salaries/${id}`, { base: API_BASE, method: 'DELETE' })
}

// ── Exp_EmpOverTime API ──────

export async function getExpEmpOverTimesByDay(idDate: number): Promise<ExpEmpOverTimeDetailDTO[]> {
  return fetchAPI<ExpEmpOverTimeDetailDTO[]>(`/emp-overtimes?idDate=${idDate}`, { base: API_BASE })
}

export async function getExpEmpOverTimeDetail(idEmpOverTime: number): Promise<ExpEmpOverTimeDetailDTO> {
  return fetchAPI<ExpEmpOverTimeDetailDTO>(`/emp-overtimes/${idEmpOverTime}`, { base: API_BASE })
}

export async function createExpEmpOverTime(input: CreateExpEmpOverTimeInput): Promise<ExpEmpOverTimeDetailDTO> {
  return fetchAPI<ExpEmpOverTimeDetailDTO>('/emp-overtimes', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}

export async function updateExpEmpOverTime(id: number, input: UpdateExpEmpOverTimeInput): Promise<ExpEmpOverTimeDetailDTO> {
  return fetchAPI<ExpEmpOverTimeDetailDTO>(`/emp-overtimes/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}

export async function deleteExpEmpOverTime(id: number): Promise<void> {
  return fetchAPI<void>(`/emp-overtimes/${id}`, { base: API_BASE, method: 'DELETE' })
}

// ── Exp_EmpPaid API ──────

export async function getExpEmpPaidsByDay(idDate: number): Promise<ExpEmpPaidDetailDTO[]> {
  return fetchAPI<ExpEmpPaidDetailDTO[]>(`/emp-paids?idDate=${idDate}`, { base: API_BASE })
}

export async function getExpEmpPaidDetail(idEmpPaid: number): Promise<ExpEmpPaidDetailDTO> {
  return fetchAPI<ExpEmpPaidDetailDTO>(`/emp-paids/${idEmpPaid}`, { base: API_BASE })
}

export async function createExpEmpPaid(input: CreateExpEmpPaidInput): Promise<ExpEmpPaidDetailDTO> {
  return fetchAPI<ExpEmpPaidDetailDTO>('/emp-paids', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}

export async function updateExpEmpPaid(id: number, input: UpdateExpEmpPaidInput): Promise<ExpEmpPaidDetailDTO> {
  return fetchAPI<ExpEmpPaidDetailDTO>(`/emp-paids/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}

export async function deleteExpEmpPaid(id: number): Promise<void> {
  return fetchAPI<void>(`/emp-paids/${id}`, { base: API_BASE, method: 'DELETE' })
}

export async function getExpEmpPaidDescriptions(): Promise<string[]> {
  return fetchAPI<string[]>('/emp-paid-descriptions', { base: API_BASE })
}

// ── Exp_EmpCash API (append-only event log for Exp_EmpPaid) ──────

export async function getExpEmpCashByDay(idDate: number): Promise<ExpEmpCashDetailDTO[]> {
  return fetchAPI<ExpEmpCashDetailDTO[]>(`/emp-cash?idDate=${idDate}`, { base: API_BASE })
}

export async function getExpEmpCashByPaidId(idEmpPaid: number): Promise<ExpEmpCashDetailDTO[]> {
  return fetchAPI<ExpEmpCashDetailDTO[]>(`/emp-cash/by-paid/${idEmpPaid}`, { base: API_BASE })
}

// ── Exp_EmployeeIDD API (per-day aggregate — single IDDate, from Com_Main.IDDate) ──────

export async function getExpEmployeeIDDs(idDate: number): Promise<ExpEmployeeIDDDTO[]> {
  return fetchAPI<ExpEmployeeIDDDTO[]>(`/employee-idd?idDate=${idDate}`, { base: API_BASE })
}

// ── Exp_EmployeeCash API ──────

export async function getExpEmployeeCash(idEmployee: number): Promise<ExpEmployeeCashDTO[]> {
  return fetchAPI<ExpEmployeeCashDTO[]>(`/employee-cash?idEmployee=${idEmployee}`, { base: API_BASE })
}

export async function createExpEmployeeCash(input: CreateExpEmployeeCashInput): Promise<ExpEmployeeCashDTO> {
  return fetchAPI<ExpEmployeeCashDTO>('/employee-cash', { base: API_BASE, method: 'POST', body: JSON.stringify(input) })
}

export async function updateExpEmployeeCash(id: number, input: UpdateExpEmployeeCashInput): Promise<ExpEmployeeCashDTO> {
  return fetchAPI<ExpEmployeeCashDTO>(`/employee-cash/${id}`, { base: API_BASE, method: 'PATCH', body: JSON.stringify(input) })
}

export async function deleteExpEmployeeCash(id: number): Promise<void> {
  return fetchAPI<void>(`/employee-cash/${id}`, { base: API_BASE, method: 'DELETE' })
}

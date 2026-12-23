//#region apps/web/src/features/Total/TotalDayDetail/TotalPurch/TotalPurch.api.ts
/**
 * Purchase-specific API client.
 * Covers unified day-detail + purchase/bulk detail + subs + expenses + payments + cash.
 */
//#endregion

import { fetchAPI } from '@/core/lib/Aib.api'

import type {
  PurchasesDetailDTO,
  PurchaseDetailDTO,
  UpdatePurchaseInput,
  PurchaseSubDetailDTO,
  CreatePurchaseSubInput,
  UpdatePurchaseSubInput,
  PurchaseExpenseDTO,
  CreatePurchaseExpenseInput,
  UpdatePurchaseExpenseInput,
  PurchasePaymentDTO,
  CreatePurchasePaymentInput,
  UpdatePurchasePaymentInput,
  PurchaseCashDTO,
  CreatePurchaseCashInput,
  UpdatePurchaseCashInput,
} from './TotalPurch.types'

// ── Unified Day-Detail ──────

export async function getPurchasesDayDetail(idDate: number): Promise<PurchasesDetailDTO> {
  return fetchAPI<PurchasesDetailDTO>(`/api/total/purchases/day?idDate=${idDate}`)
}

// ── Purchase API ──────

export async function getPurchaseDetail(idPurchase: number): Promise<PurchaseDetailDTO> {
  return fetchAPI<PurchaseDetailDTO>(`/api/total/purch-detail?idPurchase=${idPurchase}`)
}

export async function updatePurchase(id: number, input: UpdatePurchaseInput): Promise<PurchaseDetailDTO> {
  return fetchAPI<PurchaseDetailDTO>(`/api/total/purch/${id}`, { method: 'PUT', body: JSON.stringify(input) })
}

// ── Purchase Sub-Items API ──────

export async function getPurchaseSubs(idPurchase: number): Promise<PurchaseSubDetailDTO[]> {
  return fetchAPI<PurchaseSubDetailDTO[]>(`/api/total/purch-subs?idPurchase=${idPurchase}`)
}

export async function createPurchaseSub(input: CreatePurchaseSubInput): Promise<PurchaseSubDetailDTO> {
  return fetchAPI<PurchaseSubDetailDTO>('/api/total/purch-subs', { method: 'POST', body: JSON.stringify(input) })
}

export async function updatePurchaseSub(id: number, input: UpdatePurchaseSubInput): Promise<PurchaseSubDetailDTO> {
  return fetchAPI<PurchaseSubDetailDTO>(`/api/total/purch-subs/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}

export async function deletePurchaseSub(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/purch-subs/${id}`, { method: 'DELETE' })
}

// ── Purchase Expenses API ──────

export async function getPurchaseExpenses(idPurchase: number): Promise<PurchaseExpenseDTO[]> {
  return fetchAPI<PurchaseExpenseDTO[]>(`/api/total/purch-expenses?idPurchase=${idPurchase}`)
}

export async function createPurchaseExpense(input: CreatePurchaseExpenseInput): Promise<PurchaseExpenseDTO> {
  return fetchAPI<PurchaseExpenseDTO>('/api/total/purch-expenses', { method: 'POST', body: JSON.stringify(input) })
}

export async function updatePurchaseExpense(id: number, input: UpdatePurchaseExpenseInput): Promise<PurchaseExpenseDTO> {
  return fetchAPI<PurchaseExpenseDTO>(`/api/total/purch-expenses/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}

export async function deletePurchaseExpense(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/purch-expenses/${id}`, { method: 'DELETE' })
}

// ── Purchase Payments API ──────

export async function getPurchasePayments(idPurchase: number): Promise<PurchasePaymentDTO[]> {
  return fetchAPI<PurchasePaymentDTO[]>(`/api/total/purch-payments?idPurchase=${idPurchase}`)
}

export async function createPurchasePayment(input: CreatePurchasePaymentInput): Promise<PurchasePaymentDTO> {
  return fetchAPI<PurchasePaymentDTO>('/api/total/purch-payments', { method: 'POST', body: JSON.stringify(input) })
}

export async function updatePurchasePayment(id: number, input: UpdatePurchasePaymentInput): Promise<PurchasePaymentDTO> {
  return fetchAPI<PurchasePaymentDTO>(`/api/total/purch-payments/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}

export async function deletePurchasePayment(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/purch-payments/${id}`, { method: 'DELETE' })
}

// ── Purchase Cash API ──────

export async function getPurchaseCash(idPurchase: number): Promise<PurchaseCashDTO[]> {
  return fetchAPI<PurchaseCashDTO[]>(`/api/total/purch-cash?idPurchase=${idPurchase}`)
}

export async function createPurchaseCash(input: CreatePurchaseCashInput): Promise<PurchaseCashDTO> {
  return fetchAPI<PurchaseCashDTO>('/api/total/purch-cash', { method: 'POST', body: JSON.stringify(input) })
}

export async function updatePurchaseCash(id: number, input: UpdatePurchaseCashInput): Promise<PurchaseCashDTO> {
  return fetchAPI<PurchaseCashDTO>(`/api/total/purch-cash/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}

export async function deletePurchaseCash(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/purch-cash/${id}`, { method: 'DELETE' })
}

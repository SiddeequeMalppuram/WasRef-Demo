//#region apps/web/src/features/Total/TotalDayDetail/TotalPurchBulk/TotalPurchBulk.api.ts
/**
 * Bulk purchase-specific API client.
 * Covers detail, subs, payments, and cash.
 */
//#endregion

import { fetchAPI } from '@/core/lib/Aib.api'

import type {
  PurchaseBulkDetailDTO,
  UpdatePurchaseBulkInput,
  PurchaseBulkSubDetailDTO,
  CreatePurchaseBulkSubInput,
  UpdatePurchaseBulkSubInput,
  PurchaseBulkPaymentDTO,
  CreatePurchaseBulkPaymentInput,
  UpdatePurchaseBulkPaymentInput,
  PurchaseBulkCashDTO,
  CreatePurchaseBulkCashInput,
  UpdatePurchaseBulkCashInput,
} from './TotalPurchBulk.types'

// ── Bulk Purchase Detail ──────

export async function getPurchaseBulkDetail(idPurchase: number): Promise<PurchaseBulkDetailDTO> {
  return fetchAPI<PurchaseBulkDetailDTO>(`/api/total/purch-bulk-detail?idPurchase=${idPurchase}`)
}

export async function updatePurchaseBulk(id: number, input: UpdatePurchaseBulkInput): Promise<PurchaseBulkDetailDTO> {
  return fetchAPI<PurchaseBulkDetailDTO>(`/api/total/purch-bulk/${id}`, { method: 'PUT', body: JSON.stringify(input) })
}

// ── Bulk Purchase Sub-Items ──────

export async function getPurchaseBulkSubs(idPurchase: number): Promise<PurchaseBulkSubDetailDTO[]> {
  return fetchAPI<PurchaseBulkSubDetailDTO[]>(`/api/total/purch-bulk-subs?idPurchase=${idPurchase}`)
}

export async function createPurchaseBulkSub(input: CreatePurchaseBulkSubInput): Promise<PurchaseBulkSubDetailDTO> {
  return fetchAPI<PurchaseBulkSubDetailDTO>('/api/total/purch-bulk-subs', { method: 'POST', body: JSON.stringify(input) })
}

export async function updatePurchaseBulkSub(id: number, input: UpdatePurchaseBulkSubInput): Promise<PurchaseBulkSubDetailDTO> {
  return fetchAPI<PurchaseBulkSubDetailDTO>(`/api/total/purch-bulk-subs/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}

export async function deletePurchaseBulkSub(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/purch-bulk-subs/${id}`, { method: 'DELETE' })
}

// ── Bulk Purchase Payments ──────

export async function getPurchaseBulkPayments(idPurchase: number): Promise<PurchaseBulkPaymentDTO[]> {
  return fetchAPI<PurchaseBulkPaymentDTO[]>(`/api/total/purch-bulk-payments?idPurchase=${idPurchase}`)
}

export async function createPurchaseBulkPayment(input: CreatePurchaseBulkPaymentInput): Promise<PurchaseBulkPaymentDTO> {
  return fetchAPI<PurchaseBulkPaymentDTO>('/api/total/purch-bulk-payments', { method: 'POST', body: JSON.stringify(input) })
}

export async function updatePurchaseBulkPayment(id: number, input: UpdatePurchaseBulkPaymentInput): Promise<PurchaseBulkPaymentDTO> {
  return fetchAPI<PurchaseBulkPaymentDTO>(`/api/total/purch-bulk-payments/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}

export async function deletePurchaseBulkPayment(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/purch-bulk-payments/${id}`, { method: 'DELETE' })
}

// ── Bulk Purchase Cash ──────

export async function getPurchaseBulkCash(idPurchase: number): Promise<PurchaseBulkCashDTO[]> {
  return fetchAPI<PurchaseBulkCashDTO[]>(`/api/total/purch-bulk-cash?idPurchase=${idPurchase}`)
}

export async function createPurchaseBulkCash(input: CreatePurchaseBulkCashInput): Promise<PurchaseBulkCashDTO> {
  return fetchAPI<PurchaseBulkCashDTO>('/api/total/purch-bulk-cash', { method: 'POST', body: JSON.stringify(input) })
}

export async function updatePurchaseBulkCash(id: number, input: UpdatePurchaseBulkCashInput): Promise<PurchaseBulkCashDTO> {
  return fetchAPI<PurchaseBulkCashDTO>(`/api/total/purch-bulk-cash/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}

export async function deletePurchaseBulkCash(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/purch-bulk-cash/${id}`, { method: 'DELETE' })
}

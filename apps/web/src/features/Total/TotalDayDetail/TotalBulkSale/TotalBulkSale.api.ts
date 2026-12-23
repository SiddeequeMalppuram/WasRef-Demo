//#region apps/web/src/features/Total/TotalDayDetail/TotalBulkSale/TotalBulkSale.api.ts
/**
 * Bulk sale-specific API client.
 * Covers bulk detail, bulk sub-items, bulk products, and bulk payments.
 */
//#endregion

import { fetchAPI } from '@/core/lib/Aib.api'

import type {
  BulkDetailDTO,
  UpdateBulkInput,
  BulkSaleSubDetailDTO,
  CreateBulkSaleSubInput,
  UpdateBulkSaleSubInput,
  BulkSaleProductDetailDTO,
  CreateBulkSaleProductInput,
  UpdateBulkSaleProductInput,
  BulkPaymentDTO,
  CreateBulkPaymentInput,
  UpdateBulkPaymentInput,
} from './TotalBulkSale.types'

// ── Bulk Detail API ──────

export async function getBulkDetail(idBulk: number): Promise<BulkDetailDTO> {
  return fetchAPI<BulkDetailDTO>(`/api/total/bulk-detail?idBulk=${idBulk}`)
}

export async function updateBulk(idBulk: number, input: UpdateBulkInput): Promise<BulkDetailDTO> {
  return fetchAPI<BulkDetailDTO>(`/api/total/bulk/${idBulk}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  })
}

// ── Bulk Sale Sub API ──────

export async function getBulkSaleSubs(idBulk: number): Promise<BulkSaleSubDetailDTO[]> {
  return fetchAPI<BulkSaleSubDetailDTO[]>(`/api/total/bulk-subs?idBulk=${idBulk}`)
}

export async function createBulkSaleSub(input: CreateBulkSaleSubInput): Promise<BulkSaleSubDetailDTO> {
  return fetchAPI<BulkSaleSubDetailDTO>('/api/total/bulk-subs', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateBulkSaleSub(idBulkSub: number, input: UpdateBulkSaleSubInput): Promise<BulkSaleSubDetailDTO> {
  return fetchAPI<BulkSaleSubDetailDTO>(`/api/total/bulk-subs/${idBulkSub}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export async function deleteBulkSaleSub(idBulkSub: number): Promise<void> {
  return fetchAPI<void>(`/api/total/bulk-subs/${idBulkSub}`, { method: 'DELETE' })
}

// ── Bulk Sale Product API ──────

export async function getBulkSaleProducts(idBulk: number): Promise<BulkSaleProductDetailDTO[]> {
  return fetchAPI<BulkSaleProductDetailDTO[]>(`/api/total/bulk-products?idBulk=${idBulk}`)
}

export async function createBulkSaleProduct(input: CreateBulkSaleProductInput): Promise<BulkSaleProductDetailDTO> {
  return fetchAPI<BulkSaleProductDetailDTO>('/api/total/bulk-products', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateBulkSaleProduct(id: number, input: UpdateBulkSaleProductInput): Promise<BulkSaleProductDetailDTO> {
  return fetchAPI<BulkSaleProductDetailDTO>(`/api/total/bulk-products/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export async function deleteBulkSaleProduct(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/bulk-products/${id}`, { method: 'DELETE' })
}

// ── Bulk Payment API ──────

export async function getBulkPayments(idBulk: number): Promise<BulkPaymentDTO[]> {
  return fetchAPI<BulkPaymentDTO[]>(`/api/total/bulk-payments?idBulk=${idBulk}`)
}

export async function createBulkPayment(input: CreateBulkPaymentInput): Promise<BulkPaymentDTO> {
  return fetchAPI<BulkPaymentDTO>('/api/total/bulk-payments', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateBulkPayment(id: number, input: UpdateBulkPaymentInput): Promise<BulkPaymentDTO> {
  return fetchAPI<BulkPaymentDTO>(`/api/total/bulk-payments/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export async function deleteBulkPayment(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/bulk-payments/${id}`, { method: 'DELETE' })
}

// ── Bulk Lookup API ──────

export async function getBulkCategories(): Promise<{ idCategory: number; category: string }[]> {
  return fetchAPI<{ idCategory: number; category: string }[]>('/api/total/bulk-categories')
}

export async function getBulkDescriptions(): Promise<{ idDescription: number; description: string }[]> {
  return fetchAPI<{ idDescription: number; description: string }[]>('/api/total/bulk-descriptions')
}

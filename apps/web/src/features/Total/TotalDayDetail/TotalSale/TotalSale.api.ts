//#region apps/web/src/features/Total/TotalDayDetail/TotalSale/TotalSale.api.ts
/**
 * Sale-specific API client extracted from Total.api.ts.
 * Covers sales/bulk day detail, sale detail, sub-items, and payments.
 */
//#endregion

import { fetchAPI } from '@/core/lib/Aib.api'

import type {
  SalesDetailDTO,
  BulkDetailDTO,
  SaleDetailDTO,
  UpdateSaleInput,
  SaleSubDetailDTO,
  CreateSaleSubInput,
  UpdateSaleSubInput,
  SalePaymentDTO,
  CreateSalePaymentInput,
  UpdateSalePaymentInput,
} from './TotalSale.types'

// ── Domain Day Detail API ──────

export async function getSalesDayDetail(idDate: number): Promise<SalesDetailDTO> {
  return fetchAPI<SalesDetailDTO>(`/api/total/sales/day?idDate=${idDate}`)
}

export async function getBulkDayDetail(idDate: number): Promise<BulkDetailDTO> {
  return fetchAPI<BulkDetailDTO>(`/api/total/bulk/day?idDate=${idDate}`)
}

// ── Sale Detail API ──────

export async function getSaleDetail(idSale: number): Promise<SaleDetailDTO> {
  return fetchAPI<SaleDetailDTO>(`/api/total/sale-detail?idSale=${idSale}`)
}

export async function updateSale(idSale: number, input: UpdateSaleInput): Promise<SaleDetailDTO> {
  return fetchAPI<SaleDetailDTO>(`/api/total/sale/${idSale}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  })
}

// ── Sale Sub API ──────

export async function getSaleSubs(idSale: number): Promise<SaleSubDetailDTO[]> {
  return fetchAPI<SaleSubDetailDTO[]>(`/api/total/sale-subs?idSale=${idSale}`)
}

export async function createSaleSub(input: CreateSaleSubInput): Promise<SaleSubDetailDTO> {
  return fetchAPI<SaleSubDetailDTO>('/api/total/sale-subs', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateSaleSub(idSaleSub: number, input: UpdateSaleSubInput): Promise<SaleSubDetailDTO> {
  return fetchAPI<SaleSubDetailDTO>(`/api/total/sale-subs/${idSaleSub}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export async function deleteSaleSub(idSaleSub: number): Promise<void> {
  return fetchAPI<void>(`/api/total/sale-subs/${idSaleSub}`, { method: 'DELETE' })
}

// ── Sale Payment API ──────

export async function getSalePayments(idSale: number): Promise<SalePaymentDTO[]> {
  return fetchAPI<SalePaymentDTO[]>(`/api/total/sale-payments?idSale=${idSale}`)
}

export async function createSalePayment(input: CreateSalePaymentInput): Promise<SalePaymentDTO> {
  return fetchAPI<SalePaymentDTO>('/api/total/sale-payments', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateSalePayment(id: number, input: UpdateSalePaymentInput): Promise<SalePaymentDTO> {
  return fetchAPI<SalePaymentDTO>(`/api/total/sale-payments/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export async function deleteSalePayment(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/sale-payments/${id}`, { method: 'DELETE' })
}

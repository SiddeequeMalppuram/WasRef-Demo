//#region apps/web/src/features/Total/TotalDayDetail/TotalBulkProd/TotalBulkProd.api.ts
/**
 * Bulk product (openstock/correction) API client.
 * Covers detail, subs, and cash for both openstock and correction.
 */
//#endregion

import { fetchAPI } from '@/core/lib/Aib.api'

import type {
  BulkProdsDetailDTO,
  BulkProdOpenStockDetailDTO,
  UpdateBulkProdOpenStockInput,
  BulkProdOpenStockSubDTO,
  CreateBulkProdOpenStockSubInput,
  UpdateBulkProdOpenStockSubInput,
  BulkProdOpenStockCashDTO,
  CreateBulkProdOpenStockCashInput,
  UpdateBulkProdOpenStockCashInput,
  BulkProdCorrectionDetailDTO,
  UpdateBulkProdCorrectionInput,
  BulkProdCorrectionSubDTO,
  CreateBulkProdCorrectionSubInput,
  UpdateBulkProdCorrectionSubInput,
  BulkProdCorrectionCashDTO,
  CreateBulkProdCorrectionCashInput,
  UpdateBulkProdCorrectionCashInput,
} from './TotalBulkProd.types'

// -- BulkProd Day Detail ------

export async function getBulkProdsDayDetail(idDate: number): Promise<BulkProdsDetailDTO> {
  return fetchAPI<BulkProdsDetailDTO>(`/api/total/bulk-prod/day?idDate=${idDate}`)
}

// -- OpenStock Detail ------

export async function getBulkProdOpenStockDetail(idOpenStock: number): Promise<BulkProdOpenStockDetailDTO> {
  return fetchAPI<BulkProdOpenStockDetailDTO>(`/api/total/bulk-prod-openstock-detail?idOpenStock=${idOpenStock}`)
}

export async function updateBulkProdOpenStock(id: number, input: UpdateBulkProdOpenStockInput): Promise<BulkProdOpenStockDetailDTO> {
  return fetchAPI<BulkProdOpenStockDetailDTO>(`/api/total/bulk-prod-openstock/${id}`, { method: 'PUT', body: JSON.stringify(input) })
}

// -- OpenStock Sub-Items ------

export async function getBulkProdOpenStockSubs(idOpenStock: number): Promise<BulkProdOpenStockSubDTO[]> {
  return fetchAPI<BulkProdOpenStockSubDTO[]>(`/api/total/bulk-prod-openstock-subs?idOpenStock=${idOpenStock}`)
}

export async function createBulkProdOpenStockSub(input: CreateBulkProdOpenStockSubInput): Promise<BulkProdOpenStockSubDTO> {
  return fetchAPI<BulkProdOpenStockSubDTO>('/api/total/bulk-prod-openstock-subs', { method: 'POST', body: JSON.stringify(input) })
}

export async function updateBulkProdOpenStockSub(id: number, input: UpdateBulkProdOpenStockSubInput): Promise<BulkProdOpenStockSubDTO> {
  return fetchAPI<BulkProdOpenStockSubDTO>(`/api/total/bulk-prod-openstock-subs/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}

export async function deleteBulkProdOpenStockSub(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/bulk-prod-openstock-subs/${id}`, { method: 'DELETE' })
}

// -- OpenStock Cash ------

export async function getBulkProdOpenStockCash(idOpenStock: number): Promise<BulkProdOpenStockCashDTO[]> {
  return fetchAPI<BulkProdOpenStockCashDTO[]>(`/api/total/bulk-prod-openstock-cash?idOpenStock=${idOpenStock}`)
}

export async function createBulkProdOpenStockCash(input: CreateBulkProdOpenStockCashInput): Promise<BulkProdOpenStockCashDTO> {
  return fetchAPI<BulkProdOpenStockCashDTO>('/api/total/bulk-prod-openstock-cash', { method: 'POST', body: JSON.stringify(input) })
}

export async function updateBulkProdOpenStockCash(id: number, input: UpdateBulkProdOpenStockCashInput): Promise<BulkProdOpenStockCashDTO> {
  return fetchAPI<BulkProdOpenStockCashDTO>(`/api/total/bulk-prod-openstock-cash/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}

export async function deleteBulkProdOpenStockCash(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/bulk-prod-openstock-cash/${id}`, { method: 'DELETE' })
}

// -- Correction Detail ------

export async function getBulkProdCorrectionDetail(idCorrection: number): Promise<BulkProdCorrectionDetailDTO> {
  return fetchAPI<BulkProdCorrectionDetailDTO>(`/api/total/bulk-prod-correction-detail?idCorrection=${idCorrection}`)
}

export async function updateBulkProdCorrection(id: number, input: UpdateBulkProdCorrectionInput): Promise<BulkProdCorrectionDetailDTO> {
  return fetchAPI<BulkProdCorrectionDetailDTO>(`/api/total/bulk-prod-correction/${id}`, { method: 'PUT', body: JSON.stringify(input) })
}

// -- Correction Sub-Items ------

export async function getBulkProdCorrectionSubs(idCorrection: number): Promise<BulkProdCorrectionSubDTO[]> {
  return fetchAPI<BulkProdCorrectionSubDTO[]>(`/api/total/bulk-prod-correction-subs?idCorrection=${idCorrection}`)
}

export async function createBulkProdCorrectionSub(input: CreateBulkProdCorrectionSubInput): Promise<BulkProdCorrectionSubDTO> {
  return fetchAPI<BulkProdCorrectionSubDTO>('/api/total/bulk-prod-correction-subs', { method: 'POST', body: JSON.stringify(input) })
}

export async function updateBulkProdCorrectionSub(id: number, input: UpdateBulkProdCorrectionSubInput): Promise<BulkProdCorrectionSubDTO> {
  return fetchAPI<BulkProdCorrectionSubDTO>(`/api/total/bulk-prod-correction-subs/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}

export async function deleteBulkProdCorrectionSub(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/bulk-prod-correction-subs/${id}`, { method: 'DELETE' })
}

// -- Correction Cash ------

export async function getBulkProdCorrectionCash(idCorrection: number): Promise<BulkProdCorrectionCashDTO[]> {
  return fetchAPI<BulkProdCorrectionCashDTO[]>(`/api/total/bulk-prod-correction-cash?idCorrection=${idCorrection}`)
}

export async function createBulkProdCorrectionCash(input: CreateBulkProdCorrectionCashInput): Promise<BulkProdCorrectionCashDTO> {
  return fetchAPI<BulkProdCorrectionCashDTO>('/api/total/bulk-prod-correction-cash', { method: 'POST', body: JSON.stringify(input) })
}

export async function updateBulkProdCorrectionCash(id: number, input: UpdateBulkProdCorrectionCashInput): Promise<BulkProdCorrectionCashDTO> {
  return fetchAPI<BulkProdCorrectionCashDTO>(`/api/total/bulk-prod-correction-cash/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}

export async function deleteBulkProdCorrectionCash(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/bulk-prod-correction-cash/${id}`, { method: 'DELETE' })
}

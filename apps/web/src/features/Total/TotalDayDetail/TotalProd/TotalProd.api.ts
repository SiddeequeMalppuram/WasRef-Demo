//#region apps/web/src/features/Total/TotalDayDetail/TotalProd/TotalProd.api.ts
/**
 * Product-specific API client.
 * Covers unified day-detail + 3 sub-domain CRUD sets (OpenStock, Damage, Correction).
 */
//#endregion

import { fetchAPI } from '@/core/lib/Aib.api'

import type {
  ProdsDetailDTO,
  ProdOpenStockDetailDTO, UpdateProdOpenStockInput,
  ProdOpenStockSubDTO, CreateProdOpenStockSubInput, UpdateProdOpenStockSubInput,
  ProdOpenStockCashDTO, CreateProdOpenStockCashInput, UpdateProdOpenStockCashInput,
  ProdDamageDetailDTO, UpdateProdDamageInput,
  ProdDamageSubDTO, CreateProdDamageSubInput, UpdateProdDamageSubInput,
  ProdDamageCashDTO, CreateProdDamageCashInput, UpdateProdDamageCashInput,
  ProdCorrectionDetailDTO, UpdateProdCorrectionInput,
  ProdCorrectionSubDTO, CreateProdCorrectionSubInput, UpdateProdCorrectionSubInput,
  ProdCorrectionCashDTO, CreateProdCorrectionCashInput, UpdateProdCorrectionCashInput,
} from './TotalProd.types'

// ── Unified Day-Detail ──────

export async function getProdsDayDetail(idDate: number): Promise<ProdsDetailDTO> {
  return fetchAPI<ProdsDetailDTO>(`/api/total/prod/day?idDate=${idDate}`)
}

// ── Prod_OpenStock API ──────

export async function getProdOpenStockDetail(idOpenStock: number): Promise<ProdOpenStockDetailDTO> {
  return fetchAPI<ProdOpenStockDetailDTO>(`/api/total/prod-openstock-detail?idOpenStock=${idOpenStock}`)
}
export async function updateProdOpenStock(id: number, input: UpdateProdOpenStockInput): Promise<ProdOpenStockDetailDTO> {
  return fetchAPI<ProdOpenStockDetailDTO>(`/api/total/prod-openstock/${id}`, { method: 'PUT', body: JSON.stringify(input) })
}
export async function getProdOpenStockSubs(idOpenStock: number): Promise<ProdOpenStockSubDTO[]> {
  return fetchAPI<ProdOpenStockSubDTO[]>(`/api/total/prod-openstock-subs?idOpenStock=${idOpenStock}`)
}
export async function createProdOpenStockSub(input: CreateProdOpenStockSubInput): Promise<ProdOpenStockSubDTO> {
  return fetchAPI<ProdOpenStockSubDTO>('/api/total/prod-openstock-subs', { method: 'POST', body: JSON.stringify(input) })
}
export async function updateProdOpenStockSub(id: number, input: UpdateProdOpenStockSubInput): Promise<ProdOpenStockSubDTO> {
  return fetchAPI<ProdOpenStockSubDTO>(`/api/total/prod-openstock-subs/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteProdOpenStockSub(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/prod-openstock-subs/${id}`, { method: 'DELETE' })
}
export async function getProdOpenStockCash(idOpenStock: number): Promise<ProdOpenStockCashDTO[]> {
  return fetchAPI<ProdOpenStockCashDTO[]>(`/api/total/prod-openstock-cash?idOpenStock=${idOpenStock}`)
}
export async function createProdOpenStockCash(input: CreateProdOpenStockCashInput): Promise<ProdOpenStockCashDTO> {
  return fetchAPI<ProdOpenStockCashDTO>('/api/total/prod-openstock-cash', { method: 'POST', body: JSON.stringify(input) })
}
export async function updateProdOpenStockCash(id: number, input: UpdateProdOpenStockCashInput): Promise<ProdOpenStockCashDTO> {
  return fetchAPI<ProdOpenStockCashDTO>(`/api/total/prod-openstock-cash/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteProdOpenStockCash(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/prod-openstock-cash/${id}`, { method: 'DELETE' })
}

// ── Prod_Damage API ──────

export async function getProdDamageDetail(idDamage: number): Promise<ProdDamageDetailDTO> {
  return fetchAPI<ProdDamageDetailDTO>(`/api/total/prod-damage-detail?idDamage=${idDamage}`)
}
export async function updateProdDamage(id: number, input: UpdateProdDamageInput): Promise<ProdDamageDetailDTO> {
  return fetchAPI<ProdDamageDetailDTO>(`/api/total/prod-damage/${id}`, { method: 'PUT', body: JSON.stringify(input) })
}
export async function getProdDamageSubs(idDamage: number): Promise<ProdDamageSubDTO[]> {
  return fetchAPI<ProdDamageSubDTO[]>(`/api/total/prod-damage-subs?idDamage=${idDamage}`)
}
export async function createProdDamageSub(input: CreateProdDamageSubInput): Promise<ProdDamageSubDTO> {
  return fetchAPI<ProdDamageSubDTO>('/api/total/prod-damage-subs', { method: 'POST', body: JSON.stringify(input) })
}
export async function updateProdDamageSub(id: number, input: UpdateProdDamageSubInput): Promise<ProdDamageSubDTO> {
  return fetchAPI<ProdDamageSubDTO>(`/api/total/prod-damage-subs/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteProdDamageSub(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/prod-damage-subs/${id}`, { method: 'DELETE' })
}
export async function getProdDamageCash(idDamage: number): Promise<ProdDamageCashDTO[]> {
  return fetchAPI<ProdDamageCashDTO[]>(`/api/total/prod-damage-cash?idDamage=${idDamage}`)
}
export async function createProdDamageCash(input: CreateProdDamageCashInput): Promise<ProdDamageCashDTO> {
  return fetchAPI<ProdDamageCashDTO>('/api/total/prod-damage-cash', { method: 'POST', body: JSON.stringify(input) })
}
export async function updateProdDamageCash(id: number, input: UpdateProdDamageCashInput): Promise<ProdDamageCashDTO> {
  return fetchAPI<ProdDamageCashDTO>(`/api/total/prod-damage-cash/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteProdDamageCash(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/prod-damage-cash/${id}`, { method: 'DELETE' })
}

// ── Prod_Correction API ──────

export async function getProdCorrectionDetail(idCorrection: number): Promise<ProdCorrectionDetailDTO> {
  return fetchAPI<ProdCorrectionDetailDTO>(`/api/total/prod-correction-detail?idCorrection=${idCorrection}`)
}
export async function updateProdCorrection(id: number, input: UpdateProdCorrectionInput): Promise<ProdCorrectionDetailDTO> {
  return fetchAPI<ProdCorrectionDetailDTO>(`/api/total/prod-correction/${id}`, { method: 'PUT', body: JSON.stringify(input) })
}
export async function getProdCorrectionSubs(idCorrection: number): Promise<ProdCorrectionSubDTO[]> {
  return fetchAPI<ProdCorrectionSubDTO[]>(`/api/total/prod-correction-subs?idCorrection=${idCorrection}`)
}
export async function createProdCorrectionSub(input: CreateProdCorrectionSubInput): Promise<ProdCorrectionSubDTO> {
  return fetchAPI<ProdCorrectionSubDTO>('/api/total/prod-correction-subs', { method: 'POST', body: JSON.stringify(input) })
}
export async function updateProdCorrectionSub(id: number, input: UpdateProdCorrectionSubInput): Promise<ProdCorrectionSubDTO> {
  return fetchAPI<ProdCorrectionSubDTO>(`/api/total/prod-correction-subs/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteProdCorrectionSub(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/prod-correction-subs/${id}`, { method: 'DELETE' })
}
export async function getProdCorrectionCash(idCorrection: number): Promise<ProdCorrectionCashDTO[]> {
  return fetchAPI<ProdCorrectionCashDTO[]>(`/api/total/prod-correction-cash?idCorrection=${idCorrection}`)
}
export async function createProdCorrectionCash(input: CreateProdCorrectionCashInput): Promise<ProdCorrectionCashDTO> {
  return fetchAPI<ProdCorrectionCashDTO>('/api/total/prod-correction-cash', { method: 'POST', body: JSON.stringify(input) })
}
export async function updateProdCorrectionCash(id: number, input: UpdateProdCorrectionCashInput): Promise<ProdCorrectionCashDTO> {
  return fetchAPI<ProdCorrectionCashDTO>(`/api/total/prod-correction-cash/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}
export async function deleteProdCorrectionCash(id: number): Promise<void> {
  return fetchAPI<void>(`/api/total/prod-correction-cash/${id}`, { method: 'DELETE' })
}

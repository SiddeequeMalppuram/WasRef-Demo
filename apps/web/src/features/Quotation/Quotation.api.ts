//#region apps/web/src/features/Quotation/Quotation.api.ts
/**
 * API client for the Quotation feature.
 * All endpoints live under /api/quotation.
 */
//#endregion

import { fetchAPI } from '@/core/lib/Aib.api'
import type {
  QuotationSettingsDTO,
  UpdateQuotationSettingsInput,
  QuotationStatusDTO,
  CreateQuotationStatusInput,
  UpdateQuotationStatusInput,
  QuotationDTO,
  CreateQuotationInput,
  UpdateQuotationInput,
  QuotationQueryParams,
} from './Quotation.types'

export const API_BASE = '/api/quotation'

function toQuery(params: QuotationQueryParams): string {
  const search = new URLSearchParams()
  if (params.from) search.set('from', String(params.from))
  if (params.to) search.set('to', String(params.to))
  if (params.idCustomer) search.set('idCustomer', String(params.idCustomer))
  if (params.idStatus) search.set('idStatus', String(params.idStatus))
  if (params.search) search.set('search', params.search)
  if (params.includeDeleted) search.set('includeDeleted', '1')
  if (params.includeAllVersions) search.set('includeAllVersions', '1')
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

// -- Settings ------------------------------------------------------------------

export async function getQuotationSettings(): Promise<QuotationSettingsDTO> {
  return (await fetchAPI<QuotationSettingsDTO>('/quotation-settings', { base: API_BASE })) as QuotationSettingsDTO
}

export async function updateQuotationSettings(input: UpdateQuotationSettingsInput): Promise<QuotationSettingsDTO> {
  return (await fetchAPI<QuotationSettingsDTO>('/quotation-settings', {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })) as QuotationSettingsDTO
}

// -- Status lookup -------------------------------------------------------------

export async function getQuotationStatuses(): Promise<QuotationStatusDTO[]> {
  return (await fetchAPI<QuotationStatusDTO[]>('/quotation-statuses', { base: API_BASE })) || []
}

export async function createQuotationStatus(input: CreateQuotationStatusInput): Promise<QuotationStatusDTO> {
  return (await fetchAPI<QuotationStatusDTO>('/quotation-statuses', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })) as QuotationStatusDTO
}

export async function updateQuotationStatus(id: number, input: UpdateQuotationStatusInput): Promise<QuotationStatusDTO> {
  return (await fetchAPI<QuotationStatusDTO>(`/quotation-statuses/${id}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })) as QuotationStatusDTO
}

export async function deleteQuotationStatus(id: number): Promise<null> {
  return (await fetchAPI<null>(`/quotation-statuses/${id}`, { base: API_BASE, method: 'DELETE' })) as null
}

// -- Quotations ----------------------------------------------------------------

export async function getQuotations(params: QuotationQueryParams = {}): Promise<QuotationDTO[]> {
  return (await fetchAPI<QuotationDTO[]>(`/quotations${toQuery(params)}`, { base: API_BASE })) || []
}

export async function getQuotation(id: number): Promise<QuotationDTO | null> {
  return (await fetchAPI<QuotationDTO>(`/quotations/${id}`, { base: API_BASE })) || null
}

export async function getQuotationHistory(id: number): Promise<QuotationDTO[]> {
  return (await fetchAPI<QuotationDTO[]>(`/quotations/${id}/history`, { base: API_BASE })) || []
}

export async function getNextQuotationNumber(idd?: number): Promise<string> {
  const qs = idd ? `?idd=${idd}` : ''
  return (await fetchAPI<string>(`/quotations/next-number${qs}`, { base: API_BASE })) || ''
}

export async function createQuotation(input: CreateQuotationInput): Promise<QuotationDTO> {
  return (await fetchAPI<QuotationDTO>('/quotations', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })) as QuotationDTO
}

export async function updateQuotation(id: number, input: UpdateQuotationInput): Promise<QuotationDTO> {
  return (await fetchAPI<QuotationDTO>(`/quotations/${id}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })) as QuotationDTO
}

export async function setQuotationStatus(id: number, idStatus: number): Promise<QuotationDTO> {
  return (await fetchAPI<QuotationDTO>(`/quotations/${id}/status`, {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify({ idStatus }),
  })) as QuotationDTO
}

export async function deleteQuotation(id: number): Promise<null> {
  return (await fetchAPI<null>(`/quotations/${id}`, { base: API_BASE, method: 'DELETE' })) as null
}

export async function restoreQuotation(id: number): Promise<QuotationDTO> {
  return (await fetchAPI<QuotationDTO>(`/quotations/${id}/restore`, { base: API_BASE, method: 'POST' })) as QuotationDTO
}

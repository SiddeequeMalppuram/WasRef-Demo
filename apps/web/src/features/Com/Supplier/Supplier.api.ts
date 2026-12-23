//#region web/src/features/Com/Supplier/Supplier.api.ts
/**
 * This file provides the API client for ComSupplier component operations, including:
 * - getComSuppliers: Get all suppliers with optional filtering, sorting, and pagination
 * - getComSupplier: Get a single supplier by ID
 * - createComSupplier: Create a new supplier
 * - updateComSupplier: Update an existing supplier
 * - deleteComSupplier: Delete a supplier by ID
 *
 * Supplier Contact Persons API:
 * - getSupplierContacts: Get all contacts for a supplier
 * - getSupplierContact: Get a single contact by ID
 * - createSupplierContact: Create a new contact for a supplier
 * - updateSupplierContact: Update an existing contact for a supplier
 * - deleteSupplierContact: Delete a contact for a supplier
 * - Helper function for API calls with error handling and auth header
 */
//#endregion

const API_BASE = '/api/com-suppliers'

import { fetchAPI } from '@/core/lib/Aib.api'

import type {
  ComSupplierDTO,
  CreateComSupplierInput,
  UpdateComSupplierInput,
  ComSupplierQueryParams,
  ComSupplierContactDTO,
  CreateComSupplierContactInput,
  UpdateComSupplierContactInput,
  CityDTO,
} from './Supplier.types'

// GET Requests

/**
 * Get all ComSuppliers with optional filtering and sorting.
 */
export async function getComSuppliers(params?: ComSupplierQueryParams): Promise<ComSupplierDTO[]> {
  const queryParams = new URLSearchParams()
  if (params?.search) queryParams.append('search', params.search)
  if (params?.sort) queryParams.append('sort', params.sort)
  if (params?.order) queryParams.append('order', params.order)

  const queryString = queryParams.toString()
  return fetchAPI<ComSupplierDTO[]>(queryString ? `?${queryString}` : '', { base: API_BASE })
}

/**
 * Get a single ComSupplier by ID.
 */
export async function getComSupplier(id: number): Promise<ComSupplierDTO> {
  return fetchAPI<ComSupplierDTO>(`/${id}`, { base: API_BASE })
}

// POST Requests

/**
 * Create a new ComSupplier.
 */
export async function createComSupplier(input: CreateComSupplierInput): Promise<ComSupplierDTO> {
  return fetchAPI<ComSupplierDTO>('', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })
}

// PATCH Requests

/**
 * Update an existing ComSupplier.
 */
export async function updateComSupplier(id: number, input: UpdateComSupplierInput): Promise<ComSupplierDTO> {
  return fetchAPI<ComSupplierDTO>(`/${id}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

// DELETE Requests

/**
 * Delete a ComSupplier by ID.
 */
export async function deleteComSupplier(id: number): Promise<{ id: number }> {
  return fetchAPI<{ id: number }>(`/${id}`, {
    base: API_BASE,
    method: 'DELETE',
  })
}

// ── City Lookup API ───────────────────────────────────────────────────────────────

/**
 * Get distinct cities with optional search filtering.
 */
export async function getDistinctCities(search?: string): Promise<CityDTO[]> {
  const queryParams = new URLSearchParams()
  if (search) queryParams.append('search', search)

  const queryString = queryParams.toString()
  return fetchAPI<CityDTO[]>(`/cities${queryString ? `?${queryString}` : ''}`, { base: API_BASE })
}

/**
 * Get distinct addresses with optional search filtering.
 */
export async function getDistinctAddresses(search?: string): Promise<string[]> {
  const queryParams = new URLSearchParams()
  if (search) queryParams.append('search', search)

  const queryString = queryParams.toString()
  return fetchAPI<string[]>(`/addresses${queryString ? `?${queryString}` : ''}`, { base: API_BASE })
}

// ── Supplier Contact Persons API ────────────────────────────────────────────────

/**
 * Get all contacts for a supplier.
 */
export async function getSupplierContacts(idSupplier: number): Promise<ComSupplierContactDTO[]> {
  return fetchAPI<ComSupplierContactDTO[]>(`/${idSupplier}/contacts`, { base: API_BASE })
}

/**
 * Create a new contact for a supplier.
 */
export async function createSupplierContact(idSupplier: number, input: CreateComSupplierContactInput): Promise<ComSupplierContactDTO> {
  return fetchAPI<ComSupplierContactDTO>(`/${idSupplier}/contacts`, {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })
}

/**
 * Update an existing contact.
 */
export async function updateSupplierContact(idSupplier: number, idContact: number, input: UpdateComSupplierContactInput): Promise<ComSupplierContactDTO> {
  return fetchAPI<ComSupplierContactDTO>(`/${idSupplier}/contacts/${idContact}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

/**
 * Delete a contact by ID.
 */
export async function deleteSupplierContact(idSupplier: number, idContact: number): Promise<{ id: number }> {
  return fetchAPI<{ id: number }>(`/${idSupplier}/contacts/${idContact}`, {
    base: API_BASE,
    method: 'DELETE',
  })
}

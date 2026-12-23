//#region web/src/features/Com/Resources/Resources.api.ts
/**
 * This file provides the API client for ComResources component operations, including:
 * - getComResources: Get all resources with optional filtering, sorting, and pagination
 * - getComResource: Get a single resource by ID
 * - createComResource: Create a new resource
 * - updateComResource: Update an existing resource
 * - deleteComResource: Delete a resource by ID
 * - Helper function for API calls with error handling and auth header
 */
//#endregion

const API_BASE = '/api/com-resources'

import { fetchAPI } from '@/core/lib/Aib.api'

import type {
  ComResourceDTO,
  CreateComResourceInput,
  UpdateComResourceInput,
  ComResourcesQueryParams,
} from './Resources.types'

// GET Requests

/**
 * Get all ComResources with optional filtering and sorting.
 */
export async function getComResources(params?: ComResourcesQueryParams): Promise<ComResourceDTO[]> {
  const queryParams = new URLSearchParams()
  if (params?.search) queryParams.append('search', params.search)
  if (params?.sort) queryParams.append('sort', params.sort)
  if (params?.order) queryParams.append('order', params.order)

  const queryString = queryParams.toString()
  return fetchAPI<ComResourceDTO[]>(queryString ? `?${queryString}` : '', { base: API_BASE })
}

/**
 * Get a single ComResource by ID.
 */
export async function getComResource(id: number): Promise<ComResourceDTO> {
  return fetchAPI<ComResourceDTO>(`/${id}`, { base: API_BASE })
}

// POST Requests

/**
 * Create a new ComResource.
 */
export async function createComResource(input: CreateComResourceInput): Promise<ComResourceDTO> {
  return fetchAPI<ComResourceDTO>('', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })
}

// PATCH Requests

/**
 * Update an existing ComResource.
 */
export async function updateComResource(id: number, input: UpdateComResourceInput): Promise<ComResourceDTO> {
  return fetchAPI<ComResourceDTO>(`/${id}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

// DELETE Requests

/**
 * Delete a ComResource by ID.
 */
export async function deleteComResource(id: number): Promise<{ id: number }> {
  return fetchAPI<{ id: number }>(`/${id}`, {
    base: API_BASE,
    method: 'DELETE',
  })
}

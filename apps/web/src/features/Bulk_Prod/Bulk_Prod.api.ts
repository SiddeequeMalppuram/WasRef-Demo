//#region web/src/features/Bulk_Prod/Bulk_Prod.api.ts
/**
 * This file provides the API client for Bulk Product component operations, including:
 * - getBulkProdProducts: Get all bulk products with optional filtering, sorting, and pagination
 * - getBulkProdProduct: Get a single bulk product by ID
 * - createBulkProdProduct: Create a new bulk product
 * - updateBulkProdProduct: Update an existing bulk product
 * - deleteBulkProdProduct: Delete a bulk product by ID
 * - Category, Item, and Image management (CRUD operations)
 * - Helper function for API calls with error handling and auth header
 */
//#endregion

const API_BASE = '/api/bulk-prod'

import { fetchAPI } from '@/core/lib/Aib.api'

import type {
  BulkProdProductDTO,
  CreateBulkProdProductInput,
  UpdateBulkProdProductInput,
  BulkProdProductQueryParams,
  BulkProdCategoryDTO,
  CreateBulkProdCategoryInput,
  UpdateBulkProdCategoryInput,
  BulkProdCategoryQueryParams,
  BulkProdItemDTO,
  CreateBulkProdItemInput,
  UpdateBulkProdItemInput,
  BulkProdItemQueryParams,
  BulkProdImageDTO,
  CreateBulkProdImageInput,
  UpdateBulkProdImageInput,
  BulkProdImageQueryParams,
} from './Bulk_Prod.types'

// -- Product GET Requests -------------------------------------------------------

/**
 * Get all BulkProdProducts with optional filtering and sorting.
 */
export async function getBulkProdProducts(params?: BulkProdProductQueryParams): Promise<BulkProdProductDTO[]> {
  const queryParams = new URLSearchParams()
  if (params?.search) queryParams.append('search', params.search)
  if (params?.sort) queryParams.append('sort', params.sort)
  if (params?.order) queryParams.append('order', params.order)

  const queryString = queryParams.toString()
  return fetchAPI<BulkProdProductDTO[]>(queryString ? `?${queryString}` : '', { base: API_BASE })
}

/**
 * Get a single BulkProdProduct by ID.
 */
export async function getBulkProdProduct(id: number): Promise<BulkProdProductDTO> {
  return fetchAPI<BulkProdProductDTO>(`/products/${id}`, { base: API_BASE })
}

// -- Product POST Requests -------------------------------------------------------

/**
 * Create a new BulkProdProduct.
 */
export async function createBulkProdProduct(input: CreateBulkProdProductInput): Promise<BulkProdProductDTO> {
  return fetchAPI<BulkProdProductDTO>('/products', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })
}

// -- Product PATCH Requests ------------------------------------------------------

/**
 * Update an existing BulkProdProduct.
 */
export async function updateBulkProdProduct(id: number, input: UpdateBulkProdProductInput): Promise<BulkProdProductDTO> {
  return fetchAPI<BulkProdProductDTO>(`/products/${id}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

// -- Product DELETE Requests -----------------------------------------------------

/**
 * Delete a BulkProdProduct by ID.
 */
export async function deleteBulkProdProduct(id: number): Promise<void> {
  return fetchAPI<void>(`/products/${id}`, {
    base: API_BASE,
    method: 'DELETE',
  })
}

// -- Category GET Requests -------------------------------------------------------

/**
 * Get all BulkProdCategories with optional filtering and sorting.
 */
export async function getBulkProdCategories(params?: BulkProdCategoryQueryParams): Promise<BulkProdCategoryDTO[]> {
  const queryParams = new URLSearchParams()
  if (params?.search) queryParams.append('search', params.search)
  if (params?.sort) queryParams.append('sort', params.sort)
  if (params?.order) queryParams.append('order', params.order)

  const queryString = queryParams.toString()
  return fetchAPI<BulkProdCategoryDTO[]>(`/categories${queryString ? `?${queryString}` : ''}`, { base: API_BASE })
}

/**
 * Get a single BulkProdCategory by ID.
 */
export async function getBulkProdCategory(id: number): Promise<BulkProdCategoryDTO> {
  return fetchAPI<BulkProdCategoryDTO>(`/categories/${id}`, { base: API_BASE })
}

// -- Category POST Requests -------------------------------------------------------

/**
 * Create a new BulkProdCategory.
 */
export async function createBulkProdCategory(input: CreateBulkProdCategoryInput): Promise<BulkProdCategoryDTO> {
  return fetchAPI<BulkProdCategoryDTO>('/categories', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })
}

// -- Category PATCH Requests ------------------------------------------------------

/**
 * Update an existing BulkProdCategory.
 */
export async function updateBulkProdCategory(id: number, input: UpdateBulkProdCategoryInput): Promise<BulkProdCategoryDTO> {
  return fetchAPI<BulkProdCategoryDTO>(`/categories/${id}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

// -- Category DELETE Requests -----------------------------------------------------

/**
 * Delete a BulkProdCategory by ID.
 */
export async function deleteBulkProdCategory(id: number): Promise<void> {
  return fetchAPI<void>(`/categories/${id}`, {
    base: API_BASE,
    method: 'DELETE',
  })
}

// -- Item GET Requests -----------------------------------------------------------

/**
 * Get all BulkProdItems with optional filtering and sorting.
 */
export async function getBulkProdItems(params?: BulkProdItemQueryParams): Promise<BulkProdItemDTO[]> {
  const queryParams = new URLSearchParams()
  if (params?.search) queryParams.append('search', params.search)
  if (params?.sort) queryParams.append('sort', params.sort)
  if (params?.order) queryParams.append('order', params.order)
  if (params?.idCategory) queryParams.append('idCategory', params.idCategory.toString())

  const queryString = queryParams.toString()
  return fetchAPI<BulkProdItemDTO[]>(`/items${queryString ? `?${queryString}` : ''}`, { base: API_BASE })
}

/**
 * Get a single BulkProdItem by ID.
 */
export async function getBulkProdItem(id: number): Promise<BulkProdItemDTO> {
  return fetchAPI<BulkProdItemDTO>(`/items/${id}`, { base: API_BASE })
}

// -- Item POST Requests -----------------------------------------------------------

/**
 * Create a new BulkProdItem.
 */
export async function createBulkProdItem(input: CreateBulkProdItemInput): Promise<BulkProdItemDTO> {
  return fetchAPI<BulkProdItemDTO>('/items', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })
}

// -- Item PATCH Requests ----------------------------------------------------------

/**
 * Update an existing BulkProdItem.
 */
export async function updateBulkProdItem(id: number, input: UpdateBulkProdItemInput): Promise<BulkProdItemDTO> {
  return fetchAPI<BulkProdItemDTO>(`/items/${id}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

// -- Item DELETE Requests --------------------------------------------------------

/**
 * Delete a BulkProdItem by ID.
 */
export async function deleteBulkProdItem(id: number): Promise<void> {
  return fetchAPI<void>(`/items/${id}`, {
    base: API_BASE,
    method: 'DELETE',
  })
}

// -- Image GET Requests -----------------------------------------------------------

/**
 * Get all BulkProdImages with optional filtering and sorting.
 */
export async function getBulkProdImages(params?: BulkProdImageQueryParams): Promise<BulkProdImageDTO[]> {
  const queryParams = new URLSearchParams()
  if (params?.search) queryParams.append('search', params.search)
  if (params?.sort) queryParams.append('sort', params.sort)
  if (params?.order) queryParams.append('order', params.order)
  if (params?.idProduct) queryParams.append('idProduct', params.idProduct.toString())

  const queryString = queryParams.toString()
  return fetchAPI<BulkProdImageDTO[]>(`/images${queryString ? `?${queryString}` : ''}`, { base: API_BASE })
}

/**
 * Get a single BulkProdImage by ID.
 */
export async function getBulkProdImage(id: number): Promise<BulkProdImageDTO> {
  return fetchAPI<BulkProdImageDTO>(`/images/${id}`, { base: API_BASE })
}

// -- Image POST Requests -----------------------------------------------------------

/**
 * Create a new BulkProdImage.
 */
export async function createBulkProdImage(input: CreateBulkProdImageInput): Promise<BulkProdImageDTO> {
  return fetchAPI<BulkProdImageDTO>('/images', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })
}

// -- Image PATCH Requests ----------------------------------------------------------

/**
 * Update an existing BulkProdImage.
 */
export async function updateBulkProdImage(id: number, input: UpdateBulkProdImageInput): Promise<BulkProdImageDTO> {
  return fetchAPI<BulkProdImageDTO>(`/images/${id}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

// -- Image DELETE Requests --------------------------------------------------------

/**
 * Delete a BulkProdImage by ID.
 */
export async function deleteBulkProdImage(id: number): Promise<void> {
  return fetchAPI<void>(`/images/${id}`, {
    base: API_BASE,
    method: 'DELETE',
  })
}

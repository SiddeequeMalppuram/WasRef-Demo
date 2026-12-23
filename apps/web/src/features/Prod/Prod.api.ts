//#region web/src/features/Prod/Prod.api.ts
/**
 * This file provides the API client for Product component operations, including:
 * - getProdProducts: Get all products with optional filtering, sorting, and pagination
 * - getProdProduct: Get a single product by ID
 * - createProdProduct: Create a new product
 * - updateProdProduct: Update an existing product
 * - deleteProdProduct: Delete a product by ID
 * - Category, Item, and Image management (CRUD operations)
 * - Helper function for API calls with error handling and auth header
 */
//#endregion

const API_BASE = '/api/prod-products'

import { fetchAPI } from '@/core/lib/Aib.api'

import type {
  ProdProductDTO,
  CreateProdProductInput,
  UpdateProdProductInput,
  ProdProductQueryParams,
  ProdCategoryDTO,
  CreateProdCategoryInput,
  UpdateProdCategoryInput,
  ProdCategoryQueryParams,
  ProdItemDTO,
  CreateProdItemInput,
  UpdateProdItemInput,
  ProdItemQueryParams,
  ProdImageDTO,
  CreateProdImageInput,
  UpdateProdImageInput,
  ProdMarginProductDTO,
} from './Prod.types'

// ── Product GET Requests ───────────────────────────────────────────────────────

/**
 * Get all ProdProducts with optional filtering and sorting.
 */
export async function getProdProducts(params?: ProdProductQueryParams): Promise<ProdProductDTO[]> {
  const queryParams = new URLSearchParams()
  if (params?.search) queryParams.append('search', params.search)
  if (params?.sort) queryParams.append('sort', params.sort)
  if (params?.order) queryParams.append('order', params.order)

  const queryString = queryParams.toString()
  return fetchAPI<ProdProductDTO[]>(queryString ? `?${queryString}` : '', { base: API_BASE })
}

/**
 * Get products from Prod_Margin view with search by IDP, Barcode, Description.
 * Used for work order product lookup combobox.
 */
export async function getProdMarginProducts(search?: string): Promise<ProdMarginProductDTO[]> {
  const queryParams = search ? `?search=${encodeURIComponent(search)}` : ''
  return fetchAPI<ProdMarginProductDTO[]>(`/margin${queryParams}`, { base: API_BASE })
}

/**
 * Get a single product from Prod_Margin view by IDP.
 */
export async function getProdMarginProduct(idP: number): Promise<ProdMarginProductDTO | null> {
  try {
    return await fetchAPI<ProdMarginProductDTO>(`/margin/${idP}`, { base: API_BASE })
  } catch {
    return null
  }
}

/**
 * Get a single product from Prod_Margin view by IDProduct (primary key).
 */
export async function getProdMarginProductByIdProduct(idProduct: number): Promise<ProdMarginProductDTO | null> {
  try {
    return await fetchAPI<ProdMarginProductDTO>(`/margin/by-id-product/${idProduct}`, { base: API_BASE })
  } catch {
    return null
  }
}

/**
 * Get a single ProdProduct by ID.
 */
export async function getProdProduct(id: number): Promise<ProdProductDTO> {
  return fetchAPI<ProdProductDTO>(`/${id}`, { base: API_BASE })
}

// ── Product POST Requests ───────────────────────────────────────────────────────

/**
 * Create a new ProdProduct.
 */
export async function createProdProduct(input: CreateProdProductInput): Promise<ProdProductDTO> {
  return fetchAPI<ProdProductDTO>('', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })
}

// ── Product PATCH Requests ──────────────────────────────────────────────────────

/**
 * Update an existing ProdProduct.
 */
export async function updateProdProduct(id: number, input: UpdateProdProductInput): Promise<ProdProductDTO> {
  return fetchAPI<ProdProductDTO>(`/${id}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

// ── Product DELETE Requests ─────────────────────────────────────────────────────

/**
 * Delete a ProdProduct by ID.
 */
export async function deleteProdProduct(id: number): Promise<void> {
  return fetchAPI<void>(`/${id}`, {
    base: API_BASE,
    method: 'DELETE',
  })
}

// ── Category GET Requests ───────────────────────────────────────────────────────

/**
 * Get all ProdCategories with optional filtering and sorting.
 */
export async function getProdCategories(params?: ProdCategoryQueryParams): Promise<ProdCategoryDTO[]> {
  const queryParams = new URLSearchParams()
  if (params?.search) queryParams.append('search', params.search)
  if (params?.sort) queryParams.append('sort', params.sort)
  if (params?.order) queryParams.append('order', params.order)

  const queryString = queryParams.toString()
  return fetchAPI<ProdCategoryDTO[]>(`/categories${queryString ? `?${queryString}` : ''}`, { base: API_BASE })
}

/**
 * Get a single ProdCategory by ID.
 */
export async function getProdCategory(id: number): Promise<ProdCategoryDTO> {
  return fetchAPI<ProdCategoryDTO>(`/categories/${id}`, { base: API_BASE })
}

// ── Category POST Requests ───────────────────────────────────────────────────────

/**
 * Create a new ProdCategory.
 */
export async function createProdCategory(input: CreateProdCategoryInput): Promise<ProdCategoryDTO> {
  return fetchAPI<ProdCategoryDTO>('/categories', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })
}

// ── Category PATCH Requests ──────────────────────────────────────────────────────

/**
 * Update an existing ProdCategory.
 */
export async function updateProdCategory(id: number, input: UpdateProdCategoryInput): Promise<ProdCategoryDTO> {
  return fetchAPI<ProdCategoryDTO>(`/categories/${id}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

// ── Category DELETE Requests ─────────────────────────────────────────────────────

/**
 * Delete a ProdCategory by ID.
 */
export async function deleteProdCategory(id: number): Promise<void> {
  return fetchAPI<void>(`/categories/${id}`, {
    base: API_BASE,
    method: 'DELETE',
  })
}

// ── Item GET Requests ───────────────────────────────────────────────────────────

/**
 * Get all ProdItems with optional filtering and sorting.
 */
export async function getProdItems(params?: ProdItemQueryParams): Promise<ProdItemDTO[]> {
  const queryParams = new URLSearchParams()
  if (params?.search) queryParams.append('search', params.search)
  if (params?.sort) queryParams.append('sort', params.sort)
  if (params?.order) queryParams.append('order', params.order)

  const queryString = queryParams.toString()
  return fetchAPI<ProdItemDTO[]>(`/items${queryString ? `?${queryString}` : ''}`, { base: API_BASE })
}

/**
 * Get a single ProdItem by ID.
 */
export async function getProdItem(id: number): Promise<ProdItemDTO> {
  return fetchAPI<ProdItemDTO>(`/items/${id}`, { base: API_BASE })
}

// ── Item POST Requests ───────────────────────────────────────────────────────────

/**
 * Create a new ProdItem.
 */
export async function createProdItem(input: CreateProdItemInput): Promise<ProdItemDTO> {
  return fetchAPI<ProdItemDTO>('/items', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })
}

// ── Item PATCH Requests ──────────────────────────────────────────────────────────

/**
 * Update an existing ProdItem.
 */
export async function updateProdItem(id: number, input: UpdateProdItemInput): Promise<ProdItemDTO> {
  return fetchAPI<ProdItemDTO>(`/items/${id}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

// ── Item DELETE Requests ─────────────────────────────────────────────────────────

/**
 * Delete a ProdItem by ID.
 */
export async function deleteProdItem(id: number): Promise<void> {
  return fetchAPI<void>(`/items/${id}`, {
    base: API_BASE,
    method: 'DELETE',
  })
}

// ── Image GET Requests ───────────────────────────────────────────────────────────

/**
 * Get all ProdImages for a product.
 */
export async function getProdImages(idProduct: number): Promise<ProdImageDTO[]> {
  return fetchAPI<ProdImageDTO[]>(`/images/${idProduct}`, { base: API_BASE })
}

/**
 * Get a single ProdImage by ID.
 */
export async function getProdImage(id: number): Promise<ProdImageDTO> {
  return fetchAPI<ProdImageDTO>(`/images/single/${id}`, { base: API_BASE })
}

// ── Image POST Requests ───────────────────────────────────────────────────────────

/**
 * Create a new ProdImage.
 */
export async function createProdImage(input: CreateProdImageInput): Promise<ProdImageDTO> {
  return fetchAPI<ProdImageDTO>('/images', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })
}

// ── Image PATCH Requests ──────────────────────────────────────────────────────────

/**
 * Update an existing ProdImage.
 */
export async function updateProdImage(id: number, input: UpdateProdImageInput): Promise<ProdImageDTO> {
  return fetchAPI<ProdImageDTO>(`/images/${id}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

// ── Image DELETE Requests ─────────────────────────────────────────────────────────

/**
 * Delete a ProdImage by ID.
 */
export async function deleteProdImage(id: number): Promise<void> {
  return fetchAPI<void>(`/images/${id}`, {
    base: API_BASE,
    method: 'DELETE',
  })
}

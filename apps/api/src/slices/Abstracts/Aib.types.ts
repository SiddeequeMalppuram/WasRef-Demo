/**
 * Shared API type definitions for all feature slices.
 * Mirrors apps/web/src/core/lib/Aib.types.ts on the frontend side.
 */

/**
 * Standard API response envelope.
 */
export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

/**
 * Response with pagination metadata.
 */
export interface PaginatedResponse<T> {
  data: T[]
  total: number
  limit: number
  offset: number
}

/**
 * A single work record that changed since a timestamp.
 */
export interface ChangedSinceItem {
  idWork: number
  updatedAt: number
}

/**
 * Changed-since polling response.
 */
export interface ChangedSinceResponse {
  changedIds: number[]
  since: number
  count: number
}

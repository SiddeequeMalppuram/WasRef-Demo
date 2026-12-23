/**
 * API Response - Standard API response wrapper.
 * Used across all feature API layers.
 */
export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

/**
 * Changed-since response for polling.
 */
export interface ChangedSinceResponse {
  changedIds: number[]
  since: number
  count: number
}

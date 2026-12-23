/**
 * Shared API fetch wrapper with JWT auth, error handling, and ApiResponse unwrap.
 * Replaces per-feature duplicated fetchAPI functions.
 */

import { useAuthStore } from '@/features/Auth'
import type { ApiResponse } from './Aib.types'
import { apiUrl } from './Aib.env'
import { SESSION_EXPIRED_MESSAGE } from './session'

export interface FetchAPIOptions extends RequestInit {
  /** Prefix for path (default ''). Use to set API_BASE per feature. */
  base?: string
  /** Include Authorization header (default true). Set false for public endpoints. */
  withAuth?: boolean
}

/**
 * Fetch wrapper that adds JWT auth, checks HTTP status, and unwraps ApiResponse<T>.
 * @param urlOrPath - Full URL (e.g. '/api/total/hierarchy') or path relative to `base`.
 * @param options   - Fetch options + optional `base` and `withAuth`.
 * @returns         The unwrapped `data` field from the ApiResponse envelope.
 */
export async function fetchAPI<T>(
  urlOrPath: string,
  options: FetchAPIOptions = {},
): Promise<T> {
  const { base = '', withAuth = true, ...rest } = options
  const { token } = useAuthStore.getState()

  const response = await fetch(apiUrl(`${base}${urlOrPath}`), {
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      ...(withAuth && token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...rest,
  })

  // HTTP-level error handling (matches Work's original response.ok check)
  if (!response.ok) {
    // 401 on an authenticated call means the stored token is no longer accepted
    // (expired, rotated JWT_SECRET, or minted against another environment).
    // Drop the session so the shell bounces to sign-in instead of leaving every
    // screen failing with the raw "Unauthorized" text.
    if (response.status === 401 && withAuth && token) {
      useAuthStore.getState().expireSession()
      throw new Error(SESSION_EXPIRED_MESSAGE)
    }

    let errorMessage = 'API request failed'
    const text = await response.text()
    try {
      const body = JSON.parse(text)
      errorMessage = body.error || errorMessage
    } catch {
      errorMessage = text || errorMessage
    }
    throw new Error(errorMessage)
  }

  // API-level unwrap
  const result: ApiResponse<T> = await response.json()
  if (!result.success) {
    throw new Error(result.error || 'API request failed')
  }
  return result.data as T
}

/**
 * JWT session helpers.
 *
 * The app persists the signed JWT (zustand `auth-storage`) and the API is the
 * only thing that can truly verify it, but the token is a plain JWT: its `exp`
 * claim is readable client-side. These helpers let the client drop a session
 * that is already dead (24 h expiry) instead of rendering a signed-in shell
 * whose every request fails with `Unauthorized: Invalid or expired token`.
 */

// -- Message ---------------------------------------------------------------------

/** Shown whenever the API rejects the stored token with a 401. */
export const SESSION_EXPIRED_MESSAGE = 'Your session has expired. Please sign in again.'

// -- Types -----------------------------------------------------------------------

export interface JwtPayloadLike {
  exp?: number
  [claim: string]: unknown
}

// -- Base64url -> bytes ----------------------------------------------------------

function base64UrlToBytes(value: string): Uint8Array | null {
  try {
    const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
    if (typeof atob !== 'function') return null
    const binary = atob(padded)
    const bytes = new Uint8Array(binary.length)
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index)
    }
    return bytes
  } catch {
    return null
  }
}

// -- Payload ---------------------------------------------------------------------

/**
 * Decode the payload of a JWT without verifying the signature.
 * Returns `null` for anything that is not a readable three-part token.
 */
export function decodeJwtPayload(token: string | null | undefined): JwtPayloadLike | null {
  if (!token) return null
  const segment = token.split('.')[1]
  if (!segment) return null

  const bytes = base64UrlToBytes(segment)
  if (!bytes || typeof TextDecoder !== 'function') return null

  try {
    const parsed = JSON.parse(new TextDecoder().decode(bytes))
    return parsed && typeof parsed === 'object' ? (parsed as JwtPayloadLike) : null
  } catch {
    return null
  }
}

// -- Expiry ----------------------------------------------------------------------

/** Token expiry in epoch milliseconds, or `null` when the payload has no `exp`. */
export function getTokenExpiryMs(token: string | null | undefined): number | null {
  const payload = decodeJwtPayload(token)
  return typeof payload?.exp === 'number' ? payload.exp * 1000 : null
}

/**
 * True when the token is missing/unreadable or its `exp` has already passed.
 * A readable token without an `exp` claim is treated as non-expiring: only the
 * API can reject it, and that path is handled by the 401 interceptor.
 */
export function isTokenExpired(token: string | null | undefined, now: number = Date.now()): boolean {
  if (!token) return true
  const payload = decodeJwtPayload(token)
  if (!payload) return true
  if (typeof payload.exp !== 'number') return false
  return payload.exp * 1000 <= now
}

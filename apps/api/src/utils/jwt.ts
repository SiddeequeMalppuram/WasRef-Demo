//#region src/utils/jwt.ts
/**
 * This file provides JWT token generation and validation utilities, including:
 * - generateToken: Creates a signed JWT token for a user
 * - verifyToken: Verifies and decodes a JWT token
 * - TokenPayload interface for token structure
 * - Configuration for JWT secret and expiration time
 */
//#endregion

import jwt from 'jsonwebtoken'

// Node development gets a process-local random key when no local secret is
// configured. Restarting the dev server logs its test users back out. Workers
// must receive JWT_SECRET as a Worker secret and never use this fallback.
let localNodeDevJwtSecret: string | undefined

function getLocalNodeDevJwtSecret(): string {
  localNodeDevJwtSecret ??= `${globalThis.crypto.randomUUID()}${globalThis.crypto.randomUUID()}`
  return localNodeDevJwtSecret
}

export type JwtRuntime = 'node' | 'worker'

export function resolveJwtSecret(runtime: JwtRuntime, workerSecret?: string): string {
  if (runtime === 'worker') {
    if (!workerSecret?.trim()) throw new Error('JWT_SECRET Worker secret is required')
    return workerSecret
  }

  const configured = process.env.JWT_SECRET?.trim()
  if (configured) return configured
  if (process.env.NODE_ENV === 'production') throw new Error('JWT_SECRET environment variable is required')
  return getLocalNodeDevJwtSecret()
}

/** Select the secret from the active Hono runtime; nodejs_compat process.env is not a Worker binding. */
export function resolveRequestJwtSecret(env: unknown): string {
  const bindings = env as { DB?: unknown; JWT_SECRET?: string } | undefined
  return bindings?.DB
    ? resolveJwtSecret('worker', bindings.JWT_SECRET)
    : resolveJwtSecret('node')
}

// Token expiration time (24 hours)
const JWT_EXPIRES_IN = '24h'

// Token payload interface
export interface TokenPayload {
  userId: number
  username: string
  role: string
}

/**
 * Generate a JWT token for the given user.
 * @param payload - User data to encode in token
 * @returns Signed JWT token string
 */
export function generateToken(payload: TokenPayload, secret: string): string {
  return jwt.sign(payload, secret, { expiresIn: JWT_EXPIRES_IN })
}

/**
 * Verify and decode a JWT token.
 * Returns the payload if valid, throws error if invalid.
 * @param token - JWT token to verify
 * @returns Decoded token payload
 * @throws Error if token is invalid or expired
 */
export function verifyToken(token: string, secret: string): TokenPayload {
  try {
    return jwt.verify(token, secret) as TokenPayload
  } catch (error) {
    throw new Error('Invalid or expired token')
  }
}

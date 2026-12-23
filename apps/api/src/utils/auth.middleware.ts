//#region src/utils/auth.middleware.ts
/**
 * This file provides authentication middleware for Hono routes, including:
 * - adminMiddleware: Verifies JWT token and checks admin role
 * - authMiddleware: Verifies JWT token for any authenticated user
 * - Returns appropriate error responses for unauthorized/forbidden access
 */
//#endregion

import { Context, Next } from 'hono'
import { resolveRequestJwtSecret, verifyToken, type TokenPayload } from './jwt.js'

/**
 * Middleware to verify JWT token and check admin role.
 * Returns 401 if no token or invalid token.
 * Returns 403 if token is valid but user is not admin.
 */
export async function adminMiddleware(c: Context, next: Next) {
  const authHeader = c.req.header('Authorization')

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ success: false, error: 'Unauthorized: Token required' }, 401)
  }

  const token = authHeader.substring(7) // Remove 'Bearer ' prefix

  try {
    const payload: TokenPayload = verifyToken(token, resolveRequestJwtSecret(c.env))

    // Check if user has admin role
    if (payload.role !== 'admin') {
      return c.json({ success: false, error: 'Forbidden: Admin access required' }, 403)
    }

    // Store user info in context for use in handlers
    c.set('userId', payload.userId)
    c.set('username', payload.username)
    c.set('userRole', payload.role)

    await next()
  } catch (error) {
    return c.json({ success: false, error: 'Unauthorized: Invalid or expired token' }, 401)
  }
}

/**
 * Middleware to verify JWT token (any role).
 * Returns 401 if no token or invalid token.
 */
export async function authMiddleware(c: Context, next: Next) {
  const authHeader = c.req.header('Authorization')

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ success: false, error: 'Unauthorized: Token required' }, 401)
  }

  const token = authHeader.substring(7) // Remove 'Bearer ' prefix

  try {
    const payload: TokenPayload = verifyToken(token, resolveRequestJwtSecret(c.env))

    // Store user info in context for use in handlers
    c.set('userId', payload.userId)
    c.set('username', payload.username)
    c.set('userRole', payload.role)

    await next()
  } catch (error) {
    return c.json({ success: false, error: 'Unauthorized: Invalid or expired token' }, 401)
  }
}

//#region api/src/middleware/cache.ts
/**
 * HTTP Cache Headers Middleware for Hono
 * 
 * This middleware provides configurable cache control headers for API responses,
 * enabling browser and CDN caching strategies.
 * 
 * Features:
 * - Configurable max-age and s-maxage
 * - Support for stale-while-revalidate
 * - Private/public cache control
 * - No-cache and no-store options
 * - Vary header for authorization
 */
//#endregion

import { MiddlewareHandler } from 'hono'

interface CacheOptions {
  maxAge?: number      // Seconds
  sMaxAge?: number     // Seconds for shared caches (CDN)
  staleWhileRevalidate?: number
  isPrivate?: boolean
  noCache?: boolean
  noStore?: boolean
}

export function cacheHeaders(options: CacheOptions = {}): MiddlewareHandler {
  const {
    maxAge = 300,        // 5 minutes default
    sMaxAge,
    staleWhileRevalidate,
    isPrivate = false,
    noCache = false,
    noStore = false
  } = options

  return async (c, next) => {
    await next()

    if (noStore) {
      c.header('Cache-Control', 'no-store, no-cache, must-revalidate')
      return
    }

    if (noCache) {
      c.header('Cache-Control', 'no-cache')
      return
    }

    const directives = [
      isPrivate ? 'private' : 'public',
      `max-age=${maxAge}`,
    ]

    if (sMaxAge) directives.push(`s-maxage=${sMaxAge}`)
    if (staleWhileRevalidate) directives.push(`stale-while-revalidate=${staleWhileRevalidate}`)

    c.header('Cache-Control', directives.join(', '))
    c.header('Vary', 'Authorization') // Vary by auth token
  }
}

// Predefined cache strategies for common use cases
export const cacheStrategies = {
  // Static data - long cache
  static: cacheHeaders({ maxAge: 3600, sMaxAge: 86400 }), // 1 hour, 1 day CDN
  
  // User-specific data - short cache
  user: cacheHeaders({ maxAge: 60, isPrivate: true }),
  
  // Frequently changing data - very short cache
  realtime: cacheHeaders({ maxAge: 10, isPrivate: true }),
  
  // Never cache
  noCache: cacheHeaders({ noCache: true }),
  
  // Sensitive data - no storage
  sensitive: cacheHeaders({ noStore: true }),
}

//#region api/src/middleware/memory-cache.ts
/**
 * In-Memory Cache Middleware for Hono
 * 
 * This middleware provides simple in-memory caching for API responses,
 * reducing database queries for frequently accessed data.
 * 
 * Features:
 * - Simple key-value caching with TTL
 * - Automatic cache invalidation on expiry
 * - Pattern-based cache invalidation
 * - Cache hit/miss tracking
 */
//#endregion

import { MiddlewareHandler } from 'hono'

interface CacheEntry<T> {
  data: T
  timestamp: number
  ttl: number
}

class MemoryCache {
  private cache = new Map<string, CacheEntry<any>>()

  set<T>(key: string, data: T, ttl: number): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    })
  }

  get<T>(key: string): T | null {
    const entry = this.cache.get(key)
    if (!entry) return null

    const now = Date.now()
    const age = now - entry.timestamp

    if (age > entry.ttl) {
      this.cache.delete(key)
      return null
    }

    return entry.data as T
  }

  invalidate(key: string): void {
    this.cache.delete(key)
  }

  invalidatePattern(pattern: string): void {
    const regex = new RegExp(pattern)
    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        this.cache.delete(key)
      }
    }
  }

  clear(): void {
    this.cache.clear()
  }

  getStats() {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    }
  }
}

export const memoryCache = new MemoryCache()

export function cacheResponse(ttl: number): MiddlewareHandler {
  return async (c, next) => {
    // Generate cache key from URL and method
    const cacheKey = `${c.req.method}:${c.req.url}`

    // Try to get from cache
    const cached = memoryCache.get(cacheKey)
    if (cached) {
      c.header('X-Cache', 'HIT')
      return c.json(cached)
    }

    // Execute handler and capture response
    await next()

    // Clone the response to read the body without consuming the original
    const clonedResponse = c.res.clone()
    const responseData = await clonedResponse.json()
    memoryCache.set(cacheKey, responseData, ttl)
    c.header('X-Cache', 'MISS')
  }
}

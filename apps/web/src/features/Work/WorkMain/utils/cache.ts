//#region web/src/features/Work/WorkMain/utils/cache.ts
/**
 * Cache utility for WorkMainPage data.
 * 
 * Provides in-memory caching with TTL (Time To Live) for API responses.
 */
//#endregion

interface CacheEntry<T> {
  data: T
  timestamp: number
  ttl: number
}

interface CacheConfig {
  workOrders: { ttl: number }
  lookupData: { ttl: number }
  subTableData: { ttl: number }
}

const DEFAULT_CONFIG: CacheConfig = {
  workOrders: { ttl: 5 * 60 * 1000 },      // 5 minutes
  lookupData: { ttl: 10 * 60 * 1000 },      // 10 minutes
  subTableData: { ttl: 2 * 60 * 1000 },     // 2 minutes
}

class DataCache {
  private workOrdersCache: CacheEntry<any[]> | null = null
  private lookupDataCache: CacheEntry<any> | null = null
  private subTableDataCache: CacheEntry<Map<number, any>> | null = null
  private config: CacheConfig

  constructor(config: Partial<CacheConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  private isExpired(entry: CacheEntry<any>): boolean {
    return Date.now() - entry.timestamp > entry.ttl
  }

  // Work Orders Cache
  getWorkOrders(): any[] | null {
    if (this.workOrdersCache && !this.isExpired(this.workOrdersCache)) {
      return this.workOrdersCache.data
    }
    return null
  }

  setWorkOrders(data: any[]): void {
    this.workOrdersCache = {
      data,
      timestamp: Date.now(),
      ttl: this.config.workOrders.ttl,
    }
  }

  invalidateWorkOrders(): void {
    this.workOrdersCache = null
  }

  // Lookup Data Cache
  getLookupData(): any | null {
    if (this.lookupDataCache && !this.isExpired(this.lookupDataCache)) {
      return this.lookupDataCache.data
    }
    return null
  }

  setLookupData(data: any): void {
    this.lookupDataCache = {
      data,
      timestamp: Date.now(),
      ttl: this.config.lookupData.ttl,
    }
  }

  invalidateLookupData(): void {
    this.lookupDataCache = null
  }

  // Sub Table Data Cache
  getSubTableData(): Map<number, any> | null {
    if (this.subTableDataCache && !this.isExpired(this.subTableDataCache)) {
      return this.subTableDataCache.data
    }
    return null
  }

  setSubTableData(data: Map<number, any>): void {
    this.subTableDataCache = {
      data,
      timestamp: Date.now(),
      ttl: this.config.subTableData.ttl,
    }
  }

  invalidateSubTableData(): void {
    this.subTableDataCache = null
  }

  // Invalidate specific work order sub-table data
  invalidateWorkOrderSubTable(workOrderId: number): void {
    if (this.subTableDataCache) {
      const newData = new Map(this.subTableDataCache.data)
      newData.delete(workOrderId)
      this.subTableDataCache.data = newData
    }
  }

  // Full cache invalidation
  invalidateAll(): void {
    this.workOrdersCache = null
    this.lookupDataCache = null
    this.subTableDataCache = null
  }
}

// Singleton instance
export const workOrderCache = new DataCache()

// Export factory function for testing
export function createCache(config?: Partial<CacheConfig>): DataCache {
  return new DataCache(config)
}

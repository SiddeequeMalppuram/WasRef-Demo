//#region web/src/features/Work/WorkOrder/Lap/LapWorkOrder.cache.ts
/**
 * LapWorkOrder.cache — TTL cache for the Lap active work-order list.
 *
 * Three independent buckets so refreshing one never evicts the others:
 *   workOrders      5 min   active Work_Work rows
 *   lookupData     10 min   customers / directors / executors / statuses / stages / idMain
 *   subTableData    2 min   per-order Work_WorkSub + expenses + products + payments
 *
 * Exports:
 *   lapWorkOrderCache          process-wide singleton used by LapWorkOrderModel
 *   lapWorkOrderCreateCache()  isolated instance (tests / experiments)
 *
 * Sections:
 *   Types      → CacheEntry<T>, CacheConfig
 *   Config     → DEFAULT_CONFIG
 *   DataCache  → get / set / invalidate per bucket + singleton exports
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Types ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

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

// -------------------------------------------------------------------------------
// -- Config ---------------------------------------------------------------------
// -------------------------------------------------------------------------------

// TTL: workOrders=5min, lookupData=10min, subTableData=2min
const DEFAULT_CONFIG: CacheConfig = {
  workOrders: { ttl: 5 * 60 * 1000 },
  lookupData: { ttl: 10 * 60 * 1000 },
  subTableData: { ttl: 2 * 60 * 1000 },
}

// -------------------------------------------------------------------------------
// -- DataCache ------------------------------------------------------------------
// -------------------------------------------------------------------------------

class DataCache {
  // -----------------------------------------------------------------------------
  // -- State: one bucket per data kind + resolved TTL config --------------------
  // -----------------------------------------------------------------------------

  private workOrdersCache: CacheEntry<any[]> | null = null
  private lookupDataCache: CacheEntry<any> | null = null
  private subTableDataCache: CacheEntry<Map<number, any>> | null = null
  private config: CacheConfig

  constructor(config: Partial<CacheConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  // -----------------------------------------------------------------------------
  // -- Helper: expiry check -----------------------------------------------------
  // -----------------------------------------------------------------------------

  private isExpired(entry: CacheEntry<any>): boolean {
    return Date.now() - entry.timestamp > entry.ttl
  }

  // -----------------------------------------------------------------------------
  // -- Bucket: work orders (5 min TTL) ------------------------------------------
  // -----------------------------------------------------------------------------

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

  // -----------------------------------------------------------------------------
  // -- Bucket: lookup data (10 min TTL) -----------------------------------------
  // -----------------------------------------------------------------------------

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

  // -----------------------------------------------------------------------------
  // -- Bucket: sub-table data (2 min TTL) ---------------------------------------
  // -----------------------------------------------------------------------------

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

  // -----------------------------------------------------------------------------
  // -- Invalidation: drop a single order's sub-table entry ----------------------
  // -----------------------------------------------------------------------------

  invalidateWorkOrderSubTable(workOrderId: number): void {
    if (this.subTableDataCache) {
      const newData = new Map(this.subTableDataCache.data)
      newData.delete(workOrderId)
      this.subTableDataCache.data = newData
    }
  }

  invalidateAll(): void {
    this.workOrdersCache = null
    this.lookupDataCache = null
    this.subTableDataCache = null
  }
}

// -------------------------------------------------------------------------------
// -- Exports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

// Singleton cache instance
export const lapWorkOrderCache = new DataCache()

export function lapWorkOrderCreateCache(config?: Partial<CacheConfig>): DataCache {
  return new DataCache(config)
}

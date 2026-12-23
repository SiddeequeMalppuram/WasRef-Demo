//#region web/src/core/offline/sync/types.ts
/**
 * Type definitions for synchronization layer.
 * Defines sync configuration, results, and conflict information.
 */
//#endregion

export interface SyncConfig {
  maxRetries: number
  retryDelay: number
  batchSize: number
}

export interface SyncResult {
  success: boolean
  synced: number
  failed: number
  conflicts: number
  message?: string
}

export interface ConflictInfo {
  local: any
  remote: any
  resolved: any
  reason: string
  timestamp: number
}

export const DEFAULT_SYNC_CONFIG: SyncConfig = {
  maxRetries: 3,
  retryDelay: 5000,
  batchSize: 10
}

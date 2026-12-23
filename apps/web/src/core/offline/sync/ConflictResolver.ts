//#region web/src/core/offline/sync/ConflictResolver.ts
/**
 * Conflict resolution logic for offline-first synchronization.
 * Uses timestamp-based strategy where newer changes win.
 */
//#endregion

import type { ConflictInfo } from './types'

export class ConflictResolver {
  /**
   * Resolve conflicts using timestamp-based strategy
   * Newer timestamp wins
   */
  static resolve(local: any, remote: any, entityType: string): ConflictInfo {
    const localTime = local.lastModified || local.updatedAt || local.lastModified || 0
    const remoteTime = remote.lastModified || remote.updatedAt || remote.lastModified || 0

    const timestamp = Date.now()

    if (remoteTime > localTime) {
      return {
        local,
        remote,
        resolved: remote,
        reason: 'Remote data is newer',
        timestamp
      }
    } else if (localTime > remoteTime) {
      return {
        local,
        remote,
        resolved: local,
        reason: 'Local data is newer',
        timestamp
      }
    } else {
      // Same timestamp, prefer remote (server authority)
      return {
        local,
        remote,
        resolved: remote,
        reason: 'Same timestamp, server authority',
        timestamp
      }
    }
  }

  /**
   * Check if two records are in conflict
   */
  static hasConflict(local: any, remote: any): boolean {
    const localTime = local.lastModified || local.updatedAt || local.lastModified || 0
    const remoteTime = remote.lastModified || remote.updatedAt || remote.lastModified || 0
    const localVersion = local.version || 0
    const remoteVersion = remote.version || 0

    // Conflict if both modified after last sync
    return (
      localTime > 0 &&
      remoteTime > 0 &&
      Math.abs(localTime - remoteTime) > 1000 && // More than 1 second apart
      localVersion !== remoteVersion
    )
  }

  /**
   * Get a human-readable conflict description
   */
  static getConflictDescription(conflict: ConflictInfo): string {
    const timeDiff = Math.abs(
      (conflict.local.lastModified || conflict.local.updatedAt || 0) -
      (conflict.remote.lastModified || conflict.remote.updatedAt || 0)
    )
    const minutesAgo = Math.floor(timeDiff / 60000)
    
    if (minutesAgo < 1) {
      return `Conflict resolved: ${conflict.reason}`
    } else if (minutesAgo < 60) {
      return `Conflict resolved: ${conflict.reason} (${minutesAgo}m ago)`
    } else {
      const hoursAgo = Math.floor(minutesAgo / 60)
      return `Conflict resolved: ${conflict.reason} (${hoursAgo}h ago)`
    }
  }
}

//#region web/src/core/offline/index.ts
/**
 * Main export file for offline-first functionality.
 * Exports all offline components and initializes the sync manager.
 */
//#endregion

import { networkMonitor } from './network/NetworkMonitor'
import { SyncManager } from './sync/SyncManager'
import { OfflineAPI } from './api/OfflineAPI'
import { NetworkStatus } from './network/NetworkStatus'

const syncManager = new SyncManager(networkMonitor)

syncManager.startPeriodicSync(60000)

export { networkMonitor, syncManager, OfflineAPI, NetworkStatus }

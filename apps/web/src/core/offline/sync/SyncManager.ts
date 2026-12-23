//#region web/src/core/offline/sync/SyncManager.ts
/**
 * Sync Manager for offline-first functionality.
 *
 * The SyncManager is the central orchestrator for all synchronization operations
 * between the local IndexedDB stores and the remote server. It handles:
 * - Processing the offline sync queue (pending CRUD operations)
 * - Fetching latest data from the server when online
 * - Merging remote and local data with conflict resolution
 * - Auto-sync triggers based on network connectivity
 * - Periodic background sync at configurable intervals
 */
//#endregion

// Import local database stores for various entity types
import { workOrdersStore, customersStore, workLookupsStore, idDatesStore, syncQueueStore } from '../db/index'
import { apiUrl } from '@/core/lib/Aib.env'
// Import conflict resolution utility for handling data conflicts
import { ConflictResolver } from './ConflictResolver'
// Import network monitoring for online/offline detection
import { NetworkMonitor } from '../network/NetworkMonitor'
// Import sync configuration types and defaults
import { DEFAULT_SYNC_CONFIG, type SyncConfig, type SyncResult } from './types'

/**
 * SyncManager class - Manages all offline-to-online synchronization.
 *
 * This class implements an offline-first sync strategy:
 * 1. When offline, all changes are queued in syncQueueStore
 * 2. When online, the queue is processed and changes are pushed to the server
 * 3. After pushing, the latest server data is fetched and merged locally
 */
export class SyncManager {
  /** Current sync configuration (retry limits, batch sizes, etc.) */
  config: SyncConfig = DEFAULT_SYNC_CONFIG
  /** Flag indicating whether a sync operation is currently in progress */
  isSyncing: boolean
  /** Interval ID for periodic background sync (used with setInterval) */
  syncInterval: any = undefined

  /**
   * Creates a new SyncManager instance.
   * @param networkMonitor - NetworkMonitor instance for detecting connectivity
   */
  constructor(private networkMonitor: NetworkMonitor) {
    // Set up automatic sync triggers when network comes back online
    this.setupAutoSync()
  }

  /**
   * Processes all pending items in the sync queue.
   *
   * This is the main sync push operation. It:
   * 1. Retrieves all pending items from the sync queue
   * 2. For each item, attempts to sync it with the server
   * 3. Updates the item status to 'completed' or 'failed'
   * 4. Handles retries for failed items (up to maxRetries)
   * 5. Clears completed items from the queue
   *
   * @returns A SyncResult object with sync statistics (synced, failed, conflicts)
   */
  async processQueue(): Promise<SyncResult> {
    // Prevent concurrent sync operations
    if (this.isSyncing) {
      return { success: false, synced: 0, failed: 0, conflicts: 0, message: 'Already syncing' }
    }

    // Mark sync as in progress and initialize result counters
    this.isSyncing = true
    const result: SyncResult = { success: true, synced: 0, failed: 0, conflicts: 0 }

    try {
      // Get all pending items from the sync queue
      const pendingItems = await syncQueueStore.getPending()
      
      // Process each pending item sequentially
      for (const item of pendingItems) {
        try {
          // Mark item as being processed
          await syncQueueStore.updateStatus(item.id, 'processing')
          // Attempt to sync this item with the server
          const synced = await this.syncItem(item)
          
          if (synced) {
            // Mark as completed on success
            await syncQueueStore.updateStatus(item.id, 'completed')
            result.synced++
          } else {
            // Mark as failed if sync returned false
            await syncQueueStore.updateStatus(item.id, 'failed', 'Sync failed')
            result.failed++
          }
        } catch (error: any) {
          // Handle sync errors with retry logic
          const retryCount = item.retryCount + 1
          if (retryCount < this.config.maxRetries) {
            // Re-queue for retry if under max retries
            await syncQueueStore.updateStatus(item.id, 'pending')
            await syncQueueStore.incrementRetry(item.id)
          } else {
            // Mark as permanently failed after max retries
            await syncQueueStore.updateStatus(item.id, 'failed', String(error))
            result.failed++
          }
        }
      }

      // Clean up completed items from the queue
      await syncQueueStore.clearCompleted()
      
    } catch (error: any) {
      // Catch any unexpected errors during queue processing
      result.success = false
      result.message = String(error)
    } finally {
      // Always reset the syncing flag
      this.isSyncing = false
    }

    return result
  }

  /**
   * Syncs a single item to the server based on its entity type.
   *
   * Routes the sync operation to the appropriate handler method
   * based on the entityType field of the queue item.
   *
   * @param item - The sync queue item containing operation, entityType, entityId, and payload
   * @returns true if the item was synced successfully, false otherwise
   */
  async syncItem(item: any): Promise<boolean> {
    const { operation, entityType, entityId, payload } = item

    // Route to the appropriate sync handler based on entity type
    switch (entityType) {
      case 'work-order':
        return await this.syncWorkOrder(operation, entityId, payload)
      case 'customer':
        // Customer sync is currently a no-op (always returns true)
        return true
      case 'menu-item':
      case 'menu-sub-item':
        // Menu items are currently not synced (placeholder)
        return true
      default:
        // Unknown entity types fail to sync
        return false
    }
  }

  /**
   * Synchronizes a work order with the server.
   *
   * Sends the appropriate HTTP request based on the operation type:
   * - 'create': POST to /api/work-works
   * - 'update': PATCH to /api/work-works/:id
   * - 'delete': DELETE to /api/work-works/:id
   *
   * On success, updates the local record's sync status to 'synced'.
   *
   * @param operation - The CRUD operation type ('create', 'update', 'delete')
   * @param entityId - The unique identifier of the work order
   * @param payload - The data to send to the server
   * @returns true if the server responded with OK, false otherwise
   */
  async syncWorkOrder(operation: string, entityId: string, payload: any): Promise<boolean> {
    try {
      // Retrieve auth token for authenticated API requests
      const token = localStorage.getItem('auth_token')
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      }
      
      // Add Bearer token to Authorization header if available
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }

      let response: Response
      
      // Send the appropriate HTTP request based on operation type
      if (operation === 'create') {
        response = await fetch(apiUrl('/api/work-works'), {
          method: 'POST',
          headers,
          body: JSON.stringify(payload)
        })
      } else if (operation === 'update') {
        response = await fetch(apiUrl(`/api/work-works/${entityId}`), {
          method: 'PATCH',
          headers,
          body: JSON.stringify(payload)
        })
      } else if (operation === 'delete') {
        response = await fetch(apiUrl(`/api/work-works/${entityId}`), {
          method: 'DELETE',
          headers
        })
      }

      // Check if the server responded successfully
      if (response.ok) {
        const data = await response.json()
        // Update local record's sync status to 'synced'
        const localRecord = await workOrdersStore.getById(entityId)
        if (localRecord) {
          await workOrdersStore.updateSyncStatus(entityId, 'synced')
        }
        return true
      }
      
      return false
    } catch (error) {
      console.error('Sync error:', error instanceof Error ? error.message : String(error))
      return false
    }
  }

  /**
   * Fetches the latest data from the server for all entity types.
   *
   * This is the main sync pull operation. It fetches:
   * 1. Work orders from /api/work-works
   * 2. Customers from /api/com-customers
   * 3. Work lookups (statuses, stages, states, categories, descriptions)
   * 4. ID dates from /api/work-idmain
   *
   * Each fetched dataset is then merged into the local stores.
   */
  async fetchLatest(): Promise<void> {
    // Skip if offline - no point trying to fetch
    if (!this.networkMonitor.isOnline()) return

    // Fetch work orders
    try {
      const workOrdersResponse = await fetch(apiUrl('/api/work-works'))
      if (workOrdersResponse.ok) {
        const workOrdersResult = await workOrdersResponse.json()
        console.log('Work orders API result:', workOrdersResult);
        // Handle API response format - some endpoints return { data: [...] } while others return arrays directly
        const workOrders = Array.isArray(workOrdersResult) ? workOrdersResult : (workOrdersResult.data || [])
        console.log('Work orders to merge:', workOrders);
        await this.mergeWorkOrders(workOrders)
      }
    } catch (error) {
      console.error('Failed to fetch work orders:', error instanceof Error ? error.message : String(error))
    }

    // Fetch and merge customers
    try {
      const customersResponse = await fetch(apiUrl('/api/com-customers'))
      if (customersResponse.ok) {
        const customersResult = await customersResponse.json()
        console.log('Customers API result:', customersResult);
        // Handle API response format - some endpoints return { data: [...] } while others return arrays directly
        const customers = Array.isArray(customersResult) ? customersResult : (customersResult.data || [])
        console.log('Customers to merge:', customers);
        await this.mergeCustomers(customers)
      }
    } catch (error) {
      console.error('Failed to fetch customers:', error instanceof Error ? error.message : String(error))
    }

    // Fetch and merge lookup data (statuses, stages, etc.)
    try {
      await this.fetchWorkLookups()
    } catch (error) {
      console.error('Failed to fetch work lookups:', error instanceof Error ? error.message : String(error))
    }

    // Fetch and merge ID dates
    try {
      const idDatesResponse = await fetch(apiUrl('/api/id-main'))
      if (idDatesResponse.ok) {
        const idDatesResult = await idDatesResponse.json()
        console.log('ID dates API result:', idDatesResult);
        // Handle API response format - some endpoints return { data: [...] } while others return arrays directly
        const idDates = Array.isArray(idDatesResult) ? idDatesResult : (idDatesResult.data || [])
        console.log('ID dates to merge:', idDates);
        await this.mergeIDDates(idDates)
      }
    } catch (error) {
      console.error('Failed to fetch ID dates:', error instanceof Error ? error.message : String(error))
    }
  }

  /**
   * Merges remote work orders into the local store with conflict resolution.
   *
   * For each remote work order:
   * - If a local version exists, checks for conflicts
   *   - If conflicts exist, resolves them using ConflictResolver
   *   - If no conflicts, simply updates the local data
   * - If no local version exists, creates a new local record
   *
   * @param remoteWorkOrders - Array of work order objects from the server
   */
  async mergeWorkOrders(remoteWorkOrders: any[]): Promise<void> {
    // Ensure remoteWorkOrders is actually an array before iterating
    if (!Array.isArray(remoteWorkOrders)) {
      console.warn('remoteWorkOrders is not an array:', remoteWorkOrders);
      return;
    }
    
    console.log('Attempting to merge', remoteWorkOrders.length, 'work orders');
    
    for (const remote of remoteWorkOrders) {
      // Check if we have a local version of this work order
      const local = await workOrdersStore.getById(String(remote.IDWork))
      
      if (local) {
        // Local version exists - check for conflicts
        if (ConflictResolver.hasConflict(local.data, remote)) {
          // Resolve the conflict (typically last-write-wins or manual resolution)
          const conflict = ConflictResolver.resolve(local.data, remote, 'work-order')
          // Store the resolved data with incremented version
          await workOrdersStore.put({
            id: String(remote.IDWork),
            data: conflict.resolved,
            syncStatus: 'synced',
            lastModified: Date.now(),
            version: (local.version || 0) + 1
          })
          console.log('Updated existing work order:', remote.IDWork);
        } else {
          // No conflict - just update local data with remote version
          await workOrdersStore.put({
            id: String(remote.IDWork),
            data: remote,
            syncStatus: 'synced',
            lastModified: Date.now(),
            version: local.version
          })
          console.log('Updated existing work order (no conflict):', remote.IDWork);
        }
      } else {
        // No local version - create new record from remote data
        await workOrdersStore.put({
          id: String(remote.IDWork),
          data: remote,
          syncStatus: 'synced',
          lastModified: Date.now(),
          version: 1
        })
        console.log('Created new work order:', remote.IDWork);
      }
    }
    console.log('Finished merging work orders');
  }

  /**
   * Merges remote customers into the local store.
   *
   * Maps each customer from the server response to the local store format
   * and bulk-inserts/updates them in the customers store.
   *
   * @param remoteCustomers - Array of customer objects from the server
   */
  async mergeCustomers(remoteCustomers: any[]): Promise<void> {
    // Ensure remoteCustomers is actually an array before processing
    if (!Array.isArray(remoteCustomers)) {
      console.warn('remoteCustomers is not an array:', remoteCustomers);
      return;
    }
    
    // Transform server customer objects to local store format
    const records = remoteCustomers.map((customer: any) => ({
      id: String(customer.IDCustomer),
      data: customer,
      lastSynced: Date.now()
    }))
    
    // Bulk upsert all customers
    await customersStore.putAll(records)
  }

  /**
   * Fetches all lookup/reference data from the server.
   *
   * Retrieves the following lookup types:
   * - Statuses (work statuses)
   * - Stages (work stages)
   * - States (work states)
   * - Categories (work categories)
   * - Descriptions (work descriptions)
   *
   * Each lookup type is fetched from its own endpoint and stored
   * in the workLookupsStore with the appropriate type label.
   */
  async fetchWorkLookups(): Promise<void> {
    // Define all lookup types and their corresponding API endpoints
    const lookups = [
      { type: 'status', endpoint: '/api/work-statuses' },
      { type: 'stage', endpoint: '/api/work-stages' },
      { type: 'category', endpoint: '/api/work-categories' },
      { type: 'description', endpoint: '/api/work-descriptions' }
    ]

    // Fetch each lookup type independently
    for (const lookup of lookups) {
      try {
        const response = await fetch(apiUrl(lookup.endpoint))
        if (response.ok) {
          const result = await response.json()
          // Handle API response format - some endpoints return { data: [...] } while others return arrays directly
          const data = Array.isArray(result) ? result : (result.data || [])
          
          // Transform items to local store format, handling various ID field names
          const records = data.map((item: any) => ({
            id: String(item.id || item.IDStatus || item.IDStage || item.IDCategory || item.IDDescription),
            type: lookup.type,
            data: item,
            lastSynced: Date.now()
          }))
          // Bulk upsert all records for this lookup type
          await workLookupsStore.putAll(records)
        }
      } catch (error) {
        // Log warning but continue fetching other lookup types
        console.warn(`Failed to fetch ${lookup.type} lookups:`, error)
      }
    }
  }

  /**
   * Merges remote ID dates into the local store.
   *
   * Transforms server ID date objects to the local store format
   * and bulk-inserts/updates them in the idDatesStore.
   *
   * @param remoteIDDates - Array of ID date objects from the server
   */
  async mergeIDDates(remoteIDDates: any[]): Promise<void> {
    // Ensure remoteIDDates is actually an array before processing
    if (!Array.isArray(remoteIDDates)) {
      console.warn('remoteIDDates is not an array:', remoteIDDates);
      return;
    }
    
    // Transform server ID date objects to local store format
    const records = remoteIDDates.map((item: any) => ({
      id: String(item.IDDate || item.id),
      data: item,
      lastSynced: Date.now()
    }))
    
    // Bulk upsert all ID dates
    await idDatesStore.putAll(records)
  }

  /**
   * Sets up automatic sync triggers based on network connectivity.
   *
   * Registers a callback with the NetworkMonitor that fires when
   * the network comes back online. The callback:
   * 1. Processes the pending sync queue (push local changes)
   * 2. Fetches the latest server data (pull remote changes)
   */
  setupAutoSync(): void {
    // Register callback for when network becomes available
    this.networkMonitor.onOnline(() => {
      // Push pending local changes to server
      this.processQueue()
      // Pull latest changes from server
      this.fetchLatest()
    })
  }

  /**
   * Starts periodic background sync at a configurable interval.
   *
   * Sets up a setInterval that periodically fetches the latest
   * data from the server when online. This ensures the local
   * data stays relatively fresh even without user interaction.
   *
   * @param intervalMs - Sync interval in milliseconds (default: 60000ms = 1 minute)
   */
  startPeriodicSync(intervalMs: number = 60000): void {
    // Stop any existing periodic sync before starting a new one
    this.stopPeriodicSync()
    // Set up periodic fetch at the specified interval
    this.syncInterval = setInterval(() => {
      // Only fetch when online
      if (this.networkMonitor.isOnline()) {
        this.fetchLatest()
      }
    }, intervalMs)
  }

  /**
   * Stops the periodic background sync.
   *
   * Clears the setInterval timer and resets the syncInterval reference.
   * Call this when periodic sync is no longer needed (e.g., on app shutdown).
   */
  stopPeriodicSync(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval)
      this.syncInterval = undefined
    }
  }

  /**
   * Gets the current sync status information.
   *
   * Returns an object indicating whether a sync operation
   * is currently in progress and how many items are pending.
   *
   * @returns Object with isSyncing flag and pendingCount
   */
  getSyncStatus(): { isSyncing: boolean; pendingCount: number } {
    return {
      isSyncing: this.isSyncing,
      // TODO: Implement actual pending count from syncQueueStore
      pendingCount: 0
    }
  }
}

//#region web/src/core/offline/db/stores/sync-queue.ts
/**
 * Sync Queue store for IndexedDB using Dexie.
 * Manages pending sync operations for offline changes.
 */
//#endregion

import { db } from '../schema'
import type { SyncQueueItem } from '../schema'

export const syncQueueStore = {
  // Add a new item to the sync queue
  async add(item: SyncQueueItem): Promise<string> {
    // Returns the generated ID of the inserted item
    return await db.syncQueue.add(item)
  },

  // Retrieve all items that are still pending sync
  async getPending(): Promise<SyncQueueItem[]> {
    // Filters by status = 'pending'
    return await db.syncQueue.where('status').equals('pending').toArray()
  },

  // Update the status of a specific queue item
  async updateStatus(
    id: string,
    status: SyncQueueItem['status'],
    error?: string
  ): Promise<void> {
    // Prepare partial update object
    const update: Partial<SyncQueueItem> = { status }

    // Attach error message if provided
    if (error) update.error = error

    // Apply update to the item
    await db.syncQueue.update(id, update)
  },

  // Increment the retry count for a specific item
  async incrementRetry(id: string): Promise<void> {
    // Fetch current item
    const item = await db.syncQueue.get(id)

    if (item) {
      // Increase retryCount (default to 0 if undefined)
      await db.syncQueue.update(id, {
        retryCount: (item.retryCount || 0) + 1
      })
    }
  },

  // Remove a specific item from the queue
  async remove(id: string): Promise<void> {
    await db.syncQueue.delete(id)
  },

  // Delete all items that have been successfully completed
  async clearCompleted(): Promise<number> {
    // Returns number of deleted records
    return await db.syncQueue.where('status').equals('completed').delete()
  },

  // Clear the entire sync queue (use with caution)
  async clear(): Promise<void> {
    await db.syncQueue.clear()
  }
}
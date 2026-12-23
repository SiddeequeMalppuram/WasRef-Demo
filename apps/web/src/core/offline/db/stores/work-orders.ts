//#region web/src/core/offline/db/stores/work-orders.ts
/**
 * Work Orders store for IndexedDB using Dexie.
 * Provides CRUD operations and sync status management for work orders.
 */
//#endregion

import { db } from '../schema'
import type { WorkOrderRecord } from '../schema'

export const workOrdersStore = {
  async getAll(): Promise<WorkOrderRecord[]> {
    return await db.workOrders.toArray()
  },

  async getById(id: string): Promise<WorkOrderRecord | undefined> {
    return await db.workOrders.get(id)
  },

  async put(record: WorkOrderRecord): Promise<string> {
    return await db.workOrders.put(record)
  },

  async putAll(records: WorkOrderRecord[]): Promise<number> {
    return await db.workOrders.bulkPut(records)
  },

  async delete(id: string): Promise<void> {
    await db.workOrders.delete(id)
  },

  async getPendingSync(): Promise<WorkOrderRecord[]> {
    return await db.workOrders.where('syncStatus').equals('pending').toArray()
  },

  async updateSyncStatus(id: string, status: WorkOrderRecord['syncStatus']): Promise<void> {
    await db.workOrders.update(id, { syncStatus: status, lastModified: Date.now() })
  },

  async getBySyncStatus(status: WorkOrderRecord['syncStatus']): Promise<WorkOrderRecord[]> {
    return await db.workOrders.where('syncStatus').equals(status).toArray()
  },

  async getModifiedSince(timestamp: number): Promise<WorkOrderRecord[]> {
    return await db.workOrders.where('lastModified').above(timestamp).toArray()
  },

  async clear(): Promise<void> {
    await db.workOrders.clear()
  }
}

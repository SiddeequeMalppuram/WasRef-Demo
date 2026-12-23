//#region web/src/core/offline/db/stores/work-lookups.ts
/**
 * Work Lookups store for IndexedDB using Dexie.
 * Provides CRUD operations for lookup data (read-only reference: statuses, stages, states, categories, descriptions).
 */
//#endregion

import { db } from '../schema'
import type { WorkLookupRecord } from '../schema'

export const workLookupsStore = {
  async getAll(): Promise<WorkLookupRecord[]> {
    return await db.workLookups.toArray()
  },

  async getByType(type: WorkLookupRecord['type']): Promise<WorkLookupRecord[]> {
    return await db.workLookups.where('type').equals(type).toArray()
  },

  async getById(id: string): Promise<WorkLookupRecord | undefined> {
    return await db.workLookups.get(id)
  },

  async put(record: WorkLookupRecord): Promise<string> {
    return await db.workLookups.put(record)
  },

  async putAll(records: WorkLookupRecord[]): Promise<number> {
    return await db.workLookups.bulkPut(records)
  },

  async needsSync(lastSyncTime: number): Promise<WorkLookupRecord[]> {
    return await db.workLookups.where('lastSynced').below(lastSyncTime).toArray()
  },

  async clear(): Promise<void> {
    await db.workLookups.clear()
  }
}

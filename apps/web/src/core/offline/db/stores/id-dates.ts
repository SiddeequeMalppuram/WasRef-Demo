//#region web/src/core/offline/db/stores/id-dates.ts
/**
 * ID Dates store for IndexedDB using Dexie.
 * Provides CRUD operations for ID Date data (read-only reference for Work Order IDD dropdown).
 */
//#endregion

import { db } from '../schema'
import type { IDDateRecord } from '../schema'

export const idDatesStore = {
  async getAll(): Promise<IDDateRecord[]> {
    return await db.idDates.toArray()
  },

  async getById(id: string): Promise<IDDateRecord | undefined> {
    return await db.idDates.get(id)
  },

  async put(record: IDDateRecord): Promise<string> {
    return await db.idDates.put(record)
  },

  async putAll(records: IDDateRecord[]): Promise<number> {
    return await db.idDates.bulkPut(records)
  },

  async needsSync(lastSyncTime: number): Promise<IDDateRecord[]> {
    return await db.idDates.where('lastSynced').below(lastSyncTime).toArray()
  },

  async clear(): Promise<void> {
    await db.idDates.clear()
  }
}

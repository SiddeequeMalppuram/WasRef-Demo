//#region web/src/core/offline/db/stores/customers.ts
/**
 * Customers store for IndexedDB using Dexie.
 * Provides CRUD operations for customer data (read-only reference).
 */
//#endregion

import { db } from '../schema'
import type { CustomerRecord } from '../schema'

export const customersStore = {
  async getAll(): Promise<CustomerRecord[]> {
    return await db.customers.toArray()
  },

  async getById(id: string): Promise<CustomerRecord | undefined> {
    return await db.customers.get(id)
  },

  async put(record: CustomerRecord): Promise<string> {
    return await db.customers.put(record)
  },

  async putAll(records: CustomerRecord[]): Promise<number> {
    return await db.customers.bulkPut(records)
  },

  async needsSync(lastSyncTime: number): Promise<CustomerRecord[]> {
    return await db.customers.where('lastSynced').below(lastSyncTime).toArray()
  },

  async clear(): Promise<void> {
    await db.customers.clear()
  }
}

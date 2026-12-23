//#region web/src/core/offline/db/stores/menu-tree.ts
/**
 * Menu Tree store for IndexedDB using Dexie.
 * Provides CRUD operations for Switchboard menu tree data (read-only reference).
 */
//#endregion

import { db } from '../schema'
import type { MenuTreeRecord } from '../schema'

export const menuTreeStore = {
  async getAll(): Promise<MenuTreeRecord[]> {
    return await db.menuTrees.toArray()
  },

  async getByGroupId(groupId: number | undefined): Promise<MenuTreeRecord | undefined> {
    return await db.menuTrees.where('groupId').equals(groupId || 0).first()
  },

  async put(record: MenuTreeRecord): Promise<string> {
    return await db.menuTrees.put(record)
  },

  async delete(id: string): Promise<void> {
    await db.menuTrees.delete(id)
  },

  async clear(): Promise<void> {
    await db.menuTrees.clear()
  }
}

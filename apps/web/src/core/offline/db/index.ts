//#region web/src/core/offline/db/index.ts
/**
 * Central export file for all offline database stores.
 * Provides easy access to all IndexedDB stores.
 */
//#endregion

export { db, type WorkOrderRecord, type CustomerRecord, type WorkLookupRecord, type IDDateRecord, type MenuTreeRecord, type SyncQueueItem } from './schema'
export { workOrdersStore } from './stores/work-orders'
export { customersStore } from './stores/customers'
export { workLookupsStore } from './stores/work-lookups'
export { idDatesStore } from './stores/id-dates'
export { menuTreeStore } from './stores/menu-tree'
export { syncQueueStore } from './stores/sync-queue'

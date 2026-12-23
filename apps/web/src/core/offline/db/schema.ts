//#region web/src/core/offline/db/schema.ts
/**
 * IndexedDB schema for offline-first functionality using Dexie.js.
 * Defines all tables and their indexes for efficient offline data storage.
 * Supports: Work Orders, Customers, Work Lookups, ID Dates, Menu Tree, Sync Queue
 */
//#endregion

import Dexie from 'dexie'

// ============================================================================
// Type Definitions
// ============================================================================

export interface WorkOrderRecord {
  id: string
  data: WorkWorkDTO
  syncStatus: 'synced' | 'pending' | 'conflict' | 'error'
  lastModified: number
  version: number
}

export interface CustomerRecord {
  id: string
  data: ComCustomerDTO
  lastSynced: number
}

export interface WorkLookupRecord {
  id: string
  type: 'status' | 'stage' | 'category' | 'description'
  data: WorkStatusDTO | WorkStageDTO | WorkCategoryDTO | WorkDescriptionDTO
  lastSynced: number
}

export interface IDDateRecord {
  id: string
  data: IDMainDTO
  lastSynced: number
}

export interface MenuTreeRecord {
  id: string
  groupId?: number
  data: MenuGroupTreeDTO[]
  lastSynced: number
}

export interface SyncQueueItem {
  id: string
  operation: 'create' | 'update' | 'delete'
  entityType: 'work-order' | 'customer' | 'menu-item' | 'menu-sub-item'
  entityId: string
  payload: any
  timestamp: number
  retryCount: number
  status: 'pending' | 'processing' | 'completed' | 'failed'
  error?: string
}

// ============================================================================
// DTO Types (matching API types)
// ============================================================================

export interface WorkWorkDTO {
  IDWork: number
  IDD: number
  IDCustomer: number
  IDLogin: number
  IDCashier: number
  IDProducer: number
  IDDirector: number
  IDHelper: number
  IDStatus: number
  IDStage: number
  TAM: number
  Discount: number
  CashIN: number
  Paid: number
  VAT: number
  VAmount: number
  PAmount: number
  Work_Exp: number
  Work_ExpPaid: number
  Lock: number
  Order: number
  Pending: number
  Return: number
  Pay: number
  SAmount?: number
  CashOut?: number
  Profit?: number
  SVAmount?: number
  Credit?: number
}

export interface ComCustomerDTO {
  IDCustomer: number
  CustomerName: string
  CustomerPhone?: string
  CustomerEmail?: string
  CustomerAddress?: string
  CustomerCity?: string
  CustomerNotes?: string
}

export interface WorkStatusDTO {
  IDStatus: number
  Code: string
  Label: string
  Description?: string
  SortOrder: number
}

export interface WorkStageDTO {
  IDStage: number
  Code: string
  Label: string
  Description?: string
  SortOrder: number
}

export interface WorkCategoryDTO {
  IDCategory: number
  Code: string
  Category: string
  SortOrder: number
}

export interface WorkDescriptionDTO {
  IDDescription: number
  Code: string
  Description: string
  SortOrder: number
}

export interface IDMainDTO {
  IDDate: number
  IDDateString: string
  WDay: string
  Month: string
}

export interface MenuGroupTreeDTO {
  id: number
  name: string
  href?: string | null
  sortOrder: number
  items: MenuItemDTO[]
}

export interface MenuItemDTO {
  id: number
  groupId: number
  label: string
  icon?: string
  href?: string
  badge?: string
  sortOrder: number
  subItems: MenuItemSubDTO[]
}

export interface MenuItemSubDTO {
  id: number
  itemId: number
  label: string
  icon?: string
  href?: string
  badge?: string
  sortOrder: number
}

// ============================================================================
// Database Class
// ============================================================================

export class OfflineDatabase extends Dexie {
  workOrders!: Dexie.Table<WorkOrderRecord>
  customers!: Dexie.Table<CustomerRecord>
  workLookups!: Dexie.Table<WorkLookupRecord>
  idDates!: Dexie.Table<IDDateRecord>
  menuTrees!: Dexie.Table<MenuTreeRecord>
  syncQueue!: Dexie.Table<SyncQueueItem>

  constructor() {
    super('WasRefOfflineDB')
    this.version(1).stores({
      workOrders: 'id, syncStatus, lastModified',
      customers: 'id, lastSynced',
      workLookups: 'id, type, lastSynced',
      idDates: 'id, lastSynced',
      menuTrees: 'id, groupId, lastSynced',
      syncQueue: 'id, status, timestamp, entityType'
    })
  }
}

// ============================================================================
// Database Instance
// ============================================================================

export const db = new OfflineDatabase()

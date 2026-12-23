//#region web/src/core/offline/api/OfflineAPI.ts
/**
 * Offline-aware API wrapper for all data operations.
 * Provides fallback to IndexedDB when offline and queues operations for sync.
 * Handles work orders, customers, work lookups, and ID dates with optimistic updates and sync queuing.
 */
//#endregion

import { workOrdersStore, customersStore, workLookupsStore, idDatesStore, syncQueueStore } from '../db/index'
import { networkMonitor } from '../network/NetworkMonitor'
import { apiUrl } from '@/core/lib/Aib.env'
import type { WorkLookupRecord } from '../db/schema'

export class OfflineAPI {
  /**
   * Retrieves work orders from the server when online, or from local IndexedDB when offline.
   * When online, fetches data from the API and stores it locally for offline access.
   * When offline, returns cached data from IndexedDB.
   * @param params Optional query parameters for the API request
   * @returns Promise resolving to array of work order objects
   */
  static async getWorkOrders(params?: any): Promise<any[]> {
    if (networkMonitor.isOnline()) {
      try {
        const response = await fetch(apiUrl('/api/work-works'))
        if (response.ok) {
          const data = await response.json()
          await workOrdersStore.putAll(
            data.map((item: any) => ({
              id: String(item.IDWork),
              data: item,
              syncStatus: 'synced',
              lastModified: Date.now(),
              version: 1
            }))
          )
          return data
        }
      } catch (error) {
        console.warn('Network request failed, using offline data:', error)
      }
    }

    const records = await workOrdersStore.getAll()
    return records.map((r: any) => r.data)
  }

  /**
   * Creates a new work order with optimistic UI update and offline support.
   * First creates a temporary entry in IndexedDB with a temporary ID.
   * Queues the operation for sync with the server.
   * If online, sends the request to the server and updates the local store with the real ID.
   * If offline, returns the optimistic data for immediate UI update.
   * @param input The work order data to create
   * @returns Promise resolving to the created work order object
   */
  static async createWorkOrder(input: any): Promise<any> {
    const tempId = `temp-${Date.now()}`
    const optimisticData = { ...input, IDWork: tempId }

    await workOrdersStore.put({
      id: tempId,
      data: optimisticData,
      syncStatus: 'pending',
      lastModified: Date.now(),
      version: 1
    })

    await syncQueueStore.add({
      id: `sync-${Date.now()}`,
      operation: 'create',
      entityType: 'work-order',
      entityId: tempId,
      payload: input,
      timestamp: Date.now(),
      retryCount: 0,
      status: 'pending'
    })

    if (networkMonitor.isOnline()) {
      try {
        const response = await fetch(apiUrl('/api/work-works'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input)
        })
        
        if (response.ok) {
          const data = await response.json()
          await workOrdersStore.delete(tempId)
          await workOrdersStore.put({
            id: String(data.IDWork),
            data: data,
            syncStatus: 'synced',
            lastModified: Date.now(),
            version: 1
          })
          return data
        }
      } catch (error) {
        console.warn('Sync failed, will retry later:', error)
      }
    }

    return optimisticData
  }

  /**
   * Updates an existing work order with optimistic UI update and offline support.
   * First updates the local IndexedDB entry with the new data.
   * Queues the operation for sync with the server.
   * If online, sends the update request to the server and marks the entry as synced.
   * If offline, returns the updated data for immediate UI update.
   * @param id The ID of the work order to update
   * @param input The updated work order data
   * @returns Promise resolving to the updated work order object
   */
  static async updateWorkOrder(id: string, input: any): Promise<any> {
    const existing = await workOrdersStore.getById(id)
    const updatedData = existing ? { ...existing.data, ...input } : input

    await workOrdersStore.put({
      id,
      data: updatedData,
      syncStatus: 'pending',
      lastModified: Date.now(),
      version: (existing?.version || 0) + 1
    })

    await syncQueueStore.add({
      id: `sync-${Date.now()}`,
      operation: 'update',
      entityType: 'work-order',
      entityId: id,
      payload: input,
      timestamp: Date.now(),
      retryCount: 0,
      status: 'pending'
    })

    if (networkMonitor.isOnline()) {
      try {
        const response = await fetch(apiUrl(`/api/work-works/${id}`), {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input)
        })
        
        if (response.ok) {
          const data = await response.json()
          await workOrdersStore.updateSyncStatus(id, 'synced')
          return data
        }
      } catch (error) {
        console.warn('Sync failed, will retry later:', error)
      }
    }

    return updatedData
  }

  /**
   * Deletes a work order with offline support.
   * First removes the entry from IndexedDB.
   * Queues the delete operation for sync with the server.
   * If online, sends the delete request to the server.
   * If offline, the operation is queued for later sync.
   * @param id The ID of the work order to delete
   * @returns Promise resolving when the operation is complete
   */
  static async deleteWorkOrder(id: string): Promise<void> {
    await workOrdersStore.delete(id)

    await syncQueueStore.add({
      id: `sync-${Date.now()}`,
      operation: 'delete',
      entityType: 'work-order',
      entityId: id,
      payload: {},
      timestamp: Date.now(),
      retryCount: 0,
      status: 'pending'
    })

    if (networkMonitor.isOnline()) {
      try {
        await fetch(apiUrl(`/api/work-works/${id}`), {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' }
        })
      } catch (error) {
        console.warn('Sync failed, will retry later:', error)
      }
    }
  }

  /**
   * Retrieves customers from the server when online, or from local IndexedDB when offline.
   * When online, fetches data from the API and stores it locally for offline access.
   * When offline, returns cached data from IndexedDB.
   * @param params Optional query parameters for the API request
   * @returns Promise resolving to array of customer objects
   */
  static async getCustomers(params?: any): Promise<any[]> {
    if (networkMonitor.isOnline()) {
      try {
        const response = await fetch(apiUrl('/api/com-customers'))
        if (response.ok) {
          const data = await response.json()
          await customersStore.putAll(
            data.map((item: any) => ({
              id: String(item.IDCustomer),
              data: item,
              lastSynced: Date.now()
            }))
          )
          return data
        }
      } catch (error) {
        console.warn('Network request failed, using offline data:', error)
      }
    }

    const records = await customersStore.getAll()
    return records.map((r: any) => r.data)
  }

  /**
   * Retrieves work statuses from the server when online, or from local IndexedDB when offline.
   * @returns Promise resolving to array of work status objects
   */
  static async getWorkStatuses(): Promise<any[]> {
    return await this.getWorkLookups('status', '/api/work-statuses')
  }

  /**
   * Retrieves work stages from the server when online, or from local IndexedDB when offline.
   * @returns Promise resolving to array of work stage objects
   */
  static async getWorkStages(): Promise<any[]> {
    return await this.getWorkLookups('stage', '/api/work-stages')
  }

  /**
   * Retrieves work categories from the server when online, or from local IndexedDB when offline.
   * @returns Promise resolving to array of work category objects
   */
  static async getWorkCategories(): Promise<any[]> {
    return await this.getWorkLookups('category', '/api/work-categories')
  }

  /**
   * Retrieves work descriptions from the server when online, or from local IndexedDB when offline.
   * @returns Promise resolving to array of work description objects
   */
  static async getWorkDescriptions(): Promise<any[]> {
    return await this.getWorkLookups('description', '/api/work-descriptions')
  }

  /**
   * Generic method to retrieve work lookup data (statuses, stages, categories, descriptions).
   * When online, fetches data from the API and stores it locally for offline access.
   * When offline, returns cached data from IndexedDB.
   * @param type The type of lookup data to retrieve
   * @param endpoint The API endpoint to fetch data from
   * @returns Promise resolving to array of lookup objects
   */
  private static async getWorkLookups(type: WorkLookupRecord['type'], endpoint: string): Promise<any[]> {
    if (networkMonitor.isOnline()) {
      try {
        const response = await fetch(apiUrl(endpoint))
        if (response.ok) {
          const data = await response.json()
          await workLookupsStore.putAll(
            data.map((item: any) => ({
              id: String(item.id || item.IDStatus || item.IDStage || item.IDCategory || item.IDDescription),
              type,
              data: item,
              lastSynced: Date.now()
            }))
          )
          return data
        }
      } catch (error) {
        console.warn(`Network request failed for ${type}, using offline data:`, error)
      }
    }

    const records = await workLookupsStore.getByType(type)
    return records.map((r: any) => r.data)
  }

  /**
   * Retrieves ID dates from the server when online, or from local IndexedDB when offline.
   * When online, fetches data from the API and stores it locally for offline access.
   * When offline, returns cached data from IndexedDB.
   * @returns Promise resolving to array of ID date objects
   */
  static async getIDDates(): Promise<any[]> {
    if (networkMonitor.isOnline()) {
      try {
        const response = await fetch(apiUrl('/api/work-idmain'))
        if (response.ok) {
          const data = await response.json()
          await idDatesStore.putAll(
            data.map((item: any) => ({
              id: String(item.IDDate || item.id),
              data: item,
              lastSynced: Date.now()
            }))
          )
          return data
        }
      } catch (error) {
        console.warn('Network request failed for ID dates, using offline data:', error)
      }
    }

    const records = await idDatesStore.getAll()
    return records.map((r: any) => r.data)
  }

  /**
   * Retrieves the menu tree from the server when online, or returns empty array when offline.
   * This method does not cache data locally as it's typically used for navigation menus.
   * @param groupId Optional group ID to filter menu items
   * @returns Promise resolving to array of menu tree objects
   */
  static async getMenuTree(groupId?: number): Promise<any[]> {
    if (networkMonitor.isOnline()) {
      try {
        const query = groupId !== undefined ? `?groupId=${groupId}` : ''
        const response = await fetch(apiUrl(`/api/swmenu${query}`))
        if (response.ok) {
          const data = await response.json()
          return data
        }
      } catch (error) {
        console.warn('Network request failed for menu tree:', error)
      }
    }

    return []
  }
}

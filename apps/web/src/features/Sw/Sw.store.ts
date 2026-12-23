//#region web/src/features/Sw/Sw.store.ts
/**
 * This file provides switchboard state management using Zustand, including:
 * - State: menu tree, groups, loading, error, UI state (collapsed, activeItemId, expandedIds)
 * - Actions: load menu data, CRUD operations for items and sub-items, UI state management
 * - Integration with authentication store for token-based API calls
 */
//#endregion


import { create } from 'zustand'
import { useAuthStore } from '../Auth'
import { isNativePlatform } from '@/core/lib/Aib.env'
import { menuTreeStore } from '@/core/offline/db/stores/menu-tree'
import * as api from './Sw.api'
import type {
  MenuGroupDTO,
  CreateSwMenuItemInput,
  MenuGroupTreeDTO,
  UpdateSwMenuItemInput,
  CreateSwMenuItemSubInput,
  UpdateSwMenuItemSubInput,
} from './Sw.types'

/**
 * Determines the group ID to use for loading the menu tree.
 * Priority: selectedGroupId → user.menuGroupId → undefined (no filter).
 * Null values are treated as "no filter" and converted to undefined.
 *
 * @param selectedGroupId - The currently selected group ID (null means explicit "no filter")
 * @param user - The current user object, or null if not authenticated
 * @returns The group ID to pass to the API, or undefined to load without filtering
 */
function determineGroupId(
  selectedGroupId: number | null,
  user: { menuGroupId: number | null } | null
): number | undefined {
  const raw = selectedGroupId ?? user?.menuGroupId
  return raw === null ? undefined : raw
}

/**
 * Case-insensitive label filter for the rail's search box.
 * Keeps a group when its own name matches, and prunes items/sub-items that do not.
 * An item survives when its label matches (all of its sub-items stay visible) or when
 * any sub-item matches (only the matching sub-items stay).
 *
 * @param tree - Menu groups loaded into the store
 * @param query - Raw text from the search input; blank returns the tree unchanged
 * @returns A pruned copy of the tree, safe to pass straight to the renderer
 */
export function filterMenuTree(tree: MenuGroupTreeDTO[], query: string): MenuGroupTreeDTO[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return tree

  const matches = (label: string | null | undefined) => (label ?? '').toLowerCase().includes(needle)

  return tree
    .map((group) => {
      const groupMatches = matches(group.name)
      const items = group.items.flatMap((item) => {
        if (groupMatches || matches(item.label)) return [item]
        const subItems = item.subItems.filter((sub) => matches(sub.label))
        return subItems.length > 0 ? [{ ...item, subItems }] : []
      })
      return items.length > 0 ? { ...group, items } : null
    })
    .filter((group): group is MenuGroupTreeDTO => group !== null)
}

// State Interface for the Switchboard store defining all state properties and actions.
interface SwitchboardState {
  // Data — DB state from API 
  swMenuTree:     MenuGroupTreeDTO[]
  groups:         MenuGroupDTO[]
  loading:      boolean
  error:        string | null
  // True when swMenuTree was hydrated from Dexie because the API call failed —
  // lets the rail tell the user it is looking at a cached menu.
  fromCache:    boolean

  // UI state for sidebar behavior and active/expanded items
  collapsed:     boolean
  // Docked sidebar hidden entirely — the default after login; the toolbar
  // menu button flips this flag
  railHidden:    boolean
  activeItemId:  number | null
  expandedIds:   Set<number>
  selectedGroupId: number | null

  // Actions — DB actions to load data and perform CRUD operations on menu items and sub-items 
  load:         () => Promise<void>
  loadGroups:   () => Promise<void>
  addItem:      (input: CreateSwMenuItemInput) => Promise<void>
  updateItem:   (id: number, input: UpdateSwMenuItemInput) => Promise<void>
  removeItem:   (id: number) => Promise<void>
  addSubItem:   (input: CreateSwMenuItemSubInput) => Promise<void>
  updateSubItem: (id: number, input: UpdateSwMenuItemSubInput) => Promise<void>
  removeSubItem: (id: number) => Promise<void>

  // Actions — UI actions to manage active item, expanded state, and selected group for filtering
  setActive:     (id: number) => void
  toggleExpand:  (id: number) => void
  toggleCollapse:() => void
  toggleRail:    () => void
  setRailHidden: (hidden: boolean) => void
  setSelectedGroupId: (groupId: number | null) => void
}

// Store Implementation using Zustand to manage switchboard state and actions.
export const useSwitchboardStore = create<SwitchboardState>((set, get) => ({
  // Initial state values for menu tree, groups, loading/error states, and UI state
  swMenuTree:    [],
  groups:        [],
  loading:     true,
  error:       null,
  fromCache:   false,
  // Start folded when docked on a tablet: the rail is 64px instead of 192px, so
  // data tables keep their width. Native is decided by the platform flag rather than
  // matchMedia — at boot the WebView viewport is not settled yet and the query can
  // report the wide layout, leaving the rail expanded. Wide desktops open expanded.
  collapsed:   isNativePlatform() ||
               (typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches),
  // The sidebar starts hidden on every page after login, so the content gets the
  // full width; the toolbar menu button (IonicRouteFrame) reveals it on demand.
  railHidden:   true,
  activeItemId: null,
  expandedIds: new Set(),
  selectedGroupId: null,

  // Database Actions — API calls to fetch menu tree and groups.
  /**
   * Loads the menu tree from the API based on the selected group ID or user's default group.
   * Updates swMenuTree state and handles loading/error states.
   */
  async load() {
    set({ loading: true, error: null })
    const { selectedGroupId } = get()
    const authState = useAuthStore.getState()
    const groupId = determineGroupId(selectedGroupId, authState.user)
    // Dexie indexes `groupId` as a number, so "no filter" is cached under 0
    // (`menuTreeStore.getByGroupId` applies the same `groupId || 0` fallback).
    const cacheGroupId = groupId ?? 0
    try {
      const data = await api.getSwMenuTree(groupId)
      set({ swMenuTree: data, loading: false, fromCache: false })
      // Write-through: the rail is the only way to reach any page, so an offline
      // cold start with an empty menu would strand the user. Fire-and-forget —
      // a failed cache write must never break the online path.
      void menuTreeStore
        .put({
          id: `menu-group-${cacheGroupId}`,
          groupId: cacheGroupId,
          data: data as MenuGroupTreeDTO[],
          lastSynced: Date.now(),
        })
        .catch(() => undefined)
    } catch (e) {
      // API down / offline — hydrate from the last cached tree for this group.
      try {
        const cached = await menuTreeStore.getByGroupId(cacheGroupId)
        if (cached?.data?.length) {
          // The offline schema declares its own MenuGroupTreeDTO (with an optional
          // `href`), so the cached records need a cast to the Sw.types shape.
          set({ swMenuTree: cached.data as unknown as MenuGroupTreeDTO[], loading: false, fromCache: true })
          return
        }
      } catch {
        // Dexie unavailable (e.g. blocked storage) — fall through to the error state.
      }
      set({
        error: e instanceof Error ? e.message : String(e),
        loading: false,
        fromCache: false,
      })
    }
  },

  /**
   * Loads all menu groups from the API and updates the groups state.
   * Handles loading and error states appropriately.
   */
  async loadGroups() {
    set({ loading: true, error: null })
    try {
      const data = await api.getSwMenuGroups()
      set({ groups: data, loading: false })
    } catch (e) {
      set({
        error: e instanceof Error ? e.message : String(e),
        loading: false
      })
    }
  },

  /**
   * Create a new menu item and refresh tree.Accepts input data for the new menu item, 
   * calls the API to create it, and then reloads the menu tree to reflect changes.
   */
  async addItem(input) {
    await api.createItem(input)
    await get().load()
  },

  /**
   * Update a menu item and refresh tree. Accepts the ID of the item to update and the new input data,
   * calls the API to perform the update, and then reloads the menu tree to reflect changes.
   */
  async updateItem(id, input) {
    await api.updateItem(id, input)
    await get().load()
  },

  /**
   * Delete a menu item and clean up state. Accepts the ID of the item to delete, 
   * calls the API to delete it, and then updates the state to remove the item from expandedIds 
   * and clear activeItemId if it was the deleted item. Finally, it reloads the menu tree to reflect changes.
   */
  async removeItem(id) {
    await api.deleteItem(id)
    // Remove from expandedIds and clear activeItemId if it was deleted item
    set((s) => {
      const next = new Set(s.expandedIds)
      next.delete(id)
      return {
        expandedIds: next,
        activeItemId: s.activeItemId === id ? null : s.activeItemId,
      }
    })
    await get().load()
  },

  /**
   * Create a new sub-menu item and refresh tree. Accepts input data for the new sub-menu item, 
   * calls the API to create it, and then reloads the menu tree to reflect changes.
   */
  async addSubItem(input) {
    await api.createSubItem(input)
    await get().load()
  },

  /**
   * Update a sub-menu item and refresh tree. Accepts the ID of the sub-item to update and the new input data,
   * calls the API to perform the update, and then reloads the menu tree to reflect changes.
   */
  async updateSubItem(id, input) {
    await api.updateSubItem(id, input)
    await get().load()
  },

  /**
   * Delete a sub-menu item and clean up state. Accepts the ID of the sub-item to delete, calls the API to delete it, 
   * and then updates the state to clear activeItemId if it was the deleted sub-item. Finally, 
   * it reloads the menu tree to reflect changes.
   */
  async removeSubItem(id) {
    await api.deleteSubItem(id)
    // Clear activeItemId if it was deleted sub-item
    set((s) => ({
      activeItemId: s.activeItemId === id ? null : s.activeItemId,
    }))
    await get().load()
  },

  // UI Actions 

  /**
   * Sets the currently active sub-menu item ID. This is used to highlight the active item in the UI 
   * and can be cleared by passing null.
   */
  setActive(id) {
    set({ activeItemId: id })
  },

  /**
   * Toggle expand/collapse for a menu item. Accepts the ID of the item to toggle and updates the expandedIds set accordingly.
    * If the ID is already in expandedIds, it will be removed (collapsed); if it's not present, it will be added (expanded).
   */
  toggleExpand(id) {
    set((s) => {
      const next = new Set(s.expandedIds)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return { expandedIds: next }
    })
  },

  /**
   * Toggle sidebar collapsed state. When collapsed, the sidebar will show only icons; when expanded, it will show full item names.
   * This action simply toggles the boolean collapsed state.
   */
  toggleCollapse() {
    set((s) => ({ collapsed: !s.collapsed }))
  },

  /**
   * Hide/show the docked sidebar. Driven by the toolbar hamburger, so tablets and
   * desktops can reclaim the rail width the same way phones open the drawer.
   */
  toggleRail() {
    set((s) => ({ railHidden: !s.railHidden }))
  },

  /**
   * Set the rail visibility explicitly — used by the overlay drawer's own
   * open/close events (backdrop tap, hardware back) to keep the store in sync.
   */
  setRailHidden(hidden: boolean) {
    set({ railHidden: hidden })
  },

  /**
   * Set selected group ID and reload menu tree. Accepts a group ID to filter the menu tree by. 
   * If null is passed, it will be treated as "no filter" and converted to undefined when loading.
   * After updating the selectedGroupId state, it calls load() to refresh the menu tree based on the new group filter.
   */
  setSelectedGroupId(groupId: number | null) {
    set({ selectedGroupId: groupId })
    get().load()
  },
}))

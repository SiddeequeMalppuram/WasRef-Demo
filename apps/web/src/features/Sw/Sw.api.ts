//#region web/src/features/Sw/Sw.api.ts
/**
 * This file provides the API client for switchboard/menu management operations, including:
 * - getSwMenuTree: Get the complete menu tree, optionally filtered by groupId
 * - getSwMenuGroups: Get all menu groups
 * - CRUD operations for groups, items, and sub-items
 * - Reordering operations for items and sub-items
 * - Helper function for API calls with error handling
 */
//#endregion

const API_BASE = '/api/swmenu'

import type {
  SwMenuGroupDTO,
  SwMenuGroupTreeDTO,
  SwMenuItemDTO,
  SwMenuItemSubDTO,
  CreateSwMenuItemInput,
  UpdateSwMenuItemInput,
  CreateSwMenuItemSubInput,
  UpdateSwMenuItemSubInput,
  CreateSwMenuGroupInput,
} from './Sw.types'
import { fetchAPI } from '@/core/lib/Aib.api'

// GET Requests

/**
 * Get the complete menu tree, optionally filtered by groupId.
 * Returns data with camelCase properties for frontend compatibility.
 * @param groupId - Optional group ID to filter the menu tree
 * @returns An array of menu groups, each containing its items and sub-items
 * @throws An error if the API request fails
 */
export async function getSwMenuTree(groupId?: number): Promise<any[]> {
  const query = groupId !== undefined ? `?groupId=${groupId}` : ''
  const data = await fetchAPI<SwMenuGroupTreeDTO[]>(query, { base: API_BASE, withAuth: false, cache: 'no-cache' })
  
  // Transform to camelCase for frontend compatibility
  return data.map((group) => ({
    id: group.IDGroup,
    name: group.GroupName,
    sortOrder: group.GroupOrder,
    href: group.GroupHref ?? null,
    items: group.items.map((item) => ({
      id: item.IDItem,
      groupId: item.groupId,
      label: item.ItemLabel,
      icon: item.ItemIcon,
      href: item.ItemHref,
      badge: item.ItemBadge,
      sortOrder: item.ItemOrder,
      subItems: item.subItems.map((subItem) => ({
        id: subItem.IDSub,
        itemId: subItem.ItemID,
        label: subItem.Sublabel,
        icon: subItem.Subicon,
        href: subItem.Subhref,
        badge: subItem.Subbadge,
        sortOrder: subItem.SubOrder,
      })),
    })),
  }))
}

/**
 * Get all menu groups.
 * Returns data with camelCase properties for frontend compatibility.
 * @returns An array of menu groups
 * @throws An error if the API request fails
 */
export async function getSwMenuGroups(): Promise<Array<{ id: number; name: string; sortOrder: number; href: string | null }>> {
  const groups = await fetchAPI<SwMenuGroupDTO[]>('/groups', { base: API_BASE, withAuth: false, cache: 'no-cache' })
  // Transform to camelCase for frontend compatibility
  return groups.map((group) => ({
    id: group.IDGroup,
    name: group.GroupName,
    sortOrder: group.GroupOrder,
    href: group.GroupHref ?? null,
  }))
}

/**
 * Get a single menu group by ID.
 * @param id - The ID of the menu group to retrieve
 * @returns The menu group data
 * @throws An error if the API request fails
 */
export async function getGroup(id: number): Promise<{ id: number; name: string; sortOrder: number; href: string | null }> {
  const group = await fetchAPI<SwMenuGroupDTO>(`/groups/${id}`, { base: API_BASE, withAuth: false, cache: 'no-cache' })
  // Transform to camelCase for frontend compatibility
  return {
    id: group.IDGroup,
    name: group.GroupName,
    sortOrder: group.GroupOrder,
    href: group.GroupHref ?? null,
  }
}

/**
 * Get all menu items (flat list).
 * Returns data with camelCase properties for frontend compatibility.
 * @returns An array of menu items
 * @throws An error if the API request fails
 */
export async function getSwMenuItems(): Promise<
  Array<{
    id: number
    groupId: number
    label: string
    icon: string
    href: string | null
    badge: string | null
    sortOrder: number
  }>
> {
  const items = await fetchAPI<SwMenuItemDTO[]>('/items', { base: API_BASE, withAuth: false, cache: 'no-cache' })
  // Transform to camelCase for frontend compatibility
  return items.map((item) => ({
    id: item.IDItem,
    groupId: item.groupId,
    label: item.ItemLabel,
    icon: item.ItemIcon,
    href: item.ItemHref,
    badge: item.ItemBadge,
    sortOrder: item.ItemOrder,
  }))
}

/**
 * Get a single menu item by ID.
 */
export async function getItem(id: number): Promise<SwMenuItemDTO> {
  return fetchAPI<SwMenuItemDTO>(`/items/${id}`, { base: API_BASE, withAuth: false, cache: 'no-cache' })
}

/**
 * Get sub-items for a specific menu item.
 */
export async function getSubItemsByItemId(itemId: number): Promise<SwMenuItemSubDTO[]> {
  return fetchAPI<SwMenuItemSubDTO[]>(`/sub-items/${itemId}`, { base: API_BASE, withAuth: false, cache: 'no-cache' })
}

/**
 * Get a single sub-item by ID.
 */
export async function getSubItem(id: number): Promise<SwMenuItemSubDTO> {
  return fetchAPI<SwMenuItemSubDTO>(`/sub-items/${id}`, { base: API_BASE, withAuth: false, cache: 'no-cache' })
}

// POST Requests

/**
 * Create a new menu item.
 */
export async function createItem(input: CreateSwMenuItemInput): Promise<SwMenuItemDTO> {
  return fetchAPI<SwMenuItemDTO>('/items', {
    base: API_BASE,
    withAuth: false,
    cache: 'no-cache',
    method: 'POST',
    body: JSON.stringify(input),
  })
}

/**
 * Create a new menu group.
 */
export async function createGroup(input: CreateSwMenuGroupInput): Promise<SwMenuGroupDTO> {
  return fetchAPI<SwMenuGroupDTO>('/groups', {
    base: API_BASE,
    withAuth: false,
    cache: 'no-cache',
    method: 'POST',
    body: JSON.stringify(input),
  })
}

/**
 * Update an existing menu group.
 */
export async function updateGroup(
  id: number,
  input: { name?: string; sortOrder?: number; href?: string | null }
): Promise<SwMenuGroupDTO> {
  return fetchAPI<SwMenuGroupDTO>(`/groups/${id}`, {
    base: API_BASE,
    withAuth: false,
    cache: 'no-cache',
    method: 'PATCH',
    body: JSON.stringify({
      ...(input.name !== undefined && { GroupName: input.name }),
      ...(input.sortOrder !== undefined && { GroupOrder: input.sortOrder }),
      ...(input.href !== undefined && { GroupHref: input.href }),
    }),
  })
}

// PATCH Requests

/**
 * Update an existing menu item.
 */
export async function updateItem(
  id: number,
  input: UpdateSwMenuItemInput
): Promise<SwMenuItemDTO> {
  console.log('[Switchboard.api] updateItem', id, input)
  try {
    const result = await fetchAPI<SwMenuItemDTO>(`/items/${id}`, {
      base: API_BASE,
      withAuth: false,
      cache: 'no-cache',
      method: 'PATCH',
      body: JSON.stringify(input),
    })
    console.log('[Switchboard.api] updateItem success', result)
    return result
  } catch (error) {
    console.error('[Switchboard.api] updateItem error', error)
    throw error
  }
}

// DELETE Requests

/**
 * Delete a menu item.
 */
export async function deleteItem(id: number): Promise<void> {
  await fetchAPI<void>(`/items/${id}`, { base: API_BASE, withAuth: false, cache: 'no-cache', method: 'DELETE' })
}

// POST Requests - Additional

/**
 * Batch update sortOrder for multiple menu items.
 * Used for drag-and-drop reordering.
 */
export async function reorderItems(
  updates: Array<{ id: number; sortOrder: number }>
): Promise<void> {
  return fetchAPI<void>('/items/reorder', {
    base: API_BASE,
    withAuth: false,
    cache: 'no-cache',
    method: 'POST',
    body: JSON.stringify({ updates }),
  })
}

/**
 * Create a new menu sub-item.
 */
export async function createSubItem(input: CreateSwMenuItemSubInput): Promise<SwMenuItemSubDTO> {
  return fetchAPI<SwMenuItemSubDTO>('/sub-items', {
    base: API_BASE,
    withAuth: false,
    cache: 'no-cache',
    method: 'POST',
    body: JSON.stringify(input),
  })
}

/**
 * Batch update sortOrder for multiple sub-items.
 * Used for drag-and-drop reordering.
 */
export async function reorderSubItems(
  updates: Array<{ id: number; SubOrder: number }>
): Promise<void> {
  return fetchAPI<void>('/sub-items/reorder', {
    base: API_BASE,
    withAuth: false,
    cache: 'no-cache',
    method: 'POST',
    body: JSON.stringify({ updates }),
  })
}

// PATCH Requests - Additional

/**
 * Update an existing menu sub-item.
 */
export async function updateSubItem(
  id: number,
  input: UpdateSwMenuItemSubInput
): Promise<SwMenuItemSubDTO> {
  return fetchAPI<SwMenuItemSubDTO>(`/sub-items/${id}`, {
    base: API_BASE,
    withAuth: false,
    cache: 'no-cache',
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

// DELETE Requests - Additional

/**
 * Delete a menu sub-item.
 */
export async function deleteSubItem(id: number): Promise<void> {
  await fetchAPI<void>(`/sub-items/${id}`, { base: API_BASE, withAuth: false, cache: 'no-cache', method: 'DELETE' })
}

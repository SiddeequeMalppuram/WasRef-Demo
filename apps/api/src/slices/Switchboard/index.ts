//#region src/slices/Switchboard/index.ts
/**
 * This file exports the switchboard/menu management router and related types.
 * Provides RESTful endpoints for managing menu hierarchy (groups, items, sub-items).
 * Endpoints include CRUD operations and reordering capabilities for items and sub-items.
 * Types are re-exported for use in other parts of the application.
 */
//#endregion

import { Hono } from 'hono'
import { cacheStrategies } from '../../middleware/cache'
import {
  getSwMenuTree,
  getSwMenuGroups,
  getSwMenuItems,
  getItemById,
  getSubItemsByItemId,
  getSubItemById,
  createItem,
  updateItem,
  deleteItem,
  createSubItem,
  updateSubItem,
  deleteSubItem,
  createGroup,
  updateGroup,
  reorderItems,
  reorderSubItems,
  getGroupById,
} from './Switchboard.handlers.js'
import type { ApiResponse } from '../Abstracts/Aib.types.js'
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
} from './Switchboard.types.js'

export const swmenuRouter = new Hono()

// GET Routes

// GET /api/swmenu/groups - Get all menu groups
swmenuRouter.get('/groups', cacheStrategies.static, async (c) => {
  const data = await getSwMenuGroups()
  return c.json<ApiResponse<SwMenuGroupDTO[]>>({ success: true, data })
})

// GET /api/swmenu/groups/:id - Get single group
swmenuRouter.get('/groups/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const group = await getGroupById(id)

  if (!group) {
    return c.json<ApiResponse<never>>({ success: false, error: 'Not found' }, 404)
  }

  return c.json<ApiResponse<SwMenuGroupDTO>>({ success: true, data: group })
})

// POST /api/swmenu/groups - Create group
swmenuRouter.post('/groups', async (c) => {
  const body = await c.req.json<CreateSwMenuGroupInput>()

  // Validate required fields
  if (!body.GroupName) {
    return c.json<ApiResponse<never>>(
      { success: false, error: 'GroupName is required' },
      400
    )
  }

  const data = await createGroup(body)
  return c.json<ApiResponse<SwMenuGroupDTO>>({ success: true, data }, 201)
})

// PATCH /api/swmenu/groups/:id - Update group
swmenuRouter.patch('/groups/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const body = await c.req.json<{ GroupName?: string; GroupOrder?: number; GroupHref?: string | null }>()

  const data = await updateGroup(id, body)
  if (!data) {
    return c.json<ApiResponse<never>>({ success: false, error: 'Not found' }, 404)
  }

  return c.json<ApiResponse<SwMenuGroupDTO>>({ success: true, data })
})

// GET /api/swmenu - Get full menu tree, optionally filtered by groupId
swmenuRouter.get('/', cacheStrategies.static, async (c) => {
  const groupId = c.req.query('groupId')
  const data = await getSwMenuTree(groupId ? Number(groupId) : undefined)
  return c.json<ApiResponse<SwMenuGroupTreeDTO[]>>({ success: true, data })
})

// GET /api/swmenu/items - Get all items (flat list)
swmenuRouter.get('/items', cacheStrategies.static, async (c) => {
  const data = await getSwMenuItems()
  return c.json<ApiResponse<SwMenuItemDTO[]>>({ success: true, data })
})

// GET /api/swmenu/items/:id - Get single item
swmenuRouter.get('/items/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const item = await getItemById(id)

  if (!item) {
    return c.json<ApiResponse<never>>({ success: false, error: 'Not found' }, 404)
  }

  return c.json<ApiResponse<SwMenuItemDTO>>({ success: true, data: item })
})

// GET /api/swmenu/sub-items/:itemId - Get sub-items for a specific item
swmenuRouter.get('/sub-items/:itemId', async (c) => {
  const itemId = Number(c.req.param('itemId'))
  const data = await getSubItemsByItemId(itemId)
  return c.json<ApiResponse<SwMenuItemSubDTO[]>>({ success: true, data })
})

// GET /api/swmenu/sub-items/:id - Get single sub-item
swmenuRouter.get('/sub-items/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const subItem = await getSubItemById(id)

  if (!subItem) {
    return c.json<ApiResponse<never>>({ success: false, error: 'Not found' }, 404)
  }

  return c.json<ApiResponse<SwMenuItemSubDTO>>({ success: true, data: subItem })
})

// POST Routes

// POST /api/swmenu/items - Create item
swmenuRouter.post('/items', async (c) => {
  const body = await c.req.json<CreateSwMenuItemInput>()

  // Validate required fields
  if (!body.ItemLabel || !body.ItemIcon || !body.groupId) {
    return c.json<ApiResponse<never>>(
      { success: false, error: 'ItemLabel, ItemIcon, and groupId are required' },
      400
    )
  }

  const data = await createItem(body)
  return c.json<ApiResponse<SwMenuItemDTO>>({ success: true, data }, 201)
})

// POST /api/swmenu/items/reorder - Batch update sortOrder
swmenuRouter.post('/items/reorder', async (c) => {
  const body = await c.req.json<{ updates: Array<{ id: number; ItemOrder: number }> }>()

  // Validate input
  if (!Array.isArray(body.updates) || body.updates.length === 0) {
    return c.json<ApiResponse<never>>(
      { success: false, error: 'updates array is required' },
      400
    )
  }

  for (const update of body.updates) {
    if (typeof update.id !== 'number' || typeof update.ItemOrder !== 'number') {
      return c.json<ApiResponse<never>>(
        { success: false, error: 'Each update must have id and ItemOrder as numbers' },
        400
      )
    }
  }

  await reorderItems(body.updates)
  return c.json<ApiResponse<void>>({ success: true })
})

// POST /api/swmenu/sub-items - Create sub-item
swmenuRouter.post('/sub-items', async (c) => {
  const body = await c.req.json<CreateSwMenuItemSubInput>()

  // Validate required fields
  if (!body.Sublabel || !body.Subicon || !body.ItemID) {
    return c.json<ApiResponse<never>>(
      { success: false, error: 'Sublabel, Subicon, and ItemID are required' },
      400
    )
  }

  const data = await createSubItem(body)
  return c.json<ApiResponse<SwMenuItemSubDTO>>({ success: true, data }, 201)
})

// POST /api/swmenu/sub-items/reorder - Batch update sortOrder for sub-items
swmenuRouter.post('/sub-items/reorder', async (c) => {
  const body = await c.req.json<{ updates: Array<{ id: number; SubOrder: number }> }>()

  // Validate input
  if (!Array.isArray(body.updates) || body.updates.length === 0) {
    return c.json<ApiResponse<never>>(
      { success: false, error: 'updates array is required' },
      400
    )
  }

  for (const update of body.updates) {
    if (typeof update.id !== 'number' || typeof update.SubOrder !== 'number') {
      return c.json<ApiResponse<never>>(
        { success: false, error: 'Each update must have id and SubOrder as numbers' },
        400
      )
    }
  }

  await reorderSubItems(body.updates)
  return c.json<ApiResponse<void>>({ success: true })
})

// PATCH Routes

// PATCH /api/swmenu/items/:id - Update item
swmenuRouter.patch('/items/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const body = await c.req.json<UpdateSwMenuItemInput>()

  const data = await updateItem(id, body)
  if (!data) {
    return c.json<ApiResponse<never>>({ success: false, error: 'Not found' }, 404)
  }

  return c.json<ApiResponse<SwMenuItemDTO>>({ success: true, data })
})

// PATCH /api/swmenu/sub-items/:id - Update sub-item
swmenuRouter.patch('/sub-items/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const body = await c.req.json<UpdateSwMenuItemSubInput>()

  const data = await updateSubItem(id, body)
  if (!data) {
    return c.json<ApiResponse<never>>({ success: false, error: 'Not found' }, 404)
  }

  return c.json<ApiResponse<SwMenuItemSubDTO>>({ success: true, data })
})

// DELETE Routes

// DELETE /api/swmenu/items/:id - Delete item
swmenuRouter.delete('/items/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const deleted = await deleteItem(id)

  if (!deleted) {
    return c.json<ApiResponse<never>>({ success: false, error: 'Not found' }, 404)
  }

  return c.json<ApiResponse<{ id: number }>>({ success: true, data: { id } })
})

// DELETE /api/swmenu/sub-items/:id - Delete sub-item
swmenuRouter.delete('/sub-items/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const deleted = await deleteSubItem(id)

  if (!deleted) {
    return c.json<ApiResponse<never>>({ success: false, error: 'Not found' }, 404)
  }

  return c.json<ApiResponse<{ id: number }>>({ success: true, data: { id } })
})

// Type Exports

// Re-export types for consumers
export type {
  SwMenuGroupTreeDTO,
  SwMenuItemDTO,
  SwMenuItemSubDTO,
  CreateSwMenuItemInput,
  UpdateSwMenuItemInput,
  CreateSwMenuItemSubInput,
  UpdateSwMenuItemSubInput,
} from './Switchboard.types.js'
export type { ApiResponse } from '../Abstracts/Aib.types.js'

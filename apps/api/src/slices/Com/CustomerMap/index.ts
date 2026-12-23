//#region src/slices/Com/CustomerMap/index.ts
/**
 * This file exports the ComCustomerMap router.
 * Provides RESTful endpoints for saved personal map landmarks (Com_CustomerMap):
 * - GET /api/com-customer-map - List all saved maps
 * - GET /api/com-customer-map/:id - Get single saved map by ID
 * - POST /api/com-customer-map - Create saved map
 * - PATCH /api/com-customer-map/:id - Update saved map
 * - DELETE /api/com-customer-map/:id - Delete saved map
 */
//#endregion

import { Hono } from 'hono'
import { cacheStrategies } from '../../../middleware/cache'
import {
  getAllComCustomerMaps,
  getComCustomerMapById,
  createComCustomerMap,
  updateComCustomerMap,
  deleteComCustomerMap,
  resolveMapLink,
} from './CustomerMap.handlers.js'
import type { ApiResponse } from '../../Abstracts/Aib.types.js'
import type {
  ComCustomerMapDTO,
  CreateComCustomerMapInput,
  UpdateComCustomerMapInput,
  ResolveMapLinkInput,
  ResolveMapLinkResult,
} from './CustomerMap.types.js'

export const comCustomerMapRouter = new Hono()

function validCoord(value: unknown): value is string {
  const text = typeof value === 'string' ? value.trim() : ''
  return text.length > 0 && Number.isFinite(Number(text))
}

// GET /api/com-customer-map - List all saved maps
comCustomerMapRouter.get('/', cacheStrategies.user, async (c) => {
  try {
    const maps = await getAllComCustomerMaps()
    return c.json<ApiResponse<ComCustomerMapDTO[]>>({ success: true, data: maps })
  } catch (error) {
    console.error('Error fetching ComCustomerMaps:', error)
    throw error
  }
})

// GET /api/com-customer-map/:id - Get single saved map by ID
comCustomerMapRouter.get('/:id', async (c) => {
  const id = Number.parseInt(c.req.param('id'), 10)
  if (!Number.isInteger(id) || id < 1) {
    return c.json<ApiResponse<ComCustomerMapDTO>>(
      { success: false, error: 'Invalid map ID' },
      400,
    )
  }
  try {
    const map = await getComCustomerMapById(id)
    if (!map) {
      return c.json<ApiResponse<ComCustomerMapDTO>>(
        { success: false, error: 'Map not found' },
        404,
      )
    }
    return c.json<ApiResponse<ComCustomerMapDTO>>({ success: true, data: map })
  } catch (error) {
    console.error('Error fetching ComCustomerMap:', error)
    throw error
  }
})

// POST /api/com-customer-map - Create saved map
comCustomerMapRouter.post('/', cacheStrategies.noCache, async (c) => {
  let input: CreateComCustomerMapInput
  try {
    input = await c.req.json<CreateComCustomerMapInput>()
  } catch (error) {
    return c.json<ApiResponse<ComCustomerMapDTO>>(
      { success: false, error: error instanceof Error ? error.message : 'Invalid JSON body' },
      400,
    )
  }

  const mapName = typeof input?.mapName === 'string' ? input.mapName.trim() : ''
  if (!mapName) {
    return c.json<ApiResponse<ComCustomerMapDTO>>(
      { success: false, error: 'mapName is required' },
      400,
    )
  }
  if (!validCoord(input?.latitude) || !validCoord(input?.longitude)) {
    return c.json<ApiResponse<ComCustomerMapDTO>>(
      { success: false, error: 'latitude and longitude are required numbers' },
      400,
    )
  }

  try {
    const created = await createComCustomerMap({
      mapName,
      latitude: String(input.latitude).trim(),
      longitude: String(input.longitude).trim(),
    })
    return c.json<ApiResponse<ComCustomerMapDTO>>({ success: true, data: created }, 201)
  } catch (error) {
    console.error('Error creating ComCustomerMap:', error)
    throw error
  }
})

// POST /api/com-customer-map/resolve-link - Expand a shared Google Maps link to coordinates
comCustomerMapRouter.post('/resolve-link', cacheStrategies.noCache, async (c) => {
  let input: ResolveMapLinkInput
  try {
    input = await c.req.json<ResolveMapLinkInput>()
  } catch (error) {
    return c.json<ApiResponse<ResolveMapLinkResult>>(
      { success: false, error: error instanceof Error ? error.message : 'Invalid JSON body' },
      400,
    )
  }
  const url = typeof input?.url === 'string' ? input.url.trim() : ''
  if (!url || !/^https?:\/\//i.test(url)) {
    return c.json<ApiResponse<ResolveMapLinkResult>>(
      { success: false, error: 'url is required (https://…)' },
      400,
    )
  }
  try {
    const result = await resolveMapLink(url)
    if (!result) {
      return c.json<ApiResponse<ResolveMapLinkResult>>(
        { success: false, error: 'Could not find coordinates in that map link' },
        422,
      )
    }
    return c.json<ApiResponse<ResolveMapLinkResult>>({ success: true, data: result })
  } catch (error) {
    console.error('Error resolving map link:', error)
    throw error
  }
})

// PATCH /api/com-customer-map/:id - Update saved map
comCustomerMapRouter.patch('/:id', cacheStrategies.noCache, async (c) => {
  const id = Number.parseInt(c.req.param('id'), 10)
  if (!Number.isInteger(id) || id < 1) {
    return c.json<ApiResponse<ComCustomerMapDTO>>(
      { success: false, error: 'Invalid map ID' },
      400,
    )
  }

  let input: UpdateComCustomerMapInput
  try {
    input = await c.req.json<UpdateComCustomerMapInput>()
  } catch (error) {
    return c.json<ApiResponse<ComCustomerMapDTO>>(
      { success: false, error: error instanceof Error ? error.message : 'Invalid JSON body' },
      400,
    )
  }

  const updates: UpdateComCustomerMapInput = {}
  if (input?.mapName !== undefined) {
    const mapName = typeof input.mapName === 'string' ? input.mapName.trim() : ''
    if (!mapName) {
      return c.json<ApiResponse<ComCustomerMapDTO>>(
        { success: false, error: 'mapName cannot be empty' },
        400,
      )
    }
    updates.mapName = mapName
  }
  if (input?.latitude !== undefined) {
    if (!validCoord(input.latitude)) {
      return c.json<ApiResponse<ComCustomerMapDTO>>(
        { success: false, error: 'latitude must be a number' },
        400,
      )
    }
    updates.latitude = String(input.latitude).trim()
  }
  if (input?.longitude !== undefined) {
    if (!validCoord(input.longitude)) {
      return c.json<ApiResponse<ComCustomerMapDTO>>(
        { success: false, error: 'longitude must be a number' },
        400,
      )
    }
    updates.longitude = String(input.longitude).trim()
  }

  try {
    const updated = await updateComCustomerMap(id, updates)
    if (!updated) {
      return c.json<ApiResponse<ComCustomerMapDTO>>(
        { success: false, error: 'Map not found' },
        404,
      )
    }
    return c.json<ApiResponse<ComCustomerMapDTO>>({ success: true, data: updated })
  } catch (error) {
    console.error('Error updating ComCustomerMap:', error)
    throw error
  }
})

// DELETE /api/com-customer-map/:id - Delete saved map
comCustomerMapRouter.delete('/:id', async (c) => {
  const id = Number.parseInt(c.req.param('id'), 10)
  if (!Number.isInteger(id) || id < 1) {
    return c.json<ApiResponse<{ id: number }>>(
      { success: false, error: 'Invalid map ID' },
      400,
    )
  }
  try {
    const deleted = await deleteComCustomerMap(id)
    if (!deleted) {
      return c.json<ApiResponse<{ id: number }>>(
        { success: false, error: 'Map not found' },
        404,
      )
    }
    return c.json<ApiResponse<{ id: number }>>({ success: true, data: { id } })
  } catch (error) {
    console.error('Error deleting ComCustomerMap:', error)
    throw error
  }
})

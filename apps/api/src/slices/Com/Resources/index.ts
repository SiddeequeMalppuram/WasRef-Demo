//#region src/slices/Com/Resources/index.ts
/**
 * This file exports the ComResources management router and related types.
 * Provides RESTful endpoints for ComResources CRUD operations.
 * Endpoints:
 * - GET /api/com-resources - List resources with optional filtering and sorting
 * - GET /api/com-resources/:id - Get single resource by ID
 * - POST /api/com-resources - Create new resource
 * - PATCH /api/com-resources/:id - Update existing resource
 * - DELETE /api/com-resources/:id - Delete resource
 */
//#endregion

import { Hono } from 'hono'
import {
  getComResources,
  getComResourceById,
  createComResource,
  updateComResource,
  deleteComResource,
} from './Resources.handlers.js'
import type { ApiResponse } from '../../Abstracts/Aib.types.js'
import type {
  ComResourceDTO,
  CreateComResourceInput,
  UpdateComResourceInput,
} from './Resources.types.js'

export const comResourcesRouter = new Hono()

// GET /api/com-resources - List all resources
comResourcesRouter.get('/', async (c) => {
  try {
    const search = c.req.query('search')
    const sort = c.req.query('sort') as 'resourceName' | 'salary' | 'total' | undefined
    const order = c.req.query('order') as 'asc' | 'desc' | undefined

    const resources = await getComResources({ search, sort, order })
    return c.json<ApiResponse<ComResourceDTO[]>>({ success: true, data: resources })
  } catch (error) {
    console.error('Error fetching ComResources:', error)
    return c.json<ApiResponse<ComResourceDTO[]>>(
      { success: false, error: 'Failed to fetch resources' },
      500
    )
  }
})

// GET /api/com-resources/:id - Get single resource by ID
comResourcesRouter.get('/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<ComResourceDTO>>(
        { success: false, error: 'Invalid resource ID' },
        400
      )
    }

    const resource = await getComResourceById(id)
    if (!resource) {
      return c.json<ApiResponse<ComResourceDTO>>(
        { success: false, error: 'Resource not found' },
        404
      )
    }

    return c.json<ApiResponse<ComResourceDTO>>({ success: true, data: resource })
  } catch (error) {
    console.error('Error fetching ComResource:', error)
    return c.json<ApiResponse<ComResourceDTO>>(
      { success: false, error: 'Failed to fetch resource' },
      500
    )
  }
})

// POST /api/com-resources - Create new resource
comResourcesRouter.post('/', async (c) => {
  try {
    const input = await c.req.json<CreateComResourceInput>()

    // Basic validation
    if (!input.resourceName) {
      return c.json<ApiResponse<ComResourceDTO>>(
        { success: false, error: 'resourceName is required' },
        400
      )
    }

    const created = await createComResource(input)
    return c.json<ApiResponse<ComResourceDTO>>({ success: true, data: created }, 201)
  } catch (error) {
    console.error('Error creating ComResource:', error)
    return c.json<ApiResponse<ComResourceDTO>>(
      { success: false, error: 'Failed to create resource' },
      500
    )
  }
})

// PATCH /api/com-resources/:id - Update existing resource
comResourcesRouter.patch('/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<ComResourceDTO>>(
        { success: false, error: 'Invalid resource ID' },
        400
      )
    }

    const input = await c.req.json<UpdateComResourceInput>()
    const updated = await updateComResource(id, input)

    if (!updated) {
      return c.json<ApiResponse<ComResourceDTO>>(
        { success: false, error: 'Resource not found' },
        404
      )
    }

    return c.json<ApiResponse<ComResourceDTO>>({ success: true, data: updated })
  } catch (error) {
    console.error('Error updating ComResource:', error)
    return c.json<ApiResponse<ComResourceDTO>>(
      { success: false, error: 'Failed to update resource' },
      500
    )
  }
})

// DELETE /api/com-resources/:id - Delete resource
comResourcesRouter.delete('/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<{ id: number }>>(
        { success: false, error: 'Invalid resource ID' },
        400
      )
    }

    const deleted = await deleteComResource(id)
    if (!deleted) {
      return c.json<ApiResponse<{ id: number }>>(
        { success: false, error: 'Resource not found' },
        404
      )
    }

    return c.json<ApiResponse<{ id: number }>>({ success: true, data: { id } })
  } catch (error) {
    console.error('Error deleting ComResource:', error)
    return c.json<ApiResponse<{ id: number }>>(
      { success: false, error: 'Failed to delete resource' },
      500
    )
  }
})

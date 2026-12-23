//#region src/slices/Bulk_Prod/index.ts
/**
 * This file exports the Bulk Product management router and related types.
 * Provides RESTful endpoints for Bulk Product CRUD operations.
 * Endpoints:
 * - GET /api/bulk-prod-products - List bulk products with optional filtering and sorting
 * - GET /api/bulk-prod-products/:id - Get single bulk product by ID
 * - POST /api/bulk-prod-products - Create new bulk product
 * - PATCH /api/bulk-prod-products/:id - Update existing bulk product
 * - DELETE /api/bulk-prod-products/:id - Delete bulk product
 * - Similar endpoints for Categories, Items, and Images
 */
//#endregion

import { Hono } from 'hono'
import {
  getBulkProdProducts,
  getBulkProdProductById,
  createBulkProdProduct,
  updateBulkProdProduct,
  deleteBulkProdProduct,
  getBulkProdCategories,
  getBulkProdCategoryById,
  createBulkProdCategory,
  updateBulkProdCategory,
  deleteBulkProdCategory,
  getBulkProdItems,
  getBulkProdItemById,
  createBulkProdItem,
  updateBulkProdItem,
  deleteBulkProdItem,
  getBulkProdImagesByProductId,
  getBulkProdImageById,
  createBulkProdImage,
  updateBulkProdImage,
  deleteBulkProdImage,
} from './Bulk_Prod.handlers.js'
import type { ApiResponse } from '../Abstracts/Aib.types.js'
import type {
  BulkProdProductDTO,
  CreateBulkProdProductInput,
  UpdateBulkProdProductInput,
  BulkProdProductQueryParams,
  BulkProdCategoryDTO,
  CreateBulkProdCategoryInput,
  UpdateBulkProdCategoryInput,
  BulkProdCategoryQueryParams,
  BulkProdItemDTO,
  CreateBulkProdItemInput,
  UpdateBulkProdItemInput,
  BulkProdItemQueryParams,
  BulkProdImageDTO,
  CreateBulkProdImageInput,
  UpdateBulkProdImageInput,
} from './Bulk_Prod.types.js'

export const bulkProdProductRouter = new Hono()

// ── Product Endpoints ─────────────────────────────────────────────────────────

// GET /api/bulk-prod-products - List all bulk products
bulkProdProductRouter.get('/', async (c) => {
  try {
    const search = c.req.query('search')
    const sort = c.req.query('sort') as BulkProdProductQueryParams['sort'] | undefined
    const order = c.req.query('order') as 'asc' | 'desc' | undefined

    const products = await getBulkProdProducts({ search, sort, order })
    return c.json<ApiResponse<BulkProdProductDTO[]>>({ success: true, data: products })
  } catch (error) {
    console.error('Error fetching BulkProdProducts:', error)
    return c.json<ApiResponse<BulkProdProductDTO[]>>(
      { success: false, error: 'Failed to fetch bulk products' },
      500
    )
  }
})

// POST /api/bulk-prod-products - Create new bulk product
bulkProdProductRouter.post('/', async (c) => {
  try {
    const input: CreateBulkProdProductInput = await c.req.json()
    const product = await createBulkProdProduct(input)
    return c.json<ApiResponse<BulkProdProductDTO>>({ success: true, data: product })
  } catch (error) {
    console.error('Error creating BulkProdProduct:', error)
    return c.json<ApiResponse<BulkProdProductDTO>>(
      { success: false, error: 'Failed to create bulk product' },
      500
    )
  }
})

// ── Category Endpoints ────────────────────────────────────────────────────────

// GET /api/bulk-prod-products/categories - List all bulk categories
bulkProdProductRouter.get('/categories', async (c) => {
  try {
    const search = c.req.query('search')
    const sort = c.req.query('sort') as BulkProdCategoryQueryParams['sort'] | undefined
    const order = c.req.query('order') as 'asc' | 'desc' | undefined

    const categories = await getBulkProdCategories({ search, sort, order })
    return c.json<ApiResponse<BulkProdCategoryDTO[]>>({ success: true, data: categories })
  } catch (error) {
    console.error('Error fetching BulkProdCategories:', error)
    return c.json<ApiResponse<BulkProdCategoryDTO[]>>(
      { success: false, error: 'Failed to fetch bulk categories' },
      500
    )
  }
})

// GET /api/bulk-prod-products/categories/:id - Get single bulk category by ID
bulkProdProductRouter.get('/categories/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<BulkProdCategoryDTO>>(
        { success: false, error: 'Invalid bulk category ID' },
        400
      )
    }

    const category = await getBulkProdCategoryById(id)
    if (!category) {
      return c.json<ApiResponse<BulkProdCategoryDTO>>(
        { success: false, error: 'Bulk category not found' },
        404
      )
    }

    return c.json<ApiResponse<BulkProdCategoryDTO>>({ success: true, data: category })
  } catch (error) {
    console.error('Error fetching BulkProdCategory:', error)
    return c.json<ApiResponse<BulkProdCategoryDTO>>(
      { success: false, error: 'Failed to fetch bulk category' },
      500
    )
  }
})

// POST /api/bulk-prod-products/categories - Create new bulk category
bulkProdProductRouter.post('/categories', async (c) => {
  try {
    const input: CreateBulkProdCategoryInput = await c.req.json()
    const category = await createBulkProdCategory(input)
    return c.json<ApiResponse<BulkProdCategoryDTO>>({ success: true, data: category })
  } catch (error) {
    console.error('Error creating BulkProdCategory:', error)
    return c.json<ApiResponse<BulkProdCategoryDTO>>(
      { success: false, error: 'Failed to create bulk category' },
      500
    )
  }
})

// PATCH /api/bulk-prod-products/categories/:id - Update existing bulk category
bulkProdProductRouter.patch('/categories/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<BulkProdCategoryDTO>>(
        { success: false, error: 'Invalid bulk category ID' },
        400
      )
    }

    const input: UpdateBulkProdCategoryInput = await c.req.json()
    const category = await updateBulkProdCategory(id, input)

    if (!category) {
      return c.json<ApiResponse<BulkProdCategoryDTO>>(
        { success: false, error: 'Bulk category not found' },
        404
      )
    }

    return c.json<ApiResponse<BulkProdCategoryDTO>>({ success: true, data: category })
  } catch (error) {
    console.error('Error updating BulkProdCategory:', error)
    return c.json<ApiResponse<BulkProdCategoryDTO>>(
      { success: false, error: 'Failed to update bulk category' },
      500
    )
  }
})

// DELETE /api/bulk-prod-products/categories/:id - Delete bulk category
bulkProdProductRouter.delete('/categories/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<null>>(
        { success: false, error: 'Invalid bulk category ID' },
        400
      )
    }

    await deleteBulkProdCategory(id)
    return c.json<ApiResponse<null>>({ success: true, data: null })
  } catch (error) {
    console.error('Error deleting BulkProdCategory:', error)
    return c.json<ApiResponse<null>>(
      { success: false, error: 'Failed to delete bulk category' },
      500
    )
  }
})

// ── Item Endpoints ────────────────────────────────────────────────────────────

// GET /api/bulk-prod-products/items - List all bulk items
bulkProdProductRouter.get('/items', async (c) => {
  try {
    const search = c.req.query('search')
    const sort = c.req.query('sort') as BulkProdItemQueryParams['sort'] | undefined
    const order = c.req.query('order') as 'asc' | 'desc' | undefined

    const items = await getBulkProdItems({ search, sort, order })
    return c.json<ApiResponse<BulkProdItemDTO[]>>({ success: true, data: items })
  } catch (error) {
    console.error('Error fetching BulkProdItems:', error)
    return c.json<ApiResponse<BulkProdItemDTO[]>>(
      { success: false, error: 'Failed to fetch bulk items' },
      500
    )
  }
})

// GET /api/bulk-prod-products/items/:id - Get single bulk item by ID
bulkProdProductRouter.get('/items/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<BulkProdItemDTO>>(
        { success: false, error: 'Invalid bulk item ID' },
        400
      )
    }

    const item = await getBulkProdItemById(id)
    if (!item) {
      return c.json<ApiResponse<BulkProdItemDTO>>(
        { success: false, error: 'Bulk item not found' },
        404
      )
    }

    return c.json<ApiResponse<BulkProdItemDTO>>({ success: true, data: item })
  } catch (error) {
    console.error('Error fetching BulkProdItem:', error)
    return c.json<ApiResponse<BulkProdItemDTO>>(
      { success: false, error: 'Failed to fetch bulk item' },
      500
    )
  }
})

// POST /api/bulk-prod-products/items - Create new bulk item
bulkProdProductRouter.post('/items', async (c) => {
  try {
    const input: CreateBulkProdItemInput = await c.req.json()
    const item = await createBulkProdItem(input)
    return c.json<ApiResponse<BulkProdItemDTO>>({ success: true, data: item })
  } catch (error) {
    console.error('Error creating BulkProdItem:', error)
    return c.json<ApiResponse<BulkProdItemDTO>>(
      { success: false, error: 'Failed to create bulk item' },
      500
    )
  }
})

// PATCH /api/bulk-prod-products/items/:id - Update existing bulk item
bulkProdProductRouter.patch('/items/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<BulkProdItemDTO>>(
        { success: false, error: 'Invalid bulk item ID' },
        400
      )
    }

    const input: UpdateBulkProdItemInput = await c.req.json()
    const item = await updateBulkProdItem(id, input)

    if (!item) {
      return c.json<ApiResponse<BulkProdItemDTO>>(
        { success: false, error: 'Bulk item not found' },
        404
      )
    }

    return c.json<ApiResponse<BulkProdItemDTO>>({ success: true, data: item })
  } catch (error) {
    console.error('Error updating BulkProdItem:', error)
    return c.json<ApiResponse<BulkProdItemDTO>>(
      { success: false, error: 'Failed to update bulk item' },
      500
    )
  }
})

// DELETE /api/bulk-prod-products/items/:id - Delete bulk item
bulkProdProductRouter.delete('/items/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<null>>(
        { success: false, error: 'Invalid bulk item ID' },
        400
      )
    }

    await deleteBulkProdItem(id)
    return c.json<ApiResponse<null>>({ success: true, data: null })
  } catch (error) {
    console.error('Error deleting BulkProdItem:', error)
    return c.json<ApiResponse<null>>(
      { success: false, error: 'Failed to delete bulk item' },
      500
    )
  }
})

// ── Image Endpoints ────────────────────────────────────────────────────────────

// GET /api/bulk-prod-products/images/:idProduct - Get images for a bulk product
bulkProdProductRouter.get('/images/:idProduct', async (c) => {
  try {
    const idProduct = parseInt(c.req.param('idProduct'))
    if (isNaN(idProduct)) {
      return c.json<ApiResponse<BulkProdImageDTO[]>>(
        { success: false, error: 'Invalid bulk product ID' },
        400
      )
    }

    const images = await getBulkProdImagesByProductId(idProduct)
    return c.json<ApiResponse<BulkProdImageDTO[]>>({ success: true, data: images })
  } catch (error) {
    console.error('Error fetching BulkProdImages:', error)
    return c.json<ApiResponse<BulkProdImageDTO[]>>(
      { success: false, error: 'Failed to fetch bulk images' },
      500
    )
  }
})

// GET /api/bulk-prod-products/images/single/:id - Get single bulk image by ID
bulkProdProductRouter.get('/images/single/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<BulkProdImageDTO>>(
        { success: false, error: 'Invalid bulk image ID' },
        400
      )
    }

    const image = await getBulkProdImageById(id)
    if (!image) {
      return c.json<ApiResponse<BulkProdImageDTO>>(
        { success: false, error: 'Bulk image not found' },
        404
      )
    }

    return c.json<ApiResponse<BulkProdImageDTO>>({ success: true, data: image })
  } catch (error) {
    console.error('Error fetching BulkProdImage:', error)
    return c.json<ApiResponse<BulkProdImageDTO>>(
      { success: false, error: 'Failed to fetch bulk image' },
      500
    )
  }
})

// POST /api/bulk-prod-products/images - Create new bulk image
bulkProdProductRouter.post('/images', async (c) => {
  try {
    const input: CreateBulkProdImageInput = await c.req.json()
    const image = await createBulkProdImage(input)
    return c.json<ApiResponse<BulkProdImageDTO>>({ success: true, data: image })
  } catch (error) {
    console.error('Error creating BulkProdImage:', error)
    return c.json<ApiResponse<BulkProdImageDTO>>(
      { success: false, error: 'Failed to create bulk image' },
      500
    )
  }
})

// PATCH /api/bulk-prod-products/images/:id - Update existing bulk image
bulkProdProductRouter.patch('/images/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<BulkProdImageDTO>>(
        { success: false, error: 'Invalid bulk image ID' },
        400
      )
    }

    const input: UpdateBulkProdImageInput = await c.req.json()
    const image = await updateBulkProdImage(id, input)

    if (!image) {
      return c.json<ApiResponse<BulkProdImageDTO>>(
        { success: false, error: 'Bulk image not found' },
        404
      )
    }

    return c.json<ApiResponse<BulkProdImageDTO>>({ success: true, data: image })
  } catch (error) {
    console.error('Error updating BulkProdImage:', error)
    return c.json<ApiResponse<BulkProdImageDTO>>(
      { success: false, error: 'Failed to update bulk image' },
      500
    )
  }
})

// DELETE /api/bulk-prod-products/images/:id - Delete bulk image
bulkProdProductRouter.delete('/images/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<null>>(
        { success: false, error: 'Invalid bulk image ID' },
        400
      )
    }

    await deleteBulkProdImage(id)
    return c.json<ApiResponse<null>>({ success: true, data: null })
  } catch (error) {
    console.error('Error deleting BulkProdImage:', error)
    return c.json<ApiResponse<null>>(
      { success: false, error: 'Failed to delete bulk image' },
      500
    )
  }
})

// ── Product ID-based Endpoints (must come last) ────────────────────────

// GET /api/bulk-prod-products/:id - Get single bulk product by ID
bulkProdProductRouter.get('/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<BulkProdProductDTO>>(
        { success: false, error: 'Invalid bulk product ID' },
        400
      )
    }

    const product = await getBulkProdProductById(id)
    if (!product) {
      return c.json<ApiResponse<BulkProdProductDTO>>(
        { success: false, error: 'Bulk product not found' },
        404
      )
    }

    return c.json<ApiResponse<BulkProdProductDTO>>({ success: true, data: product })
  } catch (error) {
    console.error('Error fetching BulkProdProduct:', error)
    return c.json<ApiResponse<BulkProdProductDTO>>(
      { success: false, error: 'Failed to fetch bulk product' },
      500
    )
  }
})

// PATCH /api/bulk-prod-products/:id - Update existing bulk product
bulkProdProductRouter.patch('/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<BulkProdProductDTO>>(
        { success: false, error: 'Invalid bulk product ID' },
        400
      )
    }

    const input: UpdateBulkProdProductInput = await c.req.json()
    const product = await updateBulkProdProduct(id, input)

    if (!product) {
      return c.json<ApiResponse<BulkProdProductDTO>>(
        { success: false, error: 'Bulk product not found' },
        404
      )
    }

    return c.json<ApiResponse<BulkProdProductDTO>>({ success: true, data: product })
  } catch (error) {
    console.error('Error updating BulkProdProduct:', error)
    return c.json<ApiResponse<BulkProdProductDTO>>(
      { success: false, error: 'Failed to update bulk product' },
      500
    )
  }
})

// DELETE /api/bulk-prod-products/:id - Delete bulk product
bulkProdProductRouter.delete('/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<null>>(
        { success: false, error: 'Invalid bulk product ID' },
        400
      )
    }

    await deleteBulkProdProduct(id)
    return c.json<ApiResponse<null>>({ success: true, data: null })
  } catch (error) {
    console.error('Error deleting BulkProdProduct:', error)
    return c.json<ApiResponse<null>>(
      { success: false, error: 'Failed to delete bulk product' },
      500
    )
  }
})

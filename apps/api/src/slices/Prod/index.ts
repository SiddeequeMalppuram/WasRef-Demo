//#region src/slices/Prod/index.ts
/**
 * This file exports the Product management router and related types.
 * Provides RESTful endpoints for Product CRUD operations.
 * Endpoints:
 * - GET /api/prod-products - List products with optional filtering and sorting
 * - GET /api/prod-products/:id - Get single product by ID
 * - POST /api/prod-products - Create new product
 * - PATCH /api/prod-products/:id - Update existing product
 * - DELETE /api/prod-products/:id - Delete product
 * - Similar endpoints for Categories, Items, and Images
 */
//#endregion

import { Hono } from 'hono'
import { cacheStrategies } from '../../middleware/cache'
import { cacheResponse } from '../../middleware/memory-cache'
import { metrics } from '../../telemetry/metrics.js'
import {
  getProdProducts,
  getProdProductById,
  createProdProduct,
  updateProdProduct,
  deleteProdProduct,
  getProdCategories,
  getProdCategoryById,
  createProdCategory,
  updateProdCategory,
  deleteProdCategory,
  getProdItems,
  getProdItemById,
  createProdItem,
  updateProdItem,
  deleteProdItem,
  getProdImagesByProductId,
  getProdImageById,
  createProdImage,
  updateProdImage,
  deleteProdImage,
  getProdMarginProducts,
  getProdMarginProductById,
  getProdMarginProductByIdProduct,
} from './Prod.handlers.js'
import type { ApiResponse } from '../Abstracts/Aib.types.js'
import type {
  ProdProductDTO,
  CreateProdProductInput,
  UpdateProdProductInput,
  ProdProductQueryParams,
  ProdCategoryDTO,
  CreateProdCategoryInput,
  UpdateProdCategoryInput,
  ProdCategoryQueryParams,
  ProdItemDTO,
  CreateProdItemInput,
  UpdateProdItemInput,
  ProdItemQueryParams,
  ProdImageDTO,
  CreateProdImageInput,
  UpdateProdImageInput,
  ProdMarginProductDTO,
} from './Prod.types.js'

export const prodProductRouter = new Hono()

// ── Product Endpoints ─────────────────────────────────────────────────────────

// GET /api/prod-products - List all products
prodProductRouter.get('/', cacheStrategies.static, async (c) => {
  try {
    const search = c.req.query('search')
    const sort = c.req.query('sort') as ProdProductQueryParams['sort'] | undefined
    const order = c.req.query('order') as 'asc' | 'desc' | undefined

    const products = await getProdProducts({ search, sort, order })
    return c.json<ApiResponse<ProdProductDTO[]>>({ success: true, data: products })
  } catch (error) {
    console.error('Error fetching ProdProducts:', error)
    return c.json<ApiResponse<ProdProductDTO[]>>(
      { success: false, error: 'Failed to fetch products' },
      500
    )
  }
})

// GET /api/prod-products/margin - List products from Prod_Margin view
prodProductRouter.get('/margin', async (c) => {
  try {
    const search = c.req.query('search')
    const products = await getProdMarginProducts(search || undefined)
    return c.json<ApiResponse<ProdMarginProductDTO[]>>({ success: true, data: products as any })
  } catch (error) {
    console.error('Error fetching Prod_Margin view:', error)
    return c.json<ApiResponse<ProdMarginProductDTO[]>>(
      { success: false, error: 'Failed to fetch margin products' },
      500
    )
  }
})

// GET /api/prod-products/margin/:idP - Get single product from Prod_Margin view by IDP
prodProductRouter.get('/margin/:idP', async (c) => {
  try {
    const idP = parseInt(c.req.param('idP'))
    const product = await getProdMarginProductById(idP)
    if (!product) {
      return c.json<ApiResponse<null>>({ success: false, error: 'Product not found' }, 404)
    }
    return c.json<ApiResponse<ProdMarginProductDTO>>({ success: true, data: product as any })
  } catch (error) {
    console.error('Error fetching Prod_Margin product:', error)
    return c.json<ApiResponse<null>>(
      { success: false, error: 'Failed to fetch margin product' },
      500
    )
  }
})

// GET /api/prod-products/margin/by-id-product/:idProduct - Get single product from Prod_Margin view by IDProduct
prodProductRouter.get('/margin/by-id-product/:idProduct', async (c) => {
  try {
    const idProduct = parseInt(c.req.param('idProduct'))
    const product = await getProdMarginProductByIdProduct(idProduct)
    if (!product) {
      return c.json<ApiResponse<null>>({ success: false, error: 'Product not found' }, 404)
    }
    return c.json<ApiResponse<ProdMarginProductDTO>>({ success: true, data: product as any })
  } catch (error) {
    console.error('Error fetching Prod_Margin product by IDProduct:', error)
    return c.json<ApiResponse<null>>(
      { success: false, error: 'Failed to fetch margin product' },
      500
    )
  }
})

// POST /api/prod-products - Create new product
prodProductRouter.post('/', async (c) => {
  try {
    const input: CreateProdProductInput = await c.req.json()
    const product = await createProdProduct(input)
    metrics.productsCreated.inc()
    return c.json<ApiResponse<ProdProductDTO>>({ success: true, data: product })
  } catch (error) {
    console.error('Error creating ProdProduct:', error)
    return c.json<ApiResponse<ProdProductDTO>>(
      { success: false, error: 'Failed to create product' },
      500
    )
  }
})

// ── Category Endpoints ────────────────────────────────────────────────────────

// GET /api/prod-products/categories - List all categories
prodProductRouter.get('/categories', async (c) => {
  try {
    const search = c.req.query('search')
    const sort = c.req.query('sort') as ProdCategoryQueryParams['sort'] | undefined
    const order = c.req.query('order') as 'asc' | 'desc' | undefined

    const categories = await getProdCategories({ search, sort, order })
    return c.json<ApiResponse<ProdCategoryDTO[]>>({ success: true, data: categories })
  } catch (error) {
    console.error('Error fetching ProdCategories:', error)
    return c.json<ApiResponse<ProdCategoryDTO[]>>(
      { success: false, error: 'Failed to fetch categories' },
      500
    )
  }
})

// GET /api/prod-products/categories/:id - Get single category by ID
prodProductRouter.get('/categories/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<ProdCategoryDTO>>(
        { success: false, error: 'Invalid category ID' },
        400
      )
    }

    const category = await getProdCategoryById(id)
    if (!category) {
      return c.json<ApiResponse<ProdCategoryDTO>>(
        { success: false, error: 'Category not found' },
        404
      )
    }

    return c.json<ApiResponse<ProdCategoryDTO>>({ success: true, data: category })
  } catch (error) {
    console.error('Error fetching ProdCategory:', error)
    return c.json<ApiResponse<ProdCategoryDTO>>(
      { success: false, error: 'Failed to fetch category' },
      500
    )
  }
})

// POST /api/prod-products/categories - Create new category
prodProductRouter.post('/categories', async (c) => {
  try {
    const input: CreateProdCategoryInput = await c.req.json()
    const category = await createProdCategory(input)
    return c.json<ApiResponse<ProdCategoryDTO>>({ success: true, data: category })
  } catch (error) {
    console.error('Error creating ProdCategory:', error)
    return c.json<ApiResponse<ProdCategoryDTO>>(
      { success: false, error: 'Failed to create category' },
      500
    )
  }
})

// PATCH /api/prod-products/categories/:id - Update existing category
prodProductRouter.patch('/categories/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<ProdCategoryDTO>>(
        { success: false, error: 'Invalid category ID' },
        400
      )
    }

    const input: UpdateProdCategoryInput = await c.req.json()
    const category = await updateProdCategory(id, input)

    if (!category) {
      return c.json<ApiResponse<ProdCategoryDTO>>(
        { success: false, error: 'Category not found' },
        404
      )
    }

    return c.json<ApiResponse<ProdCategoryDTO>>({ success: true, data: category })
  } catch (error) {
    console.error('Error updating ProdCategory:', error)
    return c.json<ApiResponse<ProdCategoryDTO>>(
      { success: false, error: 'Failed to update category' },
      500
    )
  }
})

// DELETE /api/prod-products/categories/:id - Delete category
prodProductRouter.delete('/categories/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<null>>(
        { success: false, error: 'Invalid category ID' },
        400
      )
    }

    await deleteProdCategory(id)
    return c.json<ApiResponse<null>>({ success: true, data: null })
  } catch (error) {
    console.error('Error deleting ProdCategory:', error)
    return c.json<ApiResponse<null>>(
      { success: false, error: 'Failed to delete category' },
      500
    )
  }
})

// ── Item Endpoints ────────────────────────────────────────────────────────────

// GET /api/prod-products/items - List all items
prodProductRouter.get('/items', async (c) => {
  try {
    const search = c.req.query('search')
    const sort = c.req.query('sort') as ProdItemQueryParams['sort'] | undefined
    const order = c.req.query('order') as 'asc' | 'desc' | undefined

    const items = await getProdItems({ search, sort, order })
    return c.json<ApiResponse<ProdItemDTO[]>>({ success: true, data: items })
  } catch (error) {
    console.error('Error fetching ProdItems:', error)
    return c.json<ApiResponse<ProdItemDTO[]>>(
      { success: false, error: 'Failed to fetch items' },
      500
    )
  }
})

// GET /api/prod-products/items/:id - Get single item by ID
prodProductRouter.get('/items/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<ProdItemDTO>>(
        { success: false, error: 'Invalid item ID' },
        400
      )
    }

    const item = await getProdItemById(id)
    if (!item) {
      return c.json<ApiResponse<ProdItemDTO>>(
        { success: false, error: 'Item not found' },
        404
      )
    }

    return c.json<ApiResponse<ProdItemDTO>>({ success: true, data: item })
  } catch (error) {
    console.error('Error fetching ProdItem:', error)
    return c.json<ApiResponse<ProdItemDTO>>(
      { success: false, error: 'Failed to fetch item' },
      500
    )
  }
})

// POST /api/prod-products/items - Create new item
prodProductRouter.post('/items', async (c) => {
  try {
    const input: CreateProdItemInput = await c.req.json()
    const item = await createProdItem(input)
    return c.json<ApiResponse<ProdItemDTO>>({ success: true, data: item })
  } catch (error) {
    console.error('Error creating ProdItem:', error)
    return c.json<ApiResponse<ProdItemDTO>>(
      { success: false, error: 'Failed to create item' },
      500
    )
  }
})

// PATCH /api/prod-products/items/:id - Update existing item
prodProductRouter.patch('/items/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<ProdItemDTO>>(
        { success: false, error: 'Invalid item ID' },
        400
      )
    }

    const input: UpdateProdItemInput = await c.req.json()
    const item = await updateProdItem(id, input)

    if (!item) {
      return c.json<ApiResponse<ProdItemDTO>>(
        { success: false, error: 'Item not found' },
        404
      )
    }

    return c.json<ApiResponse<ProdItemDTO>>({ success: true, data: item })
  } catch (error) {
    console.error('Error updating ProdItem:', error)
    return c.json<ApiResponse<ProdItemDTO>>(
      { success: false, error: 'Failed to update item' },
      500
    )
  }
})

// DELETE /api/prod-products/items/:id - Delete item
prodProductRouter.delete('/items/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<null>>(
        { success: false, error: 'Invalid item ID' },
        400
      )
    }

    await deleteProdItem(id)
    return c.json<ApiResponse<null>>({ success: true, data: null })
  } catch (error) {
    console.error('Error deleting ProdItem:', error)
    return c.json<ApiResponse<null>>(
      { success: false, error: 'Failed to delete item' },
      500
    )
  }
})

// ── Image Endpoints ────────────────────────────────────────────────────────────

// GET /api/prod-products/images/:idProduct - Get images for a product
prodProductRouter.get('/images/:idProduct', async (c) => {
  try {
    const idProduct = parseInt(c.req.param('idProduct'))
    if (isNaN(idProduct)) {
      return c.json<ApiResponse<ProdImageDTO[]>>(
        { success: false, error: 'Invalid product ID' },
        400
      )
    }

    const images = await getProdImagesByProductId(idProduct)
    return c.json<ApiResponse<ProdImageDTO[]>>({ success: true, data: images })
  } catch (error) {
    console.error('Error fetching ProdImages:', error)
    return c.json<ApiResponse<ProdImageDTO[]>>(
      { success: false, error: 'Failed to fetch images' },
      500
    )
  }
})

// GET /api/prod-products/images/single/:id - Get single image by ID
prodProductRouter.get('/images/single/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<ProdImageDTO>>(
        { success: false, error: 'Invalid image ID' },
        400
      )
    }

    const image = await getProdImageById(id)
    if (!image) {
      return c.json<ApiResponse<ProdImageDTO>>(
        { success: false, error: 'Image not found' },
        404
      )
    }

    return c.json<ApiResponse<ProdImageDTO>>({ success: true, data: image })
  } catch (error) {
    console.error('Error fetching ProdImage:', error)
    return c.json<ApiResponse<ProdImageDTO>>(
      { success: false, error: 'Failed to fetch image' },
      500
    )
  }
})

// POST /api/prod-products/images - Create new image
prodProductRouter.post('/images', async (c) => {
  try {
    const input: CreateProdImageInput = await c.req.json()
    const image = await createProdImage(input)
    return c.json<ApiResponse<ProdImageDTO>>({ success: true, data: image })
  } catch (error) {
    console.error('Error creating ProdImage:', error)
    return c.json<ApiResponse<ProdImageDTO>>(
      { success: false, error: 'Failed to create image' },
      500
    )
  }
})

// PATCH /api/prod-products/images/:id - Update existing image
prodProductRouter.patch('/images/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<ProdImageDTO>>(
        { success: false, error: 'Invalid image ID' },
        400
      )
    }

    const input: UpdateProdImageInput = await c.req.json()
    const image = await updateProdImage(id, input)

    if (!image) {
      return c.json<ApiResponse<ProdImageDTO>>(
        { success: false, error: 'Image not found' },
        404
      )
    }

    return c.json<ApiResponse<ProdImageDTO>>({ success: true, data: image })
  } catch (error) {
    console.error('Error updating ProdImage:', error)
    return c.json<ApiResponse<ProdImageDTO>>(
      { success: false, error: 'Failed to update image' },
      500
    )
  }
})

// DELETE /api/prod-products/images/:id - Delete image
prodProductRouter.delete('/images/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<null>>(
        { success: false, error: 'Invalid image ID' },
        400
      )
    }

    await deleteProdImage(id)
    return c.json<ApiResponse<null>>({ success: true, data: null })
  } catch (error) {
    console.error('Error deleting ProdImage:', error)
    return c.json<ApiResponse<null>>(
      { success: false, error: 'Failed to delete image' },
      500
    )
  }
})

// ── Product ID-based Endpoints (must come last) ────────────────────────

// GET /api/prod-products/:id - Get single product by ID
prodProductRouter.get('/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<ProdProductDTO>>(
        { success: false, error: 'Invalid product ID' },
        400
      )
    }

    const product = await getProdProductById(id)
    if (!product) {
      return c.json<ApiResponse<ProdProductDTO>>(
        { success: false, error: 'Product not found' },
        404
      )
    }

    return c.json<ApiResponse<ProdProductDTO>>({ success: true, data: product })
  } catch (error) {
    console.error('Error fetching ProdProduct:', error)
    return c.json<ApiResponse<ProdProductDTO>>(
      { success: false, error: 'Failed to fetch product' },
      500
    )
  }
})

// PATCH /api/prod-products/:id - Update existing product
prodProductRouter.patch('/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<ProdProductDTO>>(
        { success: false, error: 'Invalid product ID' },
        400
      )
    }

    const input: UpdateProdProductInput = await c.req.json()
    const product = await updateProdProduct(id, input)

    if (!product) {
      return c.json<ApiResponse<ProdProductDTO>>(
        { success: false, error: 'Product not found' },
        404
      )
    }

    return c.json<ApiResponse<ProdProductDTO>>({ success: true, data: product })
  } catch (error) {
    console.error('Error updating ProdProduct:', error)
    return c.json<ApiResponse<ProdProductDTO>>(
      { success: false, error: 'Failed to update product' },
      500
    )
  }
})

// DELETE /api/prod-products/:id - Delete product
prodProductRouter.delete('/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<null>>(
        { success: false, error: 'Invalid product ID' },
        400
      )
    }

    await deleteProdProduct(id)
    return c.json<ApiResponse<null>>({ success: true, data: null })
  } catch (error) {
    console.error('Error deleting ProdProduct:', error)
    return c.json<ApiResponse<null>>(
      { success: false, error: 'Failed to delete product' },
      500
    )
  }
})

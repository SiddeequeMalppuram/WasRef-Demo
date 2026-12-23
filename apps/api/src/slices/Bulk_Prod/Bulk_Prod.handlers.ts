//#region src/slices/Bulk_Prod/Bulk_Prod.handlers.ts
/**
 * This file handles all database interactions related to Bulk Product management, including:
 * - Retrieving bulk products with filtering and sorting
 * - Getting a single bulk product by ID
 * - Creating a new bulk product
 * - Updating an existing bulk product
 * - Deleting a bulk product by ID
 * - Category, Item, and Image management (CRUD operations)
 */
//#endregion

import { eq, asc, desc, like, or } from 'drizzle-orm'
import { db } from '../../db/dbcontext.js'
import { bulkProdProduct, bulkProdCategory, bulkProdItem, bulkProdImage } from '../../db/schema/Bulk_Prod/Bulk_Prod.schema.js'
import type {
  CreateBulkProdProductInput,
  UpdateBulkProdProductInput,
  BulkProdProductQueryParams,
  CreateBulkProdCategoryInput,
  UpdateBulkProdCategoryInput,
  BulkProdCategoryQueryParams,
  CreateBulkProdItemInput,
  UpdateBulkProdItemInput,
  BulkProdItemQueryParams,
  CreateBulkProdImageInput,
  UpdateBulkProdImageInput,
} from './Bulk_Prod.types.js'

// ── Product Queries ─────────────────────────────────────────────────────────────

/**
 * Get all BulkProdProducts with filtering and sorting.
 */
export async function getBulkProdProducts(params: BulkProdProductQueryParams = {}): Promise<any[]> {
  const { search, sort = 'idProduct', order = 'asc' } = params

  // Sort column mapping
  const sortColumn = sort === 'idP' ? bulkProdProduct.idP :
                     sort === 'barcode' ? bulkProdProduct.barcode :
                     sort === 'company' ? bulkProdProduct.company :
                     sort === 'code' ? bulkProdProduct.code :
                     sort === 'model' ? bulkProdProduct.model :
                     sort === 'sRate' ? bulkProdProduct.sRate :
                     sort === 'stock' ? bulkProdProduct.stock :
                     sort === 'location' ? bulkProdProduct.location :
                     bulkProdProduct.idBulkProduct
  const sortOrder = order === 'asc' ? asc : desc

  let rows
  if (search) {
    rows = await db
      .select({
        idProduct: bulkProdProduct.idBulkProduct,
        idP: bulkProdProduct.idP,
        barcode: bulkProdProduct.barcode,
        idItem: bulkProdProduct.idItem,
        company: bulkProdProduct.company,
        code: bulkProdProduct.code,
        model: bulkProdProduct.model,
        pRate: bulkProdProduct.pRate,
        margin: bulkProdProduct.margin,
        mRate: bulkProdProduct.mRate,
        sRate: bulkProdProduct.sRate,
        reqQty: bulkProdProduct.reqQty,
        orderQty: bulkProdProduct.orderQty,
        openStock: bulkProdProduct.openStock,
        purchase: bulkProdProduct.purchase,
        sale: bulkProdProduct.sale,
        damage: bulkProdProduct.damage,
        correction: bulkProdProduct.correction,
        dis: bulkProdProduct.dis,
        location: bulkProdProduct.location,
        stock: bulkProdProduct.stock,
      })
      .from(bulkProdProduct)
      .where(
        or(
          like(bulkProdProduct.barcode, `%${search}%`),
          like(bulkProdProduct.company, `%${search}%`),
          like(bulkProdProduct.code, `%${search}%`),
          like(bulkProdProduct.model, `%${search}%`)
        )
      )
      .orderBy(sortOrder(sortColumn))
  } else {
    rows = await db
      .select({
        idProduct: bulkProdProduct.idBulkProduct,
        idP: bulkProdProduct.idP,
        barcode: bulkProdProduct.barcode,
        idItem: bulkProdProduct.idItem,
        company: bulkProdProduct.company,
        code: bulkProdProduct.code,
        model: bulkProdProduct.model,
        pRate: bulkProdProduct.pRate,
        margin: bulkProdProduct.margin,
        mRate: bulkProdProduct.mRate,
        sRate: bulkProdProduct.sRate,
        reqQty: bulkProdProduct.reqQty,
        orderQty: bulkProdProduct.orderQty,
        openStock: bulkProdProduct.openStock,
        purchase: bulkProdProduct.purchase,
        sale: bulkProdProduct.sale,
        damage: bulkProdProduct.damage,
        correction: bulkProdProduct.correction,
        dis: bulkProdProduct.dis,
        location: bulkProdProduct.location,
        stock: bulkProdProduct.stock,
      })
      .from(bulkProdProduct)
      .orderBy(sortOrder(sortColumn))
  }

  return rows
}

/**
 * Get a single BulkProdProduct by ID.
 */
export async function getBulkProdProductById(id: number): Promise<any | null> {
  const rows = await db
    .select()
    .from(bulkProdProduct)
    .where(eq(bulkProdProduct.idBulkProduct, id))
    .limit(1)

  return rows[0] || null
}

/**
 * Create a new BulkProdProduct.
 */
export async function createBulkProdProduct(input: CreateBulkProdProductInput): Promise<any> {
  const rows = await db
    .insert(bulkProdProduct)
    .values(input as any)
    .returning()

  return rows[0]
}

/**
 * Update an existing BulkProdProduct.
 */
export async function updateBulkProdProduct(id: number, input: UpdateBulkProdProductInput): Promise<any | null> {
  const rows = await db
    .update(bulkProdProduct)
    .set(input as any)
    .where(eq(bulkProdProduct.idBulkProduct, id))
    .returning()

  return rows[0] || null
}

/**
 * Delete a BulkProdProduct by ID.
 */
export async function deleteBulkProdProduct(id: number): Promise<boolean> {
  await db
    .delete(bulkProdProduct)
    .where(eq(bulkProdProduct.idBulkProduct, id))

  return true
}

// ── Category Queries ────────────────────────────────────────────────────────────

/**
 * Get all BulkProdCategories with filtering and sorting.
 */
export async function getBulkProdCategories(params: BulkProdCategoryQueryParams = {}): Promise<any[]> {
  const { search, sort = 'idCategory', order = 'asc' } = params

  const sortColumn = sort === 'categoryName' ? bulkProdCategory.categoryName :
                     sort === 'ordNo' ? bulkProdCategory.ordNo :
                     bulkProdCategory.idCategory
  const sortOrder = order === 'asc' ? asc : desc

  let rows
  if (search) {
    rows = await db
      .select()
      .from(bulkProdCategory)
      .where(like(bulkProdCategory.categoryName, `%${search}%`))
      .orderBy(sortOrder(sortColumn))
  } else {
    rows = await db
      .select()
      .from(bulkProdCategory)
      .orderBy(sortOrder(sortColumn))
  }

  return rows
}

/**
 * Get a single BulkProdCategory by ID.
 */
export async function getBulkProdCategoryById(id: number): Promise<any | null> {
  const rows = await db
    .select()
    .from(bulkProdCategory)
    .where(eq(bulkProdCategory.idCategory, id))
    .limit(1)

  return rows[0] || null
}

/**
 * Create a new BulkProdCategory.
 */
export async function createBulkProdCategory(input: CreateBulkProdCategoryInput): Promise<any> {
  const rows = await db
    .insert(bulkProdCategory)
    .values(input as any)
    .returning()

  return rows[0]
}

/**
 * Update an existing BulkProdCategory.
 */
export async function updateBulkProdCategory(id: number, input: UpdateBulkProdCategoryInput): Promise<any | null> {
  const rows = await db
    .update(bulkProdCategory)
    .set(input as any)
    .where(eq(bulkProdCategory.idCategory, id))
    .returning()

  return rows[0] || null
}

/**
 * Delete a BulkProdCategory by ID.
 */
export async function deleteBulkProdCategory(id: number): Promise<boolean> {
  await db
    .delete(bulkProdCategory)
    .where(eq(bulkProdCategory.idCategory, id))

  return true
}

// ── Item Queries ───────────────────────────────────────────────────────────────

/**
 * Get all BulkProdItems with filtering and sorting.
 */
export async function getBulkProdItems(params: BulkProdItemQueryParams = {}): Promise<any[]> {
  const { search, sort = 'idItem', order = 'asc' } = params

  const sortColumn = sort === 'catPartA' ? bulkProdItem.catPartA :
                     sort === 'catPartB' ? bulkProdItem.catPartB :
                     sort === 'idCategory' ? bulkProdItem.idCategory :
                     bulkProdItem.idItem
  const sortOrder = order === 'asc' ? asc : desc

  let rows
  if (search) {
    rows = await db
      .select()
      .from(bulkProdItem)
      .where(
        or(
          like(bulkProdItem.catPartA, `%${search}%`),
          like(bulkProdItem.catPartB, `%${search}%`)
        )
      )
      .orderBy(sortOrder(sortColumn))
  } else {
    rows = await db
      .select()
      .from(bulkProdItem)
      .orderBy(sortOrder(sortColumn))
  }

  return rows
}

/**
 * Get a single BulkProdItem by ID.
 */
export async function getBulkProdItemById(id: number): Promise<any | null> {
  const rows = await db
    .select()
    .from(bulkProdItem)
    .where(eq(bulkProdItem.idItem, id))
    .limit(1)

  return rows[0] || null
}

/**
 * Create a new BulkProdItem.
 */
export async function createBulkProdItem(input: CreateBulkProdItemInput): Promise<any> {
  const rows = await db
    .insert(bulkProdItem)
    .values(input as any)
    .returning()

  return rows[0]
}

/**
 * Update an existing BulkProdItem.
 */
export async function updateBulkProdItem(id: number, input: UpdateBulkProdItemInput): Promise<any | null> {
  const rows = await db
    .update(bulkProdItem)
    .set(input as any)
    .where(eq(bulkProdItem.idItem, id))
    .returning()

  return rows[0] || null
}

/**
 * Delete a BulkProdItem by ID.
 */
export async function deleteBulkProdItem(id: number): Promise<boolean> {
  await db
    .delete(bulkProdItem)
    .where(eq(bulkProdItem.idItem, id))

  return true
}

// ── Image Queries ───────────────────────────────────────────────────────────────

/**
 * Get all BulkProdImages for a product.
 */
export async function getBulkProdImagesByProductId(idProduct: number): Promise<any[]> {
  const rows = await db
    .select()
    .from(bulkProdImage)
    .where(eq(bulkProdImage.idBulkProduct, idProduct))

  return rows
}

/**
 * Get a single BulkProdImage by ID.
 */
export async function getBulkProdImageById(id: number): Promise<any | null> {
  const rows = await db
    .select()
    .from(bulkProdImage)
    .where(eq(bulkProdImage.idImage, id))
    .limit(1)

  return rows[0] || null
}

/**
 * Create a new BulkProdImage.
 */
export async function createBulkProdImage(input: CreateBulkProdImageInput): Promise<any> {
  const rows = await db
    .insert(bulkProdImage)
    .values(input as any)
    .returning()

  return rows[0]
}

/**
 * Update an existing BulkProdImage.
 */
export async function updateBulkProdImage(id: number, input: UpdateBulkProdImageInput): Promise<any | null> {
  const rows = await db
    .update(bulkProdImage)
    .set(input as any)
    .where(eq(bulkProdImage.idImage, id))
    .returning()

  return rows[0] || null
}

/**
 * Delete a BulkProdImage by ID.
 */
export async function deleteBulkProdImage(id: number): Promise<boolean> {
  await db
    .delete(bulkProdImage)
    .where(eq(bulkProdImage.idImage, id))

  return true
}

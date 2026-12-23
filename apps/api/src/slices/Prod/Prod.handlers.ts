//#region src/slices/Prod/Prod.handlers.ts
/**
 * This file handles all database interactions related to Product management, including:
 * - Retrieving products with filtering and sorting
 * - Getting a single product by ID
 * - Creating a new product
 * - Updating an existing product
 * - Deleting a product by ID
 * - Category, Item, and Image management (CRUD operations)
 */
//#endregion

import { eq, asc, desc, like, or } from 'drizzle-orm'
import { db, client } from '../../db/dbcontext.js'
import { prodProduct, prodCategory, prodItem, prodImage } from '../../db/schema/Prod/Prod.schema.js'
import type {
  CreateProdProductInput,
  UpdateProdProductInput,
  ProdProductQueryParams,
  CreateProdCategoryInput,
  UpdateProdCategoryInput,
  ProdCategoryQueryParams,
  CreateProdItemInput,
  UpdateProdItemInput,
  ProdItemQueryParams,
  CreateProdImageInput,
  UpdateProdImageInput,
} from './Prod.types.js'

// ── Product Queries ─────────────────────────────────────────────────────────────

/**
 * Get all ProdProducts with filtering and sorting.
 */
export async function getProdProducts(params: ProdProductQueryParams = {}): Promise<any[]> {
  const { search, sort = 'idProduct', order = 'asc' } = params

  // Sort column mapping
  const sortColumn = sort === 'idP' ? prodProduct.idP :
                     sort === 'barcode' ? prodProduct.barcode :
                     sort === 'company' ? prodProduct.company :
                     sort === 'code' ? prodProduct.code :
                     sort === 'model' ? prodProduct.model :
                     sort === 'sRate' ? prodProduct.sRate :
                     sort === 'stock' ? prodProduct.stock :
                     sort === 'location' ? prodProduct.location :
                     prodProduct.idProduct
  const sortOrder = order === 'asc' ? asc : desc

  let rows
  if (search) {
    rows = await db
      .select({
        idProduct: prodProduct.idProduct,
        idP: prodProduct.idP,
        barcode: prodProduct.barcode,
        idItem: prodProduct.idItem,
        type: prodProduct.type,
        company: prodProduct.company,
        code: prodProduct.code,
        model: prodProduct.model,
        vat: prodProduct.vat,
        unit: prodProduct.unit,
        pRate: prodProduct.pRate,
        margin: prodProduct.margin,
        mRate: prodProduct.mRate,
        sRate: prodProduct.sRate,
        bQty: prodProduct.bQty,
        bpRate: prodProduct.bpRate,
        bsRate: prodProduct.bsRate,
        rQty: prodProduct.rQty,
        rsRate: prodProduct.rsRate,
        wQty: prodProduct.wQty,
        wsRate: prodProduct.wsRate,
        reqQty: prodProduct.reqQty,
        orderBox: prodProduct.orderBox,
        openStock: prodProduct.openStock,
        purchase: prodProduct.purchase,
        sale: prodProduct.sale,
        work: prodProduct.work,
        damage: prodProduct.damage,
        correction: prodProduct.correction,
        dis: prodProduct.dis,
        seasons: prodProduct.seasons,
        location: prodProduct.location,
        idSupplier: prodProduct.idSupplier,
        rpRate: prodProduct.rpRate,
        wpRate: prodProduct.wpRate,
        orderUnit: prodProduct.orderUnit,
        stock: prodProduct.stock,
      })
      .from(prodProduct)
      .where(
        or(
          like(prodProduct.barcode, `%${search}%`),
          like(prodProduct.company, `%${search}%`),
          like(prodProduct.code, `%${search}%`),
          like(prodProduct.model, `%${search}%`),
          like(prodProduct.type, `%${search}%`),
          ...(isNaN(Number(search)) ? [] : [eq(prodProduct.idP, Number(search))]),
        )
      )
      .orderBy(sortOrder(sortColumn))
  } else {
    rows = await db
      .select({
        idProduct: prodProduct.idProduct,
        idP: prodProduct.idP,
        barcode: prodProduct.barcode,
        idItem: prodProduct.idItem,
        type: prodProduct.type,
        company: prodProduct.company,
        code: prodProduct.code,
        model: prodProduct.model,
        vat: prodProduct.vat,
        unit: prodProduct.unit,
        pRate: prodProduct.pRate,
        margin: prodProduct.margin,
        mRate: prodProduct.mRate,
        sRate: prodProduct.sRate,
        bQty: prodProduct.bQty,
        bpRate: prodProduct.bpRate,
        bsRate: prodProduct.bsRate,
        rQty: prodProduct.rQty,
        rsRate: prodProduct.rsRate,
        wQty: prodProduct.wQty,
        wsRate: prodProduct.wsRate,
        reqQty: prodProduct.reqQty,
        orderBox: prodProduct.orderBox,
        openStock: prodProduct.openStock,
        purchase: prodProduct.purchase,
        sale: prodProduct.sale,
        work: prodProduct.work,
        damage: prodProduct.damage,
        correction: prodProduct.correction,
        dis: prodProduct.dis,
        seasons: prodProduct.seasons,
        location: prodProduct.location,
        idSupplier: prodProduct.idSupplier,
        rpRate: prodProduct.rpRate,
        wpRate: prodProduct.wpRate,
        orderUnit: prodProduct.orderUnit,
        stock: prodProduct.stock,
      })
      .from(prodProduct)
      .orderBy(sortOrder(sortColumn))
  }

  return rows
}

/**
 * Get products from Prod_Margin view with search by IDP, Barcode, Description.
 * Used for work order product lookup combobox.
 */
export async function getProdMarginProducts(search?: string): Promise<any[]> {
  try {
    if (search) {
      const searchNum = Number(search)
      const rows = await client.execute({
        sql: `SELECT IDProduct as "idProduct", IDP as "idP", Barcode as "barcode", Description as "description", M_Rate as "mRate", P_Rate as "pRate", S_Rate as "sRate"
              FROM Prod_Margin
              WHERE IDP = ? OR Barcode LIKE ? OR Description LIKE ?
              ORDER BY IDP ASC
              LIMIT 50`,
        args: [isNaN(searchNum) ? -1 : searchNum, `%${search}%`, `%${search}%`],
      })
      return rows.rows
    } else {
      const rows = await client.execute(
        `SELECT IDProduct as "idProduct", IDP as "idP", Barcode as "barcode", Description as "description", M_Rate as "mRate", P_Rate as "pRate", S_Rate as "sRate"
         FROM Prod_Margin
         ORDER BY IDP ASC
         LIMIT 50`
      )
      return rows.rows
    }
  } catch (error) {
    console.error('Error fetching Prod_Margin view:', error)
    throw error
  }
}

export async function getProdMarginProductById(idP: number): Promise<any | null> {
  try {
    const rows = await client.execute({
      sql: `SELECT IDProduct as "idProduct", IDP as "idP", Barcode as "barcode", Description as "description", M_Rate as "mRate", P_Rate as "pRate", S_Rate as "sRate"
            FROM Prod_Margin
            WHERE IDP = ?`,
      args: [idP],
    })
    return rows.rows.length > 0 ? rows.rows[0] : null
  } catch (error) {
    console.error('Error fetching Prod_Margin product by ID:', error)
    throw error
  }
}

export async function getProdMarginProductByIdProduct(idProduct: number): Promise<any | null> {
  try {
    const rows = await client.execute({
      sql: `SELECT IDProduct as "idProduct", IDP as "idP", Barcode as "barcode", Description as "description", M_Rate as "mRate", P_Rate as "pRate", S_Rate as "sRate"
            FROM Prod_Margin
            WHERE IDProduct = ?`,
      args: [idProduct],
    })
    return rows.rows.length > 0 ? rows.rows[0] : null
  } catch (error) {
    console.error('Error fetching Prod_Margin product by IDProduct:', error)
    throw error
  }
}

/**
 * Get a single ProdProduct by ID.
 */
export async function getProdProductById(id: number): Promise<any | null> {
  const rows = await db
    .select()
    .from(prodProduct)
    .where(eq(prodProduct.idProduct, id))
    .limit(1)

  return rows[0] || null
}

/**
 * Create a new ProdProduct.
 */
export async function createProdProduct(input: CreateProdProductInput): Promise<any> {
  // Calculate M_Rate = P_Rate + Margin
  const pRate = Number(input.pRate) || 0
  const margin = Number(input.margin) || 0
  const inputWithMRate = {
    ...input,
    mRate: pRate + margin,
  }

  const rows = await db
    .insert(prodProduct)
    .values(inputWithMRate as any)
    .returning()

  return rows[0]
}

/**
 * Update an existing ProdProduct.
 */
export async function updateProdProduct(id: number, input: UpdateProdProductInput): Promise<any | null> {
  // Calculate M_Rate = P_Rate + Margin when either P_Rate or Margin is provided
  const inputWithMRate = { ...input }

  if (input.pRate !== undefined || input.margin !== undefined) {
    // Get current values if not provided in input
    const current = await db
      .select({ pRate: prodProduct.pRate, margin: prodProduct.margin })
      .from(prodProduct)
      .where(eq(prodProduct.idProduct, id))
      .limit(1)

    const pRate = input.pRate !== undefined ? Number(input.pRate) : Number(current[0]?.pRate) || 0
    const margin = input.margin !== undefined ? Number(input.margin) : Number(current[0]?.margin) || 0

    inputWithMRate.mRate = pRate + margin
  }

  const rows = await db
    .update(prodProduct)
    .set(inputWithMRate as any)
    .where(eq(prodProduct.idProduct, id))
    .returning()

  return rows[0] || null
}

/**
 * Delete a ProdProduct by ID.
 */
export async function deleteProdProduct(id: number): Promise<boolean> {
  const result = await db
    .delete(prodProduct)
    .where(eq(prodProduct.idProduct, id))

  return true
}

// ── Category Queries ────────────────────────────────────────────────────────────

/**
 * Get all ProdCategories with filtering and sorting.
 */
export async function getProdCategories(params: ProdCategoryQueryParams = {}): Promise<any[]> {
  const { search, sort = 'idCategory', order = 'asc' } = params

  const sortColumn = sort === 'categoryName' ? prodCategory.categoryName :
                     sort === 'ordNo' ? prodCategory.ordNo :
                     prodCategory.idCategory
  const sortOrder = order === 'asc' ? asc : desc

  let rows
  if (search) {
    rows = await db
      .select()
      .from(prodCategory)
      .where(like(prodCategory.categoryName, `%${search}%`))
      .orderBy(sortOrder(sortColumn))
  } else {
    rows = await db
      .select()
      .from(prodCategory)
      .orderBy(sortOrder(sortColumn))
  }

  return rows
}

/**
 * Get a single ProdCategory by ID.
 */
export async function getProdCategoryById(id: number): Promise<any | null> {
  const rows = await db
    .select()
    .from(prodCategory)
    .where(eq(prodCategory.idCategory, id))
    .limit(1)

  return rows[0] || null
}

/**
 * Create a new ProdCategory.
 */
export async function createProdCategory(input: CreateProdCategoryInput): Promise<any> {
  const rows = await db
    .insert(prodCategory)
    .values(input as any)
    .returning()

  return rows[0]
}

/**
 * Update an existing ProdCategory.
 */
export async function updateProdCategory(id: number, input: UpdateProdCategoryInput): Promise<any | null> {
  const rows = await db
    .update(prodCategory)
    .set(input as any)
    .where(eq(prodCategory.idCategory, id))
    .returning()

  return rows[0] || null
}

/**
 * Delete a ProdCategory by ID.
 */
export async function deleteProdCategory(id: number): Promise<boolean> {
  await db
    .delete(prodCategory)
    .where(eq(prodCategory.idCategory, id))

  return true
}

// ── Item Queries ───────────────────────────────────────────────────────────────

/**
 * Get all ProdItems with filtering and sorting.
 */
export async function getProdItems(params: ProdItemQueryParams = {}): Promise<any[]> {
  const { search, sort = 'idItem', order = 'asc' } = params

  const sortColumn = sort === 'catPartA' ? prodItem.catPartA :
                     sort === 'catPartB' ? prodItem.catPartB :
                     sort === 'idCategory' ? prodItem.idCategory :
                     prodItem.idItem
  const sortOrder = order === 'asc' ? asc : desc

  let rows
  if (search) {
    rows = await db
      .select()
      .from(prodItem)
      .where(
        or(
          like(prodItem.catPartA, `%${search}%`),
          like(prodItem.catPartB, `%${search}%`)
        )
      )
      .orderBy(sortOrder(sortColumn))
  } else {
    rows = await db
      .select()
      .from(prodItem)
      .orderBy(sortOrder(sortColumn))
  }

  return rows
}

/**
 * Get a single ProdItem by ID.
 */
export async function getProdItemById(id: number): Promise<any | null> {
  const rows = await db
    .select()
    .from(prodItem)
    .where(eq(prodItem.idItem, id))
    .limit(1)

  return rows[0] || null
}

/**
 * Create a new ProdItem.
 */
export async function createProdItem(input: CreateProdItemInput): Promise<any> {
  const rows = await db
    .insert(prodItem)
    .values(input as any)
    .returning()

  return rows[0]
}

/**
 * Update an existing ProdItem.
 */
export async function updateProdItem(id: number, input: UpdateProdItemInput): Promise<any | null> {
  const rows = await db
    .update(prodItem)
    .set(input as any)
    .where(eq(prodItem.idItem, id))
    .returning()

  return rows[0] || null
}

/**
 * Delete a ProdItem by ID.
 */
export async function deleteProdItem(id: number): Promise<boolean> {
  await db
    .delete(prodItem)
    .where(eq(prodItem.idItem, id))

  return true
}

// ── Image Queries ───────────────────────────────────────────────────────────────

/**
 * Get all ProdImages for a product.
 */
export async function getProdImagesByProductId(idProduct: number): Promise<any[]> {
  const rows = await db
    .select()
    .from(prodImage)
    .where(eq(prodImage.idProduct, idProduct))

  return rows
}

/**
 * Get a single ProdImage by ID.
 */
export async function getProdImageById(id: number): Promise<any | null> {
  const rows = await db
    .select()
    .from(prodImage)
    .where(eq(prodImage.idImage, id))
    .limit(1)

  return rows[0] || null
}

/**
 * Create a new ProdImage.
 */
export async function createProdImage(input: CreateProdImageInput): Promise<any> {
  const rows = await db
    .insert(prodImage)
    .values(input as any)
    .returning()

  return rows[0]
}

/**
 * Update an existing ProdImage.
 */
export async function updateProdImage(id: number, input: UpdateProdImageInput): Promise<any | null> {
  const rows = await db
    .update(prodImage)
    .set(input as any)
    .where(eq(prodImage.idImage, id))
    .returning()

  return rows[0] || null
}

/**
 * Delete a ProdImage by ID.
 */
export async function deleteProdImage(id: number): Promise<boolean> {
  await db
    .delete(prodImage)
    .where(eq(prodImage.idImage, id))

  return true
}

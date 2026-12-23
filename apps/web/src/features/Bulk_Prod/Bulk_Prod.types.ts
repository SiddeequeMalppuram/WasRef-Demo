//#region web/src/features/Bulk_Prod/Bulk_Prod.types.ts
/**
 * This file contains TypeScript type definitions for Bulk Product management, including:
 * - BulkProdProductDTO: Bulk Product data model
 * - BulkProdCategoryDTO: Bulk Category data model
 * - BulkProdItemDTO: Bulk Item data model
 * - BulkProdImageDTO: Bulk Image data model
 * - Create/Update input types for all entities
 * - Query parameters for listing bulk products
 * - ApiResponse: Standard API response wrapper
 */
//#endregion

// DTOs

/**
 * BulkProdProduct DTO - Represents a bulk product from the database.
 */
export interface BulkProdProductDTO {
  idProduct: number
  idP: number
  barcode: string | null
  idItem: number
  company: string | null
  code: string | null
  model: string | null
  pRate: number
  margin: number
  mRate: number
  sRate: number
  reqQty: number
  orderQty: number
  openStock: number
  purchase: number
  sale: number
  damage: number
  correction: number
  dis: number
  location: string | null
  stock: number
}

/**
 * BulkProdCategory DTO - Represents a bulk product category from the database.
 */
export interface BulkProdCategoryDTO {
  idCategory: number
  categoryName: string | null
  ordNo: number | null
}

/**
 * BulkProdItem DTO - Represents a bulk product item from the database.
 */
export interface BulkProdItemDTO {
  idItem: number
  catPartA: string | null
  catPartB: string | null
  idCategory: number | null
  item: string | null
}

/**
 * BulkProdImage DTO - Represents a bulk product image from the database.
 */
export interface BulkProdImageDTO {
  idImage: number
  idProduct: number
  image1: string | null
  image2: string | null
}

// Input Types

/**
 * Input for creating a new BulkProdProduct.
 */
export interface CreateBulkProdProductInput {
  idP: number
  barcode?: string
  idItem: number
  company?: string
  code?: string
  model?: string
  pRate?: number
  margin?: number
  mRate?: number
  sRate?: number
  reqQty?: number
  orderQty?: number
  openStock?: number
  purchase?: number
  sale?: number
  damage?: number
  correction?: number
  dis?: number
  location?: string
}

/**
 * Input for updating an existing BulkProdProduct.
 */
export interface UpdateBulkProdProductInput {
  idP?: number
  barcode?: string
  idItem?: number
  company?: string
  code?: string
  model?: string
  pRate?: number
  margin?: number
  mRate?: number
  sRate?: number
  reqQty?: number
  orderQty?: number
  openStock?: number
  purchase?: number
  sale?: number
  damage?: number
  correction?: number
  dis?: number
  location?: string
}

/**
 * Input for creating a new BulkProdCategory.
 */
export interface CreateBulkProdCategoryInput {
  categoryName: string
  ordNo?: number
}

/**
 * Input for updating an existing BulkProdCategory.
 */
export interface UpdateBulkProdCategoryInput {
  categoryName?: string
  ordNo?: number
}

/**
 * Input for creating a new BulkProdItem.
 */
export interface CreateBulkProdItemInput {
  catPartA: string
  catPartB?: string
  idCategory: number
}

/**
 * Input for updating an existing BulkProdItem.
 */
export interface UpdateBulkProdItemInput {
  catPartA?: string
  catPartB?: string
  idCategory?: number
}

/**
 * Input for creating a new BulkProdImage.
 */
export interface CreateBulkProdImageInput {
  idProduct: number
  image1?: string
  image2?: string
}

/**
 * Input for updating an existing BulkProdImage.
 */
export interface UpdateBulkProdImageInput {
  idProduct?: number
  image1?: string
  image2?: string
}

// Query Parameters

/**
 * Query parameters for listing BulkProdProducts.
 */
export interface BulkProdProductQueryParams {
  search?: string
  sort?: string
  order?: 'asc' | 'desc'
}

/**
 * Query parameters for listing BulkProdCategories.
 */
export interface BulkProdCategoryQueryParams {
  search?: string
  sort?: string
  order?: 'asc' | 'desc'
}

/**
 * Query parameters for listing BulkProdItems.
 */
export interface BulkProdItemQueryParams {
  search?: string
  sort?: string
  order?: 'asc' | 'desc'
  idCategory?: number
}

/**
 * Query parameters for listing BulkProdImages.
 */
export interface BulkProdImageQueryParams {
  search?: string
  sort?: string
  order?: 'asc' | 'desc'
  idProduct?: number
}



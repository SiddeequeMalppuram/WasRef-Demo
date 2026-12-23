//#region web/src/features/Prod/Prod.types.ts
/**
 * This file contains TypeScript type definitions for Product management, including:
 * - ProdProductDTO: Product data model
 * - ProdCategoryDTO: Category data model
 * - ProdItemDTO: Item data model
 * - ProdImageDTO: Image data model
 * - Create/Update input types for all entities
 * - Query parameters for listing products
 * - ApiResponse: Standard API response wrapper
 */
//#endregion

// DTOs

/**
 * ProdProduct DTO - Represents a product from the database.
 */
export interface ProdProductDTO {
  idProduct: number
  idP: number
  barcode: string | null
  idItem: number
  type: string | null
  company: string | null
  code: string | null
  model: string | null
  vat: number
  unit: number
  pRate: number
  margin: number
  mRate: number
  sRate: number
  bQty: number
  bpRate: number
  bsRate: number
  rQty: number
  rsRate: number
  wQty: number
  wsRate: number
  reqQty: number
  orderBox: number
  openStock: number
  purchase: number
  sale: number
  work: number
  damage: number
  correction: number
  dis: number
  seasons: number
  location: string | null
  idSupplier: number
  // Generated columns
  rpRate: number
  wpRate: number
  orderUnit: number
  stock: number
}

/**
 * ProdCategory DTO - Represents a product category from the database.
 */
export interface ProdCategoryDTO {
  idCategory: number
  categoryName: string | null
  ordNo: number | null
}

/**
 * ProdItem DTO - Represents a product item from the database.
 */
export interface ProdItemDTO {
  idItem: number
  catPartA: string | null
  catPartB: string | null
  idCategory: number | null
  item: string | null
}

/**
 * ProdImage DTO - Represents a product image from the database.
 */
export interface ProdImageDTO {
  idImage: number
  idProduct: number
  image1: string | null
  image2: string | null
}

// Input Types

/**
 * Input for creating a new ProdProduct.
 */
export interface CreateProdProductInput {
  idP: number
  barcode?: string
  idItem: number
  type?: string
  company?: string
  code?: string
  model?: string
  vat?: number
  unit?: number
  pRate?: number
  margin?: number
  mRate?: number
  sRate?: number
  bQty?: number
  bpRate?: number
  bsRate?: number
  rQty?: number
  rsRate?: number
  wQty?: number
  wsRate?: number
  reqQty?: number
  orderBox?: number
  openStock?: number
  purchase?: number
  sale?: number
  work?: number
  damage?: number
  correction?: number
  dis?: number
  seasons?: number
  location?: string
  idSupplier?: number
}

/**
 * Input for updating a ProdProduct (all fields optional).
 */
export interface UpdateProdProductInput {
  idP?: number
  barcode?: string
  idItem?: number
  type?: string
  company?: string
  code?: string
  model?: string
  vat?: number
  unit?: number
  pRate?: number
  margin?: number
  mRate?: number
  sRate?: number
  bQty?: number
  bpRate?: number
  bsRate?: number
  rQty?: number
  rsRate?: number
  wQty?: number
  wsRate?: number
  reqQty?: number
  orderBox?: number
  openStock?: number
  purchase?: number
  sale?: number
  work?: number
  damage?: number
  correction?: number
  dis?: number
  seasons?: number
  location?: string
  idSupplier?: number
}

/**
 * Input for creating a new ProdCategory.
 */
export interface CreateProdCategoryInput {
  categoryName?: string
  ordNo?: number
}

/**
 * Input for updating a ProdCategory.
 */
export interface UpdateProdCategoryInput {
  categoryName?: string
  ordNo?: number
}

/**
 * Input for creating a new ProdItem.
 */
export interface CreateProdItemInput {
  catPartA?: string
  catPartB?: string
  idCategory?: number
}

/**
 * Input for updating a ProdItem.
 */
export interface UpdateProdItemInput {
  catPartA?: string
  catPartB?: string
  idCategory?: number
}

/**
 * Input for creating a new ProdImage.
 */
export interface CreateProdImageInput {
  idProduct: number
  image1?: string
  image2?: string
}

/**
 * Input for updating a ProdImage.
 */
export interface UpdateProdImageInput {
  image1?: string
  image2?: string
}

/**
 * Query parameters for listing products.
 */
export interface ProdProductQueryParams {
  search?: string
  sort?: 'idProduct' | 'idP' | 'barcode' | 'company' | 'code' | 'model' | 'sRate' | 'stock' | 'location'
  order?: 'asc' | 'desc'
}

/**
 * ProdMarginProductDTO - DTO for Prod_Margin view data.
 * Used for work order product lookup combobox.
 */
export interface ProdMarginProductDTO {
  idProduct: number
  idP: number
  barcode: string | null
  description: string | null
  mRate: number
  pRate: number
  sRate: number
}

/**
 * Query parameters for listing categories.
 */
export interface ProdCategoryQueryParams {
  search?: string
  sort?: 'idCategory' | 'categoryName' | 'ordNo'
  order?: 'asc' | 'desc'
}

/**
 * Query parameters for listing items.
 */
export interface ProdItemQueryParams {
  search?: string
  sort?: 'idItem' | 'catPartA' | 'catPartB' | 'idCategory'
  order?: 'asc' | 'desc'
}



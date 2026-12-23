//#region web/src/features/Prod/Category/ProdCategoryEdit.utils.ts
/**
 * This file contains helper functions for the ProdCategoryEdit component.
 * It handles data loading, adding, deleting, and saving operations for all three levels:
 * - Categories (Level 1)
 * - Items (Level 2)
 * - Products (Level 3)
 */
//#endregion

import React from 'react'
import {
  getProdCategories,
  createProdCategory,
  updateProdCategory,
  deleteProdCategory,
  getProdItems,
  createProdItem,
  updateProdItem,
  deleteProdItem,
  getProdProducts,
  createProdProduct,
  updateProdProduct,
  deleteProdProduct,
} from '../Prod.api'
import type { CategoryRow, ItemRow, ProductRow } from './ProdCategoryEdit.types'

// ── Category Helpers (Level 1) ──────────────────────────────────────────────────────

/**
 * Helper function to create initial form data for a new category.
 */
export function createInitialCategoryFormData(): Partial<CategoryRow> {
  return {
    idCategory: 0,
    categoryName: null,
    ordNo: null,
    isEditing: false,
    hasChanges: false,
    isNew: false,
    originalCategoryName: null,
    originalOrdNo: null,
  }
}

/**
 * Load categories from the server.
 */
export function loadCategories(
  setLoading: (loading: boolean) => void,
  setError: (error: string | null) => void,
  setCategories: React.Dispatch<React.SetStateAction<CategoryRow[]>>
) {
  setLoading(true)
  setError(null)
  getProdCategories()
    .then((data) => {
      const categoriesWithState: CategoryRow[] = data.map((category) => ({
        ...category,
        isEditing: false,
        hasChanges: false,
        isNew: false,
        originalCategoryName: category.categoryName,
        originalOrdNo: category.ordNo,
      }))
      setCategories(categoriesWithState)
    })
    .catch((err) => setError(`Failed to load categories: ${err.message}`))
    .finally(() => setLoading(false))
}

/**
 * Delete a category.
 */
export function deleteCategory(
  id: number,
  setLoading: (loading: boolean) => void,
  setError: (error: string | null) => void,
  setCategories: React.Dispatch<React.SetStateAction<CategoryRow[]>>
) {
  setLoading(true)
  setError(null)
  deleteProdCategory(id)
    .then(() => {
      setCategories((prev) => prev.filter((c) => c.idCategory !== id))
    })
    .catch((err) => setError(`Failed to delete category: ${err.message}`))
    .finally(() => setLoading(false))
}

/**
 * Save category changes.
 */
export async function saveCategory(
  category: CategoryRow,
  setLoading: (loading: boolean) => void,
  setError: (error: string | null) => void,
  setSuccess: (success: boolean) => void,
  setCategories: React.Dispatch<React.SetStateAction<CategoryRow[]>>
) {
  setLoading(true)
  setError(null)
  setSuccess(false)

  try {
    const input = {
      categoryName: category.categoryName ?? undefined,
      ordNo: category.ordNo ?? undefined,
    }

    let savedCategory
    if (category.isNew) {
      savedCategory = await createProdCategory(input)
    } else {
      savedCategory = await updateProdCategory(category.idCategory, input)
    }

    // Update the categories list with the saved category
    setCategories((prev) => {
      const updated = prev.map((c) => {
        if (c.idCategory === category.idCategory) {
          return {
            ...savedCategory,
            isEditing: false,
            hasChanges: false,
            isNew: false,
            originalCategoryName: savedCategory.categoryName,
            originalOrdNo: savedCategory.ordNo,
          }
        }
        return c
      })
      return updated
    })

    setSuccess(true)
    setTimeout(() => setSuccess(false), 3000)
  } catch (err: any) {
    setError(`Failed to save category: ${err.message}`)
  } finally {
    setLoading(false)
  }
}

/**
 * Check if a category has unsaved changes.
 */
export function hasUnsavedCategoryChanges(category: CategoryRow): boolean {
  return (
    category.categoryName !== category.originalCategoryName ||
    category.ordNo !== category.originalOrdNo
  )
}

// ── Item Helpers (Level 2) ───────────────────────────────────────────────────────────

/**
 * Helper function to create initial form data for a new item.
 */
export function createInitialItemFormData(): Partial<ItemRow> {
  return {
    idItem: 0,
    catPartA: null,
    catPartB: null,
    idCategory: null,
    item: null,
    isEditing: false,
    hasChanges: false,
    isNew: false,
    originalCatPartA: null,
    originalCatPartB: null,
    originalIdCategory: null,
  }
}

/**
 * Load items for a specific category from the server.
 */
export function loadItems(
  categoryId: number | null,
  setLoading: (loading: boolean) => void,
  setError: (error: string | null) => void,
  setItems: React.Dispatch<React.SetStateAction<ItemRow[]>>
) {
  if (!categoryId) {
    setItems([])
    return
  }

  setLoading(true)
  setError(null)
  getProdItems()
    .then((data) => {
      // Filter items by category
      const filteredItems = data.filter((item) => item.idCategory === categoryId)
      const itemsWithState: ItemRow[] = filteredItems.map((item) => ({
        ...item,
        isEditing: false,
        hasChanges: false,
        isNew: false,
        originalCatPartA: item.catPartA,
        originalCatPartB: item.catPartB,
        originalIdCategory: item.idCategory,
      }))
      setItems(itemsWithState)
    })
    .catch((err) => setError(`Failed to load items: ${err.message}`))
    .finally(() => setLoading(false))
}

/**
 * Delete an item.
 */
export function deleteItem(
  id: number,
  setLoading: (loading: boolean) => void,
  setError: (error: string | null) => void,
  setItems: React.Dispatch<React.SetStateAction<ItemRow[]>>
) {
  setLoading(true)
  setError(null)
  deleteProdItem(id)
    .then(() => {
      setItems((prev) => prev.filter((i) => i.idItem !== id))
    })
    .catch((err) => setError(`Failed to delete item: ${err.message}`))
    .finally(() => setLoading(false))
}

/**
 * Save item changes.
 */
export async function saveItem(
  item: ItemRow,
  setLoading: (loading: boolean) => void,
  setError: (error: string | null) => void,
  setSuccess: (success: boolean) => void,
  setItems: React.Dispatch<React.SetStateAction<ItemRow[]>>
) {
  setLoading(true)
  setError(null)
  setSuccess(false)

  try {
    const input = {
      catPartA: item.catPartA ?? undefined,
      catPartB: item.catPartB ?? undefined,
      idCategory: item.idCategory ?? undefined,
    }

    let savedItem
    if (item.isNew) {
      savedItem = await createProdItem(input)
    } else {
      savedItem = await updateProdItem(item.idItem, input)
    }

    // Update the items list with the saved item
    setItems((prev) => {
      const updated = prev.map((i) => {
        if (i.idItem === item.idItem) {
          return {
            ...savedItem,
            isEditing: false,
            hasChanges: false,
            isNew: false,
            originalCatPartA: savedItem.catPartA,
            originalCatPartB: savedItem.catPartB,
            originalIdCategory: savedItem.idCategory,
          }
        }
        return i
      })
      return updated
    })

    setSuccess(true)
    setTimeout(() => setSuccess(false), 3000)
  } catch (err: any) {
    setError(`Failed to save item: ${err.message}`)
  } finally {
    setLoading(false)
  }
}

/**
 * Check if an item has unsaved changes.
 */
export function hasUnsavedItemChanges(item: ItemRow): boolean {
  return (
    item.catPartA !== item.originalCatPartA ||
    item.catPartB !== item.originalCatPartB ||
    item.idCategory !== item.originalIdCategory
  )
}

// ── Product Helpers (Level 3) ─────────────────────────────────────────────────────────

/**
 * Helper function to create initial form data for a new product.
 */
export function createInitialProductFormData(): Partial<ProductRow> {
  return {
    idProduct: 0,
    idP: 0,
    barcode: null,
    idItem: 0,
    type: null,
    company: null,
    code: null,
    model: null,
    vat: 0,
    unit: 1,
    pRate: 0,
    margin: 0,
    mRate: 0,
    sRate: 0,
    bQty: 0,
    bpRate: 0,
    bsRate: 0,
    rQty: 0,
    rsRate: 0,
    wQty: 0,
    wsRate: 0,
    reqQty: 5,
    orderBox: 1,
    openStock: 0,
    purchase: 0,
    sale: 0,
    work: 0,
    damage: 0,
    correction: 0,
    dis: 0,
    seasons: 0,
    location: null,
    idSupplier: 1,
    // Generated columns (will be calculated by database)
    rpRate: 0,
    wpRate: 0,
    orderUnit: 0,
    stock: 0,
    isEditing: false,
    hasChanges: false,
    isNew: false,
    originalIdP: 0,
    originalBarcode: null,
    originalIdItem: 0,
    originalType: null,
    originalCompany: null,
    originalCode: null,
    originalModel: null,
    originalVat: 0,
    originalUnit: 1,
    originalPRate: 0,
    originalMargin: 0,
    originalMRate: 0,
    originalSRate: 0,
    originalBQty: 0,
    originalBPRate: 0,
    originalBSRate: 0,
    originalRQty: 0,
    originalRSRate: 0,
    originalWQty: 0,
    originalWSRate: 0,
    originalReqQty: 5,
    originalOrderBox: 1,
    originalOpenStock: 0,
    originalPurchase: 0,
    originalSale: 0,
    originalWork: 0,
    originalDamage: 0,
    originalCorrection: 0,
    originalDis: 0,
    originalSeasons: 0,
    originalLocation: null,
    originalIdSupplier: 1,
  }
}

/**
 * Load products for a specific item from the server.
 */
export function loadProducts(
  itemId: number | null,
  setLoading: (loading: boolean) => void,
  setError: (error: string | null) => void,
  setProducts: React.Dispatch<React.SetStateAction<ProductRow[]>>
) {
  if (!itemId) {
    setProducts([])
    return
  }

  setLoading(true)
  setError(null)
  getProdProducts()
    .then((data) => {
      // Filter products by item
      const filteredProducts = data.filter((product) => product.idItem === itemId)
      const productsWithState: ProductRow[] = filteredProducts.map((product) => ({
        ...product,
        isEditing: false,
        hasChanges: false,
        isNew: false,
        originalIdP: product.idP,
        originalBarcode: product.barcode,
        originalIdItem: product.idItem,
        originalType: product.type,
        originalCompany: product.company,
        originalCode: product.code,
        originalModel: product.model,
        originalVat: product.vat,
        originalUnit: product.unit,
        originalPRate: product.pRate,
        originalMargin: product.margin,
        originalMRate: product.mRate,
        originalSRate: product.sRate,
        originalBQty: product.bQty,
        originalBPRate: product.bpRate,
        originalBSRate: product.bsRate,
        originalRQty: product.rQty,
        originalRSRate: product.rsRate,
        originalWQty: product.wQty,
        originalWSRate: product.wsRate,
        originalReqQty: product.reqQty,
        originalOrderBox: product.orderBox,
        originalOpenStock: product.openStock,
        originalPurchase: product.purchase,
        originalSale: product.sale,
        originalWork: product.work,
        originalDamage: product.damage,
        originalCorrection: product.correction,
        originalDis: product.dis,
        originalSeasons: product.seasons,
        originalLocation: product.location,
        originalIdSupplier: product.idSupplier,
      }))
      setProducts(productsWithState)
    })
    .catch((err) => setError(`Failed to load products: ${err.message}`))
    .finally(() => setLoading(false))
}

/**
 * Delete a product.
 */
export function deleteProduct(
  id: number,
  setLoading: (loading: boolean) => void,
  setError: (error: string | null) => void,
  setProducts: React.Dispatch<React.SetStateAction<ProductRow[]>>
) {
  setLoading(true)
  setError(null)
  deleteProdProduct(id)
    .then(() => {
      setProducts((prev) => prev.filter((p) => p.idProduct !== id))
    })
    .catch((err) => setError(`Failed to delete product: ${err.message}`))
    .finally(() => setLoading(false))
}

/**
 * Save product changes.
 */
export async function saveProduct(
  product: ProductRow,
  setLoading: (loading: boolean) => void,
  setError: (error: string | null) => void,
  setSuccess: (success: boolean) => void,
  setProducts: React.Dispatch<React.SetStateAction<ProductRow[]>>
) {
  setLoading(true)
  setError(null)
  setSuccess(false)

  try {
    const input = {
      idP: product.idP,
      barcode: product.barcode ?? undefined,
      idItem: product.idItem,
      type: product.type ?? undefined,
      company: product.company ?? undefined,
      code: product.code ?? undefined,
      model: product.model ?? undefined,
      vat: product.vat,
      unit: product.unit,
      pRate: product.pRate,
      margin: product.margin,
      mRate: product.mRate,
      sRate: product.sRate,
      bQty: product.bQty,
      bpRate: product.bpRate,
      bsRate: product.bsRate,
      rQty: product.rQty,
      rsRate: product.rsRate,
      wQty: product.wQty,
      wsRate: product.wsRate,
      reqQty: product.reqQty,
      orderBox: product.orderBox,
      openStock: product.openStock,
      purchase: product.purchase,
      sale: product.sale,
      work: product.work,
      damage: product.damage,
      correction: product.correction,
      dis: product.dis,
      seasons: product.seasons,
      location: product.location ?? undefined,
      idSupplier: product.idSupplier,
    }

    let savedProduct
    if (product.isNew) {
      savedProduct = await createProdProduct(input)
    } else {
      savedProduct = await updateProdProduct(product.idProduct, input)
    }

    // Update the products list with the saved product
    setProducts((prev) => {
      const updated = prev.map((p) => {
        if (p.idProduct === product.idProduct) {
          return {
            ...savedProduct,
            isEditing: false,
            hasChanges: false,
            isNew: false,
            originalIdP: savedProduct.idP,
            originalBarcode: savedProduct.barcode,
            originalIdItem: savedProduct.idItem,
            originalType: savedProduct.type,
            originalCompany: savedProduct.company,
            originalCode: savedProduct.code,
            originalModel: savedProduct.model,
            originalVat: savedProduct.vat,
            originalUnit: savedProduct.unit,
            originalPRate: savedProduct.pRate,
            originalMargin: savedProduct.margin,
            originalMRate: savedProduct.mRate,
            originalSRate: savedProduct.sRate,
            originalBQty: savedProduct.bQty,
            originalBPRate: savedProduct.bpRate,
            originalBSRate: savedProduct.bsRate,
            originalRQty: savedProduct.rQty,
            originalRSRate: savedProduct.rsRate,
            originalWQty: savedProduct.wQty,
            originalWSRate: savedProduct.wsRate,
            originalReqQty: savedProduct.reqQty,
            originalOrderBox: savedProduct.orderBox,
            originalOpenStock: savedProduct.openStock,
            originalPurchase: savedProduct.purchase,
            originalSale: savedProduct.sale,
            originalWork: savedProduct.work,
            originalDamage: savedProduct.damage,
            originalCorrection: savedProduct.correction,
            originalDis: savedProduct.dis,
            originalSeasons: savedProduct.seasons,
            originalLocation: savedProduct.location,
            originalIdSupplier: savedProduct.idSupplier,
          }
        }
        return p
      })
      return updated
    })

    setSuccess(true)
    setTimeout(() => setSuccess(false), 3000)
  } catch (err: any) {
    setError(`Failed to save product: ${err.message}`)
  } finally {
    setLoading(false)
  }
}

/**
 * Check if a product has unsaved changes.
 */
export function hasUnsavedProductChanges(product: ProductRow): boolean {
  return (
    product.idP !== product.originalIdP ||
    product.barcode !== product.originalBarcode ||
    product.idItem !== product.originalIdItem ||
    product.type !== product.originalType ||
    product.company !== product.originalCompany ||
    product.code !== product.originalCode ||
    product.model !== product.originalModel ||
    product.vat !== product.originalVat ||
    product.unit !== product.originalUnit ||
    product.pRate !== product.originalPRate ||
    product.margin !== product.originalMargin ||
    product.mRate !== product.originalMRate ||
    product.sRate !== product.originalSRate ||
    product.bQty !== product.originalBQty ||
    product.bpRate !== product.originalBPRate ||
    product.bsRate !== product.originalBSRate ||
    product.rQty !== product.originalRQty ||
    product.rsRate !== product.originalRSRate ||
    product.wQty !== product.originalWQty ||
    product.wsRate !== product.originalWSRate ||
    product.reqQty !== product.originalReqQty ||
    product.orderBox !== product.originalOrderBox ||
    product.openStock !== product.originalOpenStock ||
    product.purchase !== product.originalPurchase ||
    product.sale !== product.originalSale ||
    product.work !== product.originalWork ||
    product.damage !== product.originalDamage ||
    product.correction !== product.originalCorrection ||
    product.dis !== product.originalDis ||
    product.seasons !== product.originalSeasons ||
    product.location !== product.originalLocation ||
    product.idSupplier !== product.originalIdSupplier
  )
}

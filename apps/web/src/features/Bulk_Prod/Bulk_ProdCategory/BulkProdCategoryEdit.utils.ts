//#region web/src/features/Bulk_Prod/Bulk_ProdCategory/BulkProdCategoryEdit.utils.ts
/**
 * This file contains helper functions for the BulkProdCategoryEdit component.
 * It handles data loading, adding, deleting, and saving operations for all three levels:
 * - Categories (Level 1)
 * - Items (Level 2)
 * - Products (Level 3)
 */
//#endregion

import React from 'react'
import {
  getBulkProdCategories,
  createBulkProdCategory,
  updateBulkProdCategory,
  deleteBulkProdCategory,
  getBulkProdItems,
  createBulkProdItem,
  updateBulkProdItem,
  deleteBulkProdItem,
  getBulkProdProducts,
  createBulkProdProduct,
  updateBulkProdProduct,
  deleteBulkProdProduct,
} from '../Bulk_Prod.api'
import type { CategoryRow, ItemRow, BulkProdProductRow } from './BulkProdCategoryEdit.types'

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
  getBulkProdCategories()
    .then((data: any[]) => {
      const categoriesWithState: CategoryRow[] = data.map((category: any) => ({
        ...category,
        isEditing: false,
        hasChanges: false,
        isNew: false,
        originalCategoryName: category.categoryName,
        originalOrdNo: category.ordNo,
      }))
      setCategories(categoriesWithState)
    })
    .catch((err: any) => setError(`Failed to load categories: ${err.message}`))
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
  deleteBulkProdCategory(id)
    .then(() => {
      setCategories((prev) => prev.filter((c: any) => c.idCategory !== id))
    })
    .catch((err: any) => setError(`Failed to delete category: ${err.message}`))
    .finally(() => setLoading(false))
}

/**
 * Save category changes.
 */
export async function saveCategory(
  category: any,
  setLoading: (loading: boolean) => void,
  setError: (error: string | null) => void,
  setSuccess: (success: boolean) => void,
  setCategories: React.Dispatch<React.SetStateAction<CategoryRow[]>>
) {
  setLoading(true)
  setError(null)
  setSuccess(false)

  try {
    let savedCategory
    if (category.isNew) {
      // Create new category
      const input = {
        categoryName: category.categoryName!,
        ordNo: category.ordNo,
      }
      savedCategory = await createBulkProdCategory(input)
    } else {
      // Update existing category
      const input: any = {}
      if (category.categoryName !== category.originalCategoryName) {
        input.categoryName = category.categoryName
      }
      if (category.ordNo !== category.originalOrdNo) {
        input.ordNo = category.ordNo
      }
      if (Object.keys(input).length > 0) {
        savedCategory = await updateBulkProdCategory(category.idCategory, input)
      } else {
        savedCategory = category
      }
    }

    // Update the category in the list
    setCategories((prev) =>
      prev.map((c: any) => {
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
    )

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
export function hasUnsavedCategoryChanges(category: any): boolean {
  return (
    category.categoryName !== category.originalCategoryName ||
    category.ordNo !== category.originalOrdNo
  )
}

// ── Item Helpers (Level 2) ────────────────────────────────────────────────────────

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
  categoryId: number,
  setLoading: (loading: boolean) => void,
  setError: (error: string | null) => void,
  setItems: React.Dispatch<React.SetStateAction<ItemRow[]>>
) {
  setLoading(true)
  setError(null)
  getBulkProdItems({ idCategory: categoryId })
    .then((data: any[]) => {
      const itemsWithState: ItemRow[] = data.map((item: any) => ({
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
    .catch((err: any) => setError(`Failed to load items: ${err.message}`))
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
  deleteBulkProdItem(id)
    .then(() => {
      setItems((prev) => prev.filter((i: any) => i.idItem !== id))
    })
    .catch((err: any) => setError(`Failed to delete item: ${err.message}`))
    .finally(() => setLoading(false))
}

/**
 * Save item changes.
 */
export async function saveItem(
  item: any,
  setLoading: (loading: boolean) => void,
  setError: (error: string | null) => void,
  setSuccess: (success: boolean) => void,
  setItems: React.Dispatch<React.SetStateAction<ItemRow[]>>
) {
  setLoading(true)
  setError(null)
  setSuccess(false)

  try {
    let savedItem
    if (item.isNew) {
      // Create new item
      const input = {
        catPartA: item.catPartA!,
        catPartB: item.catPartB,
        idCategory: item.idCategory!,
      }
      savedItem = await createBulkProdItem(input)
    } else {
      // Update existing item
      const input: any = {}
      if (item.catPartA !== item.originalCatPartA) {
        input.catPartA = item.catPartA
      }
      if (item.catPartB !== item.originalCatPartB) {
        input.catPartB = item.catPartB
      }
      if (item.idCategory !== item.originalIdCategory) {
        input.idCategory = item.idCategory
      }
      if (Object.keys(input).length > 0) {
        savedItem = await updateBulkProdItem(item.idItem, input)
      } else {
        savedItem = item
      }
    }

    // Update the item in the list
    setItems((prev) =>
      prev.map((i: any) => {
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
    )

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
export function hasUnsavedItemChanges(item: any): boolean {
  return (
    item.catPartA !== item.originalCatPartA ||
    item.catPartB !== item.originalCatPartB ||
    item.idCategory !== item.originalIdCategory
  )
}

// ── Product Helpers (Level 3) ───────────────────────────────────────────────────────

/**
 * Helper function to create initial form data for a new product.
 */
export function createInitialProductFormData(): Partial<BulkProdProductRow> {
  return {
    idProduct: 0,
    idP: 0,
    barcode: null,
    idItem: 0,
    company: null,
    code: null,
    model: null,
    pRate: 0,
    margin: 0,
    mRate: 0,
    sRate: 0,
    reqQty: 5,
    orderQty: 1,
    openStock: 0,
    purchase: 0,
    sale: 0,
    damage: 0,
    correction: 0,
    dis: 0,
    location: null,
    stock: 0,
    isEditing: false,
    hasChanges: false,
    isNew: false,
    originalIdP: 0,
    originalBarcode: null,
    originalIdItem: 0,
    originalCompany: null,
    originalCode: null,
    originalModel: null,
    originalPRate: 0,
    originalMargin: 0,
    originalMRate: 0,
    originalSRate: 0,
    originalReqQty: 5,
    originalOrderQty: 1,
    originalOpenStock: 0,
    originalPurchase: 0,
    originalSale: 0,
    originalDamage: 0,
    originalCorrection: 0,
    originalDis: 0,
    originalLocation: null,
  }
}

/**
 * Load products for a specific item from the server.
 */
export function loadProducts(
  itemId: number,
  setLoading: (loading: boolean) => void,
  setError: (error: string | null) => void,
  setProducts: React.Dispatch<React.SetStateAction<BulkProdProductRow[]>>
) {
  setLoading(true)
  setError(null)
  getBulkProdProducts()
    .then((data: any[]) => {
      const productsWithState: BulkProdProductRow[] = data
        .filter((product: any) => product.idItem === itemId)
        .map((product: any) => ({
          ...product,
          isEditing: false,
          hasChanges: false,
          isNew: false,
          originalIdP: product.idP,
          originalBarcode: product.barcode,
          originalIdItem: product.idItem,
          originalCompany: product.company,
          originalCode: product.code,
          originalModel: product.model,
          originalPRate: product.pRate,
          originalMargin: product.margin,
          originalMRate: product.mRate,
          originalSRate: product.sRate,
          originalReqQty: product.reqQty,
          originalOrderQty: product.orderQty,
          originalOpenStock: product.openStock,
          originalPurchase: product.purchase,
          originalSale: product.sale,
          originalDamage: product.damage,
          originalCorrection: product.correction,
          originalDis: product.dis,
          originalLocation: product.location,
        }))
      setProducts(productsWithState)
    })
    .catch((err: any) => setError(`Failed to load products: ${err.message}`))
    .finally(() => setLoading(false))
}

/**
 * Delete a product.
 */
export function deleteProduct(
  id: number,
  setLoading: (loading: boolean) => void,
  setError: (error: string | null) => void,
  setProducts: React.Dispatch<React.SetStateAction<BulkProdProductRow[]>>
) {
  setLoading(true)
  setError(null)
  deleteBulkProdProduct(id)
    .then(() => {
      setProducts((prev) => prev.filter((p: any) => p.idProduct !== id))
    })
    .catch((err: any) => setError(`Failed to delete product: ${err.message}`))
    .finally(() => setLoading(false))
}

/**
 * Save product changes.
 */
export async function saveProduct(
  product: any,
  setLoading: (loading: boolean) => void,
  setError: (error: string | null) => void,
  setSuccess: (success: boolean) => void,
  setProducts: React.Dispatch<React.SetStateAction<BulkProdProductRow[]>>
) {
  setLoading(true)
  setError(null)
  setSuccess(false)

  try {
    let savedProduct
    if (product.isNew) {
      // Create new product
      const input = {
        idP: product.idP!,
        barcode: product.barcode,
        idItem: product.idItem!,
        company: product.company,
        code: product.code,
        model: product.model,
        pRate: product.pRate,
        margin: product.margin,
        mRate: product.mRate,
        sRate: product.sRate,
        reqQty: product.reqQty,
        orderQty: product.orderQty,
        openStock: product.openStock,
        purchase: product.purchase,
        sale: product.sale,
        damage: product.damage,
        correction: product.correction,
        dis: product.dis,
        location: product.location,
      }
      savedProduct = await createBulkProdProduct(input)
    } else {
      // Update existing product
      const input: any = {}
      if (product.idP !== product.originalIdP) {
        input.idP = product.idP
      }
      if (product.barcode !== product.originalBarcode) {
        input.barcode = product.barcode
      }
      if (product.company !== product.originalCompany) {
        input.company = product.company
      }
      if (product.code !== product.originalCode) {
        input.code = product.code
      }
      if (product.model !== product.originalModel) {
        input.model = product.model
      }
      if (product.pRate !== product.originalPRate) {
        input.pRate = product.pRate
      }
      if (product.margin !== product.originalMargin) {
        input.margin = product.margin
      }
      if (product.mRate !== product.originalMRate) {
        input.mRate = product.mRate
      }
      if (product.sRate !== product.originalSRate) {
        input.sRate = product.sRate
      }
      if (product.reqQty !== product.originalReqQty) {
        input.reqQty = product.reqQty
      }
      if (product.orderQty !== product.originalOrderQty) {
        input.orderQty = product.orderQty
      }
      if (product.openStock !== product.originalOpenStock) {
        input.openStock = product.openStock
      }
      if (product.purchase !== product.originalPurchase) {
        input.purchase = product.purchase
      }
      if (product.sale !== product.originalSale) {
        input.sale = product.sale
      }
      if (product.damage !== product.originalDamage) {
        input.damage = product.damage
      }
      if (product.correction !== product.originalCorrection) {
        input.correction = product.correction
      }
      if (product.dis !== product.originalDis) {
        input.dis = product.dis
      }
      if (product.location !== product.originalLocation) {
        input.location = product.location
      }
      if (Object.keys(input).length > 0) {
        savedProduct = await updateBulkProdProduct(product.idProduct, input)
      } else {
        savedProduct = product
      }
    }

    // Update the product in the list
    setProducts((prev) =>
      prev.map((p: any) => {
        if (p.idProduct === product.idProduct) {
          return {
            ...savedProduct,
            isEditing: false,
            hasChanges: false,
            isNew: false,
            originalIdP: savedProduct.idP,
            originalBarcode: savedProduct.barcode,
            originalIdItem: savedProduct.idItem,
            originalCompany: savedProduct.company,
            originalCode: savedProduct.code,
            originalModel: savedProduct.model,
            originalPRate: savedProduct.pRate,
            originalMargin: savedProduct.margin,
            originalMRate: savedProduct.mRate,
            originalSRate: savedProduct.sRate,
            originalReqQty: savedProduct.reqQty,
            originalOrderQty: savedProduct.orderQty,
            originalOpenStock: savedProduct.openStock,
            originalPurchase: savedProduct.purchase,
            originalSale: savedProduct.sale,
            originalDamage: savedProduct.damage,
            originalCorrection: savedProduct.correction,
            originalDis: savedProduct.dis,
            originalLocation: savedProduct.location,
          }
        }
        return p
      })
    )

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
export function hasUnsavedProductChanges(product: any): boolean {
  return (
    product.idP !== product.originalIdP ||
    product.barcode !== product.originalBarcode ||
    product.company !== product.originalCompany ||
    product.code !== product.originalCode ||
    product.model !== product.originalModel ||
    product.pRate !== product.originalPRate ||
    product.margin !== product.originalMargin ||
    product.mRate !== product.originalMRate ||
    product.sRate !== product.originalSRate ||
    product.reqQty !== product.originalReqQty ||
    product.orderQty !== product.originalOrderQty ||
    product.openStock !== product.originalOpenStock ||
    product.purchase !== product.originalPurchase ||
    product.sale !== product.originalSale ||
    product.damage !== product.originalDamage ||
    product.correction !== product.originalCorrection ||
    product.dis !== product.originalDis ||
    product.location !== product.originalLocation
  )
}

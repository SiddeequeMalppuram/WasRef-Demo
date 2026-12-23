//#region web/src/features/Bulk_Prod/Bulk_ProdProduct/BulkProdProductEdit.utils.ts
/**
 * This file contains helper functions for the BulkProdProductEdit component.
 * It handles data loading, adding, deleting, and saving operations for bulk products.
 */
//#endregion

import React from 'react'
import {
  getBulkProdProducts,
  createBulkProdProduct,
  updateBulkProdProduct,
  deleteBulkProdProduct,
} from '../Bulk_Prod.api'
import type { BulkProductRow } from './BulkProdProductEdit.types'

// ── Product Helpers ──────────────────────────────────────────────────────────────

/**
 * Helper function to create initial form data for a new bulk product.
 */
export function createInitialFormData(): Partial<BulkProductRow> {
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
 * Load bulk products from the server.
 */
export function loadData(
  setLoading: (loading: boolean) => void,
  setError: (error: string | null) => void,
  setProducts: React.Dispatch<React.SetStateAction<BulkProductRow[]>>
) {
  setLoading(true)
  setError(null)
  getBulkProdProducts()
    .then((data: any[]) => {
      const productsWithState: BulkProductRow[] = data.map((product: any) => ({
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
    .catch((err: any) => setError(`Failed to load bulk products: ${err.message}`))
    .finally(() => setLoading(false))
}

/**
 * Delete a bulk product.
 */
export function deleteProduct(
  id: number,
  setLoading: (loading: boolean) => void,
  setError: (error: string | null) => void,
  setProducts: React.Dispatch<React.SetStateAction<BulkProductRow[]>>
) {
  setLoading(true)
  setError(null)
  deleteBulkProdProduct(id)
    .then(() => {
      setProducts((prev) => prev.filter((p: any) => p.idProduct !== id))
    })
    .catch((err: any) => setError(`Failed to delete bulk product: ${err.message}`))
    .finally(() => setLoading(false))
}

/**
 * Save product changes.
 */
export async function saveChanges(
  product: BulkProductRow,
  setSaving: (saving: boolean) => void,
  setError: (error: string | null) => void,
  setSuccess: (success: boolean) => void,
  setProducts: React.Dispatch<React.SetStateAction<BulkProductRow[]>>
) {
  setSaving(true)
  setError(null)

  try {
    let savedProduct

    if (product.isNew) {
      // Create new product
      const { idProduct, isNew, isEditing, hasChanges, originalIdP, originalBarcode, originalIdItem, originalCompany, originalCode, originalModel, originalPRate, originalMargin, originalMRate, originalSRate, originalReqQty, originalOrderQty, originalOpenStock, originalPurchase, originalSale, originalDamage, originalCorrection, originalDis, originalLocation, ...input } = product
      // Convert null to undefined for API compatibility
      const apiInput = {
        ...input,
        barcode: input.barcode ?? undefined,
        company: input.company ?? undefined,
        code: input.code ?? undefined,
        model: input.model ?? undefined,
        location: input.location ?? undefined,
      }
      savedProduct = await createBulkProdProduct(apiInput)
    } else {
      // Update existing product
      const { idProduct, isNew, isEditing, hasChanges, originalIdP, originalBarcode, originalIdItem, originalCompany, originalCode, originalModel, originalPRate, originalMargin, originalMRate, originalSRate, originalReqQty, originalOrderQty, originalOpenStock, originalPurchase, originalSale, originalDamage, originalCorrection, originalDis, originalLocation, ...input } = product
      // Convert null to undefined for API compatibility
      const apiInput = {
        ...input,
        barcode: input.barcode ?? undefined,
        company: input.company ?? undefined,
        code: input.code ?? undefined,
        model: input.model ?? undefined,
        location: input.location ?? undefined,
      }
      savedProduct = await updateBulkProdProduct(idProduct, apiInput)
    }

    // Update products list with saved product
    setProducts((prev) => {
      if (product.isNew) {
        return [
          ...prev,
          {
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
          } as BulkProductRow,
        ]
      } else {
        return prev.map((p) =>
          p.idProduct === product.idProduct
            ? ({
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
              } as BulkProductRow)
            : p
        )
      }
    })

    setSuccess(true)
    setTimeout(() => setSuccess(false), 3000)
  } catch (err: any) {
    setError(`Failed to save bulk product: ${err.message}`)
  } finally {
    setSaving(false)
  }
}

/**
 * Check if a product has unsaved changes.
 */
export function hasUnsavedChanges(product: BulkProductRow): boolean {
  return (
    product.idP !== product.originalIdP ||
    product.barcode !== product.originalBarcode ||
    product.idItem !== product.originalIdItem ||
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

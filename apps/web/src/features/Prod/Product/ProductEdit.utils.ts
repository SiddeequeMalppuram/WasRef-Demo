//#region web/src/features/Prod/Product/ProductEdit.utils.ts
/**
 * This file contains helper functions for the ProductEdit component.
 * It handles data loading, adding, deleting, and saving operations.
 */
//#endregion

import React from 'react'
import { getProdProducts, createProdProduct, updateProdProduct, deleteProdProduct } from '../Prod.api'
import type { ProductRow } from './ProductEdit.types'

// Form Helpers

/**
 * Helper function to create initial form data for a new product.
 */
export function createInitialFormData(): Partial<ProductRow> {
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

// Data Operations

/**
 * Load products from the server.
 */
export function loadData(
  setLoading: (loading: boolean) => void,
  setError: (error: string | null) => void,
  setProducts: React.Dispatch<React.SetStateAction<ProductRow[]>>
) {
  setLoading(true)
  setError(null)
  getProdProducts()
    .then((data) => {
      const productsWithState: ProductRow[] = data.map((product) => ({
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
export async function saveChanges(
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
export function hasUnsavedChanges(product: ProductRow): boolean {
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

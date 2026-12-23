//#region web/src/features/Bulk_Prod/Bulk_ProdCategory/BulkProdCategoryEdit.types.ts
/**
 * This file contains TypeScript type definitions for the BulkProdCategoryEdit component.
 * It includes CategoryRow, ItemRow, and BulkProdProductRow interfaces with UI state management.
 */
//#endregion

import type {
  BulkProdCategoryDTO,
  BulkProdItemDTO,
  BulkProdProductDTO,
} from '../Bulk_Prod.types'

// Types

/**
 * CategoryRow - Represents a bulk category row in the table with additional UI state (Level 1).
 */
export interface CategoryRow extends BulkProdCategoryDTO {
  isEditing: boolean
  hasChanges: boolean
  isNew: boolean
  // Original values for change detection
  originalCategoryName: string | null
  originalOrdNo: number | null
}

/**
 * ItemRow - Represents a bulk item row in the subform with additional UI state (Level 2).
 */
export interface ItemRow extends BulkProdItemDTO {
  isEditing: boolean
  hasChanges: boolean
  isNew: boolean
  // Original values for change detection
  originalCatPartA: string | null
  originalCatPartB: string | null
  originalIdCategory: number | null
}

/**
 * BulkProdProductRow - Represents a bulk product row in the subsubform/table with additional UI state (Level 3).
 */
export interface BulkProdProductRow extends BulkProdProductDTO {
  isEditing: boolean
  hasChanges: boolean
  isNew: boolean
  // Original values for change detection
  originalIdP: number
  originalBarcode: string | null
  originalIdItem: number
  originalCompany: string | null
  originalCode: string | null
  originalModel: string | null
  originalPRate: number
  originalMargin: number
  originalMRate: number
  originalSRate: number
  originalReqQty: number
  originalOrderQty: number
  originalOpenStock: number
  originalPurchase: number
  originalSale: number
  originalDamage: number
  originalCorrection: number
  originalDis: number
  originalLocation: string | null
}

/**
 * CategoryEditSetters - Helper type for setter functions in the component.
 */
export interface CategoryEditSetters {
  setLoading: (loading: boolean) => void
  setSaving: (saving: boolean) => void
  setError: (error: string | null) => void
  setSuccess: (success: boolean) => void
  setCategories: (categories: CategoryRow[]) => void
  setItems: (items: ItemRow[]) => void
  setProducts: (products: BulkProdProductRow[]) => void
  setValidationErrors: (errors: { [key: string]: any }) => void
}

/**
 * CategoryEditState - Represents the state of the CategoryEdit component.
 */
export interface CategoryEditState {
  categories: CategoryRow[]
  items: ItemRow[]
  products: BulkProdProductRow[]
  loading: boolean
  saving: boolean
  error: string | null
  success: boolean
  expandedCategories: Set<number>
  expandedItems: Set<number>
  categoryFormData: Partial<CategoryRow>
  itemFormData: Partial<ItemRow>
  productFormData: Partial<BulkProdProductRow>
  editingCategory: number | null
  editingItem: number | null
  editingProduct: number | null
  validationErrors: {
    [key: string]: {
      categoryName?: string
      catPartA?: string
      idP?: string
    }
  }
}

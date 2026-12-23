//#region web/src/features/Prod/Category/ProdCategoryEdit.types.ts
/**
 * This file contains TypeScript type definitions for the ProdCategoryEdit component.
 * It includes CategoryRow, ItemRow, and ProductRow interfaces with UI state management.
 */
//#endregion

import type {
  ProdCategoryDTO,
  ProdItemDTO,
  ProdProductDTO,
} from '../Prod.types'

// Types

/**
 * CategoryRow - Represents a category row in the table with additional UI state (Level 1).
 */
export interface CategoryRow extends ProdCategoryDTO {
  isEditing: boolean
  hasChanges: boolean
  isNew: boolean
  // Original values for change detection
  originalCategoryName: string | null
  originalOrdNo: number | null
}

/**
 * ItemRow - Represents an item row in the subform with additional UI state (Level 2).
 */
export interface ItemRow extends ProdItemDTO {
  isEditing: boolean
  hasChanges: boolean
  isNew: boolean
  // Original values for change detection
  originalCatPartA: string | null
  originalCatPartB: string | null
  originalIdCategory: number | null
}

/**
 * ProductRow - Represents a product row in the subsubform/table with additional UI state (Level 3).
 */
export interface ProductRow extends ProdProductDTO {
  isEditing: boolean
  hasChanges: boolean
  isNew: boolean
  // Original values for change detection
  originalIdP: number
  originalBarcode: string | null
  originalIdItem: number
  originalType: string | null
  originalCompany: string | null
  originalCode: string | null
  originalModel: string | null
  originalVat: number
  originalUnit: number
  originalPRate: number
  originalMargin: number
  originalMRate: number
  originalSRate: number
  originalBQty: number
  originalBPRate: number
  originalBSRate: number
  originalRQty: number
  originalRSRate: number
  originalWQty: number
  originalWSRate: number
  originalReqQty: number
  originalOrderBox: number
  originalOpenStock: number
  originalPurchase: number
  originalSale: number
  originalWork: number
  originalDamage: number
  originalCorrection: number
  originalDis: number
  originalSeasons: number
  originalLocation: string | null
  originalIdSupplier: number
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
  setProducts: (products: ProductRow[]) => void
  setValidationErrors: (errors: { [key: string]: any }) => void
}

/**
 * CategoryEditState - Represents the state of the CategoryEdit component.
 */
export interface CategoryEditState {
  categories: CategoryRow[]
  items: ItemRow[]
  products: ProductRow[]
  loading: boolean
  saving: boolean
  error: string | null
  success: boolean
  validationErrors: {
    [key: string]: {
      categoryName?: string
      catPartA?: string
    }
  }
}

// Styles

/**
 * Styling constants for the CategoryEdit component.
 */
export const CATEGORY_EDIT_STYLES = {
  container: 'space-y-4',
  card: '',
  cardContent: '',
  table: 'w-full border-collapse min-h-[200px]',
  tableHeader: 'text-left p-3 font-medium',
  tableCell: 'p-3',
  tableRow: 'border-b hover:bg-muted/30',
  input: 'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
  label: 'text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
  button: 'inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50',
  errorText: 'text-red-500 text-xs',
} as const

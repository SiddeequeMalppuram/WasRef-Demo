//#region web/src/features/Prod/Product/ProductEdit.types.ts
/**
 * This file contains TypeScript type definitions for the ProductEdit component.
 * It includes the ProductRow interface and styling constants.
 */
//#endregion

import type { ProdProductDTO } from '../Prod.types'

// Types

/**
 * ProductRow - Represents a product row in the table with additional UI state.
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
 * ProductEditSetters - Helper type for setter functions in the component.
 */
export interface ProductEditSetters {
  setLoading: (loading: boolean) => void
  setSaving: (saving: boolean) => void
  setError: (error: string | null) => void
  setSuccess: (success: boolean) => void
  setProducts: (products: ProductRow[]) => void
  setValidationErrors: (errors: { [key: string]: any }) => void
}

/**
 * ProductEditState - Represents the state of the ProductEdit component.
 */
export interface ProductEditState {
  products: ProductRow[]
  loading: boolean
  saving: boolean
  error: string | null
  success: boolean
  validationErrors: {
    [key: string]: {
      idP?: string
      idItem?: string
    }
  }
}

// Styles

/**
 * Styling constants for the ProductEdit component.
 */
export const PRODUCT_EDIT_STYLES = {
  container: 'space-y-4',
  card: '',
  cardContent: '',
  table: 'w-full border-collapse min-h-[300px]',
  tableHeader: 'text-left p-3 font-medium',
  tableCell: 'p-3',
  tableRow: 'border-b hover:bg-muted/30',
  input: 'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
  label: 'text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
  button: 'inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50',
  errorText: 'text-red-500 text-xs',
} as const

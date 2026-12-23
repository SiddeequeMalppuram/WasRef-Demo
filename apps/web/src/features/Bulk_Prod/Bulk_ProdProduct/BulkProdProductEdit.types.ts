//#region web/src/features/Bulk_Prod/Bulk_ProdProduct/BulkProdProductEdit.types.ts
/**
 * This file contains TypeScript type definitions for BulkProdProductEdit component.
 * It includes BulkProductRow interface and styling constants.
 */
//#endregion

import type { BulkProdProductDTO } from '../Bulk_Prod.types'

// Types

/**
 * BulkProductRow - Represents a bulk product row in table with additional UI state.
 */
export interface BulkProductRow extends BulkProdProductDTO {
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
 * BulkProdProductEditSetters - Helper type for setter functions in component.
 */
export interface BulkProdProductEditSetters {
  setLoading: (loading: boolean) => void
  setSaving: (saving: boolean) => void
  setError: (error: string | null) => void
  setSuccess: (success: boolean) => void
  setProducts: (products: BulkProductRow[]) => void
  setValidationErrors: (errors: { [key: string]: any }) => void
}

/**
 * BulkProdProductEditState - Represents state of BulkProdProductEdit component.
 */
export interface BulkProdProductEditState {
  products: BulkProductRow[]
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
 * Styling constants for BulkProdProductEdit component.
 */
export const Bulk_ProdPRODUCT_EDIT_STYLES = {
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

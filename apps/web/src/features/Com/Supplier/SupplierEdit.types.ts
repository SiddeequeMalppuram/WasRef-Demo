//#region web/src/features/Com/Supplier/SupplierEdit.types.ts
/**
 * This file contains TypeScript type definitions for the SupplierEdit component.
 * It includes the SupplierRow interface and styling constants.
 */
//#endregion

import type { ComSupplierDTO } from './Supplier.types'

// Types

/**
 * SupplierRow - Represents a supplier row in the table with additional UI state.
 */
export interface SupplierRow extends ComSupplierDTO {
  isEditing: boolean
  hasChanges: boolean
  isNew: boolean
  // Original values for change detection
  originalIdDirector: number
  originalSale: number
  originalWork: number
  originalParts: number
  originalBulk: number
  originalMark: string | null
  originalFirstName: string
  originalLastName: string | null
  originalAddress: string | null
  originalPhone1: string | null
  originalPhone2: string | null
  originalFax: string | null
  originalCity: string | null
  originalCountry: string | null
  originalEmail: string | null
  originalHomePage: string | null
  originalTrn: string | null
  originalLocLatitude: string | null
  originalLocLongitude: string | null
  originalLocDescription: string | null
  originalUpdateId: string
  originalSupplierName: string
  originalContactName: string | null
}

/**
 * SupplierEditSetters - Helper type for setter functions in the component.
 */
export interface SupplierEditSetters {
  setLoading: (loading: boolean) => void
  setSaving: (saving: boolean) => void
  setError: (error: string | null) => void
  setSuccess: (success: boolean) => void
  setSuppliers: (suppliers: SupplierRow[]) => void
  setValidationErrors: (errors: { [key: string]: any }) => void
}

/**
 * SupplierEditState - Represents the state of the SupplierEdit component.
 */
export interface SupplierEditState {
  suppliers: SupplierRow[]
  loading: boolean
  saving: boolean
  error: string | null
  success: boolean
  validationErrors: {
    [key: string]: {
      supplierName?: string
    }
  }
}

// Styles

/**
 * Styling constants for the SupplierEdit component.
 */
export const SUPPLIER_EDIT_STYLES = {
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

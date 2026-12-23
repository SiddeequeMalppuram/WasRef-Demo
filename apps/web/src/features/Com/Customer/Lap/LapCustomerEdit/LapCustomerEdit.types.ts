//#region web/src/features/Com/Customer/Lap/LapCustomerEdit/LapCustomerEdit.types.ts
/**
 * This file contains TypeScript type definitions for the LapCustomerEdit component.
 * It includes the CustomerRow interface and styling constants.
 *
 * Hierarchy:
 *   Types
 *     ├─ CustomerRow         → row + original* snapshot fields for change detection
 *     ├─ CustomerEditSetters → setter helper contract
 *     ├─ CustomerEditState   → component state shape
 *     └─ CUSTOMER_EDIT_STYLES → styling constants
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import type { ComCustomerDTO } from '../../Customer.types'

// -------------------------------------------------------------------------------
// -- Types ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * CustomerRow - Represents a customer row in the table with additional UI state.
 */
export interface CustomerRow extends ComCustomerDTO {
  isEditing: boolean
  hasChanges: boolean
  isNew: boolean
  // Original values for change detection
  originalSale: boolean
  originalWork: boolean
  originalParts: boolean
  originalBulk: boolean
  originalMark: string | null
  originalIdGroup: number
  originalFirstname: string
  originalLastname: string | null
  originalAddress: string | null
  originalPhone1: string | null
  originalPhone2: string | null
  originalCity: string | null
  originalLocLatitude: string | null
  originalLocLongitude: string | null
  originalLocDescription: string | null
  originalCountry: string | null
  originalEmail: string | null
  originalHomePage: string | null
  originalTrn: string | null
  originalIdDirector: number
  originalCustomerName: string
}

/**
 * CustomerEditSetters - Helper type for setter functions in the component.
 */
export interface CustomerEditSetters {
  setLoading: (loading: boolean) => void
  setSaving: (saving: boolean) => void
  setError: (error: string | null) => void
  setSuccess: (success: boolean) => void
  setCustomers: (customers: CustomerRow[]) => void
  setValidationErrors: (errors: { [key: string]: any }) => void
}

/**
 * CustomerEditState - Represents the state of the CustomerEdit component.
 */
export interface CustomerEditState {
  customers: CustomerRow[]
  loading: boolean
  saving: boolean
  error: string | null
  success: boolean
  validationErrors: {
    [key: string]: {
      customerName?: string
    }
  }
}

// -------------------------------------------------------------------------------
// -- Styles ---------------------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Styling constants for the CustomerEdit component.
 */
export const CUSTOMER_EDIT_STYLES = {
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

//#region web/src/features/Com/EditResources/ResourcesEdit.types.ts
/**
 * This file contains TypeScript type definitions for the ResourcesEdit component, including:
 * - ResourceRow: Represents a resource in the editable table
 * - ResourcesEditState: Component state
 * - ResourcesEditSetters: State setter functions
 */
//#endregion

/**
 * ResourceRow - Represents a resource in the editable table.
 * Contains all resource fields along with editing state flags and original values for change tracking.
 */
export interface ResourceRow {
  idResources: number
  resourceName: string
  phone1: string | null
  phone2: string | null
  address: string | null
  country: string | null
  IN: number
  Login: number
  Password: string | null
  Show: number
  Employee: number
  salary: number
  allowance: number
  bonus: number
  total: number
  AllowOverTime: number
  OverTimeAmo: number
  Yearly: number
  Monthly: number
  AllowPaid: number
  AllowVisa: number
  VisaAmo: number
  Cashier: number
  Depositor: number
  Investor: number
  Owner: number
  Ownership: number
  Partner: number
  Partnership: number
  Stakeholder: number
  AllowCommission: number
  Commission: number
  Producer: number
  Director: number
  Executor: number
  Helper: number
  updateId: string
  isEditing: boolean
  hasChanges: boolean
  isNew: boolean
  originalResourceName: string
  originalPhone1: string | null
  originalPhone2: string | null
  originalAddress: string | null
  originalCountry: string | null
  originalIN: number
  originalLogin: number
  originalPassword: string | null
  originalShow: number
  originalEmployee: number
  originalSalary: number
  originalAllowance: number
  originalBonus: number
  originalAllowOverTime: number
  originalOverTimeAmo: number
  originalYearly: number
  originalMonthly: number
  originalAllowPaid: number
  originalAllowVisa: number
  originalVisaAmo: number
  originalCashier: number
  originalDepositor: number
  originalInvestor: number
  originalOwner: number
  originalOwnership: number
  originalPartner: number
  originalPartnership: number
  originalStakeholder: number
  originalAllowCommission: number
  originalCommission: number
  originalProducer: number
  originalDirector: number
  originalExecutor: number
  originalHelper: number
  originalUpdateId: string
}

/**
 * ResourcesEditState - Component state.
 * Contains all state variables for the ResourcesEdit component.
 */
export interface ResourcesEditState {
  resources: ResourceRow[]
  loading: boolean
  saving: boolean
  error: string | null
  success: boolean
  validationErrors: {
    [key: string]: {
      resourceName?: string
      updateId?: string
      password?: string
    }
  }
}

/**
 * ResourcesEditSetters - State setter functions.
 * Provides type-safe setters for all state variables.
 */
export interface ResourcesEditSetters {
  setResources: React.Dispatch<React.SetStateAction<ResourceRow[]>>
  setLoading: React.Dispatch<React.SetStateAction<boolean>>
  setSaving: React.Dispatch<React.SetStateAction<boolean>>
  setError: React.Dispatch<React.SetStateAction<string | null>>
  setSuccess: React.Dispatch<React.SetStateAction<boolean>>
  setValidationErrors: React.Dispatch<React.SetStateAction<ResourcesEditState['validationErrors']>>
}

/**
 * Table cell styles for visual feedback.
 */
export const RESOURCES_EDIT_STYLES = {
  container: 'space-y-4',
  card: '',
  cardContent: '',
  table: 'w-full border-collapse min-h-[300px]',
  tableHeader: 'text-left px-4 py-3 font-medium bg-gray-100 text-gray-700',
  tableCell: 'px-4 py-3',
  tableRow: 'border-b border-border hover:bg-gray-50 even:bg-gray-50/50',
  input: 'flex h-9 w-full rounded-md border border-border bg-white px-3 py-1 text-base shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
  label: 'text-sm font-medium leading-none text-muted-foreground peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
  button: 'inline-flex items-center justify-center rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  errorText: 'text-destructive text-xs',
  editedCell: 'bg-warning-bg',
  errorCell: 'bg-destructive-bg',
} as const

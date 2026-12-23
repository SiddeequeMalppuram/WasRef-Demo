//#region web/src/features/Com/EditResources/ResourcesEdit.utils.ts
/**
 * This file provides helper functions for resource management operations, including:
 * - Data loading and change detection
 * - CRUD operations (add, delete, update, cancel)
 * - Validation functions for required fields
 * - Save operations with error handling
 */
//#endregion

import { getComResources, createComResource, updateComResource } from './Resources.api'
import type { ResourceRow, ResourcesEditSetters, ResourcesEditState } from './ResourcesEdit.types'

// ── Change Detection ─────────────────────────────────────────────────────────────

/**
 * Check if there are any unsaved changes across all resources.
 * This checks the hasChanges flag for resources to enable/disable "Save Changes" button.
 */
export function hasUnsavedChanges(resources: ResourceRow[]): boolean {
  return resources.some((r) => r.hasChanges)
}

// ── Data Loading ────────────────────────────────────────────────────────────────

/**
 * Load all resources from the API on mount and after saving changes.
 * Transforms API response into ResourceRow format with editing state and original values.
 */
export async function loadData(
  setLoading: ResourcesEditSetters['setLoading'],
  setError: ResourcesEditSetters['setError'],
  setResources: ResourcesEditSetters['setResources'],
  onSuccess?: () => void
) {
  try {
    setLoading(true)
    setError(null)
    const resourcesData = await getComResources()

    // Transform to ResourceRow format with editing state and original values
    setResources(
      resourcesData.map((resource) => ({
        idResources: resource.idResources,
        resourceName: resource.resourceName,
        phone1: resource.phone1,
        phone2: resource.phone2,
        address: resource.address,
        country: resource.country,
        IN: resource.IN,
        Login: resource.Login,
        Password: null, // Password is never loaded from API
        Show: resource.Show,
        Employee: resource.Employee,
        salary: resource.salary,
        allowance: resource.allowance,
        bonus: resource.bonus,
        total: resource.total,
        AllowOverTime: resource.AllowOverTime,
        OverTimeAmo: resource.OverTimeAmo,
        Yearly: resource.Yearly,
        Monthly: resource.Monthly,
        AllowPaid: resource.AllowPaid,
        AllowVisa: resource.AllowVisa,
        VisaAmo: resource.VisaAmo,
        Cashier: resource.Cashier,
        Depositor: resource.Depositor,
        Investor: resource.Investor,
        Owner: resource.Owner,
        Ownership: resource.Ownership,
        Partner: resource.Partner,
        Partnership: resource.Partnership,
        Stakeholder: resource.Stakeholder,
        AllowCommission: resource.AllowCommission,
        Commission: resource.Commission,
        Producer: resource.Producer,
        Director: resource.Director,
        Executor: resource.Executor,
        Helper: resource.Helper,
        updateId: resource.updateId,
        isEditing: false,
        hasChanges: false,
        isNew: false,
        originalResourceName: resource.resourceName,
        originalPhone1: resource.phone1,
        originalPhone2: resource.phone2,
        originalAddress: resource.address,
        originalCountry: resource.country,
        originalIN: resource.IN,
        originalLogin: resource.Login,
        originalPassword: null,
        originalShow: resource.Show,
        originalEmployee: resource.Employee,
        originalSalary: resource.salary,
        originalAllowance: resource.allowance,
        originalBonus: resource.bonus,
        originalAllowOverTime: resource.AllowOverTime,
        originalOverTimeAmo: resource.OverTimeAmo,
        originalYearly: resource.Yearly,
        originalMonthly: resource.Monthly,
        originalAllowPaid: resource.AllowPaid,
        originalAllowVisa: resource.AllowVisa,
        originalVisaAmo: resource.VisaAmo,
        originalCashier: resource.Cashier,
        originalDepositor: resource.Depositor,
        originalInvestor: resource.Investor,
        originalOwner: resource.Owner,
        originalOwnership: resource.Ownership,
        originalPartner: resource.Partner,
        originalPartnership: resource.Partnership,
        originalStakeholder: resource.Stakeholder,
        originalAllowCommission: resource.AllowCommission,
        originalCommission: resource.Commission,
        originalProducer: resource.Producer,
        originalDirector: resource.Director,
        originalExecutor: resource.Executor,
        originalHelper: resource.Helper,
        originalUpdateId: resource.updateId,
      }))
    )
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Failed to load resources')
  } finally {
    setLoading(false)
    onSuccess?.()
  }
}

// ── CRUD Operations ──────────────────────────────────────────────────────────────

/**
 * Add a new resource row to the table with default values.
 * The new resource will be marked as isNew and isEditing for immediate editing.
 */
export function addNewResource(resources: ResourceRow[], setResources: ResourcesEditSetters['setResources']) {
  const newId = Math.max(0, ...resources.map((r) => r.idResources)) + 1
  const newResource: ResourceRow = {
    idResources: newId,
    resourceName: '',
    phone1: '',
    phone2: '',
    address: '',
    country: '',
    IN: 0,
    Login: 0,
    Password: '',
    Show: 1,
    Employee: 0,
    salary: 0,
    allowance: 0,
    bonus: 0,
    total: 0,
    AllowOverTime: 0,
    OverTimeAmo: 0,
    Yearly: 0,
    Monthly: 1,
    AllowPaid: 1,
    AllowVisa: 0,
    VisaAmo: 0,
    Cashier: 0,
    Depositor: 0,
    Investor: 0,
    Owner: 0,
    Ownership: 0,
    Partner: 0,
    Partnership: 0,
    Stakeholder: 0,
    AllowCommission: 0,
    Commission: 0,
    Producer: 0,
    Director: 0,
    Executor: 0,
    Helper: 0,
    updateId: '',
    isEditing: true,
    hasChanges: true,
    isNew: true,
    originalResourceName: '',
    originalPhone1: '',
    originalPhone2: '',
    originalAddress: '',
    originalCountry: '',
    originalIN: 0,
    originalLogin: 0,
    originalPassword: '',
    originalShow: 1,
    originalEmployee: 0,
    originalSalary: 0,
    originalAllowance: 0,
    originalBonus: 0,
    originalAllowOverTime: 0,
    originalOverTimeAmo: 0,
    originalYearly: 0,
    originalMonthly: 1,
    originalAllowPaid: 1,
    originalAllowVisa: 0,
    originalVisaAmo: 0,
    originalCashier: 0,
    originalDepositor: 0,
    originalInvestor: 0,
    originalOwner: 0,
    originalOwnership: 0,
    originalPartner: 0,
    originalPartnership: 0,
    originalStakeholder: 0,
    originalAllowCommission: 0,
    originalCommission: 0,
    originalProducer: 0,
    originalDirector: 0,
    originalExecutor: 0,
    originalHelper: 0,
    originalUpdateId: '',
  }
  setResources([...resources, newResource])
}

/**
 * Delete a resource by ID.
 * Removes the resource from the resources array.
 */
export function deleteResource(id: number, setResources: ResourcesEditSetters['setResources'], setValidationErrors: ResourcesEditSetters['setValidationErrors']) {
  setResources((prev) => prev.filter((r) => r.idResources !== id))
  // Clear validation errors for this resource
  setValidationErrors((prev) => {
    const newErrors = { ...prev }
    delete newErrors[`resource-${id}`]
    return newErrors
  })
}

/**
 * Toggle edit mode for a resource.
 * When entering edit mode, sets isEditing to true.
 * When exiting edit mode without saving, cancels changes.
 */
export function toggleResourceEdit(id: number, setResources: ResourcesEditSetters['setResources']) {
  setResources((prev) =>
    prev.map((r) => {
      if (r.idResources === id) {
        return { ...r, isEditing: !r.isEditing }
      }
      return r
    })
  )
}

/**
 * Handle field value changes for a resource with validation.
 * Updates the field value and marks the resource as having changes.
 * Also validates the field and updates validation errors.
 */
export function handleResourceFieldChange(
  id: number,
  field: keyof ResourceRow,
  value: string | number | null,
  resources: ResourceRow[],
  setResources: ResourcesEditSetters['setResources'],
  setValidationErrors: ResourcesEditSetters['setValidationErrors']
) {
  setResources((prev) =>
    prev.map((r) => {
      if (r.idResources === id) {
        const newValue = value as string | number | null
        const hasChanges =
          field === 'Password'
            ? newValue !== r.originalPassword
            : newValue !== r[`original${field.charAt(0).toUpperCase() + field.slice(1)}` as keyof ResourceRow]

        return { ...r, [field]: newValue, hasChanges }
      }
      return r
    })
  )
}

/**
 * Cancel edit mode for a resource and revert changes.
 */
export function cancelResourceEdit(id: number, setResources: ResourcesEditSetters['setResources']) {
  setResources((prev) =>
    prev.map((r) => {
      if (r.idResources === id) {
        return {
          ...r,
          isEditing: false,
          hasChanges: false,
          resourceName: r.originalResourceName,
          phone1: r.originalPhone1,
          phone2: r.originalPhone2,
          address: r.originalAddress,
          country: r.originalCountry,
          IN: r.originalIN,
          Login: r.originalLogin,
          Password: r.originalPassword,
          Show: r.originalShow,
          Employee: r.originalEmployee,
          salary: r.originalSalary,
          allowance: r.originalAllowance,
          bonus: r.originalBonus,
          AllowOverTime: r.originalAllowOverTime,
          OverTimeAmo: r.originalOverTimeAmo,
          Yearly: r.originalYearly,
          Monthly: r.originalMonthly,
          AllowPaid: r.originalAllowPaid,
          AllowVisa: r.originalAllowVisa,
          VisaAmo: r.originalVisaAmo,
          Cashier: r.originalCashier,
          Depositor: r.originalDepositor,
          Investor: r.originalInvestor,
          Owner: r.originalOwner,
          Ownership: r.originalOwnership,
          Partner: r.originalPartner,
          Partnership: r.originalPartnership,
          Stakeholder: r.originalStakeholder,
          AllowCommission: r.originalAllowCommission,
          Commission: r.originalCommission,
          Producer: r.originalProducer,
          Director: r.originalDirector,
          Executor: r.originalExecutor,
          Helper: r.originalHelper,
          updateId: r.originalUpdateId,
        }
      }
      return r
    })
  )
}

// ── Validation ───────────────────────────────────────────────────────────────────

/**
 * Validate all resources and return validation errors.
 */
export function validateAll(resources: ResourceRow[]): ResourcesEditState['validationErrors'] {
  const errors: ResourcesEditState['validationErrors'] = {}

  resources.forEach((resource) => {
    const resourceErrors: { resourceName?: string; password?: string } = {}

    // Resource name is required
    if (!resource.resourceName || resource.resourceName.trim() === '') {
      resourceErrors.resourceName = 'Resource name is required'
    }

    // Password is required for new resources with Login=1
    if (resource.isNew && resource.Login === 1 && (!resource.Password || resource.Password.trim() === '')) {
      resourceErrors.password = 'Password is required for login resources'
    }

    if (Object.keys(resourceErrors).length > 0) {
      errors[`resource-${resource.idResources}`] = resourceErrors
    }
  })

  return errors
}

// ── Save Operations ─────────────────────────────────────────────────────────────

/**
 * Save all changes to the server.
 * Creates new resources and updates existing ones.
 */
export async function saveChanges(
  resources: ResourceRow[],
  setSaving: ResourcesEditSetters['setSaving'],
  setError: ResourcesEditSetters['setError'],
  setSuccess: ResourcesEditSetters['setSuccess'],
  setResources: ResourcesEditSetters['setResources'],
  setValidationErrors: ResourcesEditSetters['setValidationErrors']
) {
  try {
    setSaving(true)
    setError(null)
    setSuccess(false)

    // Validate all resources first
    const validationErrors = validateAll(resources)
    if (Object.keys(validationErrors).length > 0) {
      setValidationErrors(validationErrors)
      setError('Please fix validation errors before saving')
      return
    }

    setValidationErrors({})

    // Process each resource with changes
    for (const resource of resources) {
      if (!resource.hasChanges) continue

      if (resource.isNew) {
        // Create new resource
        await createComResource({
          resourceName: resource.resourceName,
          phone1: resource.phone1 || undefined,
          phone2: resource.phone2 || undefined,
          address: resource.address || undefined,
          country: resource.country || undefined,
          IN: resource.IN,
          Login: resource.Login,
          Password: resource.Password || undefined,
          Show: resource.Show,
          Employee: resource.Employee,
          salary: resource.salary,
          allowance: resource.allowance,
          bonus: resource.bonus,
          AllowOverTime: resource.AllowOverTime,
          OverTimeAmo: resource.OverTimeAmo,
          Yearly: resource.Yearly,
          Monthly: resource.Monthly,
          AllowPaid: resource.AllowPaid,
          AllowVisa: resource.AllowVisa,
          VisaAmo: resource.VisaAmo,
          Cashier: resource.Cashier,
          Depositor: resource.Depositor,
          Investor: resource.Investor,
          Owner: resource.Owner,
          Ownership: resource.Ownership,
          Partner: resource.Partner,
          Partnership: resource.Partnership,
          Stakeholder: resource.Stakeholder,
          AllowCommission: resource.AllowCommission,
          Commission: resource.Commission,
          Producer: resource.Producer,
          Director: resource.Director,
          Executor: resource.Executor,
          Helper: resource.Helper,
          updateId: resource.updateId,
        })
      } else {
        // Update existing resource
        const updateData: any = {
          resourceName: resource.resourceName,
          phone1: resource.phone1,
          phone2: resource.phone2,
          address: resource.address,
          country: resource.country,
          IN: resource.IN,
          Login: resource.Login,
          Show: resource.Show,
          Employee: resource.Employee,
          salary: resource.salary,
          allowance: resource.allowance,
          bonus: resource.bonus,
          AllowOverTime: resource.AllowOverTime,
          OverTimeAmo: resource.OverTimeAmo,
          Yearly: resource.Yearly,
          Monthly: resource.Monthly,
          AllowPaid: resource.AllowPaid,
          AllowVisa: resource.AllowVisa,
          VisaAmo: resource.VisaAmo,
          Cashier: resource.Cashier,
          Depositor: resource.Depositor,
          Investor: resource.Investor,
          Owner: resource.Owner,
          Ownership: resource.Ownership,
          Partner: resource.Partner,
          Partnership: resource.Partnership,
          Stakeholder: resource.Stakeholder,
          AllowCommission: resource.AllowCommission,
          Commission: resource.Commission,
          Producer: resource.Producer,
          Director: resource.Director,
          Executor: resource.Executor,
          Helper: resource.Helper,
          updateId: resource.updateId,
        }

        // Only include password if it was changed
        if (resource.Password !== null && resource.Password !== resource.originalPassword) {
          updateData.Password = resource.Password
        }

        await updateComResource(resource.idResources, updateData)
      }
    }

    setSuccess(true)
    // Reload data after successful save
    await loadData(setSaving, setError, setResources)
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Failed to save changes')
  } finally {
    setSaving(false)
  }
}

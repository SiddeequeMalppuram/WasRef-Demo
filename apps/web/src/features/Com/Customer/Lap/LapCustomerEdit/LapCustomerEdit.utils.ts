//#region web/src/features/Com/Customer/Lap/LapCustomerEdit/LapCustomerEdit.utils.ts
/**
 * This file contains helper functions for the LapCustomerEdit component.
 * It handles data loading, adding, deleting, and saving operations.
 *
 * Hierarchy:
 *   Helpers
 *     ├─ Form Helpers   → createInitialFormData
 *     ├─ Data Operations → loadData, addNewCustomer, deleteCustomer
 *     ├─ Field handling → handleCustomerFieldChange
 *     ├─ Validation     → validateAll
 *     ├─ Save           → saveCustomer, saveChanges
 *     └─ Dirty check    → hasUnsavedChanges
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import React from 'react'
import { getComCustomers, createComCustomer, updateComCustomer, deleteComCustomer } from '../../Customer.api'
import type { CustomerRow } from './LapCustomerEdit.types'

// -------------------------------------------------------------------------------
// -- Form Helpers ---------------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Helper function to create initial form data for a new customer.
 */
export function createInitialFormData(): Partial<CustomerRow> {
  return {
    idCustomer: 0,
    sale: false,
    work: false,
    parts: false,
    bulk: false,
    mark: null,
    idGroup: 1,
    firstname: '',
    lastname: null,
    address: null,
    phone1: null,
    phone2: null,
    city: null,
    locLatitude: null,
    locLongitude: null,
    locDescription: null,
    country: null,
    email: null,
    homePage: null,
    trn: null,
    idDirector: 10,
    customerName: '',
    isEditing: false,
    hasChanges: false,
    isNew: false,
    originalSale: false,
    originalWork: false,
    originalParts: false,
    originalBulk: false,
    originalMark: null,
    originalIdGroup: 1,
    originalFirstname: '',
    originalLastname: null,
    originalAddress: null,
    originalPhone1: null,
    originalPhone2: null,
    originalCity: null,
    originalLocLatitude: null,
    originalLocLongitude: null,
    originalLocDescription: null,
    originalCountry: null,
    originalEmail: null,
    originalHomePage: null,
    originalTrn: null,
    originalIdDirector: 10,
    originalCustomerName: '',
  }
}

// -------------------------------------------------------------------------------
// -- Data Operations ------------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Load customers from the server.
 */
export function loadData(
  setLoading: (loading: boolean) => void,
  setError: (error: string | null) => void,
  setCustomers: React.Dispatch<React.SetStateAction<CustomerRow[]>>
) {
  setLoading(true)
  setError(null)
  getComCustomers()
    .then((data) => {
      const customersWithState: CustomerRow[] = data.map((customer) => ({
        ...customer,
        isEditing: false,
        hasChanges: false,
        isNew: false,
        originalSale: customer.sale,
        originalWork: customer.work,
        originalParts: customer.parts,
        originalBulk: customer.bulk,
        originalMark: customer.mark,
        originalIdGroup: customer.idGroup,
        originalFirstname: customer.firstname,
        originalLastname: customer.lastname,
        originalAddress: customer.address,
        originalPhone1: customer.phone1,
        originalPhone2: customer.phone2,
        originalCity: customer.city,
        originalLocLatitude: customer.locLatitude,
        originalLocLongitude: customer.locLongitude,
        originalLocDescription: customer.locDescription,
        originalCountry: customer.country,
        originalEmail: customer.email,
        originalHomePage: customer.homePage,
        originalTrn: customer.trn,
        originalIdDirector: customer.idDirector,
        originalCustomerName: customer.customerName,
      }))
      setCustomers(customersWithState)
    })
    .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load customers'))
    .finally(() => setLoading(false))
}

/**
 * Add a new customer (placeholder - actual creation happens in form save).
 */
export function addNewCustomer(setCustomers: React.Dispatch<React.SetStateAction<CustomerRow[]>>) {
  const newCustomer: CustomerRow = {
    idCustomer: Date.now(),
    sale: false,
    work: false,
    parts: false,
    bulk: false,
    mark: null,
    idGroup: 1,
    firstname: '',
    lastname: null,
    address: null,
    phone1: null,
    phone2: null,
    city: null,
    locLatitude: null,
    locLongitude: null,
    locDescription: null,
    country: null,
    email: null,
    homePage: null,
    trn: null,
    idDirector: 10,
    customerName: '',
    isEditing: true,
    hasChanges: false,
    isNew: true,
    originalSale: false,
    originalWork: false,
    originalParts: false,
    originalBulk: false,
    originalMark: null,
    originalIdGroup: 1,
    originalFirstname: '',
    originalLastname: null,
    originalAddress: null,
    originalPhone1: null,
    originalPhone2: null,
    originalCity: null,
    originalLocLatitude: null,
    originalLocLongitude: null,
    originalLocDescription: null,
    originalCountry: null,
    originalEmail: null,
    originalHomePage: null,
    originalTrn: null,
    originalIdDirector: 10,
    originalCustomerName: '',
  }
  setCustomers((prev) => [newCustomer, ...prev])
}

/**
 * Delete a customer.
 */
export function deleteCustomer(id: number, setCustomers: React.Dispatch<React.SetStateAction<CustomerRow[]>>) {
  setCustomers((prev) => prev.filter((customer) => customer.idCustomer !== id))
  // Delete from server
  deleteComCustomer(id).catch((err) => {
    console.error('Failed to delete customer:', err)
  })
}

// -------------------------------------------------------------------------------
// -- Field Handling -------------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Handle field change in the form.
 */
export function handleCustomerFieldChange(
  _customers: CustomerRow[],
  selectedCustomerId: number | null,
  field: keyof CustomerRow,
  value: string | number | boolean | null,
  setCustomers: React.Dispatch<React.SetStateAction<CustomerRow[]>>
) {
  if (selectedCustomerId === null) return

  setCustomers((prev) =>
    prev.map((customer) =>
      customer.idCustomer === selectedCustomerId
        ? { ...customer, [field]: value, hasChanges: true }
        : customer
    )
  )
}

// -------------------------------------------------------------------------------
// -- Validation -----------------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Validate all customers.
 */
export function validateAll(customers: CustomerRow[]): boolean {
  const errors: {
    [key: string]: {
      customerName?: string
    }
  } = {}

  customers.forEach((customer) => {
    if (customer.isEditing || customer.hasChanges) {
      if (!customer.customerName || customer.customerName.trim() === '') {
        errors[customer.idCustomer.toString()] = {
          ...errors[customer.idCustomer.toString()],
          customerName: 'Customer name is required',
        }
      }
    }
  })

  return Object.keys(errors).length === 0
}

// -------------------------------------------------------------------------------
// -- Save Operations ------------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Save changes for a customer.
 */
export async function saveCustomer(
  customer: CustomerRow,
  setCustomers: React.Dispatch<React.SetStateAction<CustomerRow[]>>,
  setValidationErrors: (errors: { [key: string]: any }) => void
): Promise<CustomerRow | null> {
  const { idCustomer, isNew, ..._inputData } = customer

  try {
    let savedCustomer: any

    if (isNew) {
      // Create new customer
      savedCustomer = await createComCustomer({
        sale: customer.sale,
        work: customer.work,
        parts: customer.parts,
        bulk: customer.bulk,
        mark: customer.mark || undefined,
        idGroup: customer.idGroup,
        firstname: customer.firstname,
        lastname: customer.lastname || null,
        address: customer.address || undefined,
        phone1: customer.phone1 || null,
        phone2: customer.phone2 || null,
        city: customer.city || undefined,
        locLatitude: customer.locLatitude || undefined,
        locLongitude: customer.locLongitude || undefined,
        locDescription: customer.locDescription || undefined,
        country: customer.country || undefined,
        email: customer.email || undefined,
        homePage: customer.homePage || undefined,
        trn: customer.trn || undefined,
        idDirector: customer.idDirector || 10,
      })
    } else {
      // Update existing customer
      savedCustomer = await updateComCustomer(idCustomer, {
        sale: customer.sale,
        work: customer.work,
        parts: customer.parts,
        bulk: customer.bulk,
        mark: customer.mark || undefined,
        idGroup: customer.idGroup,
        firstname: customer.firstname,
        lastname: customer.lastname || null,
        address: customer.address || undefined,
        phone1: customer.phone1 || null,
        phone2: customer.phone2 || null,
        city: customer.city || undefined,
        locLatitude: customer.locLatitude || undefined,
        locLongitude: customer.locLongitude || undefined,
        locDescription: customer.locDescription || undefined,
        country: customer.country || undefined,
        email: customer.email || undefined,
        homePage: customer.homePage || undefined,
        trn: customer.trn || undefined,
        idDirector: customer.idDirector || 10,
      })
    }

    // Update local state — for new customers, replace the temporary Date.now() ID
    // with the real database-assigned ID returned by the API
    const realId = savedCustomer?.idCustomer ?? idCustomer
    setCustomers((prev) =>
      prev.map((c) =>
        c.idCustomer === idCustomer
          ? {
              ...c,
              ...savedCustomer,
              idCustomer: realId,
              hasChanges: false,
              isEditing: false,
              isNew: false,
            }
          : c
      )
    )

    // Return the saved customer data
    return savedCustomer
  } catch (err) {
    setValidationErrors({
      [idCustomer.toString()]: {
        customerName: err instanceof Error ? err.message : 'Failed to save customer',
      },
    })
    return null
  }
}

/**
 * Save all changes.
 */
export async function saveChanges(
  customers: CustomerRow[],
  setSaving: (saving: boolean) => void,
  setError: (error: string | null) => void,
  setSuccess: (success: boolean) => void,
  setCustomers: React.Dispatch<React.SetStateAction<CustomerRow[]>>,
  setValidationErrors: (errors: { [key: string]: any }) => void
): Promise<Map<number, CustomerRow>> {
  const customersWithChanges = customers.filter((c) => c.hasChanges)

  if (customersWithChanges.length === 0) {
    setSuccess(true)
    setTimeout(() => setSuccess(false), 3000)
    return new Map()
  }

  setSaving(true)
  setError(null)
  setValidationErrors({})

  const savedCustomersMap = new Map<number, CustomerRow>()

  try {
    const results = await Promise.all(
      customersWithChanges.map((customer) => saveCustomer(customer, setCustomers, setValidationErrors))
    )
    
    // Collect saved customer data
    results.forEach((savedCustomer, index) => {
      if (savedCustomer) {
        savedCustomersMap.set(customersWithChanges[index].idCustomer, savedCustomer)
      }
    })
    
    setSuccess(true)
    setTimeout(() => setSuccess(false), 3000)
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Failed to save changes')
  } finally {
    setSaving(false)
  }

  return savedCustomersMap
}

// -------------------------------------------------------------------------------
// -- Dirty Check ----------------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Check if there are unsaved changes.
 */
export function hasUnsavedChanges(customers: CustomerRow[]): boolean {
  return customers.some((c) => c.hasChanges)
}

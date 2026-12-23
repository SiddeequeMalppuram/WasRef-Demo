//#region web/src/features/Com/Supplier/SupplierEdit.utils.ts
/**
 * This file contains helper functions for the SupplierEdit component.
 * It handles data loading, adding, deleting, and saving operations.
 */
//#endregion

import React from 'react'
import { getComSuppliers, createComSupplier, updateComSupplier, deleteComSupplier } from './Supplier.api'
import type { SupplierRow } from './SupplierEdit.types'

// Form Helpers

/**
 * Helper function to create initial form data for a new supplier.
 */
export function createInitialFormData(): Partial<SupplierRow> {
  return {
    idSupplier: 0,
    idDirector: 10,
    sale: 1,
    work: 1,
    parts: 1,
    bulk: 1,
    firstName: '',
    lastName: null,
    address: null,
    phone1: null,
    phone2: null,
    fax: null,
    city: null,
    locLatitude: null,
    locLongitude: null,
    locDescription: null,
    country: null,
    email: null,
    homePage: null,
    trn: null,
    updateId: '',
    supplierName: '',
    contactName: null,
    isEditing: false,
    hasChanges: false,
    isNew: false,
    originalIdDirector: 10,
    originalSale: 1,
    originalWork: 1,
    originalParts: 1,
    originalBulk: 1,
    originalMark: null,
    originalFirstName: '',
    originalLastName: null,
    originalAddress: null,
    originalPhone1: null,
    originalPhone2: null,
    originalFax: null,
    originalCity: null,
    originalCountry: null,
    originalEmail: null,
    originalHomePage: null,
    originalTrn: null,
    originalLocLatitude: null,
    originalLocLongitude: null,
    originalLocDescription: null,
    originalUpdateId: '',
    originalSupplierName: '',
    originalContactName: null,
  }
}

// Data Operations

/**
 * Load suppliers from the server.
 */
export function loadData(
  setLoading: (loading: boolean) => void,
  setError: (error: string | null) => void,
  setSuppliers: React.Dispatch<React.SetStateAction<SupplierRow[]>>
) {
  setLoading(true)
  setError(null)
  getComSuppliers()
    .then((data) => {
      const suppliersWithState: SupplierRow[] = data.map((supplier) => ({
        ...supplier,
        isEditing: false,
        hasChanges: false,
        isNew: false,
        originalIdDirector: supplier.idDirector,
        originalSale: supplier.sale,
        originalWork: supplier.work,
        originalParts: supplier.parts,
        originalBulk: supplier.bulk,
        originalMark: supplier.mark,
        originalFirstName: supplier.firstName,
        originalLastName: supplier.lastName,
        originalAddress: supplier.address,
        originalPhone1: supplier.phone1,
        originalPhone2: supplier.phone2,
        originalFax: supplier.fax,
        originalCity: supplier.city,
        originalCountry: supplier.country,
        originalEmail: supplier.email,
        originalHomePage: supplier.homePage,
        originalTrn: supplier.trn,
        originalLocLatitude: supplier.locLatitude,
        originalLocLongitude: supplier.locLongitude,
        originalLocDescription: supplier.locDescription,
        originalUpdateId: supplier.updateId,
        originalSupplierName: supplier.supplierName,
        originalContactName: supplier.contactName,
      }))
      setSuppliers(suppliersWithState)
    })
    .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load suppliers'))
    .finally(() => setLoading(false))
}

/**
 * Add a new supplier (placeholder - actual creation happens in form save).
 */
export function addNewSupplier(setSuppliers: React.Dispatch<React.SetStateAction<SupplierRow[]>>) {
  const newSupplier: SupplierRow = {
    idSupplier: Date.now(),
    idDirector: 10,
    sale: 1,
    work: 1,
    parts: 1,
    bulk: 1,
    mark: null,
    firstName: '',
    lastName: null,
    address: null,
    phone1: null,
    phone2: null,
    fax: null,
    city: null,
    country: null,
    email: null,
    homePage: null,
    locLatitude: null,
    locLongitude: null,
    locDescription: null,
    trn: null,
    updateId: '',
    supplierName: '',
    contactName: null,
    isEditing: true,
    hasChanges: false,
    isNew: true,
    originalIdDirector: 10,
    originalSale: 1,
    originalWork: 1,
    originalParts: 1,
    originalBulk: 1,
    originalMark: null,
    originalFirstName: '',
    originalLastName: null,
    originalAddress: null,
    originalPhone1: null,
    originalPhone2: null,
    originalFax: null,
    originalCity: null,
    originalCountry: null,
    originalEmail: null,
    originalHomePage: null,
    originalTrn: null,
    originalLocLatitude: null,
    originalLocLongitude: null,
    originalLocDescription: null,
    originalUpdateId: '',
    originalSupplierName: '',
    originalContactName: null,
  }
  setSuppliers((prev) => [newSupplier, ...prev])
}

/**
 * Delete a supplier.
 */
export function deleteSupplier(id: number, setSuppliers: React.Dispatch<React.SetStateAction<SupplierRow[]>>) {
  setSuppliers((prev) => prev.filter((supplier) => supplier.idSupplier !== id))
  // Delete from server
  deleteComSupplier(id).catch((err) => {
    console.error('Failed to delete supplier:', err)
  })
}

/**
 * Handle field change in the form.
 */
export function handleSupplierFieldChange(
  _suppliers: SupplierRow[],
  selectedSupplierId: number | null,
  field: keyof SupplierRow,
  value: string | number | boolean | null,
  setSuppliers: React.Dispatch<React.SetStateAction<SupplierRow[]>>
) {
  if (selectedSupplierId === null) return

  setSuppliers((prev) =>
    prev.map((supplier) =>
      supplier.idSupplier === selectedSupplierId
        ? { ...supplier, [field]: value, hasChanges: true }
        : supplier
    )
  )
}

/**
 * Validate all suppliers.
 */
export function validateAll(suppliers: SupplierRow[]): boolean {
  const errors: {
    [key: string]: {
      supplierName?: string
    }
  } = {}

  suppliers.forEach((supplier) => {
    if (supplier.isEditing || supplier.hasChanges) {
      if (!supplier.supplierName || supplier.supplierName.trim() === '') {
        errors[supplier.idSupplier.toString()] = {
          ...errors[supplier.idSupplier.toString()],
          supplierName: 'Supplier name is required',
        }
      }
    }
  })

  return Object.keys(errors).length === 0
}

/**
 * Save changes for a supplier.
 */
export async function saveSupplier(
  supplier: SupplierRow,
  setSuppliers: React.Dispatch<React.SetStateAction<SupplierRow[]>>,
  setValidationErrors: (errors: { [key: string]: any }) => void
): Promise<SupplierRow | null> {
  const { idSupplier, isNew, ..._inputData } = supplier

  try {
    let savedSupplier: any

    if (isNew) {
      // Create new supplier
      savedSupplier = await createComSupplier({
        idDirector: supplier.idDirector,
        sale: supplier.sale,
        work: supplier.work,
        parts: supplier.parts,
        bulk: supplier.bulk,
        mark: supplier.mark || undefined,
        firstName: supplier.firstName,
        lastName: supplier.lastName || undefined,
        address: supplier.address || undefined,
        phone1: supplier.phone1 || undefined,
        phone2: supplier.phone2 || undefined,
        city: supplier.city || undefined,
        locLatitude: supplier.locLatitude || undefined,
        locLongitude: supplier.locLongitude || undefined,
        locDescription: supplier.locDescription || undefined,
        country: supplier.country || undefined,
        email: supplier.email || undefined,
        homePage: supplier.homePage || undefined,
        trn: supplier.trn || undefined,
      })
    } else {
      // Update existing supplier
      savedSupplier = await updateComSupplier(idSupplier, {
        idDirector: supplier.idDirector,
        sale: supplier.sale,
        work: supplier.work,
        parts: supplier.parts,
        bulk: supplier.bulk,
        mark: supplier.mark || undefined,
        firstName: supplier.firstName,
        lastName: supplier.lastName || undefined,
        address: supplier.address || undefined,
        phone1: supplier.phone1 || undefined,
        phone2: supplier.phone2 || undefined,
        city: supplier.city || undefined,
        locLatitude: supplier.locLatitude || undefined,
        locLongitude: supplier.locLongitude || undefined,
        locDescription: supplier.locDescription || undefined,
        country: supplier.country || undefined,
        email: supplier.email || undefined,
        homePage: supplier.homePage || undefined,
        trn: supplier.trn || undefined,
      })
    }

    // Update local state
    setSuppliers((prev) =>
      prev.map((s) =>
        s.idSupplier === idSupplier
          ? {
              ...s,
              hasChanges: false,
              isEditing: false,
              isNew: false,
            }
          : s
      )
    )

    // Return the saved supplier data
    return savedSupplier
  } catch (err) {
    setValidationErrors({
      [idSupplier.toString()]: {
        supplierName: err instanceof Error ? err.message : 'Failed to save supplier',
      },
    })
    return null
  }
}

/**
 * Save all changes.
 */
export async function saveChanges(
  suppliers: SupplierRow[],
  setSaving: (saving: boolean) => void,
  setError: (error: string | null) => void,
  setSuccess: (success: boolean) => void,
  setSuppliers: React.Dispatch<React.SetStateAction<SupplierRow[]>>,
  setValidationErrors: (errors: { [key: string]: any }) => void
): Promise<Map<number, SupplierRow>> {
  const suppliersWithChanges = suppliers.filter((s) => s.hasChanges)

  if (suppliersWithChanges.length === 0) {
    setSuccess(true)
    setTimeout(() => setSuccess(false), 3000)
    return new Map()
  }

  setSaving(true)
  setError(null)
  setValidationErrors({})

  const savedSuppliersMap = new Map<number, SupplierRow>()

  try {
    const results = await Promise.all(
      suppliersWithChanges.map((supplier) => saveSupplier(supplier, setSuppliers, setValidationErrors))
    )
    
    // Collect saved supplier data
    results.forEach((savedSupplier, index) => {
      if (savedSupplier) {
        savedSuppliersMap.set(suppliersWithChanges[index].idSupplier, savedSupplier)
      }
    })
    
    setSuccess(true)
    setTimeout(() => setSuccess(false), 3000)
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Failed to save changes')
  } finally {
    setSaving(false)
  }

  return savedSuppliersMap
}

/**
 * Check if there are unsaved changes.
 */
export function hasUnsavedChanges(suppliers: SupplierRow[]): boolean {
  return suppliers.some((s) => s.hasChanges)
}

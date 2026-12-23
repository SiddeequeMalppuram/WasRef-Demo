//#region src/slices/Com/Supplier/Supplier.types.ts
/**
 * This file contains TypeScript type definitions for ComSupplier management, including:
 * - ComSupplierDTO: Supplier data model
 * - CreateComSupplierInput: Input type for creating new suppliers
 * - UpdateComSupplierInput: Input type for updating existing suppliers
 * - ComSupplierQueryParams: Query parameters for listing suppliers
 * - ComSupplierContactDTO: Supplier contact person data model
 * - CreateComSupplierContactInput: Input type for creating new contact persons
 * - UpdateComSupplierContactInput: Input type for updating existing contact persons
 * - ApiResponse: Standard API response wrapper
 */
//#endregion

// DTOs

/**
 * ComSupplier DTO - Represents a supplier from the database.
 */
export interface ComSupplierDTO {
  idSupplier: number
  idDirector: number
  sale: boolean
  work: boolean
  parts: boolean
  bulk: boolean
  mark: string | null
  firstName: string
  lastName: string | null
  address: string | null
  phone1: string | null
  phone2: string | null
  fax: string | null
  city: string | null
  locLatitude: string | null
  locLongitude: string | null
  locDescription: string | null
  country: string | null
  email: string | null
  homePage: string | null
  trn: string | null
  updateId: string
  supplierName: string
  contactName: string | null
}

/**
 * ComSupplierContact DTO - Represents a contact person for a supplier.
 */
export interface ComSupplierContactDTO {
  idContact: number
  idSupplier: number
  contactName: string
  phoneNumber: string | null
  position: string | null
}

// Input Types

/**
 * Input for creating a new ComSupplier.
 */
export interface CreateComSupplierInput {
  idDirector?: number
  sale?: boolean
  work?: boolean
  parts?: boolean
  bulk?: boolean
  mark?: string
  firstName: string
  lastName?: string
  address?: string
  phone1?: string
  phone2?: string
  fax?: string
  city?: string
  locLatitude?: string
  locLongitude?: string
  locDescription?: string
  country?: string
  email?: string
  homePage?: string
  trn?: string
  updateId?: string
  contactName?: string
}

/**
 * Input for updating a ComSupplier (all fields optional).
 */
export interface UpdateComSupplierInput {
  idDirector?: number
  sale?: boolean
  work?: boolean
  parts?: boolean
  bulk?: boolean
  mark?: string
  firstName?: string
  lastName?: string
  address?: string
  phone1?: string
  phone2?: string
  fax?: string
  city?: string
  locLatitude?: string
  locLongitude?: string
  locDescription?: string
  country?: string
  email?: string
  homePage?: string
  trn?: string
  updateId?: string
  contactName?: string
}

/**
 * Input for creating a new ComSupplierContact.
 */
export interface CreateComSupplierContactInput {
  idSupplier: number
  contactName: string
  phoneNumber?: string
  position?: string
}

/**
 * Input for updating a ComSupplierContact (all fields optional).
 */
export interface UpdateComSupplierContactInput {
  contactName?: string
  phoneNumber?: string
  position?: string
}

/**
 * Query parameters for listing ComSuppliers.
 */
export interface ComSupplierQueryParams {
  search?: string
  sort?: 'supplierName' | 'firstName' | 'lastName' | 'city' | 'country'
  order?: 'asc' | 'desc'
}



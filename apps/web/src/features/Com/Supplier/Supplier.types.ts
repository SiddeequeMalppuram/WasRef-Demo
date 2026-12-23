//#region web/src/features/Com/Supplier/Supplier.types.ts
/**
 * This file contains TypeScript type definitions for ComSupplier API client.
 * These types mirror the backend types for type safety.
 */
//#endregion

// City Lookup Type

/**
 * City DTO - Represents a city from the lookup.
 */
export type CityDTO = string

// DTOs

/**
 * ComSupplier DTO - Represents a supplier from the API.
 */
export interface ComSupplierDTO {
  idSupplier: number
  idDirector: number
  sale: number          // 0/1 for boolean
  work: number          // 0/1 for boolean
  parts: number         // 0/1 for boolean
  bulk: number          // 0/1 for boolean
  mark: string | null   // Rating field (1-4)
  firstName: string
  lastName: string | null
  address: string | null
  phone1: string | null
  phone2: string | null
  fax: string | null
  city: string | null
  country: string | null
  email: string | null
  homePage: string | null
  locLatitude: string | null
  locLongitude: string | null
  locDescription: string | null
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
  sale?: number
  work?: number
  parts?: number
  bulk?: number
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
  sale?: number
  work?: number
  parts?: number
  bulk?: number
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



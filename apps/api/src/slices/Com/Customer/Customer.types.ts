//#region src/slices/Com/Customer/Customer.types.ts
/**
 * This file contains TypeScript type definitions for ComCustomer management, including:
 * - ComCustomerDTO: Customer data model
 * - CreateComCustomerInput: Input type for creating new customers
 * - UpdateComCustomerInput: Input type for updating existing customers
 * - ComCustomerQueryParams: Query parameters for listing customers
 * - ComCustomerContactDTO: Customer contact person data model
 * - CreateComCustomerContactInput: Input type for creating new contact persons
 * - UpdateComCustomerContactInput: Input type for updating existing contact persons
 * - ApiResponse: Standard API response wrapper
 */
//#endregion

// DTOs

/**
 * ComCustomer DTO - Represents a customer from the database.
 */
export interface ComCustomerDTO {
  idCustomer: number
  idGroup: number
  sale: boolean
  work: boolean
  parts: boolean
  bulk: boolean
  mark: string | null
  firstname: string
  lastname: string | null
  address: string | null
  phone1: string | null
  phone2: string | null
  city: string | null
  locLatitude: string | null
  locLongitude: string | null
  locDescription: string | null
  country: string | null
  email: string | null
  homePage: string | null
  trn: string | null
  idDirector: number
  customerName: string
  contactCount?: number
}

/**
 * ComCustomerContact DTO - Represents a contact person for a customer.
 */
export interface ComCustomerContactDTO {
  idContact: number
  idCustomer: number
  contactName: string
  phoneNumber: string | null
  position: string | null
  /** Google Contact resource name (`people/c123…`), null when not linked */
  googleResourceName: string | null
  /** Etag of the Google version the app last synced with */
  googleETag: string | null
  /** Unix seconds of the last successful push/pull */
  googleSyncedAt: number
  /** 1 when the app row has edits Google has not seen yet */
  googleDirty: number
}

export interface ComCustomerGroupDTO {
  idGroup: number
  groupName: string
}

export interface CreateComCustomerGroupInput {
  groupName: string
}

export interface UpdateComCustomerGroupInput {
  groupName: string
}

// Input Types

/**
 * Input for creating a new ComCustomer.
 */
export interface CreateComCustomerInput {
  sale?: boolean
  work?: boolean
  parts?: boolean
  bulk?: boolean
  mark?: string | null
  idGroup?: number
  firstname: string
  lastname?: string | null
  address?: string | null
  phone1?: string | null
  phone2?: string | null
  city?: string | null
  locLatitude?: string | null
  locLongitude?: string | null
  locDescription?: string | null
  country?: string | null
  email?: string | null
  homePage?: string | null
  trn?: string | null
  idDirector?: number
}

/**
 * Input for updating a ComCustomer (all fields optional).
 */
export interface UpdateComCustomerInput {
  sale?: boolean
  work?: boolean
  parts?: boolean
  bulk?: boolean
  mark?: string | null
  idGroup?: number
  firstname?: string
  lastname?: string | null
  address?: string | null
  phone1?: string | null
  phone2?: string | null
  city?: string | null
  locLatitude?: string | null
  locLongitude?: string | null
  locDescription?: string | null
  country?: string | null
  email?: string | null
  homePage?: string | null
  trn?: string | null
  idDirector?: number
}

/**
 * Input for creating a new ComCustomerContact.
 */
export interface CreateComCustomerContactInput {
  idCustomer: number
  contactName: string
  phoneNumber?: string
  position?: string
}

/**
 * Input for updating a ComCustomerContact (all fields optional).
 */
export interface UpdateComCustomerContactInput {
  contactName?: string
  phoneNumber?: string
  position?: string
}

/**
 * Query parameters for listing ComCustomers.
 */
export interface ComCustomerQueryParams {
  search?: string
  sort?: 'customerName' | 'firstname' | 'lastname' | 'city' | 'country'
  order?: 'asc' | 'desc'
  /** Only return customers that have a usable Latitude/Longitude */
  hasLocation?: boolean
}



//#region web/src/features/Com/Customer/Customer.types.ts
/**
 * This file contains TypeScript type definitions for ComCustomer API client.
 * These types mirror the backend types for type safety.
 *
 * Hierarchy:
 *   Types
 *     ├─ City Lookup Type      → CityDTO
 *     ├─ DTOs                  → ComCustomerDTO + ComCustomerContactDTO
 *     ├─ Input Types           → Create/Update customer + contact, query params
 *     └─ (mirrors apps/api/src/slices/Com/Customer)
 */
//#endregion

// -------------------------------------------------------------------------------
// -- City Lookup Type -----------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * City DTO - Represents a city from the lookup.
 */
export type CityDTO = string

// -------------------------------------------------------------------------------
// -- DTOs -----------------------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * ComCustomer DTO - Represents a company customer from the API.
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
  /** Google Contact resource name (`people/c123…`), null when not linked */
  googleResourceName?: string | null
  /** Etag of the Google version the app last synced with */
  googleETag?: string | null
  /** Unix seconds of the last successful push/pull */
  googleSyncedAt?: number
  /** 1 when the customer has edits Google has not seen yet */
  googleDirty?: number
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

// -------------------------------------------------------------------------------
// -- Input Types ----------------------------------------------------------------
// -------------------------------------------------------------------------------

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
// -------------------------------------------------------------------------------
// -- Google Contact sync types (customer ⇄ Google) ------------------------------
// -------------------------------------------------------------------------------

/** One Google contact the picker lists. */
export interface GoogleContactCandidate {
  resourceName: string
  displayName: string
  phone: string | null
  phone2?: string | null
  email: string | null
  etag: string | null
}

/** A Google contact plus the customer it already maps to (null = can be created). */
export interface GoogleCustomerCandidate extends GoogleContactCandidate {
  idCustomer: number | null
}

/** Result of pushing one customer to Google. */
export interface GoogleCustomerPushResult {
  idCustomer: number
  resourceName: string | null
  etag: string | null
  /** True when a new Google contact was created, false when one was updated */
  created: boolean
  /** Several Google contacts matched — nothing was written, pick one */
  candidates?: GoogleContactCandidate[]
  syncedAt: number
}

/** Result of pulling one customer back from Google. */
export interface GoogleCustomerPullResult {
  idCustomer: number
  /** False when Google had no changes since the last sync */
  updated: boolean
  firstname: string
  lastname: string | null
  phone1: string | null
  phone2: string | null
  resourceName: string
  etag: string | null
  syncedAt: number
}

/** Staff corrections sent with a Google contact create (win over Google's values). */
export interface GoogleCustomerCreateOverrides {
  firstname?: string
  lastname?: string | null
  phone1?: string | null
  phone2?: string | null
  city?: string | null
  address?: string | null
  email?: string | null
}

/** Result of creating a customer from a Google contact. */
export interface GoogleCustomerCreateResult {
  idCustomer: number
  customerName: string
  phone1: string | null
  /** False when a customer already existed (phone match or existing link) */
  created: boolean
  /** True when the Google contact now carries `#<IDCustomer>` as its family name. */
  googleTagged?: boolean
}

/** Result of syncing the linked customers. */
export interface GoogleCustomerSyncResult {
  pushed: number
  pulled: number
  unchanged: number
  failed: Array<{ idCustomer: number; error: string }>
}
/**
 * Query parameters for listing ComCustomers.
 */
export interface ComCustomerQueryParams {
  search?: string
  sort?: 'customerName' | 'firstname' | 'lastname' | 'city' | 'country'
  order?: 'asc' | 'desc'
}

// -- Duplicate customers ------------------------------------------------------

export type DuplicateReason = 'same phone' | 'same name and city'

export interface DuplicateCustomerMember {
  idCustomer: number
  name: string
  phone1: string | null
  phone2: string | null
  city: string | null
  hasGoogle: boolean
  workOrders: number
}

/** One set of customers that look like the same person (GET /api/com-customers/duplicates). */
export interface DuplicateCustomerGroup {
  key: string
  reason: DuplicateReason
  members: DuplicateCustomerMember[]
  suggestKeepId: number
}

// -------------------------------------------------------------------------------
// -- Google Contacts Import Types -----------------------------------------------
// -------------------------------------------------------------------------------

/** A Google contact flattened to the columns Com_Customer has. */
export interface GoogleContactDraft {
  /** Google resource id — used as the React key and selection key */
  resourceName: string
  firstname: string
  lastname: string | null
  phone1: string | null
  phone2: string | null
  city: string | null
  country: string | null
  address: string | null
  email: string | null
  homePage: string | null
  /** Name shown in the preview list */
  displayName: string
  /** A customer with the same phone/email already exists */
  isDuplicate: boolean
  /** IDCustomer of that existing customer */
  duplicateOfIdCustomer: number | null
}

/** Session status while the consent tab is open. */
export type GoogleSessionStatus = 'pending' | 'ready' | 'error'

/** Returned by startGoogleImportSession. */
export interface GoogleSessionStartResult {
  state: string
  authUrl: string
  expiresAt: number
}

/** Returned by pollGoogleImportSession. */
export interface GoogleSessionStateDTO {
  state: string
  status: GoogleSessionStatus
  expiresAt: number
  error?: string
  contacts?: GoogleContactDraft[]
}

/** One row sent to the import endpoint. */
export interface GoogleImportItem {
  firstname: string
  lastname?: string | null
  phone1?: string | null
  phone2?: string | null
  city?: string | null
  country?: string | null
  address?: string | null
  email?: string | null
  homePage?: string | null
  /** Create even though a matching customer exists (user re-enabled a duplicate) */
  allowDuplicate?: boolean
}

/** Result of the import. */
export interface GoogleImportResult {
  created: number
  skipped: number
  customers: Array<{
    idCustomer: number
    customerName: string
    phone1: string | null
  }>
}

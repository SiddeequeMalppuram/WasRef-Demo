//#region src/slices/Com/Customer/GoogleContacts/GoogleContacts.types.ts
/**
 * This file contains the types for the Google Contacts import, including:
 * - GoogleContactDraft: a Google person flattened to Com_Customer fields
 * - GoogleImportItem: one selected row sent back by the client
 * - GoogleSessionStateDTO: what the app polls while the consent tab is open
 * - GoogleImportResult: what the import returns
 * - Internal Google People API response shapes (subset we consume)
 */
//#endregion

// ── Client-facing types ────────────────────────────────────────────────────────

/**
 * A Google contact flattened to the columns Com_Customer actually has.
 * Never written directly — the user reviews/selects first.
 */
export interface GoogleContactDraft {
  /** Google resource id, stable for the connection (`people/c123…`) */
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
  /** Name shown in the preview (displayName → "First Last" → organization → phone) */
  displayName: string
  /** True when a customer with the same phone/email already exists */
  isDuplicate: boolean
  /** IDCustomer of the existing match, when isDuplicate is true */
  duplicateOfIdCustomer: number | null
}

/** One row the user chose to create. `allowDuplicate` bypasses the server re-check. */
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
  allowDuplicate?: boolean
}

/** Body of POST /api/com-customers/google/import */
export interface GoogleImportInput {
  /** OAuth session id — omitted for the CSV import path, which has no token to revoke */
  state?: string
  contacts: GoogleImportItem[]
}

/** Body of POST /api/com-customers/google/csv (one row per contact, already read client-side) */
export interface GoogleCsvInput {
  /** Raw CSV text — the exact file downloaded from contacts.google.com → Export */
  csv: string
}

/** Result of POST /api/com-customers/google/import */
export interface GoogleImportResult {
  created: number
  skipped: number
  customers: Array<{
    idCustomer: number
    customerName: string
    phone1: string | null
  }>
}

/** Session status as polled by the mobile sheet */
export type GoogleSessionStatus = 'pending' | 'ready' | 'error'

/** Body of POST /api/com-customers/google/session */
export interface GoogleSessionStartResult {
  state: string
  authUrl: string
  expiresAt: number
}

/** Body of GET /api/com-customers/google/session/:state */
export interface GoogleSessionStateDTO {
  state: string
  status: GoogleSessionStatus
  expiresAt: number
  error?: string
  /** Only present when status === 'ready' */
  contacts?: GoogleContactDraft[]
}

// ── Two-way sync types: Com_Customer ⇄ Google Contact ──────────────────────────

/**
 * One Google contact, as the picker/linker lists it.
 * `phone2` mirrors the customer's second number, which the app writes too.
 */
export interface GoogleContactCandidate {
  resourceName: string
  displayName: string
  phone: string | null
  phone2?: string | null
  email: string | null
  etag: string | null
  /** IDCustomer carried by this app's `#IDCustomer` Google family-name tag, when present */
  customerTagId?: number | null
}

/** A Google contact plus the customer it already maps to (null = can be created). */
export interface GoogleCustomerCandidate extends GoogleContactCandidate {
  idCustomer: number | null
}

/** Body of POST /api/com-customers/google/customer/push — push one customer. */
export interface GoogleCustomerPushInput {
  /** OAuth session id (the access token is read server-side) */
  state: string
  idCustomer: number
  /** Link/update this Google contact instead of searching */
  resourceName?: string
  /** Create a new Google contact even when one already matches */
  forceCreate?: boolean
}

/** Result of POST /api/com-customers/google/customer/push */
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

/** Body of POST /api/com-customers/google/customer/pull */
export interface GoogleCustomerPullInput {
  state: string
  idCustomer: number
}

/** Result of POST /api/com-customers/google/customer/pull */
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

/** Body of POST /api/com-customers/google/customer/link — link without writing. */
export interface GoogleCustomerLinkInput {
  state: string
  idCustomer: number
  resourceName: string
}

/** Staff-edited draft values: anything set here wins over Google's own fields. */
export interface GoogleCustomerCreateOverrides {
  firstname?: string
  lastname?: string | null
  phone1?: string | null
  phone2?: string | null
  city?: string | null
  address?: string | null
  email?: string | null
}

/** Body of POST /api/com-customers/google/customer/create — Google contact → customer. */
export interface GoogleCustomerCreateInput {
  state: string
  resourceName: string
  /** Corrections the staff member made in the assistant's draft before saving. */
  overrides?: GoogleCustomerCreateOverrides
}

/** Result of POST /api/com-customers/google/customer/create */
export interface GoogleCustomerCreateResult {
  idCustomer: number
  customerName: string
  phone1: string | null
  /** False when a customer already existed (phone match or existing link) */
  created: boolean
  /** True when the Google contact now carries `#<IDCustomer>` as its family name. */
  googleTagged?: boolean
}

/** Body of POST /api/com-customers/google/sync — sync linked customers. */
export interface GoogleCustomerSyncInput {
  state: string
  /** Omit to sync every linked customer */
  idCustomer?: number
}

/** Result of POST /api/com-customers/google/sync */
export interface GoogleCustomerSyncResult {
  pushed: number
  pulled: number
  unchanged: number
  failed: Array<{ idCustomer: number; error: string }>
}

/** Row of Com_Customer as the sync needs it. */
export interface CustomerSyncRow {
  idCustomer: number
  firstname: string
  lastname: string | null
  phone1: string | null
  phone2: string | null
  googleResourceName: string | null
  googleETag: string | null
  googleSyncedAt: number
  googleDirty: number
}

// ── Internal types ─────────────────────────────────────────────────────────────

/** Row of Com_CustomerImportSession as read back from SQLite */
export interface ImportSessionRow {
  state: string
  idLogin: number
  status: GoogleSessionStatus
  accessToken: string | null
  errorMessage: string | null
  expiresAt: number
}

/** Google People API `Person` (only the fields we request) */
export interface GooglePerson {
  resourceName?: string
  /** People API etag — changes whenever the contact changes in Google */
  etag?: string
  names?: Array<{
    displayName?: string
    givenName?: string
    middleName?: string
    familyName?: string
    unstructuredName?: string
    metadata?: { primary?: boolean }
  }>
  phoneNumbers?: Array<{ value?: string; canonicalForm?: string; type?: string }>
  emailAddresses?: Array<{ value?: string; type?: string }>
  addresses?: Array<{
    streetAddress?: string
    extendedAddress?: string
    city?: string
    country?: string
    formattedValue?: string
  }>
  organizations?: Array<{ name?: string; title?: string }>
  urls?: Array<{ value?: string }>
}

/** Google token endpoint response */
export interface GoogleTokenResponse {
  access_token?: string
  expires_in?: number
  scope?: string
  token_type?: string
  error?: string
  error_description?: string
}

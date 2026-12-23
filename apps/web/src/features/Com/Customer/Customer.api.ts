//#region web/src/features/Com/Customer/Customer.api.ts
/**
 * This file provides the API client for ComCustomer component operations, including:
 * - getComCustomers: Get all customers with optional filtering, sorting, and pagination
 * - getComCustomer: Get a single customer by ID
 * - createComCustomer: Create a new customer
 * - updateComCustomer: Update an existing customer
 * - deleteComCustomer: Delete a customer by ID
 * - Customer group lookup and create/rename operations
 *
 * Customer Contact Persons API:
 * - getCustomerContacts: Get all contacts for a customer
 * - getCustomerContact: Get a single contact by ID
 * - createCustomerContact: Create a new contact for a customer
 * - updateCustomerContact: Update an existing contact
 * - deleteCustomerContact: Delete a contact
 * - Helper function for API calls with error handling and auth header
 *
 * Hierarchy:
 *   API client (/api/com-customers)
 *     ├─ Customer CRUD            → GET/POST/PATCH/DELETE
 *     ├─ City / Name lookups      → cities, lastnames, firstnames, addresses
 *     ├─ Work customer lookup     → /work
 *     ├─ Contact persons CRUD     → /:idCustomer/contacts
 *     └─ Google Contacts import   → /google/session, /google/import (see docs/Google-Contacts-Import.md)
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { fetchAPI } from '@/core/lib/Aib.api'

import type {
  ComCustomerDTO,
  CreateComCustomerInput,
  UpdateComCustomerInput,
  ComCustomerQueryParams,
  DuplicateCustomerGroup,
  ComCustomerContactDTO,
  ComCustomerGroupDTO,
  CreateComCustomerGroupInput,
  UpdateComCustomerGroupInput,
  CreateComCustomerContactInput,
  UpdateComCustomerContactInput,
  CityDTO,
  GoogleSessionStartResult,
  GoogleSessionStateDTO,
  GoogleContactDraft,
  GoogleContactCandidate,
  GoogleCustomerCandidate,
  GoogleCustomerCreateOverrides,
  GoogleCustomerCreateResult,
  GoogleCustomerPushResult,
  GoogleCustomerPullResult,
  GoogleCustomerSyncResult,
  GoogleImportItem,
  GoogleImportResult,
} from './Customer.types'

// -------------------------------------------------------------------------------
// -- Constants ------------------------------------------------------------------
// -------------------------------------------------------------------------------

const API_BASE = '/api/com-customers'

// -------------------------------------------------------------------------------
// -- GET Requests ---------------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Get all ComCustomers with optional filtering and sorting.
 */
export async function getComCustomers(params?: ComCustomerQueryParams): Promise<ComCustomerDTO[]> {
  const queryParams = new URLSearchParams()
  if (params?.search) queryParams.append('search', params.search)
  if (params?.sort) queryParams.append('sort', params.sort)
  if (params?.order) queryParams.append('order', params.order)

  const queryString = queryParams.toString()
  return fetchAPI<ComCustomerDTO[]>(queryString ? `?${queryString}` : '', { base: API_BASE })
}

/**
 * Get a single ComCustomer by ID.
 */
export async function getComCustomer(id: number): Promise<ComCustomerDTO> {
  return fetchAPI<ComCustomerDTO>(`/${id}`, { base: API_BASE })
}

/** Get customer group lookup values. */
export async function getComCustomerGroups(): Promise<ComCustomerGroupDTO[]> {
  return fetchAPI<ComCustomerGroupDTO[]>('/groups', { base: API_BASE })
}

/** Groups of customers that look like the same person (same phone, or same name + city). */
export async function getDuplicateCustomerGroups(): Promise<DuplicateCustomerGroup[]> {
  return fetchAPI<DuplicateCustomerGroup[]>('/duplicates', { base: API_BASE })
}

/** Move every reference onto keepId, then delete the duplicate rows. */
export async function mergeCustomers(
  keepId: number,
  mergeIds: number[],
): Promise<{ keepId: number; mergedIds: number[] }> {
  return fetchAPI<{ keepId: number; mergedIds: number[] }>('/merge', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify({ keepId, mergeIds }),
  })
}

export async function createComCustomerGroup(
  input: CreateComCustomerGroupInput,
): Promise<ComCustomerGroupDTO> {
  return fetchAPI<ComCustomerGroupDTO>('/groups', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateComCustomerGroup(
  id: number,
  input: UpdateComCustomerGroupInput,
): Promise<ComCustomerGroupDTO> {
  return fetchAPI<ComCustomerGroupDTO>(`/groups/${id}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

// -------------------------------------------------------------------------------
// -- POST Requests --------------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Create a new ComCustomer.
 */
export async function createComCustomer(input: CreateComCustomerInput): Promise<ComCustomerDTO> {
  return fetchAPI<ComCustomerDTO>('', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })
}

// -------------------------------------------------------------------------------
// -- PATCH Requests -------------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Update an existing ComCustomer.
 */
export async function updateComCustomer(id: number, input: UpdateComCustomerInput): Promise<ComCustomerDTO> {
  return fetchAPI<ComCustomerDTO>(`/${id}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

// -------------------------------------------------------------------------------
// -- DELETE Requests ------------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Delete a ComCustomer by ID.
 */
export async function deleteComCustomer(id: number): Promise<{ id: number }> {
  return fetchAPI<{ id: number }>(`/${id}`, {
    base: API_BASE,
    method: 'DELETE',
  })
}

// -------------------------------------------------------------------------------
// -- City Lookup API ------------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Get distinct cities with optional search filtering.
 */
export async function getDistinctCities(search?: string): Promise<CityDTO[]> {
  const queryParams = new URLSearchParams()
  if (search) queryParams.append('search', search)

  const queryString = queryParams.toString()
  return fetchAPI<CityDTO[]>(`/cities${queryString ? `?${queryString}` : ''}`, { base: API_BASE })
}

/**
 * Get distinct last names with optional search filtering.
 */
export async function getDistinctLastNames(search?: string): Promise<string[]> {
  const queryParams = new URLSearchParams()
  if (search) queryParams.append('search', search)

  const queryString = queryParams.toString()
  return fetchAPI<string[]>(`/lastnames${queryString ? `?${queryString}` : ''}`, { base: API_BASE })
}

/**
 * Get distinct first names with optional search filtering.
 */
export async function getDistinctFirstNames(search?: string): Promise<string[]> {
  const queryParams = new URLSearchParams()
  if (search) queryParams.append('search', search)

  const queryString = queryParams.toString()
  return fetchAPI<string[]>(`/firstnames${queryString ? `?${queryString}` : ''}`, { base: API_BASE })
}

/**
 * Get distinct addresses with optional search filtering.
 */
export async function getDistinctAddresses(search?: string): Promise<string[]> {
  const queryParams = new URLSearchParams()
  if (search) queryParams.append('search', search)

  const queryString = queryParams.toString()
  return fetchAPI<string[]>(`/addresses${queryString ? `?${queryString}` : ''}`, { base: API_BASE })
}

// -------------------------------------------------------------------------------
// -- Work Customer Lookup API ---------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Get all work customers (where Work = 1) for Work Order dropdown.
 * Returns: IDCustomer, CustomerName, Phone1, Phone2
 */
export async function getWorkCustomers(): Promise<any[]> {
  return fetchAPI<any[]>('/work', { base: API_BASE })
}

// -------------------------------------------------------------------------------
// -- Customer Contact Persons API -----------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Get all contacts for a customer.
 */
export async function getCustomerContacts(idCustomer: number): Promise<ComCustomerContactDTO[]> {
  return fetchAPI<ComCustomerContactDTO[]>(`/${idCustomer}/contacts`, { base: API_BASE })
}

/**
 * Get a single contact by ID.
 */
export async function getCustomerContact(idCustomer: number, idContact: number): Promise<ComCustomerContactDTO> {
  return fetchAPI<ComCustomerContactDTO>(`/${idCustomer}/contacts/${idContact}`, { base: API_BASE })
}

/**
 * Create a new contact for a customer.
 */
export async function createCustomerContact(idCustomer: number, input: CreateComCustomerContactInput): Promise<ComCustomerContactDTO> {
  return fetchAPI<ComCustomerContactDTO>(`/${idCustomer}/contacts`, {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(input),
  })
}

/**
 * Update an existing contact.
 */
export async function updateCustomerContact(idCustomer: number, idContact: number, input: UpdateComCustomerContactInput): Promise<ComCustomerContactDTO> {
  return fetchAPI<ComCustomerContactDTO>(`/${idCustomer}/contacts/${idContact}`, {
    base: API_BASE,
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

/**
 * Delete a contact by ID.
 */
export async function deleteCustomerContact(idCustomer: number, idContact: number): Promise<{ id: number }> {
  return fetchAPI<{ id: number }>(`/${idCustomer}/contacts/${idContact}`, {
    base: API_BASE,
    method: 'DELETE',
  })
}

// -------------------------------------------------------------------------------
// -- Google Contacts Import API -------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Start an import — returns the Google consent URL and the session state.
 */
export async function startGoogleImportSession(): Promise<GoogleSessionStartResult> {
  return fetchAPI<GoogleSessionStartResult>('/google/session', {
    base: API_BASE,
    method: 'POST',
  })
}

/**
 * Poll a session. When `status` is 'ready', `contacts` carries the mapped drafts.
 */
export async function pollGoogleImportSession(state: string): Promise<GoogleSessionStateDTO> {
  return fetchAPI<GoogleSessionStateDTO>(`/google/session/${state}`, { base: API_BASE })
}

/**
 * Create the customers the user selected.
 * `state` is omitted for the CSV path (no OAuth token to revoke).
 */
export async function importGoogleContacts(state: string | null, contacts: GoogleImportItem[]): Promise<GoogleImportResult> {
  return fetchAPI<GoogleImportResult>('/google/import', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(state ? { state, contacts } : { contacts }),
  })
}

/**
 * Parse an exported Google Contacts CSV (contacts.google.com → Export → Google CSV)
 * into the same drafts the live People API returns. Needs no Google Cloud setup.
 */
export async function previewGoogleContactsCsv(csv: string): Promise<GoogleContactDraft[]> {
  return fetchAPI<GoogleContactDraft[]>('/google/csv', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify({ csv }),
  })
}

/**
 * Cancel an import (revokes the Google token and drops the session).
 */
export async function cancelGoogleImportSession(state: string): Promise<{ state: string }> {
  return fetchAPI<{ state: string }>(`/google/session/${state}`, {
    base: API_BASE,
    method: 'DELETE',
  })
}

// -------------------------------------------------------------------------------
// -- Google Customer sync API (two-way: customer ⇄ Google Contact) --------------
// -------------------------------------------------------------------------------

/**
 * Push one customer to Google.
 * Google GivenName = FirstName + LastName, FamilyName = `#IDCustomer`,
 * phones = Phone1 + Phone2. Linked customers update in place; unlinked ones are
 * matched by phone/name first so repeated saves never create duplicates.
 */
export async function pushCustomerToGoogle(
  state: string,
  idCustomer: number,
  options: { resourceName?: string; forceCreate?: boolean } = {},
): Promise<GoogleCustomerPushResult> {
  return fetchAPI<GoogleCustomerPushResult>('/google/customer/push', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify({ state, idCustomer, ...options }),
  })
}

/** Refresh one linked customer from Google (Google wins on etag change). */
export async function pullCustomerFromGoogle(
  state: string,
  idCustomer: number,
): Promise<GoogleCustomerPullResult> {
  return fetchAPI<GoogleCustomerPullResult>('/google/customer/pull', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify({ state, idCustomer }),
  })
}

/** Link an existing Google contact to a customer and pull its values. */
export async function linkCustomerToGoogle(
  state: string,
  idCustomer: number,
  resourceName: string,
): Promise<GoogleCustomerPullResult> {
  return fetchAPI<GoogleCustomerPullResult>('/google/customer/link', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify({ state, idCustomer, resourceName }),
  })
}

/** Forget the Google link (no token needed). */
export async function unlinkCustomerFromGoogle(idCustomer: number): Promise<{ idCustomer: number }> {
  return fetchAPI<{ idCustomer: number }>('/google/customer/unlink', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify({ idCustomer }),
  })
}

/**
 * Edit a Google contact from the picker (name + phones) — the contact itself,
 * not a customer. The `etag` from the listed row guards against overwriting a
 * contact that was edited on another device in the meantime.
 */
export async function updateGoogleContactDetails(
  state: string,
  input: {
    resourceName: string
    displayName: string
    phones: string[]
    etag?: string | null
  },
): Promise<{ resourceName: string; displayName: string }> {
  return fetchAPI<{ resourceName: string; displayName: string }>('/google/contact/update', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify({ state, ...input }),
  })
}

/** Delete a Google contact from the picker (the contact, not the customer). */
export async function deleteGoogleContact(
  state: string,
  resourceName: string,
): Promise<{ resourceName: string }> {
  return fetchAPI<{ resourceName: string }>('/google/contact/delete', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify({ state, resourceName }),
  })
}

/**
 * Create a customer from a Google contact.
 * FirstName ← Google GivenName, Phone1/Phone2 ← Google phones.
 */
export async function createCustomerFromGoogleContact(
  state: string,
  resourceName: string,
  overrides?: GoogleCustomerCreateOverrides,
): Promise<GoogleCustomerCreateResult> {
  return fetchAPI<GoogleCustomerCreateResult>('/google/customer/create', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(overrides ? { state, resourceName, overrides } : { state, resourceName }),
  })
}

/** Sync the customers that already have a Google link (push dirty, pull changed). */
export async function syncCustomersWithGoogle(
  state: string,
  idCustomer?: number,
): Promise<GoogleCustomerSyncResult> {
  return fetchAPI<GoogleCustomerSyncResult>('/google/sync', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify(idCustomer ? { state, idCustomer } : { state }),
  })
}

/** List every Google contact with the customer each already maps to. */
export async function listGoogleContactsForCustomers(
  state: string,
  query?: string,
): Promise<GoogleCustomerCandidate[]> {
  const params = new URLSearchParams({ state })
  if (query?.trim()) params.set('query', query.trim())
  return fetchAPI<GoogleCustomerCandidate[]>(`/google/customer/list?${params.toString()}`, {
    base: API_BASE,
  })
}

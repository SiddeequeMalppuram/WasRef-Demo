//#region web/src/features/Com/Customer/Customer.utils.ts
/**
 * Customer.utils — shared helpers for the Com → Customer feature.
 *
 * Kept free of React so they can be unit-tested in the node Vitest environment.
 *
 * Hierarchy:
 *   Errors       → isTransientNetworkError, describeError
 *   Google link  → contactGoogleStatus, needsGooglePush
 *   Google form  → splitGoogleContactName
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Errors ---------------------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * True when the failure never reached the API: a rejected `fetch()` promise
 * (offline, DNS, TLS, or a request fired while the WebView is paused behind
 * the Custom Tab). The browser only surfaces these as `TypeError`.
 */
export function isTransientNetworkError(err: unknown): boolean {
  if (err instanceof TypeError) return true
  const message = err instanceof Error ? err.message : ''
  return /failed to fetch|load failed|network ?error/i.test(message)
}

/**
 * Turn a raw fetch failure into a sentence a shop-floor user can act on.
 * Chromium says "Failed to fetch", Safari "Load failed" — both mean the request
 * never completed, so the generic connection advice is the honest answer.
 */
export function describeError(err: unknown, fallback: string): string {
  const message = err instanceof Error ? err.message.trim() : ''
  if (!message) return fallback
  if (isTransientNetworkError(err)) {
    return 'Could not reach the server. Check the connection and try again.'
  }
  return message
}

// -------------------------------------------------------------------------------
// -- Google Contact link state (customer level) ---------------------------------
// -------------------------------------------------------------------------------

/** Where a customer stands relative to its Google Contact. */
export type CustomerGoogleStatus = 'unlinked' | 'pending' | 'linked'

/** The link fields the helpers read — satisfied by ComCustomerDTO. */
export interface CustomerGoogleLink {
  googleResourceName?: string | null
  googleDirty?: number
}

/**
 * unlinked → no Google contact yet (Create makes one)
 * pending  → linked, but the customer has edits Google has not seen
 * linked   → in sync with Google
 */
export function customerGoogleStatus(customer: CustomerGoogleLink): CustomerGoogleStatus {
  if (!customer.googleResourceName) return 'unlinked'
  return customer.googleDirty ? 'pending' : 'linked'
}

/** True when the next Google action for this customer should push, not pull. */
export function needsGooglePush(customer: CustomerGoogleLink): boolean {
  return customerGoogleStatus(customer) !== 'linked'
}

// -------------------------------------------------------------------------------
// -- Picker filters: Google contacts ⇄ customers --------------------------------
// -------------------------------------------------------------------------------

/** Digits-only phone key for the picker search. */
function phoneDigits(value: string | null | undefined): string {
  return String(value ?? '').replace(/\D/g, '')
}

/** True when a customer's name or phones contain the picker's search text. */
export function customerMatchesQuery(
  customer: {
    idCustomer?: number | null
    customerName?: string | null
    firstname?: string | null
    lastname?: string | null
    phone1?: string | null
    phone2?: string | null
  },
  query: string,
): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  const name = (
    customer.customerName ?? `${customer.firstname ?? ''} ${customer.lastname ?? ''}`
  )
    .trim()
    .toLowerCase()
  const idQuery = needle.replace(/^#/, '').trim()
  if (/^\d+$/.test(idQuery) && String(customer.idCustomer ?? '').includes(idQuery)) {
    return true
  }
  if (name.includes(needle)) return true
  const digits = phoneDigits(needle)
  if (digits.length < 3) return false
  return [customer.phone1, customer.phone2].some((phone) => phoneDigits(phone).includes(digits))
}

/**
 * Every customer that is already in Google: either matched in the loaded Google
 * list (`idCustomer`) or explicitly linked (`GoogleResourceName`).
 */
export function googleMatchedCustomerIds(
  contacts: Array<{ idCustomer?: number | null }>,
  customers: Array<{ idCustomer: number; googleResourceName?: string | null }>,
): Set<number> {
  const ids = new Set<number>()
  for (const contact of contacts) if (contact.idCustomer != null) ids.add(contact.idCustomer)
  for (const customer of customers) if (customer.googleResourceName) ids.add(customer.idCustomer)
  return ids
}

/**
 * Numbers a customer must have before it can become a Google contact.
 * Mirrors the server, which always writes FirstName + Phone1/Phone2.
 */
export function canPushCustomerToGoogle(customer: {
  firstname?: string | null
  phone1?: string | null
  phone2?: string | null
}): boolean {
  const hasName = Boolean(customer.firstname?.trim())
  const hasPhone = Boolean(customer.phone1?.trim() || customer.phone2?.trim())
  return hasName && hasPhone
}

// -------------------------------------------------------------------------------
// -- Google Contact → create-form prefill ---------------------------------------
// -------------------------------------------------------------------------------

/**
 * Split a Google contact's display name into the two fields the customer form
 * keeps. Google stores one string ("Ahmed Ali") and the app itself writes it as
 * FirstName + LastName, so the first word becomes the first name and the rest the
 * last name. A single word stays a first name, blank input yields blank fields.
 *
 * The app tags its own contacts with `FamilyName = '#' + IDCustomer`, which shows
 * up in the joined display name ("Ahmed Ali #42"). Those tags are dropped first —
 * they are ownership metadata, never part of the person's name.
 */
export function splitGoogleContactName(displayName: string | null | undefined): {
  firstname: string
  lastname: string
} {
  const parts = (displayName ?? '')
    .trim()
    .split(/\s+/)
    .filter((part) => part && !/^#\d+$/.test(part))
  if (parts.length === 0) return { firstname: '', lastname: '' }
  return { firstname: parts[0], lastname: parts.slice(1).join(' ') }
}

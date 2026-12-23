//#region web/src/features/Com/Customer/Tab/TabGoogleImport/TabGoogleImport.utils.ts
/**
 * Pure helpers for the Google Contacts import sheet.
 * Kept free of React so they can be unit-tested in the node Vitest environment.
 *
 * Hierarchy:
 *   Keys        → contactKey
 *   Selection   → buildInitialSelection, setAllSelected, toggleSelection, countSelected, toImportItems
 *   List view   → sortForPreview, filterForPreview
 *   Errors      → re-exported from ../../Customer.utils (shared with the sync UI)
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import type { GoogleContactDraft, GoogleImportItem } from '../../Customer.types'

// Shared error helpers — re-exported so the sheet and its tests keep one import path
export { describeError, isTransientNetworkError } from '../../Customer.utils'

// -------------------------------------------------------------------------------
// -- Types ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

/** resourceName → checked. Rows absent from the map are treated as unchecked. */
export type GoogleSelection = Record<string, boolean>

// -------------------------------------------------------------------------------
// -- Keys -----------------------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Stable key for a draft. Google always sends a resourceName, but the composite
 * fallback keeps the UI working if a fixture omits it.
 */
export function contactKey(contact: GoogleContactDraft): string {
  if (contact.resourceName) return contact.resourceName
  return `${contact.firstname}|${contact.phone1 ?? ''}|${contact.email ?? ''}`
}

// -------------------------------------------------------------------------------
// -- Selection ------------------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * New contacts start checked, duplicates start unchecked — the user opts in to
 * creating a second copy of an existing customer.
 */
export function buildInitialSelection(contacts: GoogleContactDraft[]): GoogleSelection {
  const selection: GoogleSelection = {}
  for (const contact of contacts) {
    selection[contactKey(contact)] = !contact.isDuplicate
  }
  return selection
}

/** Check (or clear) every row in the list at once. */
export function setAllSelected(contacts: GoogleContactDraft[], selected: boolean): GoogleSelection {
  const selection: GoogleSelection = {}
  for (const contact of contacts) {
    selection[contactKey(contact)] = selected
  }
  return selection
}

/** Flip a single row. */
export function toggleSelection(
  selection: GoogleSelection,
  key: string,
  value: boolean,
): GoogleSelection {
  return { ...selection, [key]: value }
}

/** How many rows will be created. */
export function countSelected(contacts: GoogleContactDraft[], selection: GoogleSelection): number {
  return contacts.reduce((total, contact) => (selection[contactKey(contact)] ? total + 1 : total), 0)
}

/**
 * Build the payload for POST /google/import.
 * A selected duplicate carries `allowDuplicate: true`, which is exactly the
 * user's intent — they saw the badge and re-enabled the row.
 */
export function toImportItems(
  contacts: GoogleContactDraft[],
  selection: GoogleSelection,
): GoogleImportItem[] {
  return contacts
    .filter((contact) => selection[contactKey(contact)])
    .map((contact) => ({
      firstname: contact.firstname,
      lastname: contact.lastname,
      phone1: contact.phone1,
      phone2: contact.phone2,
      city: contact.city,
      country: contact.country,
      address: contact.address,
      email: contact.email,
      homePage: contact.homePage,
      allowDuplicate: contact.isDuplicate,
    }))
}

// -------------------------------------------------------------------------------
// -- List view ------------------------------------------------------------------
// -------------------------------------------------------------------------------

/** New contacts first (alphabetical), duplicates after them (alphabetical). */
export function sortForPreview(contacts: GoogleContactDraft[]): GoogleContactDraft[] {
  return [...contacts].sort((a, b) => {
    if (a.isDuplicate !== b.isDuplicate) return a.isDuplicate ? 1 : -1
    return a.displayName.localeCompare(b.displayName)
  })
}

/** Digits-only helper so "050 628" still matches "+971 50 6280 800". */
function digitsOnly(value: string | null | undefined): string {
  return (value ?? '').replace(/\D/g, '')
}

/**
 * Filter the preview by name, phone, email or city.
 * Phone matching ignores spacing/punctuation.
 */
export function filterForPreview(
  contacts: GoogleContactDraft[],
  query: string,
): GoogleContactDraft[] {
  const term = query.trim().toLowerCase()
  if (!term) return contacts

  const digitTerm = digitsOnly(term)
  return contacts.filter((contact) => {
    if (contact.displayName.toLowerCase().includes(term)) return true
    if (contact.firstname.toLowerCase().includes(term)) return true
    if (contact.lastname?.toLowerCase().includes(term)) return true
    if (contact.email?.toLowerCase().includes(term)) return true
    if (contact.city?.toLowerCase().includes(term)) return true
    if (contact.phone1?.toLowerCase().includes(term)) return true
    if (contact.phone2?.toLowerCase().includes(term)) return true
    if (digitTerm.length >= 3) {
      if (digitsOnly(contact.phone1).includes(digitTerm)) return true
      if (digitsOnly(contact.phone2).includes(digitTerm)) return true
    }
    return false
  })
}

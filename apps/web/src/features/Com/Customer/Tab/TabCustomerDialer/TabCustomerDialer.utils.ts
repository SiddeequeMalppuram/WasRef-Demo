//#region web/src/features/Com/Customer/Tab/TabCustomerDialer/TabCustomerDialer.utils.ts
/**
 * TabCustomerDialer.utils — pure helpers for the global customer quick-call sheet.
 *
 * All helpers here are side-effect free and suitable for unit tests.
 *
 * Hierarchy:
 *   Types
 *     └─ DialPhone   → one callable number (label + raw value + tel: href)
 *   Helpers
 *     ├─ digitsOnly / phoneKey / toTelHref / customerPhones / dialerDisplayName
 *     ├─ matchesDialCustomer / filterDialCustomers
 *     └─ typedNumberDigits / newCustomerDraft
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import type { ComCustomerDTO, ComCustomerGroupDTO } from '../../Customer.types'

// -------------------------------------------------------------------------------
// -- Types ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

/** One callable phone of a customer. `href` is ready for an <a href>. */
export interface DialPhone {
  label: string
  value: string
  href: string
}

// -------------------------------------------------------------------------------
// -- Constants ------------------------------------------------------------------
// -------------------------------------------------------------------------------

/** Default customer group selected when the dialer opens. */
export const DEFAULT_DIALER_GROUP_NAME = 'WasRef'

/** Mark filter value when the dialer opens; empty means all marks. */
export const DEFAULT_DIALER_MARK = ''

/** Minimum digits before a number is worth handing to the phone app. */
const MIN_DIAL_DIGITS = 3

/** Mark ratings shown in the Dialer filter. */
export const DIALER_MARK_OPTIONS = [
  { value: '1', label: '1 - Premium' },
  { value: '2', label: '2 - Good' },
  { value: '3', label: '3 - Risky' },
  { value: '4', label: '4 - Bad' },
] as const

/** Resolve the default group by name because group IDs differ between databases. */
export function resolveDefaultDialerGroupId(groups: ComCustomerGroupDTO[]): number | null {
  const defaultName = DEFAULT_DIALER_GROUP_NAME.toLowerCase()
  return groups.find((group) => group.groupName.trim().toLowerCase() === defaultName)?.idGroup ?? null
}

// -------------------------------------------------------------------------------
// -- Numbers: normalise, link and collect ---------------------------------------
// -------------------------------------------------------------------------------

/** Digits only — the comparison key for phones typed with spaces or punctuation. */
export function digitsOnly(value: string | null | undefined): string {
  return (value ?? '').replace(/\D/g, '')
}

/**
 * Canonical comparison key for a phone number: drops the `00971` / `971` country
 * prefix or the local trunk `0`, so `+97150 6280 800`, `00971 50 6280 800` and
 * `0506280800` all collapse to `506280800`. Partial queries keep working because
 * the match is an `includes` against this key.
 */
export function phoneKey(raw: string | null | undefined): string {
  let digits = digitsOnly(raw)
  if (digits.startsWith('00971')) digits = digits.slice(2)
  if (digits.startsWith('971')) digits = digits.slice(3)
  else if (digits.startsWith('0')) digits = digits.slice(1)
  return digits
}

/**
 * Build a `tel:` URI from a stored number.
 * Keeps a leading `+` and drops spaces / dashes / brackets; returns null when
 * fewer than 3 digits remain (nothing a dialer could call).
 */
export function toTelHref(raw: string | null | undefined): string | null {
  const cleaned = (raw ?? '').replace(/[^\d+]/g, '')
  return digitsOnly(cleaned).length >= MIN_DIAL_DIGITS ? `tel:${cleaned}` : null
}

/** Display name: the API name, the first name, or a stable placeholder. */
export function dialerDisplayName(customer: ComCustomerDTO): string {
  return customer.customerName || customer.firstname || `Customer #${customer.idCustomer}`
}

/**
 * Callable phones of a customer — Phone 1 then Phone 2, duplicates removed.
 * Entries without a dialable number are skipped.
 */
export function customerPhones(customer: ComCustomerDTO): DialPhone[] {
  const phones: DialPhone[] = []
  const seen = new Set<string>()

  const candidates: Array<[string, string | null]> = [
    ['Phone 1', customer.phone1],
    ['Phone 2', customer.phone2],
  ]

  for (const [label, raw] of candidates) {
    const href = toTelHref(raw)
    const key = phoneKey(raw)
    if (!href || !key || seen.has(key)) continue
    seen.add(key)
    phones.push({ label, value: (raw ?? '').trim(), href })
  }

  return phones
}

// -------------------------------------------------------------------------------
// -- Search: name, city and phone digits ----------------------------------------
// -------------------------------------------------------------------------------

/**
 * Case-insensitive match against name / first name / last name / city.
 * A query of 3+ digits also matches Phone 1 / Phone 2 by canonical phone key,
 * so `0506280800` finds `+97150 6280 800` even though the stored formatting and
 * country prefix differ.
 */
export function matchesDialCustomer(customer: ComCustomerDTO, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true

  const names = [customer.customerName, customer.firstname, customer.lastname]
  if (names.some((name) => (name ?? '').toLowerCase().includes(needle))) return true
  if ((customer.city ?? '').toLowerCase().includes(needle)) return true
   const idQuery = needle.replace(/^#/, '').trim()
   if (/^\d+$/.test(idQuery) && String(customer.idCustomer).includes(idQuery)) return true

  const queryKey = phoneKey(needle)
  if (queryKey.length < MIN_DIAL_DIGITS) return false
  return phoneKey(customer.phone1).includes(queryKey) || phoneKey(customer.phone2).includes(queryKey)
}

/**
 * Customers that can be called and match the query, alphabetical by display name.
 * Phone-less customers are dropped — a quick-call list is useless without a number.
 */
export function filterDialCustomers(
  customers: ComCustomerDTO[],
  query: string,
  customerGroup = '',
  mark = '',
): ComCustomerDTO[] {
  const selectedGroupId = Number(customerGroup)
  const selectedMark = mark.trim()
  return customers
    .filter((customer) => (
      customerPhones(customer).length > 0 &&
      matchesDialCustomer(customer, query) &&
      (!customerGroup || customer.idGroup === selectedGroupId) &&
      (!selectedMark || customer.mark?.trim() === selectedMark)
    ))
    .sort((a, b) => dialerDisplayName(a).localeCompare(dialerDisplayName(b)))
}

/**
 * The digits of a query that is only a phone number, else null.
 * Requires 3+ digits so normal name searches are unaffected.
 */
export function typedNumberDigits(query: string): string | null {
  const trimmed = query.trim()
  if (!trimmed || !/^[\d\s()+-]+$/.test(trimmed)) return null
  const digits = digitsOnly(trimmed)
  return digits.length >= MIN_DIAL_DIGITS ? digits : null
}

/**
 * Seed for the "no results → add customer" shortcut: a phone-shaped query fills
 * Phone 1 (the number the user was searching for), anything else becomes the
 * First Name. First Name stays empty when the query is a number — the sheet
 * requires a name and lets the user type it.
 */
export function newCustomerDraft(query: string): { firstname: string; phone: string } {
  const digits = typedNumberDigits(query)
  if (digits) return { firstname: '', phone: digits }
  return { firstname: query.trim(), phone: '' }
}


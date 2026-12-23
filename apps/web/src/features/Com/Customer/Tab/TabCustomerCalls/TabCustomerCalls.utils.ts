//#region web/src/features/Com/Customer/Tab/TabCustomerCalls/TabCustomerCalls.utils.ts
/**
 * TabCustomerCalls.utils — pure helpers for the Calls (device call history) sheet.
 *
 * No side effects, no DOM: everything here is unit-testable (see
 * `TabCustomerCalls.utils.test.ts`), which is why day grouping and formatting
 * take an explicit `now` instead of reading the clock.
 *
 * Hierarchy:
 *   Types
 *     ├─ CallDirectionInfo → { kind, label }
 *     ├─ CustomerIndex     → { byId, byPhone }
 *     └─ CallDayGroup      → { key, label, calls }
 *   Helpers
 *     ├─ callDirection / formatCallDuration / formatCallClock
 *     ├─ callDayKey / callDayLabel / groupCallsByDay
 *     ├─ customerIdFromCallName / buildCustomerIndex / resolveCallCustomer
 *     └─ callDisplayName / callCachedName / filterCalls
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import type { ComCustomerDTO } from '../../Customer.types'
import { phoneKey } from '../TabCustomerDialer/TabCustomerDialer.utils'
import type { DeviceCall, DeviceCallDirection } from './TabCustomerCalls.api'

// -------------------------------------------------------------------------------
// -- Types ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

/** Visual family of a call, independent of the platform's codes. */
export type CallKind = 'incoming' | 'outgoing' | 'missed' | 'other'

export interface CallDirectionInfo {
  kind: CallKind
  label: string
}

/** Lookup tables for resolving a call row to a customer. */
export interface CustomerIndex {
  byId: Map<number, ComCustomerDTO>
  byPhone: Map<string, ComCustomerDTO>
}

export interface CallDayGroup {
  /** Local YYYYMMDD — stable React key. */
  key: string
  /** 'Today' | 'Yesterday' | 'DD/MM/YYYY'. */
  label: string
  calls: DeviceCall[]
}

// -------------------------------------------------------------------------------
// -- Direction ------------------------------------------------------------------
// -------------------------------------------------------------------------------

/** Map a platform call type onto its display family and label. */
export function callDirection(type: DeviceCallDirection | string): CallDirectionInfo {
  switch (type) {
    case 'INCOMING':
      return { kind: 'incoming', label: 'Incoming' }
    case 'OUTGOING':
      return { kind: 'outgoing', label: 'Outgoing' }
    case 'MISSED':
      return { kind: 'missed', label: 'Missed' }
    case 'REJECTED':
      return { kind: 'missed', label: 'Rejected' }
    case 'BLOCKED':
      return { kind: 'missed', label: 'Blocked' }
    case 'VOICEMAIL':
      return { kind: 'other', label: 'Voicemail' }
    default:
      return { kind: 'other', label: 'Call' }
  }
}

// -------------------------------------------------------------------------------
// -- Formatting -----------------------------------------------------------------
// -------------------------------------------------------------------------------

/** `0:07`, `1:23`, `1:02:03`; `—` when the call was never answered. */
export function formatCallDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds || 0))
  if (total === 0) return '—'
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const secs = total % 60
  const two = (value: number) => String(value).padStart(2, '0')
  return hours > 0 ? `${hours}:${two(minutes)}:${two(secs)}` : `${minutes}:${two(secs)}`
}

/** Local `HH:MM` of a call timestamp (device timezone). */
export function formatCallClock(ms: number): string {
  const date = new Date(ms)
  if (Number.isNaN(date.getTime())) return ''
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

/** Local day bucket of a timestamp: YYYYMMDD. */
export function callDayKey(ms: number): string {
  const date = new Date(ms)
  if (Number.isNaN(date.getTime())) return '00000000'
  return `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`
}

/** 'Today' / 'Yesterday' / 'DD/MM/YYYY' for a call timestamp. */
export function callDayLabel(ms: number, now: number = Date.now()): string {
  const key = callDayKey(ms)
  if (key === callDayKey(now)) return 'Today'
  if (key === callDayKey(now - 24 * 60 * 60 * 1000)) return 'Yesterday'
  const date = new Date(ms)
  if (Number.isNaN(date.getTime())) return ''
  const two = (value: number) => String(value).padStart(2, '0')
  return `${two(date.getDate())}/${two(date.getMonth() + 1)}/${date.getFullYear()}`
}

/**
 * Group calls by local day, keeping the incoming (newest-first) order and
 * finishing with an 'Older' bucket once a day is more than a week old.
 */
export function groupCallsByDay(calls: DeviceCall[], now: number = Date.now()): CallDayGroup[] {
  const groups: CallDayGroup[] = []
  const byKey = new Map<string, CallDayGroup>()

  for (const call of calls) {
    const key = callDayKey(call.date)
    let group = byKey.get(key)
    if (!group) {
      group = { key, label: callDayLabel(call.date, now), calls: [] }
      byKey.set(key, group)
      groups.push(group)
    }
    group.calls.push(call)
  }

  return groups
}

// -------------------------------------------------------------------------------
// -- Customer matching ----------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Customer id carried by the cached contact name.
 * WasRef pushes `familyName = '#' + IDCustomer`, and Android renders contacts as
 * "Family, Given" — so the device history reads `#3406, Muhammed Su…`.
 */
export function customerIdFromCallName(name: string | null | undefined): number | null {
  const match = /(?:^|[^\d])#(\d{1,9})/.exec(name ?? '')
  if (!match) return null
  const id = Number(match[1])
  return Number.isFinite(id) && id > 0 ? id : null
}

/** Index customers by id and by canonical phone key (Phone 1 and Phone 2). */
export function buildCustomerIndex(customers: ComCustomerDTO[]): CustomerIndex {
  const byId = new Map<number, ComCustomerDTO>()
  const byPhone = new Map<string, ComCustomerDTO>()

  for (const customer of customers) {
    byId.set(customer.idCustomer, customer)
    for (const phone of [customer.phone1, customer.phone2]) {
      const key = phoneKey(phone)
      if (key && !byPhone.has(key)) byPhone.set(key, customer)
    }
  }

  return { byId, byPhone }
}

/**
 * Resolve a call row to a customer, cheapest signal first:
 *   1. the `#ID` tag in the cached name (what the Google sync writes)
 *   2. the canonical phone key of Phone 1 / Phone 2
 */
export function resolveCallCustomer(
  call: DeviceCall,
  index: CustomerIndex,
): ComCustomerDTO | null {
  const taggedId = customerIdFromCallName(call.name)
  if (taggedId !== null) {
    const tagged = index.byId.get(taggedId)
    if (tagged) return tagged
  }

  const key = phoneKey(call.number)
  if (!key) return null
  return index.byPhone.get(key) ?? null
}

/** Row title: the customer, else the device's contact name, else the number. */
export function callDisplayName(call: DeviceCall, customer: ComCustomerDTO | null): string {
  if (customer) return customer.customerName || customer.firstname || `Customer #${customer.idCustomer}`
  const cached = callCachedName(call)
  if (cached) return cached
  return call.number || 'Unknown number'
}

/**
 * The device's own contact name for the number, without the WasRef `#ID` tag and
 * without the number fallback — '' when the phone cached nothing. This is what
 * seeds the First Name field when a call is saved as a new customer.
 */
export function callCachedName(call: DeviceCall): string {
  return (call.name ?? '').replace(/^\s*#\d+\s*[,|-]?\s*/, '').trim()
}

// -------------------------------------------------------------------------------
// -- Search and filters ---------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Narrow the history by free text (customer name, number digits, `#ID`) and an
 * optional missed-only switch.
 */
export function filterCalls(
  calls: DeviceCall[],
  query: string,
  index: CustomerIndex,
  missedOnly = false,
): DeviceCall[] {
  const needle = query.trim().toLowerCase()
  const needleDigits = needle.replace(/\D/g, '')
  const idQuery = needle.replace(/^#/, '').trim()

  return calls.filter((call) => {
    if (missedOnly && callDirection(call.type).kind !== 'missed') return false
    if (!needle) return true

    const customer = resolveCallCustomer(call, index)
    if (customer) {
      const names = [customer.customerName, customer.firstname, customer.lastname]
      if (names.some((name) => (name ?? '').toLowerCase().includes(needle))) return true
      if ((customer.city ?? '').toLowerCase().includes(needle)) return true
      if (/^\d+$/.test(idQuery) && String(customer.idCustomer).includes(idQuery)) return true
    }

    if ((call.name ?? '').toLowerCase().includes(needle)) return true
    if (needleDigits.length >= 3 && phoneKey(call.number).includes(needleDigits)) return true
    return false
  })
}

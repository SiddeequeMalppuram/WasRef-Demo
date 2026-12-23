//#region src/slices/Com/Customer/Customer.duplicates.ts
/**
 * Duplicate customer detection + merge.
 *
 * `groupDuplicateCustomers` is pure (no DB) so it is unit-tested directly; the
 * exported handlers below do the queries and the destructive merge.
 *
 * A merge re-points every foreign key that references `Com_Customer.IDCustomer`
 * (`Work_Work`, `Sale_Sale`, `Bulk_Sale`, `Cap_Income`, `Cap_Credit`,
 * `Quotation`, `Com_CustomerContact`), fills the keeper's empty fields from the
 * duplicate, and only then deletes the duplicate row.
 */
//#endregion

import { client } from '../../../db/dbcontext.js'

// -- Types -------------------------------------------------------------------

export interface DuplicateCandidateRow {
  idCustomer: number
  firstName: string | null
  lastName: string | null
  phone1: string | null
  phone2: string | null
  city: string | null
  hasGoogle: boolean
  workOrders: number
}

export interface DuplicateMember {
  idCustomer: number
  name: string
  phone1: string | null
  phone2: string | null
  city: string | null
  hasGoogle: boolean
  workOrders: number
}

export interface DuplicateGroup {
  /** Stable identity of the group: `phone:<key>` or `name:<key>`. */
  key: string
  reason: 'same phone' | 'same name and city'
  /** Most-linked member first — the suggested row to keep. */
  members: DuplicateMember[]
  suggestKeepId: number
}

/** Tables whose `IDCustomer` must move to the keeper before the duplicate is deleted. */
export const CUSTOMER_FK_TABLES = [
  'Work_Work',
  'Sale_Sale',
  'Bulk_Sale',
  'Cap_Income',
  'Cap_Credit',
  'Quotation',
  'Com_CustomerContact',
] as const

// -- Pure helpers -------------------------------------------------------------

/** Digits only, with the UAE country/local prefix removed: `+971 50 628-0800` → `506280800`. */
export function normalizePhoneKey(raw: string | null | undefined): string {
  let digits = String(raw ?? '').replace(/\D/g, '')
  if (digits.length < 6) return ''
  if (digits.startsWith('00971')) digits = digits.slice(5)
  else if (digits.startsWith('971')) digits = digits.slice(3)
  else if (digits.startsWith('0')) digits = digits.slice(1)
  return digits
}

/** Lower-cased `first last` with the city appended: `Ali Khan|Dubai`. */
export function normalizeNameKey(
  firstName: string | null | undefined,
  lastName: string | null | undefined,
  city: string | null | undefined,
): string {
  const name = `${firstName ?? ''} ${lastName ?? ''}`.trim().replace(/\s+/g, ' ').toLowerCase()
  if (!name) return ''
  const town = String(city ?? '').trim().replace(/\s+/g, ' ').toLowerCase()
  return `${name}|${town}`
}

function displayName(row: DuplicateCandidateRow): string {
  return `${row.firstName ?? ''} ${row.lastName ?? ''}`.trim() || `#${row.idCustomer}`
}

function toMember(row: DuplicateCandidateRow): DuplicateMember {
  return {
    idCustomer: row.idCustomer,
    name: displayName(row),
    phone1: row.phone1,
    phone2: row.phone2,
    city: row.city,
    hasGoogle: row.hasGoogle,
    workOrders: row.workOrders,
  }
}

function sortMembers(members: DuplicateMember[]): DuplicateMember[] {
  return [...members].sort(
    (a, b) => b.workOrders - a.workOrders || (a.idCustomer > b.idCustomer ? 1 : -1),
  )
}

function signature(members: DuplicateMember[]): string {
  return members.map((member) => member.idCustomer).sort((a, b) => a - b).join(',')
}

/**
 * Group rows that look like the same customer. Phone matches win; a
 * name+city group is only reported when the same people are not already in a
 * phone group (otherwise every phone duplicate would also show up by name).
 */
export function groupDuplicateCustomers(
  rows: DuplicateCandidateRow[],
  limit = 20,
): DuplicateGroup[] {
  const byPhone = new Map<string, DuplicateCandidateRow[]>()
  const byName = new Map<string, DuplicateCandidateRow[]>()

  for (const row of rows) {
    const phoneKeys = new Set(
      [normalizePhoneKey(row.phone1), normalizePhoneKey(row.phone2)].filter(Boolean),
    )
    for (const key of phoneKeys) {
      const bucket = byPhone.get(key) ?? []
      bucket.push(row)
      byPhone.set(key, bucket)
    }
    const nameKey = normalizeNameKey(row.firstName, row.lastName, row.city)
    if (nameKey && row.city) {
      const bucket = byName.get(nameKey) ?? []
      bucket.push(row)
      byName.set(nameKey, bucket)
    }
  }

  const groups: DuplicateGroup[] = []
  const covered = new Set<string>()

  for (const [key, bucket] of byPhone) {
    if (bucket.length < 2) continue
    const members = sortMembers(bucket.map(toMember))
    covered.add(signature(members))
    groups.push({ key: `phone:${key}`, reason: 'same phone', members, suggestKeepId: members[0].idCustomer })
  }

  for (const [key, bucket] of byName) {
    if (bucket.length < 2) continue
    const members = sortMembers(bucket.map(toMember))
    if (covered.has(signature(members))) continue
    groups.push({ key: `name:${key}`, reason: 'same name and city', members, suggestKeepId: members[0].idCustomer })
  }

  return groups
    .sort((a, b) => b.members.length - a.members.length || (a.key < b.key ? -1 : 1))
    .slice(0, limit)
}

// -- Queries -----------------------------------------------------------------

type Exec = (sql: string, args: unknown[]) => Promise<Record<string, any>[]>

const defaultExec: Exec = async (sql, args) => {
  if (!client) throw new Error('The database is not available in this runtime.')
  const result = await client.execute({ sql, args })
  return (result.rows ?? []) as Record<string, any>[]
}

function placeholders(count: number): string {
  return Array.from({ length: count }, () => '?').join(',')
}

/** Every customer with phones/name/city plus their work-order count, grouped into duplicate sets. */
export async function getDuplicateCustomerGroups(exec: Exec = defaultExec): Promise<DuplicateGroup[]> {
  const rows = await exec(
    `SELECT IDCustomer AS idCustomer,
            FirstName AS firstName, LastName AS lastName,
            Phone1 AS phone1, Phone2 AS phone2, City AS city,
            CASE WHEN COALESCE(TRIM(GoogleResourceName), '') <> '' THEN 1 ELSE 0 END AS hasGoogle
     FROM Com_Customer`,
    [],
  )
  const counts = await exec(
    `SELECT IDCustomer AS idCustomer, COUNT(*) AS orders FROM Work_Work GROUP BY IDCustomer`,
    [],
  )
  const ordersById = new Map<number, number>(
    counts.map((row) => [Number(row.idCustomer), Number(row.orders ?? 0)]),
  )

  const candidates: DuplicateCandidateRow[] = rows.map((row) => ({
    idCustomer: Number(row.idCustomer),
    firstName: row.firstName ?? null,
    lastName: row.lastName ?? null,
    phone1: row.phone1 ?? null,
    phone2: row.phone2 ?? null,
    city: row.city ?? null,
    hasGoogle: Number(row.hasGoogle ?? 0) === 1,
    workOrders: ordersById.get(Number(row.idCustomer)) ?? 0,
  }))

  return groupDuplicateCustomers(candidates)
}

export interface MergeCustomersResult {
  keepId: number
  mergedIds: number[]
  movedRows: Record<string, number>
}

/**
 * Merge duplicates into `keepId`, then delete them. Foreign keys are moved
 * first and the keeper is completed from the first duplicate, so a failure
 * before the final DELETE leaves a retryable state (no data lost).
 */
export async function mergeCustomers(
  keepId: number,
  mergeIds: number[],
  exec: Exec = defaultExec,
): Promise<MergeCustomersResult> {
  const losers = [...new Set(mergeIds.map(Number))].filter((id) => Number.isInteger(id) && id > 0 && id !== Number(keepId))
  if (!Number.isInteger(keepId) || keepId <= 0) throw new Error('keepId is required')
  if (losers.length === 0) throw new Error('Pick at least one duplicate to merge')

  const ids = [keepId, ...losers]
  const rows = await exec(
    `SELECT IDCustomer AS idCustomer, Phone1 AS phone1, Phone2 AS phone2, Address AS address,
            City AS city, Country AS country, Email AS email, TRN AS trn, GoogleResourceName AS google
     FROM Com_Customer WHERE IDCustomer IN (${placeholders(ids.length)})`,
    ids,
  )
  if (rows.length !== ids.length) throw new Error('One of the customers no longer exists')

  const keeper = rows.find((row) => Number(row.idCustomer) === Number(keepId))!
  const donor = rows.find((row) => Number(row.idCustomer) === losers[0]) ?? {}

  const pick = (mine: unknown, theirs: unknown) => {
    const value = typeof mine === 'string' ? mine.trim() : mine
    if (value) return value
    const fallback = typeof theirs === 'string' ? theirs.trim() : theirs
    return fallback || null
  }

  await exec(
    `UPDATE Com_Customer
        SET Phone2 = ?, Address = ?, City = ?, Country = ?, Email = ?, TRN = ?,
            GoogleResourceName = ?, GoogleDirty = 1
      WHERE IDCustomer = ?`,
    [
      pick(keeper.phone2, donor.phone2),
      pick(keeper.address, donor.address),
      pick(keeper.city, donor.city),
      pick(keeper.country, donor.country),
      pick(keeper.email, donor.email),
      pick(keeper.trn, donor.trn),
      pick(keeper.google, donor.google),
      keepId,
    ],
  )

  const movedRows: Record<string, number> = {}
  for (const table of CUSTOMER_FK_TABLES) {
    const result = await exec(
      `UPDATE ${table} SET IDCustomer = ? WHERE IDCustomer IN (${placeholders(losers.length)})`,
      [keepId, ...losers],
    )
    movedRows[table] = Array.isArray(result) ? result.length : 0
  }

  await exec(`DELETE FROM Com_Customer WHERE IDCustomer IN (${placeholders(losers.length)})`, losers)

  return { keepId, mergedIds: losers, movedRows }
}

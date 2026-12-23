//#region src/slices/Com/Customer/GoogleContacts/GoogleContacts.handlers.ts
/**
 * This file handles the Google Contacts import:
 * - Flattening Google People API persons into Com_Customer drafts
 * - Phone normalisation + duplicate detection against existing customers
 * - The short-lived OAuth session table (Com_CustomerImportSession)
 * - Google OAuth token exchange, connection paging and token revocation
 * - Bulk insert of the rows the user selected
 *
 * Hierarchy:
 *   Mapping      → normalizePhoneKey, mapGooglePerson, buildDisplayName
 *   Duplicates   → loadCustomerMatchIndex, annotateDuplicates
 *   Sessions     → purge/create/get/markReady/markError/delete
 *   Google I/O   → buildGoogleAuthUrl, exchangeGoogleCode, listGoogleConnections, revokeGoogleToken
 *   Import       → importSelectedContacts
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { db, client } from '../../../../db/dbcontext.js'
import { comCustomer } from '../../../../db/schema/Com/ComCustomer.schema.js'

import type {
  CustomerSyncRow,
  GoogleContactCandidate,
  GoogleContactDraft,
  GoogleCustomerCandidate,
  GoogleCustomerCreateOverrides,
  GoogleCustomerCreateResult,
  GoogleCustomerPullResult,
  GoogleCustomerPushResult,
  GoogleCustomerSyncResult,
  GoogleImportItem,
  GoogleImportResult,
  GooglePerson,
  GoogleTokenResponse,
  ImportSessionRow,
} from './GoogleContacts.types.js'

// -------------------------------------------------------------------------------
// -- Constants ------------------------------------------------------------------
// -------------------------------------------------------------------------------

export const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
export const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token'
export const GOOGLE_REVOKE_URL = 'https://oauth2.googleapis.com/revoke'
export const GOOGLE_PEOPLE_CONNECTIONS_URL = 'https://people.googleapis.com/v1/people/me/connections'
export const GOOGLE_PEOPLE_URL = 'https://people.googleapis.com/v1'

/** Read/write access to the user's contacts — the app pushes edits back to Google. */
export const GOOGLE_CONTACTS_SCOPE = 'https://www.googleapis.com/auth/contacts'

/**
 * Read mask for the address book. `metadata` is what makes Google return each
 * person's `etag`, which the picker needs to edit a contact safely.
 */
const PERSON_FIELDS = 'names,phoneNumbers,emailAddresses,addresses,organizations,urls,metadata'

/** Session lifetime. Google's consent screen is quick; 15 minutes is plenty. */
export const SESSION_TTL_SECONDS = 15 * 60

/** Safety cap on People API paging (500 × 20 = 10,000 contacts). */
const MAX_PAGES = 20

/**
 * How long a paged connections list stays reusable. Every `connections` page is
 * a "critical read" against Google's per-user quota (90/min), and the picker is
 * opened repeatedly from several clients — a short cache turns those repeats
 * into zero requests.
 */
const CONNECTIONS_TTL_MS = 2 * 60 * 1000

/** Rows per INSERT statement — keeps D1 statements well under the size limit. */
const INSERT_CHUNK_SIZE = 25

// -------------------------------------------------------------------------------
// -- Mapping helpers ------------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Reduce a phone number to a comparable key.
 * Handles `+971 50 628 0800`, `00971506280800`, `0506280800` and `06 8826 103`
 * by stripping punctuation and collapsing the international prefixes.
 */
export function normalizePhoneKey(raw: string | null | undefined): string {
  const digits = String(raw ?? '').replace(/\D/g, '')
  if (!digits) return ''
  let value = digits
  if (value.startsWith('00')) value = value.slice(2)
  if (value.startsWith('971')) return value
  if (value.startsWith('0')) return `971${value.slice(1)}`
  return value
}

/** Build "First Last" / "First" / fallback labels for the preview. */
function buildDisplayName(firstname: string, lastname: string | null): string {
  const joined = `${firstname}${firstname && lastname ? ' ' : ''}${lastname ?? ''}`.trim()
  return joined
}

/** Pick the primary entry of a Google list, falling back to the first one. */
function pickPrimary<T extends { metadata?: { primary?: boolean } }>(list: T[] | undefined): T | undefined {
  if (!list || list.length === 0) return undefined
  return list.find((entry) => entry.metadata?.primary) ?? list[0]
}

/** Trim to a non-empty string, or null — matches the Com_Customer nullable columns. */
function textOrNull(value: string | null | undefined): string | null {
  const trimmed = String(value ?? '').trim()
  return trimmed ? trimmed : null
}

/**
 * Like textOrNull, but also rejects values with no letter or digit.
 * Real exports contain placeholder names such as `.`, `-` or `?`, which are
 * useless as a customer name — treat those as absent so the caller falls
 * through to the organisation or the phone number.
 */
function nameOrNull(value: string | null | undefined): string | null {
  const trimmed = textOrNull(value)
  if (!trimmed) return null
  return /[\p{L}\p{N}]/u.test(trimmed) ? trimmed : null
}

/**
 * Flatten one Google person into a Com_Customer draft.
 * Returns null when there is nothing usable to create (no name and no phone).
 */
export function mapGooglePerson(
  person: GooglePerson,
): Omit<GoogleContactDraft, 'isDuplicate' | 'duplicateOfIdCustomer'> | null {
  const name = pickPrimary(person.names)
  const organization = nameOrNull(person.organizations?.[0]?.name)

  // Phone numbers — dedupe by key, keep the first two
  const phoneKeys = new Set<string>()
  const phones: string[] = []
  for (const entry of person.phoneNumbers ?? []) {
    const value = textOrNull(entry.value ?? entry.canonicalForm)
    if (!value) continue
    const key = normalizePhoneKey(value)
    if (!key || phoneKeys.has(key)) continue
    phoneKeys.add(key)
    phones.push(value)
    if (phones.length === 2) break
  }

  const phone1 = phones[0] ?? null
  const phone2 = phones[1] ?? null

  // Com_Customer.FirstName is NOT NULL — fall back to display/org/phone so the row is usable
  const firstname =
    nameOrNull(name?.givenName) ??
    nameOrNull(name?.displayName) ??
    nameOrNull(name?.unstructuredName) ??
    organization ??
    textOrNull(phone1)

  if (!firstname) return null

  // Only keep LastName when it is a real family name (not a repeat of FirstName)
  const lastname = nameOrNull(name?.familyName)

  // Structured address if present, else the formatted one
  const addressEntry = person.addresses?.[0]
  const street = [textOrNull(addressEntry?.streetAddress), textOrNull(addressEntry?.extendedAddress)]
    .filter(Boolean)
    .join(', ')

  const displayName =
    nameOrNull(name?.displayName) ??
    nameOrNull(buildDisplayName(firstname, lastname)) ??
    organization ??
    textOrNull(phone1) ??
    firstname

  return {
    resourceName: textOrNull(person.resourceName) ?? '',
    firstname,
    lastname,
    phone1,
    phone2,
    city: textOrNull(addressEntry?.city),
    country: textOrNull(addressEntry?.country),
    address: street || textOrNull(addressEntry?.formattedValue),
    email: textOrNull(person.emailAddresses?.[0]?.value),
    homePage: textOrNull(person.urls?.[0]?.value),
    displayName,
  }
}

// -------------------------------------------------------------------------------
// -- Duplicate detection --------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Build a lookup of "already known" customers keyed by normalised phone and email.
 * Keys are namespaced (`p:` / `e:`) so a phone can never collide with an email.
 */
export async function loadCustomerMatchIndex(): Promise<Map<string, number>> {
  const index = new Map<string, number>()
  let rows: any[] = []
  try {
    const result = await client.execute(
      `SELECT IDCustomer, Phone1, Phone2, Email FROM Com_Customer ORDER BY IDCustomer`,
    )
    rows = result.rows ?? []
  } catch (error) {
    // A brand-new database has no Com_Customer yet — nothing can be a duplicate
    console.warn('Customer match index unavailable:', error)
    return index
  }

  for (const row of rows) {
    const idCustomer = Number(row.IDCustomer)
    const phoneKeys = [normalizePhoneKey(row.Phone1), normalizePhoneKey(row.Phone2)]
    for (const key of phoneKeys) {
      if (key && !index.has(`p:${key}`)) index.set(`p:${key}`, idCustomer)
    }
    const email = textOrNull(row.Email)
    if (email) {
      const emailKey = `e:${email.toLowerCase()}`
      if (!index.has(emailKey)) index.set(emailKey, idCustomer)
    }
  }
  return index
}

/**
 * Flag drafts that already exist as a customer (phone first, then email).
 * Duplicates are still returned to the client so the user can re-enable them.
 */
export function annotateDuplicates(
  drafts: Array<Omit<GoogleContactDraft, 'isDuplicate' | 'duplicateOfIdCustomer'>>,
  index: Map<string, number>,
): GoogleContactDraft[] {
  return drafts.map((draft) => {
    let matchId: number | undefined

    for (const phone of [draft.phone1, draft.phone2]) {
      const key = normalizePhoneKey(phone)
      if (!key) continue
      const hit = index.get(`p:${key}`)
      if (hit !== undefined) {
        matchId = hit
        break
      }
    }

    if (matchId === undefined && draft.email) {
      matchId = index.get(`e:${draft.email.toLowerCase()}`)
    }

    return {
      ...draft,
      isDuplicate: matchId !== undefined,
      duplicateOfIdCustomer: matchId ?? null,
    }
  })
}

// -------------------------------------------------------------------------------
// -- OAuth session storage ------------------------------------------------------
// -------------------------------------------------------------------------------

function mapSessionRow(row: any): ImportSessionRow {
  return {
    state: String(row.State),
    idLogin: Number(row.IDLogin ?? 0),
    status: (row.Status ?? 'pending') as ImportSessionRow['status'],
    accessToken: row.AccessToken ?? null,
    errorMessage: row.ErrorMessage ?? null,
    expiresAt: Number(row.ExpiresAt ?? 0),
  }
}

/** Delete every session whose expiry has passed (called before creating a new one). */
export async function purgeExpiredImportSessions(): Promise<void> {
  try {
    await client.execute(
      `DELETE FROM Com_CustomerImportSession WHERE ExpiresAt < ?`,
      [Math.floor(Date.now() / 1000)],
    )
  } catch (error) {
    console.warn('Could not purge expired import sessions:', error)
  }
}

/** Insert a fresh pending session row. */
export async function createImportSession(state: string, idLogin: number): Promise<number> {
  const now = Math.floor(Date.now() / 1000)
  const expiresAt = now + SESSION_TTL_SECONDS
  await client.execute(
    `INSERT INTO Com_CustomerImportSession (State, IDLogin, Status, ExpiresAt, CreatedAt)
     VALUES (?, ?, 'pending', ?, ?)`,
    [state, idLogin, expiresAt, now],
  )
  return expiresAt
}

/** Read a session row, or null when unknown/expired. */
export async function getImportSession(state: string): Promise<ImportSessionRow | null> {
  const result = await client.execute(
    `SELECT State, IDLogin, Status, AccessToken, ErrorMessage, ExpiresAt
       FROM Com_CustomerImportSession WHERE State = ?`,
    [state],
  )
  const row = result.rows?.[0]
  if (!row) return null
  const session = mapSessionRow(row)
  if (session.expiresAt < Math.floor(Date.now() / 1000)) return null
  return session
}

/** Store the access token and flip the session to ready. */
export async function markImportSessionReady(state: string, accessToken: string): Promise<void> {
  await client.execute(
    `UPDATE Com_CustomerImportSession SET Status = 'ready', AccessToken = ?, ErrorMessage = NULL WHERE State = ?`,
    [accessToken, state],
  )
}

/** Record a failure so the polling app can show the reason instead of timing out. */
export async function markImportSessionError(state: string, message: string): Promise<void> {
  await client.execute(
    `UPDATE Com_CustomerImportSession SET Status = 'error', ErrorMessage = ? WHERE State = ?`,
    [message.slice(0, 500), state],
  )
}

/** Remove the session (always called once the token has been used). */
export async function deleteImportSession(state: string): Promise<void> {
  await client.execute(`DELETE FROM Com_CustomerImportSession WHERE State = ?`, [state])
}

// -------------------------------------------------------------------------------
// -- Google OAuth + People API --------------------------------------------------
// -------------------------------------------------------------------------------

/** Build the consent-screen URL the app opens in a Custom Tab. */
export function buildGoogleAuthUrl(options: {
  clientId: string
  redirectUri: string
  state: string
  loginHint?: string
}): string {
  const params = new URLSearchParams({
    client_id: options.clientId,
    redirect_uri: options.redirectUri,
    response_type: 'code',
    scope: GOOGLE_CONTACTS_SCOPE,
    access_type: 'online',
    include_granted_scopes: 'true',
    prompt: 'consent',
    state: options.state,
  })
  if (options.loginHint) params.set('login_hint', options.loginHint)
  return `${GOOGLE_AUTH_URL}?${params.toString()}`
}

/** Swap the authorization code for an access token. */
export async function exchangeGoogleCode(options: {
  code: string
  clientId: string
  clientSecret: string
  redirectUri: string
}): Promise<string> {
  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code: options.code,
      client_id: options.clientId,
      client_secret: options.clientSecret,
      redirect_uri: options.redirectUri,
      grant_type: 'authorization_code',
    }).toString(),
  })

  const body = (await response.json().catch(() => ({}))) as GoogleTokenResponse
  if (!response.ok || !body.access_token) {
    const reason = body.error_description || body.error || `HTTP ${response.status}`
    throw new Error(`Google token exchange failed: ${reason}`)
  }
  return body.access_token
}

/** Cached page of the user's connections, keyed by access token. */
interface ConnectionsCacheEntry {
  at: number
  people: GooglePerson[]
  /** Continuation token — present while Google still has more pages. */
  nextPageToken?: string
}

const connectionsCache = new Map<string, ConnectionsCacheEntry>()

export interface ListConnectionsOptions {
  /** Google pages to request in this call (each holds up to 500 contacts). */
  maxPages?: number
  /** Stop as soon as this many contacts are buffered — avoids paging the whole book for a preview. */
  stopAfter?: number
  /** Ignore the cache and ask Google again (a 401/429 retry does not want stale data). */
  refresh?: boolean
}

/** Drop the cached connections (tests, or after a token is revoked). */
export function clearGoogleConnectionsCache(accessToken?: string): void {
  if (accessToken) connectionsCache.delete(accessToken)
  else connectionsCache.clear()
}

/** Still-fresh cached connections, or `[]` when nothing usable is cached. */
export function getCachedGoogleConnections(accessToken: string): GooglePerson[] {
  const entry = connectionsCache.get(accessToken)
  if (!entry || Date.now() - entry.at >= CONNECTIONS_TTL_MS) return []
  return entry.people
}

/**
 * Page through the user's Google connections.
 *
 * Each page costs one "critical read" against Google's per-user quota, so the
 * list is fetched lazily: `stopAfter` ends the loop as soon as enough contacts
 * are buffered (the 200-contact preview needs exactly one page), and the pages
 * are cached for `CONNECTIONS_TTL_MS` so a second Load tap or a second device
 * costs nothing. `nextPageToken` is cached too, so "Load all" continues where
 * the preview stopped instead of re-reading page 1.
 */
export async function listGoogleConnections(
  accessToken: string,
  options: ListConnectionsOptions = {},
): Promise<GooglePerson[]> {
  const { maxPages = MAX_PAGES, stopAfter, refresh = false } = options

  const cached = connectionsCache.get(accessToken)
  const fresh = !refresh && cached && Date.now() - cached.at < CONNECTIONS_TTL_MS ? cached : undefined

  const people: GooglePerson[] = fresh ? [...fresh.people] : []
  let pageToken = fresh?.nextPageToken

  if (fresh && !pageToken) return people // already complete
  if (stopAfter != null && people.length >= stopAfter) return people

  for (let page = 0; page < maxPages; page += 1) {
    if (stopAfter != null && people.length >= stopAfter) break

    const url = new URL(GOOGLE_PEOPLE_CONNECTIONS_URL)
    url.searchParams.set('personFields', PERSON_FIELDS)
    url.searchParams.set('pageSize', '500')
    if (pageToken) url.searchParams.set('pageToken', pageToken)

    const response = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${accessToken}` },
    })

    if (!response.ok) {
      const text = await response.text().catch(() => '')
      // Keep whatever was already fetched usable for the next attempt
      if (people.length > 0) {
        connectionsCache.set(accessToken, { at: Date.now(), people, nextPageToken: pageToken })
      }
      throw new Error(describeGoogleError(response.status, text))
    }

    const body = (await response.json()) as {
      connections?: GooglePerson[]
      nextPageToken?: string
    }

    people.push(...(body.connections ?? []))
    pageToken = body.nextPageToken
    if (!pageToken) break
  }

  connectionsCache.set(accessToken, { at: Date.now(), people, nextPageToken: pageToken })
  return people
}

/** Best-effort token revocation — never blocks deleting the session. */
export async function revokeGoogleToken(accessToken: string): Promise<void> {
  try {
    await fetch(`${GOOGLE_REVOKE_URL}?token=${encodeURIComponent(accessToken)}`, { method: 'POST' })
  } catch (error) {
    console.warn('Google token revocation failed (ignored):', error)
  }
}

// -------------------------------------------------------------------------------
// -- Import ---------------------------------------------------------------------
// -------------------------------------------------------------------------------

/**
 * Insert the selected contacts, re-checking duplicates server-side.
 * Rows without `allowDuplicate` are skipped when a customer already matches.
 */
export async function importSelectedContacts(items: GoogleImportItem[]): Promise<GoogleImportResult> {
  const index = await loadCustomerMatchIndex()

  const rows: Array<typeof comCustomer.$inferInsert> = []
  let skipped = 0

  for (const item of items) {
    const firstname = textOrNull(item.firstname)
    if (!firstname) {
      skipped += 1
      continue
    }

    const phone1 = textOrNull(item.phone1)
    const phone2 = textOrNull(item.phone2)
    const email = textOrNull(item.email)

    if (!item.allowDuplicate) {
      const phoneHit = [phone1, phone2]
        .map((phone) => normalizePhoneKey(phone))
        .filter(Boolean)
        .some((key) => index.has(`p:${key}`))
      const emailHit = email ? index.has(`e:${email.toLowerCase()}`) : false
      if (phoneHit || emailHit) {
        skipped += 1
        continue
      }
    }

    rows.push({
      firstname,
      lastname: textOrNull(item.lastname),
      phone1,
      phone2,
      city: textOrNull(item.city),
      country: textOrNull(item.country),
      address: textOrNull(item.address),
      email,
      homePage: textOrNull(item.homePage),
    })

    // Guard against two identical rows inside the same payload
    for (const phone of [phone1, phone2]) {
      const key = normalizePhoneKey(phone)
      if (key) index.set(`p:${key}`, -1)
    }
    if (email) index.set(`e:${email.toLowerCase()}`, -1)
  }

  const customers: GoogleImportResult['customers'] = []

  for (let offset = 0; offset < rows.length; offset += INSERT_CHUNK_SIZE) {
    const chunk = rows.slice(offset, offset + INSERT_CHUNK_SIZE)
    const inserted = await db
      .insert(comCustomer)
      .values(chunk)
      .returning({
        idCustomer: comCustomer.idCustomer,
        firstname: comCustomer.firstname,
        lastname: comCustomer.lastname,
        phone1: comCustomer.phone1,
      })

    for (const row of inserted as any[]) {
      const name = buildDisplayName(String(row.firstname ?? ''), row.lastname ?? null)
      customers.push({
        idCustomer: Number(row.idCustomer),
        customerName: name || `Customer #${row.idCustomer}`,
        phone1: row.phone1 ?? null,
      })
    }
  }

  return { created: customers.length, skipped, customers }
}

// -------------------------------------------------------------------------------
// -- Two-way sync: Com_Customer ⇄ Google Contact --------------------------------
// -------------------------------------------------------------------------------

/**
 * The customer IS the Google contact (contact persons are app-only).
 * Mapping, fixed by business rule:
 *   Google GivenName  = FirstName + LastName
 *   Google FamilyName = '#' + IDCustomer   ← the tag identifies rows we own
 *   Google phones     = Phone1 + Phone2
 */

/** Prefix of the FamilyName tag this app writes: `#123`. */
export const GOOGLE_CUSTOMER_TAG = '#'

/** Person fields read back for a single contact. */
const CUSTOMER_PERSON_FIELDS = 'names,phoneNumbers,metadata'

/** Fields written on update — must mirror the keys the payload always carries. */
const CUSTOMER_UPDATE_FIELDS = 'names,phoneNumbers'

/** Columns the sync needs from Com_Customer. */
const CUSTOMER_SYNC_COLUMNS = `IDCustomer, FirstName, LastName, Phone1, Phone2,
  GoogleResourceName, GoogleETag, GoogleSyncedAt, GoogleDirty`

/** Map one Com_Customer row from SQLite. */
function mapCustomerSyncRow(row: any): CustomerSyncRow {
  return {
    idCustomer: Number(row.IDCustomer),
    firstname: String(row.FirstName ?? ''),
    lastname: row.LastName ?? null,
    phone1: row.Phone1 ?? null,
    phone2: row.Phone2 ?? null,
    googleResourceName: row.GoogleResourceName ?? null,
    googleETag: row.GoogleETag ?? null,
    googleSyncedAt: Number(row.GoogleSyncedAt ?? 0),
    googleDirty: Number(row.GoogleDirty ?? 0),
  }
}

/** Drop blanks and duplicate numbers, keeping the original order. */
export function uniquePhones(...values: Array<string | null | undefined>): string[] {
  const seen = new Set<string>()
  const phones: string[] = []
  for (const value of values) {
    const phone = textOrNull(value)
    if (!phone) continue
    const key = normalizePhoneKey(phone)
    if (!key || seen.has(key)) continue
    seen.add(key)
    phones.push(phone)
  }
  return phones
}

/** True when a Google family name is this app's `#IDCustomer` tag. */
export function isCustomerTag(familyName: string | null | undefined): boolean {
  return /^#\d+$/.test(String(familyName ?? '').trim())
}

/** The IDCustomer behind a `#IDCustomer` tag, or null when it is a real last name. */
export function parseCustomerTagId(familyName: string | null | undefined): number | null {
  const value = String(familyName ?? '').trim()
  if (!isCustomerTag(value)) return null
  const id = Number(value.slice(1))
  return Number.isFinite(id) && id > 0 ? id : null
}

/** Google name parts for a customer: given = First+Last, family = `#IDCustomer`. */
export function customerGoogleName(customer: CustomerSyncRow): {
  givenName: string
  familyName: string
} {
  const joined = `${customer.firstname} ${customer.lastname ?? ''}`.trim()
  return {
    givenName: joined || `Customer ${customer.idCustomer}`,
    familyName: `${GOOGLE_CUSTOMER_TAG}${customer.idCustomer}`,
  }
}

/**
 * Build the People API write body for one customer.
 * Both phone numbers are sent so Phone1/Phone2 stay mirrored in Google; phones
 * already present on the Google contact that the app does not know about are
 * preserved rather than wiped.
 */
export function toGoogleCustomerPayload(
  customer: CustomerSyncRow,
  existing?: GooglePerson | null,
): Record<string, unknown> {
  const { givenName, familyName } = customerGoogleName(customer)
  const ownPhones = uniquePhones(customer.phone1, customer.phone2)
  const knownKeys = new Set(ownPhones.map((phone) => normalizePhoneKey(phone)))

  const extraPhones = (existing?.phoneNumbers ?? [])
    .map((entry) => textOrNull(entry.value ?? entry.canonicalForm))
    .filter((phone): phone is string => Boolean(phone))
    .filter((phone) => {
      const key = normalizePhoneKey(phone)
      return Boolean(key) && !knownKeys.has(key)
    })

  const payload: Record<string, unknown> = {
    names: [{ givenName, familyName }],
    phoneNumbers: [...ownPhones, ...extraPhones].map((value) => ({ value })),
  }

  if (existing?.etag) payload.etag = existing.etag
  return payload
}

/**
 * Map a Google person onto the customer columns.
 * Google GivenName → FirstName, Google FamilyName → LastName — except our own
 * `#IDCustomer` tag, which is stripped instead of becoming a last name.
 */
export function customerFromGooglePerson(person: GooglePerson): {
  firstname: string
  lastname: string | null
  phone1: string | null
  phone2: string | null
  etag: string | null
} {
  const name = pickPrimary(person.names)
  const givenName = textOrNull(name?.givenName)
  const familyName = textOrNull(name?.familyName)
  const middleName = textOrNull(name?.middleName)

  // Google stores multi-part given names as givenName + middleName, so keeping only
  // givenName silently drops a name part ("Kadrah Cold Room Bangali" -> "Kadrah Cold Bangali").
  const givenAndMiddle = givenName
    ? [givenName, middleName].filter(Boolean).join(' ')
    : null

  const firstname =
    givenAndMiddle ??
    textOrNull(name?.displayName) ??
    textOrNull(name?.unstructuredName) ??
    textOrNull(person.organizations?.[0]?.name) ??
    textOrNull(person.phoneNumbers?.[0]?.value) ??
    ''

  const phones = uniquePhones(
    ...(person.phoneNumbers ?? []).map((entry) => entry.value ?? entry.canonicalForm ?? null),
  )

  return {
    firstname,
    lastname: isCustomerTag(familyName) ? null : familyName,
    phone1: phones[0] ?? null,
    phone2: phones[1] ?? null,
    etag: textOrNull(person.etag),
  }
}

/** Turn a People API failure into a message the sheet can show verbatim. */
export function describeGoogleError(status: number, body: string): string {
  if (status === 401) {
    return 'Google authorization expired. Tap the Google button again to reconnect.'
  }
  if (status === 403) {
    return 'Google refused the request. Reconnect Google Contacts and allow contact editing.'
  }
  if (status === 429) {
    return 'Google quota reached for contact reads. Wait about a minute, then tap Load again.'
  }
  const detail = body.slice(0, 200)
  return `Google People API error (HTTP ${status})${detail ? `: ${detail}` : ''}`
}

/** Shared People API fetch: bearer token, JSON body, readable errors. */
async function googleFetch<T>(accessToken: string, url: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...((init.headers as Record<string, string> | undefined) ?? {}),
    },
  })

  const text = await response.text().catch(() => '')
  if (!response.ok) throw new Error(describeGoogleError(response.status, text))
  return (text ? JSON.parse(text) : {}) as T
}

/** One Google contact, by resource name (`people/c123…`). */
export async function getGooglePerson(accessToken: string, resourceName: string): Promise<GooglePerson> {
  const url = `${GOOGLE_PEOPLE_URL}/${resourceName}?personFields=${CUSTOMER_PERSON_FIELDS}`
  return googleFetch<GooglePerson>(accessToken, url)
}

/** Map a People API person onto the picker's contact shape. */
export function toGoogleContactCandidate(person: GooglePerson): GoogleContactCandidate {
  const name = pickPrimary(person.names)
  const phones = uniquePhones(
    ...(person.phoneNumbers ?? []).map((entry) => entry.value ?? entry.canonicalForm ?? null),
  )
  return {
    resourceName: String(person.resourceName),
    displayName:
      textOrNull(name?.displayName) ??
      textOrNull(buildDisplayName(name?.givenName ?? '', name?.familyName ?? null)) ??
      String(person.resourceName),
    phone: phones[0] ?? null,
    phone2: phones[1] ?? null,
    email: textOrNull(person.emailAddresses?.[0]?.value),
    etag: textOrNull(person.etag),
    customerTagId: parseCustomerTagId(name?.familyName),
  }
}

/** Search the user's Google contacts (name, phone, email — Google decides). */
export async function searchGoogleContacts(
  accessToken: string,
  query: string,
): Promise<GoogleContactCandidate[]> {
  const url = new URL(`${GOOGLE_PEOPLE_URL}/people:searchContacts`)
  url.searchParams.set('query', query)
  url.searchParams.set('readMask', 'names,phoneNumbers,emailAddresses,metadata')
  url.searchParams.set('pageSize', '30')

  const body = await googleFetch<{ results?: Array<{ person?: GooglePerson }> }>(
    accessToken,
    url.toString(),
  )

  return (body.results ?? [])
    .map((result) => result.person)
    .filter((person): person is GooglePerson => Boolean(person?.resourceName))
    .map(toGoogleContactCandidate)
}

/**
 * List the user's Google contacts for the picker.
 * Every connection is returned (`limit` defaults to `null`), continuing from the
 * cached page when an earlier call already loaded part of the address book.
 */
export async function listGoogleContacts(
  accessToken: string,
  /** Max contacts to return — `null` returns every connection. */
  limit: number | null = null,
): Promise<GoogleContactCandidate[]> {
  const people =
    limit == null
      ? await listGoogleConnections(accessToken)
      : await listGoogleConnections(accessToken, { maxPages: 1, stopAfter: limit })
  const contacts = people
    .filter((person) => Boolean(person.resourceName))
    .map(toGoogleContactCandidate)
  return limit == null ? contacts : contacts.slice(0, limit)
}

/** Create a new Google contact. */
export async function createGoogleContact(
  accessToken: string,
  payload: Record<string, unknown>,
): Promise<GooglePerson> {
  const url = `${GOOGLE_PEOPLE_URL}/people:createContact?personFields=${CUSTOMER_PERSON_FIELDS}`
  return googleFetch<GooglePerson>(accessToken, url, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

/** Update an existing Google contact (names / phones). */
export async function updateGoogleContact(
  accessToken: string,
  resourceName: string,
  payload: Record<string, unknown>,
): Promise<GooglePerson> {
  const url = `${GOOGLE_PEOPLE_URL}/${resourceName}:updateContact` +
    `?updatePersonFields=${CUSTOMER_UPDATE_FIELDS}&personFields=${CUSTOMER_PERSON_FIELDS}`
  return googleFetch<GooglePerson>(accessToken, url, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

/**
 * Edit a Google contact straight from the picker (no customer involved).
 *
 * Rewrites the display name and the phone numbers in one call. The etag read
 * with the list is sent back so Google refuses the write instead of silently
 * overwriting a contact that was edited on another device.
 */
export async function updateGoogleContactDetails(
  accessToken: string,
  input: {
    resourceName: string
    displayName: string
    phones: string[]
    etag?: string | null
  },
): Promise<GoogleContactCandidate> {
  const person: Record<string, unknown> = {
    names: [{ givenName: input.displayName }],
    phoneNumbers: input.phones.filter(Boolean).map((value) => ({ value })),
  }
  if (input.etag) person.etag = input.etag

  const updated = await updateGoogleContact(accessToken, input.resourceName, person)
  return toGoogleContactCandidate(updated)
}

/** Delete a Google contact (the contact itself, not a customer link). */
export async function deleteGoogleContact(
  accessToken: string,
  resourceName: string,
): Promise<void> {
  const url = `${GOOGLE_PEOPLE_URL}/${resourceName}:deleteContact`
  await googleFetch<Record<string, never>>(accessToken, url, { method: 'DELETE' })
}

/** Read one customer with its Google link columns. */
export async function getCustomerSyncRow(idCustomer: number): Promise<CustomerSyncRow | null> {
  const result = await client.execute(
    `SELECT ${CUSTOMER_SYNC_COLUMNS} FROM Com_Customer WHERE IDCustomer = ?`,
    [idCustomer],
  )
  const row = result.rows?.[0]
  return row ? mapCustomerSyncRow(row) : null
}

/**
 * Every customer, optionally limited to the ones with a Google link.
 * Used by the customer-wide sync.
 */
export async function listCustomerSyncRows(onlyLinked = false): Promise<CustomerSyncRow[]> {
  const result = await client.execute(
    onlyLinked
      ? `SELECT ${CUSTOMER_SYNC_COLUMNS} FROM Com_Customer
          WHERE GoogleResourceName IS NOT NULL ORDER BY IDCustomer`
      : `SELECT ${CUSTOMER_SYNC_COLUMNS} FROM Com_Customer ORDER BY IDCustomer`,
  )
  return ((result.rows ?? []) as any[]).map(mapCustomerSyncRow)
}

/** Index of local customers keyed by `p:<phone>` / `n:<name>` for duplicate checks. */
async function loadCustomerKeyIndex(): Promise<Map<string, number>> {
  const index = new Map<string, number>()
  const known = await loadCustomerMatchIndex()
  for (const [key, idCustomer] of known) index.set(key, idCustomer)

  try {
    const result = await client.execute(`SELECT IDCustomer, FirstName, LastName FROM Com_Customer`)
    for (const row of (result.rows ?? []) as any[]) {
      const name = buildDisplayName(String(row.FirstName ?? ''), row.LastName ?? null)
        .trim()
        .toLowerCase()
      // `n:` names come last so a phone match still wins on lookup
      if (name && !index.has(`n:${name}`)) index.set(`n:${name}`, Number(row.IDCustomer))
    }
  } catch (error) {
    console.warn('Customer name index unavailable:', error)
  }
  return index
}

/** Every IDCustomer — lets the picker trust a `#IDCustomer` Google name tag. */
async function loadCustomerIdSet(): Promise<Set<number>> {
  try {
    const result = await client.execute(`SELECT IDCustomer FROM Com_Customer`)
    return new Set(((result.rows ?? []) as any[]).map((row) => Number(row.IDCustomer)))
  } catch (error) {
    console.warn('Customer id index unavailable:', error)
    return new Set()
  }
}

/** Remember which Google contact this customer maps to and whether it is in sync. */
async function saveCustomerGoogleLink(
  idCustomer: number,
  resourceName: string,
  etag: string | null,
  dirty: boolean,
  syncedAt: number,
): Promise<void> {
  await client.execute(
    `UPDATE Com_Customer
        SET GoogleResourceName = ?, GoogleETag = ?, GoogleSyncedAt = ?, GoogleDirty = ?
      WHERE IDCustomer = ?`,
    [resourceName, etag, syncedAt, dirty ? 1 : 0, idCustomer],
  )
}

/**
 * Google contacts that plausibly are the same customer.
 * A match needs the same phone (digits-compared) or exactly the same name —
 * our own `#IDCustomer` tag is ignored when comparing names.
 */
export async function findCustomerCandidates(
  accessToken: string,
  customer: CustomerSyncRow,
): Promise<GoogleContactCandidate[]> {
  const targetPhones = new Set(uniquePhones(customer.phone1, customer.phone2).map(normalizePhoneKey))
  const targetName = buildDisplayName(customer.firstname, customer.lastname).trim().toLowerCase()

  const queries = new Set<string>()
  for (const phone of targetPhones) if (phone) queries.add(phone)
  if (targetName) queries.add(targetName)

  const found = new Map<string, GoogleContactCandidate>()
  for (const query of queries) {
    for (const candidate of await searchGoogleContacts(accessToken, query)) {
      if (!found.has(candidate.resourceName)) found.set(candidate.resourceName, candidate)
    }
  }

  return [...found.values()].filter((candidate) => {
    const phoneHit =
      Boolean(candidate.phone) && targetPhones.has(normalizePhoneKey(candidate.phone))
    const nameHit = Boolean(targetName) && candidate.displayName.trim().toLowerCase() === targetName
    return phoneHit || nameHit
  })
}

/**
 * Push one customer to Google.
 * Linked customers are updated in place; unlinked ones are matched by phone/name
 * first so repeated saves never create duplicates. Several matches come back as
 * `candidates` and nothing is written — the sheet asks the user to choose.
 */
export async function pushCustomerToGoogle(
  accessToken: string,
  idCustomer: number,
  options: { resourceName?: string; forceCreate?: boolean } = {},
): Promise<GoogleCustomerPushResult> {
  const customer = await getCustomerSyncRow(idCustomer)
  if (!customer) throw new Error('Customer not found')

  const syncedAt = Math.floor(Date.now() / 1000)
  const target = options.resourceName ?? customer.googleResourceName

  if (target) {
    const existing = await getGooglePerson(accessToken, target)
    const updated = await updateGoogleContact(
      accessToken,
      target,
      toGoogleCustomerPayload(customer, existing),
    )
    await saveCustomerGoogleLink(idCustomer, target, updated.etag ?? null, false, syncedAt)
    return { idCustomer, resourceName: target, etag: updated.etag ?? null, created: false, syncedAt }
  }

  if (!options.forceCreate) {
    const candidates = await findCustomerCandidates(accessToken, customer)
    if (candidates.length > 1) {
      return { idCustomer, resourceName: null, etag: null, created: false, candidates, syncedAt }
    }
    if (candidates.length === 1) {
      const match = candidates[0]
      const existing = await getGooglePerson(accessToken, match.resourceName)
      const updated = await updateGoogleContact(
        accessToken,
        match.resourceName,
        toGoogleCustomerPayload(customer, existing),
      )
      await saveCustomerGoogleLink(idCustomer, match.resourceName, updated.etag ?? null, false, syncedAt)
      return {
        idCustomer,
        resourceName: match.resourceName,
        etag: updated.etag ?? null,
        created: false,
        syncedAt,
      }
    }
  }

  const created = await createGoogleContact(accessToken, toGoogleCustomerPayload(customer, null))
  const resourceName = String(created.resourceName ?? '')
  await saveCustomerGoogleLink(idCustomer, resourceName, created.etag ?? null, false, syncedAt)
  return { idCustomer, resourceName, etag: created.etag ?? null, created: true, syncedAt }
}

/**
 * Pull one linked customer back from Google.
 * Google wins only when its etag differs from the one stored at the last sync,
 * so an unchanged remote never overwrites local edits.
 */
export async function pullCustomerFromGoogle(
  accessToken: string,
  idCustomer: number,
): Promise<GoogleCustomerPullResult> {
  const customer = await getCustomerSyncRow(idCustomer)
  if (!customer) throw new Error('Customer not found')
  if (!customer.googleResourceName) throw new Error('This customer is not linked to Google yet')

  const resourceName = customer.googleResourceName
  const person = await getGooglePerson(accessToken, resourceName)
  const remote = customerFromGooglePerson(person)
  const syncedAt = Math.floor(Date.now() / 1000)

  if (remote.etag && customer.googleETag && remote.etag === customer.googleETag) {
    return {
      idCustomer,
      updated: false,
      firstname: customer.firstname,
      lastname: customer.lastname,
      phone1: customer.phone1,
      phone2: customer.phone2,
      resourceName,
      etag: remote.etag,
      syncedAt: customer.googleSyncedAt,
    }
  }

  const firstname = remote.firstname || customer.firstname
  await client.execute(
    `UPDATE Com_Customer
        SET FirstName = ?, LastName = ?, Phone1 = ?, Phone2 = ?,
            GoogleETag = ?, GoogleSyncedAt = ?, GoogleDirty = 0
      WHERE IDCustomer = ?`,
    [firstname, remote.lastname, remote.phone1, remote.phone2, remote.etag, syncedAt, idCustomer],
  )

  return {
    idCustomer,
    updated: true,
    firstname,
    lastname: remote.lastname,
    phone1: remote.phone1,
    phone2: remote.phone2,
    resourceName,
    etag: remote.etag,
    syncedAt,
  }
}

/**
 * Link an existing Google contact to a customer.
 * Google's values win immediately, matching the pull policy.
 */
export async function linkCustomerToGoogle(
  accessToken: string,
  idCustomer: number,
  resourceName: string,
): Promise<GoogleCustomerPullResult> {
  const customer = await getCustomerSyncRow(idCustomer)
  if (!customer) throw new Error('Customer not found')

  const person = await getGooglePerson(accessToken, resourceName)
  const remote = customerFromGooglePerson(person)
  const syncedAt = Math.floor(Date.now() / 1000)
  const firstname = remote.firstname || customer.firstname

  await client.execute(
    `UPDATE Com_Customer
        SET FirstName = ?, LastName = ?, Phone1 = ?, Phone2 = ?,
            GoogleResourceName = ?, GoogleETag = ?, GoogleSyncedAt = ?, GoogleDirty = 0
      WHERE IDCustomer = ?`,
    [
      firstname,
      remote.lastname,
      remote.phone1,
      remote.phone2,
      resourceName,
      remote.etag,
      syncedAt,
      idCustomer,
    ],
  )

  return {
    idCustomer,
    updated: true,
    firstname,
    lastname: remote.lastname,
    phone1: remote.phone1,
    phone2: remote.phone2,
    resourceName,
    etag: remote.etag,
    syncedAt,
  }
}

/** Drop the Google link — the next push creates a fresh Google contact. */
export async function unlinkCustomerFromGoogle(idCustomer: number): Promise<void> {
  await client.execute(
    `UPDATE Com_Customer
        SET GoogleResourceName = NULL, GoogleETag = NULL, GoogleSyncedAt = 0, GoogleDirty = 1
      WHERE IDCustomer = ?`,
    [idCustomer],
  )
}

/** Every customer's Google link state, for the picker/status lists. */
export async function listCustomerGoogleLinks(): Promise<
  Array<{ idCustomer: number; resourceName: string; firstname: string; lastname: string | null }>
> {
  const result = await client.execute(
    `SELECT IDCustomer, FirstName, LastName, GoogleResourceName FROM Com_Customer
      WHERE GoogleResourceName IS NOT NULL`,
  )
  return ((result.rows ?? []) as any[]).map((row) => ({
    idCustomer: Number(row.IDCustomer),
    resourceName: String(row.GoogleResourceName),
    firstname: String(row.FirstName ?? ''),
    lastname: row.LastName ?? null,
  }))
}

/**
 * A staff-edited draft value: `undefined` keeps the Google value, an empty string
 * clears the column (the staff member deleted it on purpose).
 */
function pickOverride(
  value: string | null | undefined,
  fallback: string | null,
): string | null {
  if (value === undefined) return fallback
  const text = String(value).trim()
  return text ? text : null
}

/**
 * Give the Google contact its customer number: push the customer back to Google so its
 * family name becomes `#<IDCustomer>` (the pattern every other sync uses). A quota or
 * network failure must never undo the create, so it is reported, not thrown.
 */
async function tagGoogleContactWithCustomerId(
  accessToken: string,
  idCustomer: number,
): Promise<boolean> {
  try {
    await pushCustomerToGoogle(accessToken, idCustomer)
    return true
  } catch (error) {
    console.error('Could not tag the Google contact with the customer ID:', error)
    return false
  }
}

/**
 * Create a customer from a Google contact.
 * FirstName ← Google GivenName (+ middle name), Phone1/Phone2 ← Google phones, and
 * the link is stored so the new customer and the Google contact stay tied together.
 * `overrides` carries the staff member's corrections from the assistant's draft and
 * wins over Google's values (city/address/email only arrive that way).
 * A customer that already exists for the same contact/phone is returned instead
 * of inserting a duplicate (`created: false`).
 */
export async function createCustomerFromGoogleContact(
  accessToken: string,
  resourceName: string,
  overrides: GoogleCustomerCreateOverrides = {},
): Promise<GoogleCustomerCreateResult> {
  const existingLink = await client.execute(
    `SELECT IDCustomer, FirstName, LastName, Phone1 FROM Com_Customer
      WHERE GoogleResourceName = ?`,
    [resourceName],
  )
  const linked = existingLink.rows?.[0]
  if (linked) {
    return {
      idCustomer: Number(linked.IDCustomer),
      customerName: buildDisplayName(String(linked.FirstName ?? ''), linked.LastName ?? null),
      phone1: linked.Phone1 ?? null,
      created: false,
    }
  }

  const person = await getGooglePerson(accessToken, resourceName)
  const mapped = customerFromGooglePerson(person)

  // Corrections made in the assistant's draft win over Google's own values.
  const firstname = pickOverride(overrides.firstname, mapped.firstname) ?? ''
  const lastname = pickOverride(overrides.lastname, mapped.lastname)
  const phone1 = pickOverride(overrides.phone1, mapped.phone1)
  const phone2 = pickOverride(overrides.phone2, mapped.phone2)
  const city = pickOverride(overrides.city, null)
  const address = pickOverride(overrides.address, null)
  const email = pickOverride(overrides.email, null)

  if (!firstname) {
    throw new Error('This Google contact has no name to create a customer from')
  }

  // Same phone already belongs to a customer — attach the link instead
  const phones = uniquePhones(phone1, phone2)
  if (phones.length > 0) {
    const phoneMatch = await client.execute(
      `SELECT IDCustomer, FirstName, LastName, Phone1 FROM Com_Customer
        WHERE Phone1 IN (${phones.map(() => '?').join(',')})
           OR Phone2 IN (${phones.map(() => '?').join(',')})
        LIMIT 1`,
      [...phones, ...phones],
    )
    const row = phoneMatch.rows?.[0]
    if (row) {
      const idCustomer = Number(row.IDCustomer)
      await client.execute(
        `UPDATE Com_Customer
            SET GoogleResourceName = ?, GoogleETag = ?, GoogleSyncedAt = ?, GoogleDirty = 0
          WHERE IDCustomer = ?`,
        [resourceName, mapped.etag, Math.floor(Date.now() / 1000), idCustomer],
      )
      return {
        idCustomer,
        customerName: buildDisplayName(String(row.FirstName ?? ''), row.LastName ?? null),
        phone1: row.Phone1 ?? null,
        created: false,
        googleTagged: await tagGoogleContactWithCustomerId(accessToken, idCustomer),
      }
    }
  }

  const syncedAt = Math.floor(Date.now() / 1000)
  const inserted = await client.execute(
    `INSERT INTO Com_Customer
       (IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Phone1, Phone2,
        City, Address, Email, GoogleResourceName, GoogleETag, GoogleSyncedAt, GoogleDirty)
     VALUES (10, 1, 1, 1, 1, '2', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    [
      firstname,
      lastname,
      phone1,
      phone2,
      city,
      address,
      email,
      resourceName,
      mapped.etag,
      syncedAt,
    ],
  )

  const idCustomer = Number(inserted.lastInsertRowid ?? 0)
  return {
    idCustomer,
    customerName: buildDisplayName(firstname, lastname),
    phone1,
    created: true,
    // The contact only shows its customer number once Google accepted the tag.
    googleTagged: await tagGoogleContactWithCustomerId(accessToken, idCustomer),
  }
}

/**
 * Contacts the picker shows: a search, or the whole address book.
 * Searching filters the already-cached connections instead of calling
 * `people:searchContacts`, so typing a filter never costs another critical
 * read; Google's own search is only used when nothing is cached yet.
 */
async function loadContactsForPicker(
  accessToken: string,
  query: string | undefined,
): Promise<GoogleContactCandidate[]> {
  if (!query) return listGoogleContacts(accessToken)

  const cached = getCachedGoogleConnections(accessToken)
    .filter((person) => Boolean(person.resourceName))
    .map(toGoogleContactCandidate)

  if (cached.length === 0) return searchGoogleContacts(accessToken, query)

  const needle = query.toLowerCase()
  const digits = normalizePhoneKey(query)
  return cached
    .filter((contact) => {
      if (contact.displayName.toLowerCase().includes(needle)) return true
      if (contact.email?.toLowerCase().includes(needle)) return true
      return (
        digits.length >= 3 &&
        (normalizePhoneKey(contact.phone).includes(digits) ||
          normalizePhoneKey(contact.phone2 ?? '').includes(digits))
      )
    })
    .slice(0, 100)
}

/**
 * Google contacts annotated with the customer they map to (null = can be created).
 * A contact counts as a customer when it is explicitly linked, carries this app's
 * `#IDCustomer` family-name tag, or matches a customer phone / name.
 */
export async function listGoogleContactsForCustomers(
  accessToken: string,
  query?: string,
): Promise<GoogleCustomerCandidate[]> {
  const contacts = await loadContactsForPicker(accessToken, query?.trim())

  const [links, index, customerIds] = await Promise.all([
    listCustomerGoogleLinks(),
    loadCustomerKeyIndex(),
    loadCustomerIdSet(),
  ])
  const byResource = new Map(links.map((link) => [link.resourceName, link.idCustomer]))

  return contacts.map((contact) => {
    const linkedId = byResource.get(contact.resourceName)
    const tagId =
      contact.customerTagId && customerIds.has(contact.customerTagId) ? contact.customerTagId : undefined
    const phoneHit = contact.phone ? index.get(`p:${normalizePhoneKey(contact.phone)}`) : undefined
    const nameHit = index.get(`n:${contact.displayName.trim().toLowerCase()}`)
    return {
      ...contact,
      idCustomer: linkedId ?? tagId ?? phoneHit ?? nameHit ?? null,
    }
  })
}

/**
 * Sync the customers that already have a Google link.
 * Push when edited locally, otherwise pull when Google changed since last sync.
 */
export async function syncCustomersWithGoogle(
  accessToken: string,
  idCustomer?: number,
): Promise<GoogleCustomerSyncResult> {
  const rows = idCustomer
    ? [await getCustomerSyncRow(idCustomer)].filter(
        (row): row is CustomerSyncRow => row !== null,
      )
    : await listCustomerSyncRows(true)

  const result: GoogleCustomerSyncResult = { pushed: 0, pulled: 0, unchanged: 0, failed: [] }

  for (const row of rows) {
    try {
      if (!row.googleResourceName || row.googleDirty) {
        const push = await pushCustomerToGoogle(accessToken, row.idCustomer)
        if (push.candidates?.length) result.unchanged += 1
        else result.pushed += 1
        continue
      }

      const pull = await pullCustomerFromGoogle(accessToken, row.idCustomer)
      if (pull.updated) result.pulled += 1
      else result.unchanged += 1
    } catch (error: any) {
      result.failed.push({ idCustomer: row.idCustomer, error: error?.message ?? 'Sync failed' })
    }
  }

  return result
}

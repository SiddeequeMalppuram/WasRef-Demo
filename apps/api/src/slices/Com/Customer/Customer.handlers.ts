//#region src/slices/Com/Customer/Customer.handlers.ts
/**
 * This file handles all database interactions related to ComCustomer management, including:
 * - Retrieving customers with filtering and sorting
 * - Getting a single customer by ID
 * - Creating a new customer
 * - Updating an existing customer
 * - Deleting a customer by ID
 * - Listing, creating, and renaming customer groups
 * - Customer Contact Persons management (CRUD operations)
 */
//#endregion

import { eq, asc, desc, like, and, or, sql } from 'drizzle-orm'
import { db, client } from '../../../db/dbcontext.js'
import { comCustomer } from '../../../db/schema/Com/ComCustomer.schema.js'
import { comCustomerGroup } from '../../../db/schema/Com/ComCustomerGroup.schema.js'
import type {
  CreateComCustomerInput,
  UpdateComCustomerInput,
  ComCustomerQueryParams,
  CreateComCustomerContactInput,
  UpdateComCustomerContactInput,
  CreateComCustomerGroupInput,
  UpdateComCustomerGroupInput,
} from './Customer.types.js'

// Helper to convert boolean fields to integer (0/1) for database
function convertToDbInput(input: CreateComCustomerInput | UpdateComCustomerInput) {
  const dbInput: any = { ...input }
  if (dbInput.sale !== undefined) dbInput.sale = dbInput.sale ? 1 : 0
  if (dbInput.work !== undefined) dbInput.work = dbInput.work ? 1 : 0
  if (dbInput.parts !== undefined) dbInput.parts = dbInput.parts ? 1 : 0
  if (dbInput.bulk !== undefined) dbInput.bulk = dbInput.bulk ? 1 : 0
  return dbInput as typeof comCustomer.$inferInsert
}

// Helper to build a display name from FirstName/LastName when CustomerName is empty
function buildCustomerName(row: any): string {
  if (row.customerName && String(row.customerName).trim()) {
    return String(row.customerName).trim()
  }
  const first = row.firstname ? String(row.firstname).trim() : ''
  const last = row.lastname ? String(row.lastname).trim() : ''
  return `${first}${first && last ? ' ' : ''}${last}`.trim() || `Customer #${row.idCustomer}`
}

// Helper to convert integer fields to boolean for API responses
function convertFromDbRow(row: any): any {
  return {
    ...row,
    customerName: buildCustomerName(row),
    sale: row.sale === 1,
    work: row.work === 1,
    parts: row.parts === 1,
    bulk: row.bulk === 1,
  }
}

// Queries

/**
 * Get all ComCustomers with filtering and sorting.
 */
export async function getComCustomers(params: ComCustomerQueryParams = {}): Promise<any[]> {
  const { search, sort = 'customerName', order = 'asc', hasLocation = false } = params

  // Sort column mapping
  const sortColumn = sort === 'firstname' ? comCustomer.firstname :
                     sort === 'lastname' ? comCustomer.lastname :
                     sort === 'city' ? comCustomer.city :
                     sort === 'country' ? comCustomer.country :
                     comCustomer.customerName
  const sortOrder = order === 'asc' ? asc : desc

  let rows
  if (search) {
    const searchPattern = `%${search}%`
    rows = await db
      .select({
        idCustomer: comCustomer.idCustomer,
        sale: comCustomer.sale,
        work: comCustomer.work,
        parts: comCustomer.parts,
        bulk: comCustomer.bulk,
        mark: comCustomer.mark,
        idGroup: comCustomer.idGroup,
        firstname: comCustomer.firstname,
        lastname: comCustomer.lastname,
        address: comCustomer.address,
        phone1: comCustomer.phone1,
        phone2: comCustomer.phone2,
        city: comCustomer.city,
        country: comCustomer.country,
        email: comCustomer.email,
        homePage: comCustomer.homePage,
        locLatitude: comCustomer.locLatitude,
        locLongitude: comCustomer.locLongitude,
        locDescription: comCustomer.locDescription,
        trn: comCustomer.trn,
        idDirector: comCustomer.idDirector,
        customerName: comCustomer.customerName,
        googleResourceName: comCustomer.googleResourceName,
        googleETag: comCustomer.googleETag,
        googleSyncedAt: comCustomer.googleSyncedAt,
        googleDirty: comCustomer.googleDirty,
      })
      .from(comCustomer)
      .where(
        or(
          like(comCustomer.customerName, searchPattern),
          like(comCustomer.firstname, searchPattern),
          like(comCustomer.lastname, searchPattern),
          like(comCustomer.phone1, searchPattern),
          like(comCustomer.city, searchPattern),
          // Numeric queries also match the customer ID (e.g. "4945" or "#4945"),
          // so server-backed pickers (SharedLocationSheet) can find a customer by ID.
          sql`CAST(${comCustomer.idCustomer} AS TEXT) LIKE ${`%${search.replace(/^#/, '')}%`}`
        )
      )
      .orderBy(sortOrder(sortColumn))
  } else {
    rows = await db
      .select({
        idCustomer: comCustomer.idCustomer,
        sale: comCustomer.sale,
        work: comCustomer.work,
        parts: comCustomer.parts,
        bulk: comCustomer.bulk,
        mark: comCustomer.mark,
        idGroup: comCustomer.idGroup,
        firstname: comCustomer.firstname,
        lastname: comCustomer.lastname,
        address: comCustomer.address,
        phone1: comCustomer.phone1,
        phone2: comCustomer.phone2,
        city: comCustomer.city,
        country: comCustomer.country,
        email: comCustomer.email,
        homePage: comCustomer.homePage,
        locLatitude: comCustomer.locLatitude,
        locLongitude: comCustomer.locLongitude,
        locDescription: comCustomer.locDescription,
        trn: comCustomer.trn,
        idDirector: comCustomer.idDirector,
        customerName: comCustomer.customerName,
        googleResourceName: comCustomer.googleResourceName,
        googleETag: comCustomer.googleETag,
        googleSyncedAt: comCustomer.googleSyncedAt,
        googleDirty: comCustomer.googleDirty,
      })
      .from(comCustomer)
      .orderBy(sortOrder(sortColumn))
  }
  // Merge contact-person counts into each row (single aggregate query, no N+1)
  const contactCounts = await getContactCounts()
  rows = rows.map(row => ({ ...row, contactCount: contactCounts.get(row.idCustomer) ?? 0 }))
  // Optional filter: only customers with a usable Latitude/Longitude (map lookup)
  if (hasLocation) {
    rows = rows.filter((row: any) => {
      if (!row.locLatitude || !row.locLongitude) return false
      const lat = Number(row.locLatitude)
      const lng = Number(row.locLongitude)
      return Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180
    })
  }
  return rows.map(convertFromDbRow)
}

export async function getComCustomerGroups() {
  return db
    .select({
      idGroup: comCustomerGroup.idGroup,
      groupName: comCustomerGroup.groupName,
    })
    .from(comCustomerGroup)
    .orderBy(asc(comCustomerGroup.idGroup))
}

export async function createComCustomerGroup(input: CreateComCustomerGroupInput) {
  const [created] = await db
    .insert(comCustomerGroup)
    .values({ groupName: input.groupName })
    .returning({
      idGroup: comCustomerGroup.idGroup,
      groupName: comCustomerGroup.groupName,
    })
  return created
}

export async function updateComCustomerGroup(
  id: number,
  input: UpdateComCustomerGroupInput,
) {
  const [updated] = await db
    .update(comCustomerGroup)
    .set({ groupName: input.groupName })
    .where(eq(comCustomerGroup.idGroup, id))
    .returning({
      idGroup: comCustomerGroup.idGroup,
      groupName: comCustomerGroup.groupName,
    })
  return updated ?? null
}

/**
 * Get all Work Customers (from Work_Customer view).
 * Returns: IDCustomer, CustomerName, Phone1, Phone2, City, Address
 * The view filters by Work = 1 and orders by FirstName, LastName
 */
export async function getWorkCustomers(): Promise<any[]> {
  const result = await client.execute(
    `SELECT wc.IDCustomer, wc.CustomerName, wc.Phone1, wc.Phone2, wc.City, wc.Address, c.LocLatitude, c.LocLongitude, wc.IDDirector FROM Work_Customer wc JOIN Com_Customer c ON c.IDCustomer = wc.IDCustomer`
  )
  return result.rows.map((row: any) => {
    const idCustomer = row.IDCustomer
    const rawName = row.CustomerName ? String(row.CustomerName).trim() : ''
    const customerName = rawName || `Customer #${idCustomer}`
    return {
      idCustomer,
      customerName,
      phone1: row.Phone1,
      phone2: row.Phone2,
      city: row.City,
      address: row.Address,
      locLatitude: row.LocLatitude,
      locLongitude: row.LocLongitude,
      idDirector: row.IDDirector,
    }
  })
}

/**
 * Get a single ComCustomer by ID.
 */
export async function getComCustomerById(id: number): Promise<any | null> {
  const [customer] = await db
    .select({
      idCustomer: comCustomer.idCustomer,
      sale: comCustomer.sale,
      work: comCustomer.work,
      parts: comCustomer.parts,
      bulk: comCustomer.bulk,
      mark: comCustomer.mark,
      idGroup: comCustomer.idGroup,
      firstname: comCustomer.firstname,
      lastname: comCustomer.lastname,
      address: comCustomer.address,
      phone1: comCustomer.phone1,
      phone2: comCustomer.phone2,
      city: comCustomer.city,
      country: comCustomer.country,
      email: comCustomer.email,
      homePage: comCustomer.homePage,
      locLatitude: comCustomer.locLatitude,
      locLongitude: comCustomer.locLongitude,
      locDescription: comCustomer.locDescription,
      trn: comCustomer.trn,
      idDirector: comCustomer.idDirector,
      customerName: comCustomer.customerName,
      googleResourceName: comCustomer.googleResourceName,
      googleETag: comCustomer.googleETag,
      googleSyncedAt: comCustomer.googleSyncedAt,
      googleDirty: comCustomer.googleDirty,
    })
    .from(comCustomer)
    .where(eq(comCustomer.idCustomer, id))
  if (!customer) return null
  const converted = convertFromDbRow(customer)
  const contactCounts = await getContactCounts()
  return { ...converted, contactCount: contactCounts.get(id) ?? 0 }
}

// Commands

/**
 * Create a new ComCustomer.
 */
export async function createComCustomer(input: CreateComCustomerInput): Promise<any> {
  const [created] = await db
    .insert(comCustomer)
    .values(convertToDbInput(input))
    .returning({
      idCustomer: comCustomer.idCustomer,
      sale: comCustomer.sale,
      work: comCustomer.work,
      parts: comCustomer.parts,
      bulk: comCustomer.bulk,
      mark: comCustomer.mark,
      idGroup: comCustomer.idGroup,
      firstname: comCustomer.firstname,
      lastname: comCustomer.lastname,
      address: comCustomer.address,
      phone1: comCustomer.phone1,
      phone2: comCustomer.phone2,
      city: comCustomer.city,
      country: comCustomer.country,
      email: comCustomer.email,
      homePage: comCustomer.homePage,
      locLatitude: comCustomer.locLatitude,
      locLongitude: comCustomer.locLongitude,
      locDescription: comCustomer.locDescription,
      trn: comCustomer.trn,
      idDirector: comCustomer.idDirector,
      // customerName is a generated column — computed by convertFromDbRow
    })
  return convertFromDbRow(created)
}

/**
 * Update an existing ComCustomer.
 */
export async function updateComCustomer(id: number, input: UpdateComCustomerInput): Promise<any | null> {
  const [updated] = await db
    .update(comCustomer)
    .set({
      ...convertToDbInput(input),
      // Local edit — the linked Google contact is behind until the next push
      googleDirty: 1,
    })
    .where(eq(comCustomer.idCustomer, id))
    .returning({
      idCustomer: comCustomer.idCustomer,
      sale: comCustomer.sale,
      work: comCustomer.work,
      parts: comCustomer.parts,
      bulk: comCustomer.bulk,
      mark: comCustomer.mark,
      idGroup: comCustomer.idGroup,
      firstname: comCustomer.firstname,
      lastname: comCustomer.lastname,
      address: comCustomer.address,
      phone1: comCustomer.phone1,
      phone2: comCustomer.phone2,
      city: comCustomer.city,
      country: comCustomer.country,
      email: comCustomer.email,
      homePage: comCustomer.homePage,
      locLatitude: comCustomer.locLatitude,
      locLongitude: comCustomer.locLongitude,
      locDescription: comCustomer.locDescription,
      trn: comCustomer.trn,
      idDirector: comCustomer.idDirector,
      googleResourceName: comCustomer.googleResourceName,
      googleETag: comCustomer.googleETag,
      googleSyncedAt: comCustomer.googleSyncedAt,
      googleDirty: comCustomer.googleDirty,
      // customerName is a generated column — computed by convertFromDbRow
    })
  return updated ? convertFromDbRow(updated) : null
}

/**
 * Delete a ComCustomer by ID.
 */
export async function deleteComCustomer(id: number): Promise<boolean> {
  const result = await db
    .delete(comCustomer)
    .where(eq(comCustomer.idCustomer, id))
    .returning()
  return result.length > 0
}

// ── Customer Contact Handlers ───────────────────────────────────────────────────
// NOTE: These use raw SQL via client.execute because D1 can have issues with
// Drizzle's generated column handling on the Com_CustomerContact table.

function mapContactRow(row: any): any {
  return {
    idContact: row.IDContact,
    idCustomer: row.IDCustomer,
    contactName: row.ContactName,
    phoneNumber: row.PhoneNumber ?? null,
    position: row.Position ?? null,
  }
}

function isMissingTableError(error: any): boolean {
  if (!error) return false
  const message = String(error.message || error)
  return (
    (error.code === 'SQLITE_ERROR' && error.rawCode === 1) ||
    message.toLowerCase().includes('no such table')
  )
}

/**
 * Get a map of contact-person counts for all customers (IDCustomer -> count).
 * Uses a single aggregate query; returns an empty map if the table is missing.
 */
export async function getContactCounts(): Promise<Map<number, number>> {
  try {
    const result = await client.execute(
      `SELECT IDCustomer, COUNT(*) AS cnt FROM Com_CustomerContact GROUP BY IDCustomer`
    )
    const counts = new Map<number, number>()
    for (const row of result.rows || []) {
      counts.set(Number(row.IDCustomer), Number(row.cnt))
    }
    return counts
  } catch (error: any) {
    if (isMissingTableError(error)) {
      return new Map()
    }
    throw error
  }
}

/**
 * Get all contacts for a customer.
 */
export async function getCustomerContacts(idCustomer: number): Promise<any[]> {
  try {
    const result = await client.execute(
      `SELECT IDContact, IDCustomer, ContactName, PhoneNumber, Position FROM Com_CustomerContact WHERE IDCustomer = ?`,
      [idCustomer]
    )
    return (result.rows || []).map(mapContactRow)
  } catch (error: any) {
    if (isMissingTableError(error)) {
      throw new Error('Com_CustomerContact table does not exist. Please run the migration script first.')
    }
    throw error
  }
}

/**
 * Get a single contact by ID.
 */
export async function getCustomerContactById(idContact: number): Promise<any | null> {
  try {
    const result = await client.execute(
      `SELECT IDContact, IDCustomer, ContactName, PhoneNumber, Position FROM Com_CustomerContact WHERE IDContact = ?`,
      [idContact]
    )
    const row = result.rows[0]
    return row ? mapContactRow(row) : null
  } catch (error: any) {
    if (isMissingTableError(error)) {
      throw new Error('Com_CustomerContact table does not exist. Please run the migration script first.')
    }
    throw error
  }
}

/**
 * Create a new contact for a customer.
 */
export async function createCustomerContact(input: CreateComCustomerContactInput): Promise<any> {
  try {
    const result = await client.execute(
      `INSERT INTO Com_CustomerContact (IDCustomer, ContactName, PhoneNumber, Position) VALUES (?, ?, ?, ?)`,
      [
        input.idCustomer,
        input.contactName,
        input.phoneNumber ?? null,
        input.position ?? null,
      ]
    )
    const idContact = result.lastInsertRowid
    if (!idContact) {
      throw new Error('Failed to create contact: no ID returned')
    }
    return getCustomerContactById(Number(idContact))
  } catch (error: any) {
    if (isMissingTableError(error)) {
      throw new Error('Com_CustomerContact table does not exist. Please run the migration script first.')
    }
    throw error
  }
}

/**
 * Update an existing contact.
 */
export async function updateCustomerContact(idContact: number, input: UpdateComCustomerContactInput): Promise<any | null> {
  try {
    const sets: string[] = []
    const args: any[] = []

    if (input.contactName !== undefined) {
      sets.push('ContactName = ?')
      args.push(input.contactName)
    }
    if (input.phoneNumber !== undefined) {
      sets.push('PhoneNumber = ?')
      args.push(input.phoneNumber)
    }
    if (input.position !== undefined) {
      sets.push('Position = ?')
      args.push(input.position)
    }

    if (sets.length === 0) {
      return getCustomerContactById(idContact)
    }

    args.push(idContact)
    const result = await client.execute(
      `UPDATE Com_CustomerContact SET ${sets.join(', ')} WHERE IDContact = ?`,
      args
    )

    if ((result.rowsAffected ?? 0) === 0) {
      return null
    }
    return getCustomerContactById(idContact)
  } catch (error: any) {
    if (isMissingTableError(error)) {
      throw new Error('Com_CustomerContact table does not exist. Please run the migration script first.')
    }
    throw error
  }
}

/**
 * Delete a contact by ID.
 */
export async function deleteCustomerContact(idContact: number): Promise<boolean> {
  try {
    const result = await client.execute(
      `DELETE FROM Com_CustomerContact WHERE IDContact = ?`,
      [idContact]
    )
    return (result.rowsAffected ?? 0) > 0
  } catch (error: any) {
    if (isMissingTableError(error)) {
      throw new Error('Com_CustomerContact table does not exist. Please run the migration script first.')
    }
    throw error
  }
}

/**
 * Get distinct cities from Com_Customer table with optional search.
 */
export async function getDistinctCities(search?: string): Promise<string[]> {
  const rows = await db
    .selectDistinct({
      city: comCustomer.city,
    })
    .from(comCustomer)
    .where(like(comCustomer.city, `%${search || ''}%`))
    .orderBy(asc(comCustomer.city))

  return rows
    .map((row: { city: string | null }) => row.city)
    .filter((city): city is string => city !== null && city !== '')
}

/**
 * Get distinct addresses from Com_Customer table with optional search.
 * Uses TRIM() to deduplicate addresses with trailing/leading whitespace.
 */
export async function getDistinctAddresses(search?: string): Promise<string[]> {
  const result = await client.execute(
    `SELECT DISTINCT TRIM(address) AS address FROM Com_Customer WHERE address LIKE ? ORDER BY TRIM(address) ASC`,
    [`%${search || ''}%`]
  )

  return (result.rows || [])
    .map((row: { address: string | null }) => row.address)
    .filter((address): address is string => address !== null && address !== '')
}

/**
 * Get distinct last names from Com_Customer table with optional search.
 * Uses TRIM() to deduplicate names with trailing/leading whitespace.
 */
export async function getDistinctLastNames(search?: string): Promise<string[]> {
  const result = await client.execute(
    `SELECT DISTINCT TRIM(lastname) AS lastname FROM Com_Customer WHERE lastname LIKE ? ORDER BY TRIM(lastname) ASC`,
    [`%${search || ''}%`]
  )

  return (result.rows || [])
    .map((row: { lastname: string | null }) => row.lastname)
    .filter((lastname): lastname is string => lastname !== null && lastname !== '')
}

/**
 * Get distinct first names from Com_Customer table with optional search.
 * Uses TRIM() to deduplicate names with trailing/leading whitespace.
 */
export async function getDistinctFirstNames(search?: string): Promise<string[]> {
  const result = await client.execute(
    `SELECT DISTINCT TRIM(firstname) AS firstname FROM Com_Customer WHERE firstname LIKE ? ORDER BY TRIM(firstname) ASC`,
    [`%${search || ''}%`]
  )

  return (result.rows || [])
    .map((row: { firstname: string | null }) => row.firstname)
    .filter((firstname): firstname is string => firstname !== null && firstname !== '')
}

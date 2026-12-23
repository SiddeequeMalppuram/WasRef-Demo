/// <reference types="node" />
//#region src/slices/Com/Supplier/Supplier.handlers.ts
/**
 * This file handles all database interactions related to ComSupplier management, including:
 * - Retrieving suppliers with filtering and sorting
 * - Getting a single supplier by ID
 * - Creating a new supplier
 * - Updating an existing supplier
 * - Deleting a supplier by ID
 * - Supplier Contact Persons management (CRUD operations)
 */
//#endregion

import { eq, asc, desc, like } from 'drizzle-orm'
import { db } from '../../../db/dbcontext.js'
import { comSupplier, comSupplierContact } from '../../../db/schema/Com/ComSupplier.schema.js'
import type {
  CreateComSupplierInput,
  UpdateComSupplierInput,
  ComSupplierQueryParams,
  CreateComSupplierContactInput,
  UpdateComSupplierContactInput,
} from './Supplier.types.js'

// Helper to convert boolean fields to integer (0/1) for database
function convertToDbInput(input: CreateComSupplierInput | UpdateComSupplierInput) {
  const dbInput: any = { ...input }
  if (dbInput.sale !== undefined) dbInput.sale = dbInput.sale ? 1 : 0
  if (dbInput.work !== undefined) dbInput.work = dbInput.work ? 1 : 0
  if (dbInput.parts !== undefined) dbInput.parts = dbInput.parts ? 1 : 0
  if (dbInput.bulk !== undefined) dbInput.bulk = dbInput.bulk ? 1 : 0
  return dbInput as typeof comSupplier.$inferInsert
}

// Helper to convert integer fields to boolean for API responses
function convertFromDbRow(row: any): any {
  return {
    ...row,
    sale: row.sale === 1,
    work: row.work === 1,
    parts: row.parts === 1,
    bulk: row.bulk === 1,
  }
}

// Queries

/**
 * Get all ComSuppliers with filtering and sorting.
 */
export async function getComSuppliers(params: ComSupplierQueryParams = {}): Promise<any[]> {
  const { search, sort = 'supplierName', order = 'asc' } = params
  
  // Sort column mapping
  const sortColumn = sort === 'firstName' ? comSupplier.firstName :
                      sort === 'lastName' ? comSupplier.lastName :
                      sort === 'city' ? comSupplier.city :
                      sort === 'country' ? comSupplier.country :
                      comSupplier.supplierName
  const sortOrder = order === 'asc' ? asc : desc
  
  let rows
  if (search) {
    rows = await db
      .select({
        idSupplier: comSupplier.idSupplier,
        idDirector: comSupplier.idDirector,
        sale: comSupplier.sale,
        work: comSupplier.work,
        parts: comSupplier.parts,
        bulk: comSupplier.bulk,
        mark: comSupplier.mark,
        firstName: comSupplier.firstName,
        lastName: comSupplier.lastName,
        address: comSupplier.address,
        phone1: comSupplier.phone1,
        phone2: comSupplier.phone2,
        fax: comSupplier.fax,
        city: comSupplier.city,
        country: comSupplier.country,
        email: comSupplier.email,
        homePage: comSupplier.homePage,
        locLatitude: comSupplier.locLatitude,
        locLongitude: comSupplier.locLongitude,
        locDescription: comSupplier.locDescription,
        trn: comSupplier.trn,
        updateId: comSupplier.updateId,
        supplierName: comSupplier.supplierName,

      })
      .from(comSupplier)
      .where(
        like(comSupplier.supplierName, `%${search}%`)
      )
      .orderBy(sortOrder(sortColumn))
  } else {
    rows = await db
      .select({
        idSupplier: comSupplier.idSupplier,
        idDirector: comSupplier.idDirector,
        sale: comSupplier.sale,
        work: comSupplier.work,
        parts: comSupplier.parts,
        bulk: comSupplier.bulk,
        mark: comSupplier.mark,
        firstName: comSupplier.firstName,
        lastName: comSupplier.lastName,
        address: comSupplier.address,
        phone1: comSupplier.phone1,
        phone2: comSupplier.phone2,
        fax: comSupplier.fax,
        city: comSupplier.city,
        country: comSupplier.country,
        email: comSupplier.email,
        homePage: comSupplier.homePage,
        locLatitude: comSupplier.locLatitude,
        locLongitude: comSupplier.locLongitude,
        locDescription: comSupplier.locDescription,
        trn: comSupplier.trn,
        updateId: comSupplier.updateId,
        supplierName: comSupplier.supplierName,

      })
      .from(comSupplier)
      .orderBy(sortOrder(sortColumn))
  }
  return rows.map(convertFromDbRow)
}

/**
 * Get a single ComSupplier by ID.
 */
export async function getComSupplierById(id: number): Promise<any | null> {
  const [supplier] = await db
    .select({
        idSupplier: comSupplier.idSupplier,
        idDirector: comSupplier.idDirector,
        sale: comSupplier.sale,
        work: comSupplier.work,
        parts: comSupplier.parts,
        bulk: comSupplier.bulk,
        mark: comSupplier.mark,
        firstName: comSupplier.firstName,
        lastName: comSupplier.lastName,
        address: comSupplier.address,
        phone1: comSupplier.phone1,
        phone2: comSupplier.phone2,
        fax: comSupplier.fax,
        city: comSupplier.city,
        country: comSupplier.country,
        email: comSupplier.email,
        homePage: comSupplier.homePage,
        locLatitude: comSupplier.locLatitude,
        locLongitude: comSupplier.locLongitude,
        locDescription: comSupplier.locDescription,
        trn: comSupplier.trn,
        updateId: comSupplier.updateId,
        supplierName: comSupplier.supplierName,

      })
      .from(comSupplier)
      .where(eq(comSupplier.idSupplier, id))
  return supplier ? convertFromDbRow(supplier) : null
}

/**
 * Create a new ComSupplier.
 */
export async function createComSupplier(input: CreateComSupplierInput): Promise<any> {
  const [created] = await db
    .insert(comSupplier)
    .values(convertToDbInput(input))
    .returning({
      idSupplier: comSupplier.idSupplier,
      idDirector: comSupplier.idDirector,
      sale: comSupplier.sale,
      work: comSupplier.work,
      parts: comSupplier.parts,
      bulk: comSupplier.bulk,
      mark: comSupplier.mark,
      firstName: comSupplier.firstName,
      lastName: comSupplier.lastName,
      address: comSupplier.address,
      phone1: comSupplier.phone1,
      phone2: comSupplier.phone2,
      fax: comSupplier.fax,
      city: comSupplier.city,
      country: comSupplier.country,
      email: comSupplier.email,
      homePage: comSupplier.homePage,
      locLatitude: comSupplier.locLatitude,
      locLongitude: comSupplier.locLongitude,
      locDescription: comSupplier.locDescription,
      trn: comSupplier.trn,
      updateId: comSupplier.updateId,
      supplierName: comSupplier.supplierName,
    })
  return convertFromDbRow(created)
}

/**
 * Update an existing ComSupplier.
 */
export async function updateComSupplier(id: number, input: UpdateComSupplierInput): Promise<any | null> {
  const [updated] = await db
    .update(comSupplier)
    .set(convertToDbInput(input))
    .where(eq(comSupplier.idSupplier, id))
    .returning({
      idSupplier: comSupplier.idSupplier,
      idDirector: comSupplier.idDirector,
      sale: comSupplier.sale,
      work: comSupplier.work,
      parts: comSupplier.parts,
      bulk: comSupplier.bulk,
      mark: comSupplier.mark,
      firstName: comSupplier.firstName,
      lastName: comSupplier.lastName,
      address: comSupplier.address,
      phone1: comSupplier.phone1,
      phone2: comSupplier.phone2,
      fax: comSupplier.fax,
      city: comSupplier.city,
      country: comSupplier.country,
      email: comSupplier.email,
      homePage: comSupplier.homePage,
      locLatitude: comSupplier.locLatitude,
      locLongitude: comSupplier.locLongitude,
      locDescription: comSupplier.locDescription,
      trn: comSupplier.trn,
      updateId: comSupplier.updateId,
      supplierName: comSupplier.supplierName,
    })
  return updated ? convertFromDbRow(updated) : null
}

/**
 * Delete a ComSupplier by ID.
 */
export async function deleteComSupplier(id: number): Promise<boolean> {
  const result = await db
    .delete(comSupplier)
    .where(eq(comSupplier.idSupplier, id))
    .returning()
  return result.length > 0
}

// ── Supplier Contact Handlers ───────────────────────────────────────────────────

/**
 * Get all contacts for a supplier.
 */
export async function getSupplierContacts(idSupplier: number): Promise<any[]> {
  try {
    const contacts = await db
      .select({
        idContact: comSupplierContact.idContact,
        idSupplier: comSupplierContact.idSupplier,
        contactName: comSupplierContact.contactName,
        phoneNumber: comSupplierContact.phoneNumber,
        position: comSupplierContact.position,
      })
      .from(comSupplierContact)
      .where(eq(comSupplierContact.idSupplier, idSupplier))
    return contacts
  } catch (error: any) {
    if (error.code === 'SQLITE_ERROR' && error.rawCode === 1) {
      throw new Error('Com_SupplierContact table does not exist. Please run migration script first.')
    }
    throw error
  }
}

/**
 * Get a single contact by ID.
 */
export async function getSupplierContactById(idContact: number): Promise<any | null> {
  try {
    const [contact] = await db
      .select({
        idContact: comSupplierContact.idContact,
        idSupplier: comSupplierContact.idSupplier,
        contactName: comSupplierContact.contactName,
        phoneNumber: comSupplierContact.phoneNumber,
        position: comSupplierContact.position,
      })
      .from(comSupplierContact)
      .where(eq(comSupplierContact.idContact, idContact))
    return contact || null
  } catch (error: any) {
    if (error.code === 'SQLITE_ERROR' && error.rawCode === 1) {
      throw new Error('Com_SupplierContact table does not exist. Please run migration script first.')
    }
    throw error
  }
}

/**
 * Create a new contact for a supplier.
 */
export async function createSupplierContact(input: CreateComSupplierContactInput): Promise<any> {
  try {
    const [created] = await db
      .insert(comSupplierContact)
      .values(input)
      .returning({
        idContact: comSupplierContact.idContact,
        idSupplier: comSupplierContact.idSupplier,
        contactName: comSupplierContact.contactName,
        phoneNumber: comSupplierContact.phoneNumber,
        position: comSupplierContact.position,
      })
    return created
  } catch (error: any) {
    if (error.code === 'SQLITE_ERROR' && error.rawCode === 1) {
      throw new Error('Com_SupplierContact table does not exist. Please run migration script first.')
    }
    throw error
  }
}

/**
 * Update an existing contact.
 */
export async function updateSupplierContact(idContact: number, input: UpdateComSupplierContactInput): Promise<any | null> {
  try {
    const [updated] = await db
      .update(comSupplierContact)
      .set(input)
      .where(eq(comSupplierContact.idContact, idContact))
      .returning({
        idContact: comSupplierContact.idContact,
        idSupplier: comSupplierContact.idSupplier,
        contactName: comSupplierContact.contactName,
        phoneNumber: comSupplierContact.phoneNumber,
        position: comSupplierContact.position,
      })
    return updated || null
  } catch (error: any) {
    if (error.code === 'SQLITE_ERROR' && error.rawCode === 1) {
      throw new Error('Com_SupplierContact table does not exist. Please run migration script first.')
    }
    throw error
  }
}

/**
 * Delete a contact by ID.
 */
export async function deleteSupplierContact(idContact: number): Promise<boolean> {
  try {
    const result = await db
      .delete(comSupplierContact)
      .where(eq(comSupplierContact.idContact, idContact))
      .returning()
    return result.length > 0
  } catch (error: any) {
    if (error.code === 'SQLITE_ERROR' && error.rawCode === 1) {
      throw new Error('Com_SupplierContact table does not exist. Please run migration script first.')
    }
    throw error
  }
}

/**
 * Get distinct cities from Com_Supplier table with optional search.
 */
export async function getDistinctCities(search?: string): Promise<string[]> {
  const rows = await db
    .selectDistinct({
      city: comSupplier.city,
    })
    .from(comSupplier)
    .where(like(comSupplier.city, `%${search || ''}%`))
    .orderBy(asc(comSupplier.city))

  return rows
    .map((row: { city: string | null }) => row.city)
    .filter((city): city is string => city !== null && city !== '')
}

/**
 * Get distinct addresses from Com_Supplier table with optional search.
 */
export async function getDistinctAddresses(search?: string): Promise<string[]> {
  const rows = await db
    .selectDistinct({
      address: comSupplier.address,
    })
    .from(comSupplier)
    .where(like(comSupplier.address, `%${search || ''}%`))
    .orderBy(asc(comSupplier.address))

  return rows
    .map((row: { address: string | null }) => row.address)
    .filter((address): address is string => address !== null && address !== '')
}

  
//#region src/db/schema/Com/ComSupplier.schema.ts
/**
 * This file defines the database schema for the Com_Supplier table, including:
 * - Table definition with columns for supplier information, contact details,
 *   location data, and supplier name
 * - Inferred TypeScript types for ComSupplier and NewComSupplier
 */
//#endregion
  
import {
  integer,
  sqliteTable,
  text,
} from 'drizzle-orm/sqlite-core'

// ── Tables ─────────────────────────────────────────────────────────────────────

// Supplier table
export const comSupplier = sqliteTable('Com_Supplier', {
  // Primary key - auto-incremented
  idSupplier: integer('IDSupplier').primaryKey({ autoIncrement: true }),

  // Director ID (default 10)
  idDirector: integer('IDDirector').notNull().default(10),

  // Service flags (SQLite uses 0/1 for boolean)
  sale: integer('Sale').notNull().default(1),
  work: integer('Work').notNull().default(1),
  parts: integer('Parts').notNull().default(1),
  bulk: integer('Bulk').notNull().default(1),
  
  // Rating/Mark
  mark: text('Mark').default('2'),
  
  // Personal information
  firstName: text('FirstName').notNull(),
  lastName: text('LastName'),
  
  // Contact information
  address: text('Address'),
  phone1: text('Phone1'),
  phone2: text('Phone2'),
  fax: text('Fax'),
  city: text('City'),
  country: text('Country'),
  email: text('Email'),
  homePage: text('HomePage'),
  
  // Location data
  locLatitude: text('LocLatitude'),
  locLongitude: text('LocLongitude'),
  locDescription: text('LocDescription'),
  
  // Tax Registration Number
  trn: text('TRN'),
  
  // Update ID for tracking changes
  updateId: text('UpdateID').notNull(),
  
  // Supplier name (regular column, not generated)
  supplierName: text('SupplierName'),
})

// Supplier Contact table - child table for multiple contact persons per supplier
export const comSupplierContact = sqliteTable('Com_SupplierContact', {
  // Primary key - auto-incremented
  idContact: integer('IDContact').primaryKey({ autoIncrement: true }),
  
  // Foreign key to Com_Supplier
  idSupplier: integer('IDSupplier').notNull().references(() => comSupplier.idSupplier, { onDelete: 'cascade' }),
  
  // Contact person details
  contactName: text('ContactName').notNull(),
  phoneNumber: text('PhoneNumber'),
  position: text('Position'),
})

// ── Inferred types ─────────────────────────────────────────────────────────────

// ComSupplier type (selected from database)
export type ComSupplier    = typeof comSupplier.$inferSelect

// NewComSupplier type (for inserting into database)
export type NewComSupplier = typeof comSupplier.$inferInsert

// ComSupplierContact type (selected from database)
export type ComSupplierContact = typeof comSupplierContact.$inferSelect

// NewComSupplierContact type (for inserting into database)
export type NewComSupplierContact = typeof comSupplierContact.$inferInsert

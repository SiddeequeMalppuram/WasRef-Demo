  
//#region src/db/schema/Com/ComCustomer.schema.ts
/**
 * This file defines the database schema for the Com_Customer table, including:
 * - Table definition with columns for customer information, contact details,
 *   location data, and generated customer name
 * - Inferred TypeScript types for ComCustomer and NewComCustomer
 */
//#endregion
  
import { sql } from 'drizzle-orm'
import {
  integer,
  sqliteTable,
  text,
} from 'drizzle-orm/sqlite-core'

// ── Tables ─────────────────────────────────────────────────────────────────────

// Customer table
export const comCustomer = sqliteTable('Com_Customer', {
  // Primary key - auto-incremented
  idCustomer: integer('IDCustomer').primaryKey({ autoIncrement: true }),

  idGroup: integer('IDGroup').notNull().default(1),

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
  firstname: text('FirstName').notNull(),
  lastname: text('LastName'),
  
  // Contact information
  address: text('Address'),
  phone1: text('Phone1'),
  phone2: text('Phone2'),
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

  // Generated column for full customer name
  customerName: text('CustomerName').generatedAlwaysAs(
    sql`FirstName || ' ' || COALESCE(LastName, '')`
  ),

  // Creation timestamp for tracking new Google Contact exports
  createdAt: integer('CreatedAt').default(sql`(strftime('%s', 'now'))`),

  // Google Contact link — the customer IS the Google contact:
  // Google GivenName = FirstName + LastName, Google FamilyName = '#' + IDCustomer.
  googleResourceName: text('GoogleResourceName'),
  googleETag: text('GoogleETag'),
  googleSyncedAt: integer('GoogleSyncedAt').default(0),
  googleDirty: integer('GoogleDirty').notNull().default(1),
})

// Customer Contact table - child table for multiple contact persons per customer
export const comCustomerContact = sqliteTable('Com_CustomerContact', {
  // Primary key - auto-incremented
  idContact: integer('IDContact').primaryKey({ autoIncrement: true }),
  
  // Foreign key to Com_Customer
  idCustomer: integer('IDCustomer').notNull().references(() => comCustomer.idCustomer, { onDelete: 'cascade' }),
  
  // Contact person details
  contactName: text('ContactName').notNull(),
  phoneNumber: text('PhoneNumber'),
  position: text('Position'),
})

// ── Inferred types ─────────────────────────────────────────────────────────────

// ComCustomer type (selected from database)
export type ComCustomer    = typeof comCustomer.$inferSelect

// NewComCustomer type (for inserting into database)
export type NewComCustomer = typeof comCustomer.$inferInsert

// ComCustomerContact type (selected from database)
export type ComCustomerContact = typeof comCustomerContact.$inferSelect

// NewComCustomerContact type (for inserting into database)
export type NewComCustomerContact = typeof comCustomerContact.$inferInsert

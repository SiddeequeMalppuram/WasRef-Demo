 
 //#region src/db/schema/Com.schema.ts
 /**
  * This file defines the database schema for the Com_Resources table, including:
  * - Table definition with columns for company resources, login credentials,
  *   employee information, overtime settings, and payment frequency
  * - Inferred TypeScript types for ComResource and NewComResource
  */
 //#endregion
 
import { sql } from 'drizzle-orm'
import {
  integer,
  sqliteTable,
  text,
  real,
} from 'drizzle-orm/sqlite-core'

// ── Tables ─────────────────────────────────────────────────────────────────────

// Company Resources table
export const comResources = sqliteTable('Com_Resources', {
  // Primary key
  idResources: integer('IDResources').primaryKey({ autoIncrement: true }),
  
  // Basic information
  resourceName: text('ResourceName').notNull().default('_'),
  phone1: text('Phone1'),
  phone2: text('Phone2'),
  address: text('Address'),
  country: text('Country'),
  
  // Login credentials
  in: integer('IN').notNull().default(0), // SQLite uses 0/1 for boolean
  login: integer('Login').notNull().default(0),
  password: text('Password'),
  
  // Display settings
  show: integer('Show').notNull().default(1),
  
  // Employee information
  employee: integer('Employee').notNull().default(0),
  salary: real('salary').notNull().default(0),
  allowance: integer('allowance').notNull().default(0),
  bonus: integer('bonus').notNull().default(0),
  
  // Overtime settings
  allowOverTime: integer('AllowOverTime').notNull().default(0),
  overTimeAmo: integer('OverTimeAmo').notNull().default(0),
  
  // Payment frequency
  yearly: integer('Yearly').notNull().default(0),
  monthly: integer('Monthly').notNull().default(1),
  
  // Allowances
  allowPaid: integer('AllowPaid').notNull().default(1),
  allowVisa: integer('AllowVisa').notNull().default(0),
  visaAmo: integer('VisaAmo').notNull().default(0),
  
  // Roles
  cashier: integer('Cashier').notNull().default(0),
  depositor: integer('Depositor').notNull().default(0),
  stakeholder: integer('Stakeholder').notNull().default(0),
  investor: integer('Investor').notNull().default(0),
  owner: integer('Owner').notNull().default(0),
  ownership: real('Ownership').notNull().default(0),
  partner: integer('Partner').notNull().default(0),
  partnership: real('Partnership').notNull().default(0),
  
  // Commission
  allowCommission: integer('AllowCommission').notNull().default(0),
  commission: real('Commission').notNull().default(0),
  
  // Production roles
  producer: integer('Producer').notNull().default(0),
  director: integer('Director').notNull().default(0),
  executor: integer('Executor').notNull().default(0),
  helper: integer('Helper').notNull().default(0),
  
  // Update tracking
  updateId: text('UpdateID').notNull().default(''),
  
  // Generated column for total compensation
  total: real('Total').generatedAlwaysAs(
    sql`Salary + Allowance + Bonus`
  ),
})

// ── Inferred types ─────────────────────────────────────────────────────────────

// ComResources type (selected from database)
export type ComResources    = typeof comResources.$inferSelect

// NewComResources type (for inserting into database)
export type NewComResources = typeof comResources.$inferInsert

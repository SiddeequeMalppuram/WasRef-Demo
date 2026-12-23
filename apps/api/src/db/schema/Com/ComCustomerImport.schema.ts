//#region src/db/schema/Com/ComCustomerImport.schema.ts
/**
 * This file defines the database schema for the Com_CustomerImportSession table:
 * - Table definition for the short-lived Google OAuth hand-off used by the
 *   "Import from Google" flow on the customer screen
 * - Inferred TypeScript types for ComCustomerImportSession / NewComCustomerImportSession
 *
 * Hierarchy:
 *   Table
 *     └─ comCustomerImportSession → one row per import attempt, keyed by OAuth State
 *   Types
 *     ├─ ComCustomerImportSession    → row as selected from the database
 *     └─ NewComCustomerImportSession → row as inserted into the database
 */
//#endregion

import { sql } from 'drizzle-orm'
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

// ── Tables ─────────────────────────────────────────────────────────────────────

// Short-lived session row created before the user is sent to Google's consent screen
export const comCustomerImportSession = sqliteTable('Com_CustomerImportSession', {
  // OAuth `state` — random, single-use, also the primary key
  state: text('State').primaryKey(),

  // Auth_User.IDUser of the person who started the import (ownership check)
  idLogin: integer('IDLogin').notNull().default(0),

  // pending → waiting for the callback · ready → token stored · error → callback failed
  status: text('Status').notNull().default('pending'),

  // Google access token (short lived, cleared when the import finishes)
  accessToken: text('AccessToken'),

  // Human-readable reason when Status = 'error'
  errorMessage: text('ErrorMessage'),

  // Unix seconds after which the row is worthless
  expiresAt: integer('ExpiresAt').notNull(),

  // Unix seconds the row was created
  createdAt: integer('CreatedAt').default(sql`(strftime('%s', 'now'))`),
})

// ── Inferred types ─────────────────────────────────────────────────────────────

// ComCustomerImportSession type (selected from database)
export type ComCustomerImportSession = typeof comCustomerImportSession.$inferSelect

// NewComCustomerImportSession type (for inserting into database)
export type NewComCustomerImportSession = typeof comCustomerImportSession.$inferInsert

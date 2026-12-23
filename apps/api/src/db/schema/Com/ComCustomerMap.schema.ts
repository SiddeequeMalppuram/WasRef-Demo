//#region src/db/schema/Com/ComCustomerMap.schema.ts
/**
 * This file defines the database schema for the Com_CustomerMap table:
 * - Saved personal map landmarks (one name + Latitude/Longitude per row)
 * - Inferred TypeScript type for ComCustomerMap
 */
//#endregion

import { sql } from 'drizzle-orm'
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const comCustomerMap = sqliteTable('Com_CustomerMap', {
  idMap: integer('IDMap').primaryKey({ autoIncrement: true }),
  mapName: text('MapName').notNull(),
  latitude: text('Latitude').notNull(),
  longitude: text('Longitude').notNull(),
  createdAt: integer('CreatedAt').default(sql`(strftime('%s', 'now'))`),
  updatedAt: integer('UpdatedAt').default(sql`(strftime('%s', 'now'))`),
})

export type ComCustomerMap = typeof comCustomerMap.$inferSelect

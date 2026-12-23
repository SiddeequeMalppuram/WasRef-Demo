
//#region src/db/schema/Bulk_Prod/Bulk_Prod.schema.ts
/**
 * This file defines the database schema for the Bulk Product tables, including:
 * - Bulk_ProdCategory: Bulk product categories with ordering
 * - Bulk_ProdItem: Bulk product items with part A and B components
 * - Bulk_ProdProduct: Main bulk product table with pricing, stock, and inventory details
 * - Bulk_ProdImage: Bulk product images (multiple images per product)
 * - Inferred TypeScript types for all tables
 */
//#endregion

import { sql } from 'drizzle-orm'
import {
  integer,
  real,
  sqliteTable,
  text,
} from 'drizzle-orm/sqlite-core'

// ── Tables ─────────────────────────────────────────────────────────────────────

// Bulk Product Category table
export const bulkProdCategory = sqliteTable('Bulk_ProdCategory', {
  // Primary key - auto-incremented
  idCategory: integer('IDCategory').primaryKey({ autoIncrement: true }),

  // Category name
  categoryName: text('CategoryName'),

  // Order number for sorting
  ordNo: integer('OrdNo'),
})

// Bulk Product Item table
export const bulkProdItem = sqliteTable('Bulk_ProdItem', {
  // Primary key - auto-incremented
  idItem: integer('IDItem').primaryKey({ autoIncrement: true }),

  // Item parts
  catPartA: text('Cat_PartA'),
  catPartB: text('Cat_PartB'),

  // Foreign key to Bulk_ProdCategory
  idCategory: integer('IDCategory').references(() => bulkProdCategory.idCategory),

  // Generated column for full item name
  item: text('Item').generatedAlwaysAs(
    sql`Cat_PartA || ' ' || IFNULL(Cat_PartB, '')`
  ),
})

// Bulk Product table
export const bulkProdProduct = sqliteTable('Bulk_ProdProduct', {
  // Primary key - auto-incremented
  idBulkProduct: integer('IDBProduct').primaryKey({ autoIncrement: true }),

  // Product ID
  idP: integer('IDP').notNull(),

  // Barcode
  barcode: text('Barcode'),

  // Foreign key to Bulk_ProdItem
  idItem: integer('IDItem').notNull().references(() => bulkProdItem.idItem),

  // Product details
  company: text('Company'),
  code: text('Code'),
  model: text('Model'),

  // Pricing and rates
  pRate: real('P_Rate').default(0),      // Purchase Rate
  margin: real('Margin').default(0),
  mRate: real('M_Rate').default(0),      // Margin Rate
  sRate: real('S_Rate').default(0),      // Sale Rate

  // Inventory settings
  reqQty: integer('Req_Qty').default(5), // Required Quantity
  orderQty: real('Order_Qty').default(1), // Order Quantity

  // Stock tracking
  openStock: real('Open_Stock').default(0),
  purchase: real('Purchase').default(0),
  sale: real('Sale').default(0),
  damage: real('Damage').default(0),
  correction: real('Correction').default(0),

  // Flags
  dis: integer('Dis').default(0),         // Discount

  // Location
  location: text('Location'),

  // Generated columns
  stock: real('Stock').generatedAlwaysAs(
    sql`((Open_Stock + Purchase) + Correction) - (Sale + Damage)`
  ),
})

// Bulk Product Image table - child table for multiple images per product
export const bulkProdImage = sqliteTable('Bulk_ProdImage', {
  // Primary key - auto-incremented
  idImage: integer('IDImage').primaryKey({ autoIncrement: true }),

  // Foreign key to Bulk_ProdProduct
  idBulkProduct: integer('IDBProduct').notNull().references(() => bulkProdProduct.idBulkProduct, { onDelete: 'cascade' }),

  // Image data (BLOB)
  image1: text('Image1'),
  image2: text('Image2'),
})

// ── Inferred types ─────────────────────────────────────────────────────────────

// BulkProdCategory type (selected from database)
export type BulkProdCategory = typeof bulkProdCategory.$inferSelect

// NewBulkProdCategory type (for inserting into database)
export type NewBulkProdCategory = typeof bulkProdCategory.$inferInsert

// BulkProdItem type (selected from database)
export type BulkProdItem = typeof bulkProdItem.$inferSelect

// NewBulkProdItem type (for inserting into database)
export type NewBulkProdItem = typeof bulkProdItem.$inferInsert

// BulkProdProduct type (selected from database)
export type BulkProdProduct = typeof bulkProdProduct.$inferSelect

// NewBulkProdProduct type (for inserting into database)
export type NewBulkProdProduct = typeof bulkProdProduct.$inferInsert

// BulkProdImage type (selected from database)
export type BulkProdImage = typeof bulkProdImage.$inferSelect

// NewBulkProdImage type (for inserting into database)
export type NewBulkProdImage = typeof bulkProdImage.$inferInsert

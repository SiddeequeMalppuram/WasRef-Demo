  
//#region src/db/schema/Prod/Prod.schema.ts
/**
 * This file defines the database schema for the Product tables, including:
 * - Prod_Category: Product categories with ordering
 * - Prod_Item: Product items with part A and B components
 * - Prod_Product: Main product table with pricing, stock, and inventory details
 * - Prod_Image: Product images (multiple images per product)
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

// Product Category table
export const prodCategory = sqliteTable('Prod_Category', {
  // Primary key - auto-incremented
  idCategory: integer('IDCategory').primaryKey({ autoIncrement: true }),
  
  // Category name
  categoryName: text('CategoryName'),
  
  // Order number for sorting
  ordNo: integer('OrdNo'),
})

// Product Item table
export const prodItem = sqliteTable('Prod_Item', {
  // Primary key - auto-incremented
  idItem: integer('IDItem').primaryKey({ autoIncrement: true }),
  
  // Item parts
  catPartA: text('Cat_PartA'),
  catPartB: text('Cat_PartB'),
  
  // Foreign key to Prod_Category
  idCategory: integer('IDCategory').references(() => prodCategory.idCategory),
  
  // Generated column for full item name
  item: text('Item').generatedAlwaysAs(
    sql`Cat_PartA || ' ' || IFNULL(Cat_PartB, '')`
  ),
})

// Product table
export const prodProduct = sqliteTable('Prod_Product', {
  // Primary key - auto-incremented
  idProduct: integer('IDProduct').primaryKey({ autoIncrement: true }),
  
  // Product ID
  idP: integer('IDP').notNull(),
  
  // Barcode
  barcode: text('Barcode'),
  
  // Foreign key to Prod_Item
  idItem: integer('IDItem').notNull().references(() => prodItem.idItem),
  
  // Product details
  type: text('Type'),
  company: text('Company'),
  code: text('Code'),
  model: text('Model'),
  
  // Pricing and rates
  vat: real('Vat').default(0),
  unit: real('Unit').default(1),
  pRate: real('P_Rate').default(0),      // Purchase Rate
  margin: real('Margin').default(0),
  mRate: real('M_Rate').default(0),      // Margin Rate
  sRate: real('S_Rate').default(0),      // Sale Rate
  
  // Box pricing
  bQty: real('B_Qty').default(0),        // Box Quantity
  bpRate: real('BP_Rate').default(0),     // Box Purchase Rate
  bsRate: real('BS_Rate').default(0),    // Box Sale Rate
  
  // Retail pricing
  rQty: real('R_Qty').default(0),        // Retail Quantity
  rsRate: real('RS_Rate').default(0),    // Retail Sale Rate
  
  // Wholesale pricing
  wQty: real('W_Qty').default(0),        // Wholesale Quantity
  wsRate: real('WS_Rate').default(0),    // Wholesale Sale Rate
  
  // Inventory settings
  reqQty: integer('Req_Qty').default(5), // Required Quantity
  orderBox: real('Order_Box').default(1), // Order Box
  
  // Stock tracking
  openStock: real('Open_Stock').default(0),
  purchase: real('Purchase').default(0),
  sale: real('Sale').default(0),
  work: real('Work').default(0),
  damage: real('Damage').default(0),
  correction: real('Correction').default(0),
  
  // Flags
  dis: integer('Dis').default(0),         // Discount
  seasons: integer('Seasons').default(0),
  
  // Location and supplier
  location: text('Location'),
  idSupplier: integer('IDSupplier').default(1),
  
  // Generated columns
  rpRate: real('RP_Rate').generatedAlwaysAs(sql`P_Rate * R_Qty`),      // Retail Purchase Rate
  wpRate: real('WP_Rate').generatedAlwaysAs(sql`BP_Rate * W_Qty`),     // Wholesale Purchase Rate
  orderUnit: real('Order_Unit').generatedAlwaysAs(sql`Order_Box * B_Qty`), // Order Unit
  stock: real('Stock').generatedAlwaysAs(
    sql`((Open_Stock + Purchase) + Correction) - ((Sale + Work) + Damage)`
  ),
})

// Product Image table - child table for multiple images per product
export const prodImage = sqliteTable('Prod_Image', {
  // Primary key - auto-incremented
  idImage: integer('IDImage').primaryKey({ autoIncrement: true }),
  
  // Foreign key to Prod_Product
  idProduct: integer('IDProduct').notNull().references(() => prodProduct.idProduct, { onDelete: 'cascade' }),
  
  // Image data (BLOB)
  image1: text('Image1'),
  image2: text('Image2'),
})

// ── Inferred types ─────────────────────────────────────────────────────────────

// ProdCategory type (selected from database)
export type ProdCategory = typeof prodCategory.$inferSelect

// NewProdCategory type (for inserting into database)
export type NewProdCategory = typeof prodCategory.$inferInsert

// ProdItem type (selected from database)
export type ProdItem = typeof prodItem.$inferSelect

// NewProdItem type (for inserting into database)
export type NewProdItem = typeof prodItem.$inferInsert

// ProdProduct type (selected from database)
export type ProdProduct = typeof prodProduct.$inferSelect

// NewProdProduct type (for inserting into database)
export type NewProdProduct = typeof prodProduct.$inferInsert

// ProdImage type (selected from database)
export type ProdImage = typeof prodImage.$inferSelect

// NewProdImage type (for inserting into database)
export type NewProdImage = typeof prodImage.$inferInsert

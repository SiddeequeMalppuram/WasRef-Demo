//#region src/db/schema/Quotation/Quotation.schema.ts
/**
 * Database schema for the Quotation domain.
 * - Quotation_Settings : single-row company letterhead + quotation defaults
 * - Quotation_Status   : lookup (Draft, Sent, Accepted, Rejected, Expired)
 * - Quotation          : quotation header (versioned revisions grouped by Qtn_No)
 * - Quotation_Item     : free-text line items
 *
 * Quotations are standalone pre-sales documents: they never post to Com_Main.
 */
//#endregion

import { integer, sqliteTable, text, real, index, uniqueIndex } from 'drizzle-orm/sqlite-core'

// -- Settings (single row, IDSetting = 1) -------------------------------------

export const quotationSettings = sqliteTable('Quotation_Settings', {
  idSetting: integer('IDSetting').primaryKey(),
  companyName: text('CompanyName').notNull().default(''),
  phone: text('Phone'),
  address: text('Address'),
  email: text('Email'),
  trn: text('TRN'),
  website: text('Website'),
  defaultVat: real('DefaultVAT').notNull().default(5.0),
  footerNote: text('FooterNote'),
  updatedAt: integer('UpdatedAt'),
})

// -- Status lookup -------------------------------------------------------------

export const quotationStatus = sqliteTable('Quotation_Status', {
  idStatus: integer('IDStatus').primaryKey({ autoIncrement: true }),
  label: text('Label').notNull(),
  description: text('Description'),
  sortOrder: integer('SortOrder').notNull().default(0),
})

// -- Quotation header ----------------------------------------------------------

export const quotation = sqliteTable('Quotation', {
  idQuotation: integer('IDQuotation').primaryKey({ autoIncrement: true }),
  qtnNo: text('Qtn_No').notNull(),
  version: integer('Version').notNull().default(1),
  isLatest: integer('Is_Latest').notNull().default(1),
  idd: integer('IDD').notNull(),
  validUntil: integer('ValidUntil'),
  idCustomer: integer('IDCustomer').notNull(),
  customerAddress: text('Customer_Address'),
  customerTrn: text('Customer_TRN'),
  idSalesman: integer('IDSalesman'),
  idLogin: integer('IDLogin').notNull().default(10),
  idStatus: integer('IDStatus').notNull().default(1),
  currency: text('Currency').notNull().default('AED'),
  vatPercent: real('VAT_Percent').notNull().default(5.0),
  subTotal: real('Sub_Total').notNull().default(0.0),
  vatAmount: real('Vat_Amount').notNull().default(0.0),
  totalAmount: real('Total_Amount').notNull().default(0.0),
  notes: text('Notes'),
  terms: text('Terms'),
  createdAt: integer('CreatedAt'),
  updatedAt: integer('UpdatedAt'),
  isDeleted: integer('Is_Deleted').notNull().default(0),
}, (table) => ({
  qtnNoIdx: index('idx_Quotation_Qtn_No').on(table.qtnNo),
  latestIdx: index('idx_Quotation_Latest').on(table.isLatest),
  iddIdx: index('idx_Quotation_IDD').on(table.idd),
  customerIdx: index('idx_Quotation_Customer').on(table.idCustomer),
  versionUq: uniqueIndex('uq_Quotation_QtnNo_Version').on(table.qtnNo, table.version),
}))

// -- Quotation line items ------------------------------------------------------

export const quotationItem = sqliteTable('Quotation_Item', {
  idQuotationItem: integer('IDQuotationItem').primaryKey({ autoIncrement: true }),
  idQuotation: integer('IDQuotation').notNull().references(() => quotation.idQuotation, { onDelete: 'cascade' }),
  sortOrder: integer('SortOrder').notNull().default(0),
  description: text('Description').notNull().default(''),
  qty: real('Qty').notNull().default(0.0),
  price: real('Price').notNull().default(0.0),
  total: real('Total').notNull().default(0.0),
}, (table) => ({
  quotationIdx: index('idx_QuotationItem_Qtn').on(table.idQuotation),
}))

// -- Inferred types ------------------------------------------------------------

export type QuotationSettings    = typeof quotationSettings.$inferSelect
export type NewQuotationSettings = typeof quotationSettings.$inferInsert

export type QuotationStatus    = typeof quotationStatus.$inferSelect
export type NewQuotationStatus = typeof quotationStatus.$inferInsert

export type Quotation    = typeof quotation.$inferSelect
export type NewQuotation = typeof quotation.$inferInsert

export type QuotationItem    = typeof quotationItem.$inferSelect
export type NewQuotationItem = typeof quotationItem.$inferInsert

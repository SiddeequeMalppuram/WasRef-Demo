//#region src/db/schema/Bulk/Bulk_Purchase.schema.ts
/**
 * Bulk_Purchase table schema — Bulk purchase orders domain (Sale_Purchase pattern, IDBPurchase/BPurch_, no FOC).
 * - Bulk_Purchase → Com_Main (BPurch_Amount - Discount + Vat_Amount, BPurch_Paid, BPurch_Debit, BPurch_Exp/ExpPaid)
 * - Bulk_PurchaseSub → Bulk_Purchase (BPurch_Amount/Discount/Vat_Amount/BPurch_Debit)
 * - Bulk_PurchExp → Bulk_Purchase + Com_MainCash.Bulk_PurchaseExpPaid + Bulk_PurchExpCash (append-only log)
 * - Bulk_PurchPayment → Bulk_Purchase (BPurch_Paid/BPurch_Debit) + Com_MainCash.Bulk_PurchasePaid + Bulk_PurchPaymentCash (append-only log)
 */
//#endregion

import {
  integer,
  sqliteTable,
  text,
  real,
  index,
} from 'drizzle-orm/sqlite-core'
import { bulkProdProduct } from '../Bulk_Prod/Bulk_Prod.schema.js'

// ── Core Entity ───────────────────────────────────────────────────────────────────

// Bulk Purchase - Main bulk purchase table (order matches BaseTables/Bulk_Purchase.sql: Bill_No → IDD → IDPaid → IDSupplier → IDLogin → IDProducer…)
export const bulkPurchase = sqliteTable('Bulk_Purchase', {
  idBPurchase: integer('IDBPurchase').primaryKey({ autoIncrement: true }),
  billNo: text('Bill_No'),
  idd: integer('IDD').notNull(),
  idPaid: integer('IDPaid').notNull(),
  idSupplier: integer('IDSupplier').notNull(),
  idLogin: integer('IDLogin').notNull().default(10),
  idCashier: integer('IDCashier').notNull().default(10),
  idProducer: integer('IDProducer').notNull().default(11),
  idDirector: integer('IDDirector').notNull().default(10),
  idExecutor: integer('IDExecutor').notNull().default(10),
  idHelper: integer('IDHelper').notNull().default(10),
  bPurchAmount: real('BPurch_Amount').default(0.0),
  vatAmount: real('Vat_Amount').default(0.0),
  discount: real('Discount').default(0.0),
  finalAmount: real('Final_Amount').default(0.0),
  bPurchPaid: real('BPurch_Paid').default(0.0),
  bPurchDebit: real('BPurch_Debit').default(0.0),
  bPurchExp: real('BPurch_Exp').default(0.0),
  bPurchExpPaid: real('BPurch_ExpPaid').default(0.0),
  lock: integer('Lock').default(0),
  returned: integer('Returned').default(0),
  finalized: integer('Finalized').default(0),
  pay: integer('Pay').default(0),
}, (table) => ({
  iddIdx: index('idx_Bulk_Purchase_IDD').on(table.idd),
  paidIdx: index('idx_Bulk_Purchase_IDPaid').on(table.idPaid),
  supplierIdx: index('idx_Bulk_Purchase_IDSupplier').on(table.idSupplier),
}))

// ── Related Entities ───────────────────────────────────────────────────────────────

// Bulk PurchPayment - Payment records for bulk purchase (referenced by Bulk_PurchPaymentCash)
export const bulkPurchPayment = sqliteTable('Bulk_PurchPayment', {
  idBPurchPayment: integer('IDBPurchPayment').primaryKey({ autoIncrement: true }),
  idBPurchase: integer('IDBPurchase').notNull().references(() => bulkPurchase.idBPurchase),
  idd: integer('IDD').notNull(),
  idPaid: integer('IDPaid').notNull(),
  idLogin: integer('IDLogin').notNull().default(0),
  idCashier: integer('IDCashier').notNull().default(10),
  paymentDate: integer('PaymentDate').default(0),
  paymentAmount: real('PaymentAmount').default(0.0),
  paymentType: text('PaymentType').default('Cash'),
  description: text('Description').default('_'),
  paid: real('Paid').default(0.0),
}, (table) => ({
  purchaseIdx: index('idx_Bulk_PurchPayment_IDBPurchase').on(table.idBPurchase),
}))

// Bulk PurchPaymentCash - per-payment cash (Day/Cash log)
export const bulkPurchPaymentCash = sqliteTable('Bulk_PurchPaymentCash', {
  idBPurchPaymentCash: integer('IDBPurchPaymentCash').primaryKey({ autoIncrement: true }),
  idBPurchPayment: integer('IDBPurchPayment').notNull().references(() => bulkPurchPayment.idBPurchPayment, { onDelete: 'cascade' }),
  idd: integer('IDD').notNull(),
  idUpdate: integer('IDUpdate').notNull(),
  idPaid: integer('IDPaid').notNull(),
  idLogin: integer('IDLogin').notNull(),
  idCashier: integer('IDCashier').notNull(),
  bPurchPaid: real('BPurch_Paid').default(0.0),
}, (table) => ({
  purchPaymentIdx: index('idx_Bulk_PurchPaymentCash_IDBPurchPayment').on(table.idBPurchPayment),
  iddIdx: index('idx_Bulk_PurchPaymentCash_IDD').on(table.idd),
  paidIdx: index('idx_Bulk_PurchPaymentCash_IDPaid').on(table.idPaid),
  loginIdx: index('idx_Bulk_PurchPaymentCash_IDLogin').on(table.idLogin),
  cashierIdx: index('idx_Bulk_PurchPaymentCash_IDCashier').on(table.idCashier),
}))

// Bulk PurchExp - Multiple expenses per bulk purchase
export const bulkPurchExp = sqliteTable('Bulk_PurchExp', {
  idBPurchExpense: integer('IDBPurchExpense').primaryKey({ autoIncrement: true }),
  idBPurchase: integer('IDBPurchase').notNull().references(() => bulkPurchase.idBPurchase),
  idd: integer('IDD').notNull(),
  idPaid: integer('IDPaid').notNull(),
  idLogin: integer('IDLogin').notNull().default(0),
  idCashier: integer('IDCashier').notNull().default(10),
  idSupplier: integer('IDSupplier').notNull(),
  expDescription: text('ExpDescription'),
  bPurchExp: real('BPurch_Exp').default(0.0),
  bPurchExpPaid: real('BPurch_ExpPaid').default(0.0),
}, (table) => ({
  purchaseIdx: index('idx_Bulk_PurchExp_IDBPurchase').on(table.idBPurchase),
  supplierIdx: index('idx_Bulk_PurchExp_IDSupplier').on(table.idSupplier),
}))

// Bulk PurchExpCash - per-expense paid (Day/Cash log)
export const bulkPurchExpCash = sqliteTable('Bulk_PurchExpCash', {
  idBPurchExpCash: integer('IDBPurchExpCash').primaryKey({ autoIncrement: true }),
  idBPurchExpense: integer('IDBPurchExpense').notNull().references(() => bulkPurchExp.idBPurchExpense, { onDelete: 'cascade' }),
  idd: integer('IDD').notNull(),
  idUpdate: integer('IDUpdate').notNull(),
  idPaid: integer('IDPaid').notNull(),
  idLogin: integer('IDLogin').notNull(),
  idCashier: integer('IDCashier').notNull(),
  bPurchExpPaid: real('BPurch_ExpPaid').default(0.0),
}, (table) => ({
  purchExpenseIdx: index('idx_Bulk_PurchExpCash_IDBPurchExpense').on(table.idBPurchExpense),
  iddIdx: index('idx_Bulk_PurchExpCash_IDD').on(table.idd),
  paidIdx: index('idx_Bulk_PurchExpCash_IDPaid').on(table.idPaid),
}))

// Bulk PurchaseSub - Sub-items for bulk purchase orders
export const bulkPurchaseSub = sqliteTable('Bulk_PurchaseSub', {
  idBPurchaseSub: integer('IDBPurchaseSub').primaryKey({ autoIncrement: true }),
  idBPurchase: integer('IDBPurchase').notNull().references(() => bulkPurchase.idBPurchase),
  idBProduct: integer('IDBProduct').notNull().references(() => bulkProdProduct.idBulkProduct),
  qtyBox: real('Qty_Box').default(0.0),
  qtyUnit: real('Qty_Unit').default(0.0),
  rateBox: real('Rate_Box').default(0.0),
  amountSub: real('AmountSub').default(0.0),
  discountSub: real('DiscountSub').default(0.0),
  vatSub: real('VatSub').default(0.0),
  vAmountSub: real('VAmountSub').default(0.0),
  tAmountSub: real('TAmountSub'),
  type: text('Type'),
  idSupplier: integer('IDSupplier'),
  pRate: real('P_Rate').default(0.0),
  sRate: real('S_Rate').default(0.0),
  bQty: real('B_Qty').default(0.0),
  bsRate: real('BS_Rate').default(0.0),
  rQty: real('R_Qty').default(0.0),
  rsRate: real('RS_Rate').default(0.0),
  retQty: real('Ret_Qty').default(0.0),
}, (table) => ({
  purchaseIdx: index('idx_Bulk_PurchaseSub_IDBPurchase').on(table.idBPurchase),
  productIdx: index('idx_Bulk_PurchaseSub_IDBProduct').on(table.idBProduct),
}))

// ── Inferred Types ─────────────────────────────────────────────────────────────────

export type BulkPurchase = typeof bulkPurchase.$inferSelect
export type NewBulkPurchase = typeof bulkPurchase.$inferInsert

export type BulkPurchPaymentCash = typeof bulkPurchPaymentCash.$inferSelect
export type NewBulkPurchPaymentCash = typeof bulkPurchPaymentCash.$inferInsert

export type BulkPurchExpCash = typeof bulkPurchExpCash.$inferSelect
export type NewBulkPurchExpCash = typeof bulkPurchExpCash.$inferInsert

export type BulkPurchaseSub = typeof bulkPurchaseSub.$inferSelect
export type NewBulkPurchaseSub = typeof bulkPurchaseSub.$inferInsert

export type BulkPurchExp = typeof bulkPurchExp.$inferSelect
export type NewBulkPurchExp = typeof bulkPurchExp.$inferInsert

export type BulkPurchPayment = typeof bulkPurchPayment.$inferSelect
export type NewBulkPurchPayment = typeof bulkPurchPayment.$inferInsert

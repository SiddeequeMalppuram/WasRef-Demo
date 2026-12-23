//#region src/db/schema/Bulk/Bulk.schema.ts
/**
 * Bulk_Sale table schema — Bulk orders domain (Sale_* pattern).
 * - Bulk_Sale → Com_Main (BSale_Amount/Discount/Vat/BSaleCost/BSale_Paid/Exp/ExpPaid)
 * - Bulk_SaleSub → Bulk_Sale (BSale_Amount/Discount/Vat/BSaleCost)
 * - Bulk_SaleExp → Bulk_Sale + Com_MainCash.Bulk_SaleExpPaid + Bulk_SaleExpCash (append-only log)
 * - Bulk_SalePayment → Bulk_Sale + Com_MainCash.Bulk_SaleCash + Bulk_SalePaymentCash (append-only log)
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
import { comStatus } from '../Sale/Sale.schema.js'

// ── Core Entity ───────────────────────────────────────────────────────────────────

// Bulk Sale - Main bulk sale table (order matches BaseTables/Bulk.sql: Bill_No → IDD → IDPaid → IDCustomer → IDLogin → IDProducer…)
export const bulkSale = sqliteTable('Bulk_Sale', {
  idBSale: integer('IDBSale').primaryKey({ autoIncrement: true }),
  billNo: text('Bill_No'),
  idd: integer('IDD').notNull(),
  idPaid: integer('IDPaid').notNull(),
  idCustomer: integer('IDCustomer').notNull(),
  idLogin: integer('IDLogin').notNull().default(10),
  idCashier: integer('IDCashier').notNull().default(10),
  idProducer: integer('IDProducer').notNull().default(11),
  idDirector: integer('IDDirector').notNull().default(10),
  idExecutor: integer('IDExecutor').notNull().default(10),
  idHelper: integer('IDHelper').notNull().default(10),
  idStatus: integer('IDStatus').notNull().default(1).references(() => comStatus.idStatus),
  cashIN: real('CashIN').default(0.0),
  bSaleAmount: real('BSale_Amount').default(0.0),
  vatAmount: real('Vat_Amount').default(0.0),
  discount: real('Discount').default(0.0),
  finalAmount: real('Final_Amount').default(0.0),
  bSalePaid: real('BSale_Paid').default(0.0),
  bSaleCredit: real('BSale_Credit').default(0.0),
  bSaleExp: real('BSale_Exp').default(0.0),
  bSaleExpPaid: real('BSale_ExpPaid').default(0.0),
  cashOut: real('CashOut').default(0.0),
  bSaleCost: real('BSaleCost').default(0.0),
  lock: integer('Lock').default(0),
  dateOrder: integer('Date_Order').default(0),
  pending: integer('Pending').default(0),
  refunded: integer('Refunded').default(0),
  finalized: integer('Finalized').default(0),
  pay: integer('Pay').default(0),
}, (table) => ({
  iddIdx: index('idx_Bulk_Sale_IDD').on(table.idd),
  paidIdx: index('idx_Bulk_Sale_IDPaid').on(table.idPaid),
  customerIdx: index('idx_Bulk_Sale_IDCustomer').on(table.idCustomer),
  statusIdx: index('idx_Bulk_Sale_IDStatus').on(table.idStatus),
}))

// ── Related Entities ───────────────────────────────────────────────────────────────

// Bulk Sale Payment - Payment records for bulk sale (referenced by Bulk_SalePaymentCash)
export const bulkSalePayment = sqliteTable('Bulk_SalePayment', {
  idBSalePayment: integer('IDBSalePayment').primaryKey({ autoIncrement: true }),
  idBSale: integer('IDBSale').notNull().references(() => bulkSale.idBSale),
  idd: integer('IDD').notNull(),
  idPaid: integer('IDPaid').notNull(),
  idLogin: integer('IDLogin').notNull().default(0),
  idCashier: integer('IDCashier').notNull().default(10),
  paymentDate: integer('PaymentDate').default(0),
  paymentAmount: real('PaymentAmount').default(0.0),
  paymentType: text('PaymentType').default('Cash'),
  description: text('Description').default('_'),
  cashIN: real('CashIN').default(0.0),
  paid: real('Paid').default(0.0),
}, (table) => ({
  saleIdx: index('idx_Bulk_SalePayment_IDBSale').on(table.idBSale),
}))

// Bulk Sale PaymentCash - per-payment cash (Day/Cash log, split from Bulk_ExpPaid)
export const bulkSalePaymentCash = sqliteTable('Bulk_SalePaymentCash', {
  idBSalePaymentCash: integer('IDBSalePaymentCash').primaryKey({ autoIncrement: true }),
  idBSalePayment: integer('IDBSalePayment').notNull().references(() => bulkSalePayment.idBSalePayment, { onDelete: 'cascade' }),
  idd: integer('IDD').notNull(),
  idUpdate: integer('IDUpdate').notNull(),
  idPaid: integer('IDPaid').notNull(),
  idLogin: integer('IDLogin').notNull(),
  idCashier: integer('IDCashier').notNull(),
  bSaleCash: real('BSale_Cash').default(0.0),
}, (table) => ({
  salePaymentIdx: index('idx_Bulk_SalePaymentCash_IDBSalePayment').on(table.idBSalePayment),
  iddIdx: index('idx_Bulk_SalePaymentCash_IDD').on(table.idd),
  paidIdx: index('idx_Bulk_SalePaymentCash_IDPaid').on(table.idPaid),
  loginIdx: index('idx_Bulk_SalePaymentCash_IDLogin').on(table.idLogin),
  cashierIdx: index('idx_Bulk_SalePaymentCash_IDCashier').on(table.idCashier),
}))

// Bulk Sale Expense - Multiple expenses per bulk sale
export const bulkSaleExp = sqliteTable('Bulk_SaleExp', {
  idBSaleExpense: integer('IDBSaleExpense').primaryKey({ autoIncrement: true }),
  idBSale: integer('IDBSale').notNull().references(() => bulkSale.idBSale),
  idd: integer('IDD').notNull(),
  idPaid: integer('IDPaid').notNull(),
  idLogin: integer('IDLogin').notNull().default(0),
  idCashier: integer('IDCashier').notNull().default(10),
  idSupplier: integer('IDSupplier').notNull(),
  expDescription: text('ExpDescription'),
  bSaleExp: real('BSale_Exp').default(0.0),
  bSaleExpPaid: real('BSale_ExpPaid').default(0.0),
}, (table) => ({
  saleIdx: index('idx_Bulk_SaleExp_IDBSale').on(table.idBSale),
  supplierIdx: index('idx_Bulk_SaleExp_IDSupplier').on(table.idSupplier),
}))

// Bulk Sale ExpCash - per-expense paid (Day/Cash log)
export const bulkSaleExpCash = sqliteTable('Bulk_SaleExpCash', {
  idBSaleExpCash: integer('IDBSaleExpCash').primaryKey({ autoIncrement: true }),
  idBSaleExpense: integer('IDBSaleExpense').notNull().references(() => bulkSaleExp.idBSaleExpense, { onDelete: 'cascade' }),
  idd: integer('IDD').notNull(),
  idUpdate: integer('IDUpdate').notNull(),
  idPaid: integer('IDPaid').notNull(),
  idLogin: integer('IDLogin').notNull(),
  idCashier: integer('IDCashier').notNull(),
  bSaleExpPaid: real('BSale_ExpPaid').default(0.0),
}, (table) => ({
  saleExpenseIdx: index('idx_Bulk_SaleExpCash_IDBSaleExpense').on(table.idBSaleExpense),
  iddIdx: index('idx_Bulk_SaleExpCash_IDD').on(table.idd),
  paidIdx: index('idx_Bulk_SaleExpCash_IDPaid').on(table.idPaid),
}))

// Bulk Sale Sub - Sub-items for bulk sale orders
export const bulkSaleSub = sqliteTable('Bulk_SaleSub', {
  idBSaleSub: integer('IDBSaleSub').primaryKey({ autoIncrement: true }),
  idBSale: integer('IDBSale').notNull().references(() => bulkSale.idBSale, { onDelete: 'cascade' }),
  idBProduct: integer('IDBProduct').notNull().references(() => bulkProdProduct.idBulkProduct),
  code: text('Code'),
  qty: real('Qty').default(1.0),
  rate: real('Rate').default(0.0),
  amountSub: real('AmountSub').default(0.0),
  discountSub: real('DiscountSub').default(0.0),
  vatSub: real('VatSub').default(0.0),
  vAmountSub: real('VAmountSub').default(0.0),
  tAmountSub: real('TAmountSub'),
  pAmountSub: real('PAmountSub').default(0.0),
  bSaleCostSub: real('BSaleCostSub').default(0.0),
  bQty: real('B_Qty').default(0.0),
  wQty: real('W_Qty').default(0.0),
  retQty: real('Ret_Qty').default(0.0),
}, (table) => ({
  saleIdx: index('idx_Bulk_SaleSub_IDBSale').on(table.idBSale),
  productIdx: index('idx_Bulk_SaleSub_IDBProduct').on(table.idBProduct),
}))

// ── Inferred Types ─────────────────────────────────────────────────────────────────

// Main table
export type BulkSale = typeof bulkSale.$inferSelect
export type NewBulkSale = typeof bulkSale.$inferInsert

// Related tables
export type BulkSalePaymentCash = typeof bulkSalePaymentCash.$inferSelect
export type NewBulkSalePaymentCash = typeof bulkSalePaymentCash.$inferInsert

export type BulkSaleExpCash = typeof bulkSaleExpCash.$inferSelect
export type NewBulkSaleExpCash = typeof bulkSaleExpCash.$inferInsert

export type BulkSaleSub = typeof bulkSaleSub.$inferSelect
export type NewBulkSaleSub = typeof bulkSaleSub.$inferInsert

export type BulkSaleExp = typeof bulkSaleExp.$inferSelect
export type NewBulkSaleExp = typeof bulkSaleExp.$inferInsert

export type BulkSalePayment = typeof bulkSalePayment.$inferSelect
export type NewBulkSalePayment = typeof bulkSalePayment.$inferInsert

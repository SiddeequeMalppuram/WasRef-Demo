//#region src/db/schema/Purch/Purch.schema.ts
/**
 * Sale_Purchase table schema — Purchase orders domain (Sale/Work pattern).
 * - Sale_Purchase → Com_Main (Purch_Amount - Discount + Vat_Amount + FOCAmount, Purch_Paid, Purch_Debit, Purch_Exp/ExpPaid)
 * - Sale_PurchaseSub → Sale_Purchase (Purch_Amount/Discount/Vat_Amount/FOCAmount/Purch_Debit)
 * - Sale_PurchExp → Sale_Purchase + Com_MainCash.Sale_PurchaseExpPaid + Sale_PurchExpCash (append-only log)
 * - Sale_PurchPayment → Sale_Purchase (Purch_Paid/Purch_Debit) + Com_MainCash.Sale_PurchasePaid + Sale_PurchPaymentCash (append-only log)
 */
//#endregion

import {
  integer,
  sqliteTable,
  text,
  real,
  index,
} from 'drizzle-orm/sqlite-core'

// ── Core Entity ───────────────────────────────────────────────────────────────────────

// Purch - Main purchase table (order matches BaseTables/Purch.sql: Bill_No → IDD → IDPaid → IDSupplier → IDLogin → IDProducer…)
export const purchPurchase = sqliteTable('Sale_Purchase', {
  idPurchase: integer('IDPurchase').primaryKey({ autoIncrement: true }),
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
  purchAmount: real('Purch_Amount').default(0.0),
  vatAmount: real('Vat_Amount').default(0.0),
  discount: real('Discount').default(0.0),
  finalAmount: real('Final_Amount').default(0.0),
  purchPaid: real('Purch_Paid').default(0.0),
  purchDebit: real('Purch_Debit').default(0.0),
  purchExp: real('Purch_Exp').default(0.0),
  purchExpPaid: real('Purch_ExpPaid').default(0.0),
  focAmount: real('FOCAmount').default(0.0),
  lock: integer('Lock').default(0),
  returned: integer('Returned').default(0),
  finalized: integer('Finalized').default(0),
  pay: integer('Pay').default(0),
}, (table) => ({
  iddIdx: index('idx_Sale_Purchase_IDD').on(table.idd),
  paidIdx: index('idx_Sale_Purchase_IDPaid').on(table.idPaid),
  supplierIdx: index('idx_Sale_Purchase_IDSupplier').on(table.idSupplier),
}))

// ── Related Entities ───────────────────────────────────────────────────────────────────

// Purch Payment - Payment records for purchase (referenced by Sale_PurchPaymentCash)
export const purchPayment = sqliteTable('Sale_PurchPayment', {
  idPurchPayment: integer('IDPurchPayment').primaryKey({ autoIncrement: true }),
  idPurchase: integer('IDPurchase').notNull().references(() => purchPurchase.idPurchase),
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
  purchaseIdx: index('idx_Sale_PurchPayment_IDPurchase').on(table.idPurchase),
}))

// Purch Cash - per-payment cash (Day/Cash log, split from Purch_ExpPaid)
export const purchCash = sqliteTable('Sale_PurchPaymentCash', {
  idPurchCash: integer('IDPurchCash').primaryKey({ autoIncrement: true }),
  idPurchPayment: integer('IDPurchPayment').notNull().references(() => purchPayment.idPurchPayment, { onDelete: 'cascade' }),
  idd: integer('IDD').notNull(),
  idUpdate: integer('IDUpdate').notNull(),
  idPaid: integer('IDPaid').notNull(),
  idLogin: integer('IDLogin').notNull(),
  idCashier: integer('IDCashier').notNull(),
  purchPaid: real('Purch_Paid').default(0.0),
}, (table) => ({
  purchPaymentIdx: index('idx_Sale_PurchPaymentCash_IDPurchPayment').on(table.idPurchPayment),
  iddIdx: index('idx_Sale_PurchPaymentCash_IDD').on(table.idd),
  paidIdx: index('idx_Sale_PurchPaymentCash_IDPaid').on(table.idPaid),
  loginIdx: index('idx_Sale_PurchPaymentCash_IDLogin').on(table.idLogin),
  cashierIdx: index('idx_Sale_PurchPaymentCash_IDCashier').on(table.idCashier),
}))

// Purch PurchExpense - Multiple expenses per purchase
export const purchPurchExpense = sqliteTable('Sale_PurchExp', {
  idPurchExpense: integer('IDPurchExpense').primaryKey({ autoIncrement: true }),
  idPurchase: integer('IDPurchase').notNull().references(() => purchPurchase.idPurchase),
  idd: integer('IDD').notNull(),
  idPaid: integer('IDPaid').notNull(),
  idLogin: integer('IDLogin').notNull().default(0),
  idCashier: integer('IDCashier').notNull().default(10),
  idSupplier: integer('IDSupplier').notNull(),
  expDescription: text('ExpDescription'),
  purchExp: real('Purch_Exp').default(0.0),
  purchExpPaid: real('Purch_ExpPaid').default(0.0),
}, (table) => ({
  purchaseIdx: index('idx_Sale_PurchExp_IDPurchase').on(table.idPurchase),
  supplierIdx: index('idx_Sale_PurchExp_IDSupplier').on(table.idSupplier),
}))

// Purch ExpCash - per-expense paid (Day/Cash log)
export const purchExpCash = sqliteTable('Sale_PurchExpCash', {
  idPurchCash: integer('IDPurchCash').primaryKey({ autoIncrement: true }),
  idPurchExpense: integer('IDPurchExpense').notNull().references(() => purchPurchExpense.idPurchExpense, { onDelete: 'cascade' }),
  idd: integer('IDD').notNull(),
  idUpdate: integer('IDUpdate').notNull(),
  idPaid: integer('IDPaid').notNull(),
  idLogin: integer('IDLogin').notNull(),
  idCashier: integer('IDCashier').notNull(),
  purchExpPaid: real('Purch_ExpPaid').default(0.0),
}, (table) => ({
  purchExpenseIdx: index('idx_Sale_PurchExpCash_IDPurchExpense').on(table.idPurchExpense),
  iddIdx: index('idx_Sale_PurchExpCash_IDD').on(table.idd),
  paidIdx: index('idx_Sale_PurchExpCash_IDPaid').on(table.idPaid),
}))

// Purch Sub - Sub-items for purchase orders
export const purchPurchaseSub = sqliteTable('Sale_PurchaseSub', {
  idPurchaseSub: integer('IDPurchaseSub').primaryKey({ autoIncrement: true }),
  idPurchase: integer('IDPurchase').notNull().references(() => purchPurchase.idPurchase),
  idProduct: integer('IDProduct').notNull(),
  qtyBox: real('Qty_Box').default(0.0),
  qtyUnit: real('Qty_Unit').default(0.0),
  rateBox: real('Rate_Box').default(0.0),
  amountSub: real('AmountSub').default(0.0),
  discountSub: real('DiscountSub').default(0.0),
  vatSub: real('VatSub').default(0.0),
  vAmountSub: real('VAmountSub').default(0.0),
  tAmountSub: real('TAmountSub'),
  focAmountSub: real('FOCAmountSub'),
  type: text('Type'),
  idSupplier: integer('IDSupplier'),
  pRate: real('P_Rate').default(0.0),
  sRate: real('S_Rate').default(0.0),
  bQty: real('B_Qty').default(0.0),
  bsRate: real('BS_Rate').default(0.0),
  rQty: real('R_Qty').default(0.0),
  rsRate: real('RS_Rate').default(0.0),
  retQty: real('Ret_Qty').default(0.0),
  foc: integer('FOC').default(0),
}, (table) => ({
  purchaseIdx: index('idx_Sale_PurchaseSub_IDPurchase').on(table.idPurchase),
  productIdx: index('idx_Sale_PurchaseSub_IDProduct').on(table.idProduct),
}))

// ── Inferred Types ─────────────────────────────────────────────────────────────────────

// Main table
export type PurchPurchase = typeof purchPurchase.$inferSelect
export type NewPurchPurchase = typeof purchPurchase.$inferInsert

// Related tables
export type PurchCash = typeof purchCash.$inferSelect
export type NewPurchCash = typeof purchCash.$inferInsert

export type PurchExpCash = typeof purchExpCash.$inferSelect
export type NewPurchExpCash = typeof purchExpCash.$inferInsert

export type PurchPurchaseSub = typeof purchPurchaseSub.$inferSelect
export type NewPurchPurchaseSub = typeof purchPurchaseSub.$inferInsert

export type PurchPurchExpense = typeof purchPurchExpense.$inferSelect
export type NewPurchPurchExpense = typeof purchPurchExpense.$inferInsert

export type PurchPayment = typeof purchPayment.$inferSelect
export type NewPurchPayment = typeof purchPayment.$inferInsert

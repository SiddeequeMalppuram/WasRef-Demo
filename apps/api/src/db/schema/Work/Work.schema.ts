//#region src/db/schema/Work/Work.schema.ts
/**
 * This file defines the database schema for the Work system, including:
 * - Lookup tables: Work_Status, Work_Stage, Work_Category, Work_Description
 * - Core entity: Work_Work
 * - Sub-entity: Work_WorkSub
 * - Expense sub-entity: Work_WorkExpense
 * - Related entities: Work_Cash, Work_ExpCash, Work_Product, Work_Payment
 * - Inferred TypeScript types for all tables
 */
//#endregion

import {
  integer,
  sqliteTable,
  text,
  real,
  index,
} from 'drizzle-orm/sqlite-core'

// ── Lookup Tables ─────────────────────────────────────────────────────────────────────

// Work Status - Status of work orders
export const workStatus = sqliteTable('Work_Status', {
  idStatus: integer('IDStatus').primaryKey({ autoIncrement: true }),
  label: text('Label').notNull(),
  description: text('Description'),
  sortOrder: integer('SortOrder').notNull().default(0),
})

// Work Stage - Stage of work orders
export const workStage = sqliteTable('Work_Stage', {
  idStage: integer('IDStage').primaryKey({ autoIncrement: true }),
  label: text('Label').notNull(),
  description: text('Description'),
  sortOrder: integer('SortOrder').notNull().default(0),
})

// Work Category - Categories for work sub-items
export const workCategory = sqliteTable('Work_Category', {
  idCategory: integer('IDCategory').primaryKey({ autoIncrement: true }),
  category: text('Category').notNull(),
  sortOrder: integer('SortOrder').notNull().default(0),
}, (table) => ({
  categoryIdx: index('idx_Work_Category_Category').on(table.category),
}))

// Work Description - Descriptions for work sub-items
export const workDescription = sqliteTable('Work_Description', {
  idDescription: integer('IDDescription').primaryKey({ autoIncrement: true }),
  description: text('Description').notNull(),
  sortOrder: integer('SortOrder').notNull().default(0),
}, (table) => ({
  descriptionIdx: index('idx_Work_Description_Description').on(table.description),
}))

// ── Core Entity ───────────────────────────────────────────────────────────────────────

// Work - Main work table (order matches spec: Bill_No → IDD → IDPaid → IDCustomer → IDLogin → IDProducer…)
export const workWork = sqliteTable('Work_Work', {
  idWork: integer('IDWork').primaryKey({ autoIncrement: true }),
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
  idStatus: integer('IDStatus').notNull().default(1).references(() => workStatus.idStatus),
  idStage: integer('IDStage').notNull().default(1).references(() => workStage.idStage),
  cashIN: real('CashIN').default(0.0),
  workAmount: real('Work_Amount').default(0.0),
  vatAmount: real('Vat_Amount').default(0.0),
  discount: real('Discount').default(0.0),
  finalAmount: real('Final_Amount').default(0.0),
  workPaid: real('Work_Paid').default(0.0),
  workCredit: real('Work_Credit').default(0.0),
  prodAmount: real('Prod_Amount').default(0.0),
  work_Exp: real('Work_Exp').default(0.0),
  work_ExpPaid: real('Work_ExpPaid').default(0.0),
  cashOut: real('CashOut').default(0.0),
  lock: integer('Lock').default(0),
  dateOrder: integer('Date_Order').default(0),
  timeOrder: integer('Time_Order').default(0),
  pending: integer('Pending').default(0),
  refunded: integer('Refunded').default(0),
  finalized: integer('Finalized').default(0),
  pay: integer('Pay').default(0),
}, (table) => ({
  customerIdx: index('idx_Work_Work_IDCustomer').on(table.idCustomer),
  statusIdx: index('idx_Work_Work_IDStatus').on(table.idStatus),
  stageIdx: index('idx_Work_Work_IDStage').on(table.idStage),
}))

// ── Related Entities ───────────────────────────────────────────────────────────────────

// Work Payment - Payment records for work (referenced by Work_Cash)
export const workPayment = sqliteTable('Work_Payment', {
  idWorkPayment: integer('IDWorkPayment').primaryKey({ autoIncrement: true }),
  idWork: integer('IDWork').notNull().references(() => workWork.idWork),
  idd: integer('IDD').notNull(),
  idPaid: integer('IDPaid').notNull(),
  idLogin: integer('IDLogin').notNull().default(0),
  idCashier: integer('IDCashier').notNull().default(10),
  paymentType: text('PaymentType').default('Cash'),
  description: text('Description').default('_'),
  cashIN: real('CashIN').default(0.0),
  paid: real('Paid').default(0.0),
}, (table) => ({
  workIdx: index('idx_Work_Payment_IDWork').on(table.idWork),
}))

// Work Cash - per-payment cash (Day/Cash log, split from Work_ExpPaid)
export const workCash = sqliteTable('Work_Cash', {
  idWorkCash: integer('IDWorkCash').primaryKey({ autoIncrement: true }),
  idWorkPayment: integer('IDWorkPayment').notNull().references(() => workPayment.idWorkPayment, { onDelete: 'cascade' }),
  idd: integer('IDD').notNull(),
  idUpdate: integer('IDUpdate').notNull(),
  idPaid: integer('IDPaid').notNull(),
  idLogin: integer('IDLogin').notNull(),
  idCashier: integer('IDCashier').notNull(),
  work_Cash: real('Work_Cash').default(0.0),
}, (table) => ({
  workPaymentIdx: index('idx_Work_Cash_IDWorkPayment').on(table.idWorkPayment),
  iddIdx: index('idx_Work_Cash_IDD').on(table.idd),
  paidIdx: index('idx_Work_Cash_IDPaid').on(table.idPaid),
  loginIdx: index('idx_Work_Cash_IDLogin').on(table.idLogin),
  cashierIdx: index('idx_Work_Cash_IDCashier').on(table.idCashier),
}))

// Work Expense - Multiple expenses per work
export const workWorkExpense = sqliteTable('Work_WorkExpense', {
  idWorkExpense: integer('IDWorkExpense').primaryKey({ autoIncrement: true }),
  idWork: integer('IDWork').notNull().references(() => workWork.idWork),
  idd: integer('IDD').notNull(),
  idPaid: integer('IDPaid').notNull(),
  idLogin: integer('IDLogin').notNull().default(0),
  idCashier: integer('IDCashier').notNull().default(10),
  idSupplier: integer('IDSupplier').notNull(),
  expDescription: text('ExpDescription'),
  work_Exp: real('Work_Exp').default(0.0),
  work_ExpPaid: real('Work_ExpPaid').default(0.0),
}, (table) => ({
  workIdx: index('idx_Work_WorkExpense_IDWork').on(table.idWork),
}))

// Work ExpCash - per-expense paid (Day/Cash log)
export const workExpCash = sqliteTable('Work_ExpCash', {
  idWorkExpCash: integer('IDWorkCash').primaryKey({ autoIncrement: true }),
  idWorkExpense: integer('IDWorkExpense').notNull().references(() => workWorkExpense.idWorkExpense, { onDelete: 'cascade' }),
  idd: integer('IDD').notNull(),
  idUpdate: integer('IDUpdate').notNull(),
  idPaid: integer('IDPaid').notNull(),
  idLogin: integer('IDLogin').notNull(),
  idCashier: integer('IDCashier').notNull(),
  work_ExpPaid: real('Work_ExpPaid').default(0.0),
}, (table) => ({
  workExpenseIdx: index('idx_Work_ExpCash_IDWorkExpense').on(table.idWorkExpense),
  iddIdx: index('idx_Work_ExpCash_IDD').on(table.idd),
  paidIdx: index('idx_Work_ExpCash_IDPaid').on(table.idPaid),
}))

// Work Sub - Sub-items for work orders
export const workWorkSub = sqliteTable('Work_WorkSub', {
  idWorkSub: integer('IDWorkSub').primaryKey({ autoIncrement: true }),
  idWork: integer('IDWork').notNull().references(() => workWork.idWork),
  idCategory: integer('IDCategory').notNull().references(() => workCategory.idCategory),
  description: text('Description'),
  qty: real('Qty').default(1.0),
  rate: real('Rate').default(0.0),
  amountSub: real('AmountSub').default(0.0),
  discountSub: real('DiscountSub').default(0.0),
  vatSub: real('VatSub').default(0.0),
  vAmountSub: real('VAmountSub').default(0.0),
  tAmountSub: real('TAmountSub'),
}, (table) => ({
  workIdx: index('idx_Work_WorkSub_IDWork').on(table.idWork),
  categoryIdx: index('idx_Work_WorkSub_IDCategory').on(table.idCategory),
}))

// Work Product - Products linked to work
export const workProduct = sqliteTable('Work_Product', {
  idWorkProduct: integer('IDWorkProduct').primaryKey({ autoIncrement: true }),
  idWork: integer('IDWork').notNull().references(() => workWork.idWork, { onDelete: 'cascade' }),
  idProduct: integer('IDProduct').notNull(),
  qty: real('Qty').default(1.0),
  pRate: real('PRate').default(0.0),
  mRate: real('M_Rate').default(0.0),
  pAmount: real('PAmount').default(0.0),
}, (table) => ({
  workIdx: index('idx_Work_Product_IDWork').on(table.idWork),
  productIdx: index('idx_Work_Product_IDProduct').on(table.idProduct),
}))

// ── Inferred Types ─────────────────────────────────────────────────────────────────────

// Lookup tables
export type WorkStatus = typeof workStatus.$inferSelect
export type NewWorkStatus = typeof workStatus.$inferInsert

export type WorkStage = typeof workStage.$inferSelect
export type NewWorkStage = typeof workStage.$inferInsert

export type WorkCategory = typeof workCategory.$inferSelect
export type NewWorkCategory = typeof workCategory.$inferInsert

export type WorkDescription = typeof workDescription.$inferSelect
export type NewWorkDescription = typeof workDescription.$inferInsert

// Main table
export type WorkWork = typeof workWork.$inferSelect
export type NewWorkWork = typeof workWork.$inferInsert

// Related tables
export type WorkCash = typeof workCash.$inferSelect
export type NewWorkCash = typeof workCash.$inferInsert

export type WorkExpCash = typeof workExpCash.$inferSelect
export type NewWorkExpCash = typeof workExpCash.$inferInsert

export type WorkWorkSub = typeof workWorkSub.$inferSelect
export type NewWorkWorkSub = typeof workWorkSub.$inferInsert

export type WorkWorkExpense = typeof workWorkExpense.$inferSelect
export type NewWorkWorkExpense = typeof workWorkExpense.$inferInsert

export type WorkProduct = typeof workProduct.$inferSelect
export type NewWorkProduct = typeof workProduct.$inferInsert

export type WorkPayment = typeof workPayment.$inferSelect
export type NewWorkPayment = typeof workPayment.$inferInsert

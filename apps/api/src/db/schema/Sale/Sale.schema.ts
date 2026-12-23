//#region src/db/schema/Sale/Sale.schema.ts
/**
 * Sale_Sale table schema — Sales orders domain (Work_* pattern).
 * - Sale_Sale → Com_Main (Sale_Amount/Discount/Vat/SaleCost/Sale_Paid/Exp/ExpPaid)
 * - Sale_SaleSub → Sale_Sale (Sale_Amount/Discount/Vat/SaleCost)
 * - Sale_SaleExp → Sale_Sale + Com_MainCash.Sale_ExpPaid + Sale_SaleExpCash (append-only log)
 * - Sale_SalePayment → Sale_Sale + Com_MainCash.Sale_Cash + Sale_SalePaymentCash (append-only log)
 */
//#endregion

import {
  integer,
  sqliteTable,
  text,
  real,
  index,
} from 'drizzle-orm/sqlite-core'

// ── Lookup Table ─────────────────────────────────────────────────────────────────────

// Com Status - Status of sale orders (shared)
export const comStatus = sqliteTable('Com_Status', {
  idStatus: integer('IDStatus').primaryKey({ autoIncrement: true }),
  label: text('Label').notNull(),
  description: text('Description'),
  sortOrder: integer('SortOrder').notNull().default(0),
})

// ── Core Entity ───────────────────────────────────────────────────────────────────────

// Sale - Main sale table (order matches BaseTables/Sale.sql: Bill_No → IDD → IDPaid → IDCustomer → IDLogin → IDProducer…)
export const saleSale = sqliteTable('Sale_Sale', {
  idSale: integer('IDSale').primaryKey({ autoIncrement: true }),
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
  saleAmount: real('Sale_Amount').default(0.0),
  vatAmount: real('Vat_Amount').default(0.0),
  discount: real('Discount').default(0.0),
  finalAmount: real('Final_Amount').default(0.0),
  salePaid: real('Sale_Paid').default(0.0),
  saleCredit: real('Sale_Credit').default(0.0),
  saleExp: real('Sale_Exp').default(0.0),
  saleExpPaid: real('Sale_ExpPaid').default(0.0),
  cashOut: real('CashOut').default(0.0),
  saleCost: real('SaleCost').default(0.0),
  lock: integer('Lock').default(0),
  dateOrder: integer('Date_Order').default(0),
  pending: integer('Pending').default(0),
  refunded: integer('Refunded').default(0),
  finalized: integer('Finalized').default(0),
  pay: integer('Pay').default(0),
}, (table) => ({
  iddIdx: index('idx_Sale_Sale_IDD').on(table.idd),
  paidIdx: index('idx_Sale_Sale_IDPaid').on(table.idPaid),
  customerIdx: index('idx_Sale_Sale_IDCustomer').on(table.idCustomer),
  statusIdx: index('idx_Sale_Sale_IDStatus').on(table.idStatus),
}))

// ── Related Entities ───────────────────────────────────────────────────────────────────

// Sale Payment - Payment records for sale (referenced by Sale_SalePaymentCash)
export const saleSalePayment = sqliteTable('Sale_SalePayment', {
  idSalePayment: integer('IDSalePayment').primaryKey({ autoIncrement: true }),
  idSale: integer('IDSale').notNull().references(() => saleSale.idSale),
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
  saleIdx: index('idx_Sale_SalePayment_IDSale').on(table.idSale),
}))

// Sale Cash - per-payment cash (Day/Cash log, split from Sale_ExpPaid)
export const saleSalePaymentCash = sqliteTable('Sale_SalePaymentCash', {
  idSalePaymentCash: integer('IDSalePaymentCash').primaryKey({ autoIncrement: true }),
  idSalePayment: integer('IDSalePayment').notNull().references(() => saleSalePayment.idSalePayment, { onDelete: 'cascade' }),
  idd: integer('IDD').notNull(),
  idUpdate: integer('IDUpdate').notNull(),
  idPaid: integer('IDPaid').notNull(),
  idLogin: integer('IDLogin').notNull(),
  idCashier: integer('IDCashier').notNull(),
  sale_Cash: real('Sale_Cash').default(0.0),
}, (table) => ({
  salePaymentIdx: index('idx_Sale_SalePaymentCash_IDSalePayment').on(table.idSalePayment),
  iddIdx: index('idx_Sale_SalePaymentCash_IDD').on(table.idd),
  paidIdx: index('idx_Sale_SalePaymentCash_IDPaid').on(table.idPaid),
  loginIdx: index('idx_Sale_SalePaymentCash_IDLogin').on(table.idLogin),
  cashierIdx: index('idx_Sale_SalePaymentCash_IDCashier').on(table.idCashier),
}))

// Sale Expense - Multiple expenses per sale
export const saleSaleExp = sqliteTable('Sale_SaleExp', {
  idSaleExpense: integer('IDSaleExpense').primaryKey({ autoIncrement: true }),
  idSale: integer('IDSale').notNull().references(() => saleSale.idSale),
  idd: integer('IDD').notNull(),
  idPaid: integer('IDPaid').notNull(),
  idLogin: integer('IDLogin').notNull().default(0),
  idCashier: integer('IDCashier').notNull().default(10),
  idSupplier: integer('IDSupplier').notNull(),
  expDescription: text('ExpDescription'),
  sale_Exp: real('Sale_Exp').default(0.0),
  sale_ExpPaid: real('Sale_ExpPaid').default(0.0),
}, (table) => ({
  saleIdx: index('idx_Sale_SaleExp_IDSale').on(table.idSale),
  supplierIdx: index('idx_Sale_SaleExp_IDSupplier').on(table.idSupplier),
}))

// Sale ExpCash - per-expense paid (Day/Cash log)
export const saleSaleExpCash = sqliteTable('Sale_SaleExpCash', {
  idSaleExpCash: integer('IDSaleExpCash').primaryKey({ autoIncrement: true }),
  idSaleExpense: integer('IDSaleExpense').notNull().references(() => saleSaleExp.idSaleExpense, { onDelete: 'cascade' }),
  idd: integer('IDD').notNull(),
  idUpdate: integer('IDUpdate').notNull(),
  idPaid: integer('IDPaid').notNull(),
  idLogin: integer('IDLogin').notNull(),
  idCashier: integer('IDCashier').notNull(),
  sale_ExpPaid: real('Sale_ExpPaid').default(0.0),
}, (table) => ({
  saleExpenseIdx: index('idx_Sale_SaleExpCash_IDSaleExpense').on(table.idSaleExpense),
  iddIdx: index('idx_Sale_SaleExpCash_IDD').on(table.idd),
  paidIdx: index('idx_Sale_SaleExpCash_IDPaid').on(table.idPaid),
}))

// Sale Sub - Sub-items for sale orders
export const saleSaleSub = sqliteTable('Sale_SaleSub', {
  idSaleSub: integer('IDSaleSub').primaryKey({ autoIncrement: true }),
  idSale: integer('IDSale').notNull().references(() => saleSale.idSale, { onDelete: 'cascade' }),
  idProduct: integer('IDProduct').notNull(),
  code: text('Code'),
  qty: real('Qty').default(1.0),
  rate: real('Rate').default(0.0),
  amountSub: real('AmountSub').default(0.0),
  discountSub: real('DiscountSub').default(0.0),
  vatSub: real('VatSub').default(0.0),
  vAmountSub: real('VAmountSub').default(0.0),
  tAmountSub: real('TAmountSub'),
  pAmountSub: real('PAmountSub').default(0.0),
  saleCostSub: real('SaleCostSub').default(0.0),
  bQty: real('B_Qty').default(0.0),
  wQty: real('W_Qty').default(0.0),
  retQty: real('Ret_Qty').default(0.0),
}, (table) => ({
  saleIdx: index('idx_Sale_SaleSub_IDSale').on(table.idSale),
  productIdx: index('idx_Sale_SaleSub_IDProduct').on(table.idProduct),
}))

// ── Inferred Types ─────────────────────────────────────────────────────────────────────

// Lookup table
export type ComStatus = typeof comStatus.$inferSelect
export type NewComStatus = typeof comStatus.$inferInsert

// Main table
export type SaleSale = typeof saleSale.$inferSelect
export type NewSaleSale = typeof saleSale.$inferInsert

// Related tables
export type SaleSalePaymentCash = typeof saleSalePaymentCash.$inferSelect
export type NewSaleSalePaymentCash = typeof saleSalePaymentCash.$inferInsert

export type SaleSaleExpCash = typeof saleSaleExpCash.$inferSelect
export type NewSaleSaleExpCash = typeof saleSaleExpCash.$inferInsert

export type SaleSaleSub = typeof saleSaleSub.$inferSelect
export type NewSaleSaleSub = typeof saleSaleSub.$inferInsert

export type SaleSaleExp = typeof saleSaleExp.$inferSelect
export type NewSaleSaleExp = typeof saleSaleExp.$inferInsert

export type SaleSalePayment = typeof saleSalePayment.$inferSelect
export type NewSaleSalePayment = typeof saleSalePayment.$inferInsert

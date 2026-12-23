//#region src/db/schema/Auth.schema.ts
/**
 * This file defines the database schema for the User table (Auth_User), including:
 * - Table definition with columns for IDUser, username, password, fullName, role, etc.
 * - Foreign key references to Com_Resources and SwMenuGroup tables
 * - Inferred TypeScript types for User and NewUser
 */
//#endregion

import { sql } from 'drizzle-orm'
import {integer, real, sqliteTable, text,} from 'drizzle-orm/sqlite-core'
import { SwMenuGroup } from './Switchboard.schema'

// ── Tables ─────────────────────────────────────────────────────────────────────

// User table for authentication
export const users = sqliteTable('Auth_User', {
  IDUser:    integer('IDUser').primaryKey({ autoIncrement: true }),
  username:  text('username').notNull().unique(), // Unique username for login
  password:  text('password').notNull(), // Bcrypt hashed password
  fullName:  text('full_name'), // User's display name
  role:      text('role').notNull().default('user'), // User role: 'admin' or 'user'
  idLogin: integer('IDLogin').notNull().default(10),
  idDate: integer('IDDate').default(0),
  idd: integer('IDD').default(0),
  idPaid: integer('IDPaid').default(0),
  idp: integer('IDP'),
  idProducer: integer('IDProducer').notNull().default(11),
  idDirector: integer('IDDirector').notNull().default(10),
  idCashier: integer('IDCashier').notNull().default(10),
  idDepositor: integer('IDDepositor'),
  idWork: integer('IDWork').default(0),
  idCustomerWork: integer('IDCustomerWork').default(0),
  idDSale: integer('IDDSale').default(0),
  menuGroupId: integer('MenuGroupID').notNull().default(1).references(() => SwMenuGroup.IDGroup), // Foreign key to sw_menu-group, default value 1
  createdAt: text('created_at').default(sql`(datetime('now'))`), // Account creation timestamp
  updatedAt: text('updated_at').default(sql`(datetime('now'))`), // Last update timestamp
  lock: integer('Lock').default(0),
  idBatch: integer('IDBatch').notNull().default(1),
  companyName: text('CompanyName'),
  trn: text('TRN'),
  companyAddress: text('Company_Address'),
  idPay: integer('IDPay'),
  pid: integer('PID').default(0),
  idDPurchase: integer('IDDPurchase').default(0),
  idOpenStock: integer('IDOpenStock').default(0),
  idCorrection: integer('IDCorrection').default(0),
  idDamage: integer('IDDamage').default(0),
  tValue: integer('TValue').default(0),
  switchIDMain: integer('SwitchIDMain').default(0),
  dailyDValue: integer('Daily_DValue').default(0),
  assetDValue: integer('Asset_DValue').default(0),
  expenseDValue: integer('Expense_DValue').default(0),
  idComSupplier: integer('IDComSupplier').default(0),
  idSaleCustomer: integer('IDSaleCustomer').default(0),
  idSaleSupplier: integer('IDSaleSupplier').default(0),
  idProduct: integer('IDProduct').default(0),
  idCategory: integer('IDCategory').default(0),
  idItem: integer('IDItem').default(0),
  company: text('Company'),
  model: text('Model'),
  type: text('Type'),
  code: text('Code'),
  vat: real('Vat').default(0),
  tax: integer('Tax'),
  focTax: integer('FOC_Tax'),
  inBox: integer('IN_Box').default(1),
  rsQty: integer('RS_Qty').default(1),
  wsQty: integer('WS_Qty').default(1),
  idOrder: integer('IDOrder').default(1),
  orderQty: integer('Order_Qty').default(1),
  reqQty: integer('Req_Qty').default(1),
  idb01: integer('IDB01').default(0),
  idb02: integer('IDB02').default(0),
  idb03: integer('IDB03').default(0),
  idCapAsset: integer('IDCapAsset').default(0),
  idCapExpense: integer('IDCapExpense').default(0),
  idCapEquity: integer('IDCapEquity').default(0),
  idCapInvestor: integer('IDCapInvestor').default(0),
  idCapPartner: integer('IDCapPartner').default(0),
  idCapDepositor: integer('IDCapDepositor').default(0),
  idExpDaily: integer('IDExpDaily').default(0),
  idExpMonthly: integer('IDExpMonthly').default(0),
  idExpMonthlyPaid: integer('IDExpMonthlyPaid').default(0),
  idExpYearly: integer('IDExpYearly').default(0),
  idSale: integer('IDSale').default(0),
  idSalePurchase: integer('IDSalePurchase').default(0),
  idWorkPurchase: integer('IDWorkPurchase').default(0),
  idBulkSale: integer('IDBulkSale').default(0),
  idDBulkPurchase: integer('IDDBulkPurchase').default(0),
  idTempSale: integer('IDTempSale').default(0),
  xRate: real('XRate').default(0),
  xFees: real('XFees').default(0),
  preIDD: integer('PreIDD').default(0),
  iddFrom: integer('IDDFrom').default(0),
  iddTo: integer('IDDTo').default(0),
  fullBack: integer('Full_Back').default(0),
  diffBack: integer('DIFF_Back').default(0),
  logBack: integer('LOG_Back').default(0),
  tempYear: text('Temp_Year'),
  tempQuarter: text('Temp_Quarter'),
  tempMonth: text('Temp_Month'),
  tempDate: text('Temp_Date'),
  cashSouObject: text('CashSouObject'),
  totalSouObject: text('TotalSouObject'),
})

// ── Inferred types ─────────────────────────────────────────────────────────────

// User type (selected from database)
export type User    = typeof users.$inferSelect

// NewUser type (for inserting into database)
export type NewUser = typeof users.$inferInsert

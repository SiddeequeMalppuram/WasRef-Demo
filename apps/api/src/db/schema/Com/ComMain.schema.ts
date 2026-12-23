//#region src/db/schema/Com/ComMain.schema.ts
/**
 * This file defines the database schema for the Com_Main table, including:
 * - Table definition with columns for date-based identifiers and financial totals
 * - Used for aggregating daily work order and payment data
 */
//#endregion

import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core'

// Com_Main table - Daily summary table for work orders and payments
export const comMain = sqliteTable('Com_Main', {
  // Primary key
  idMain: integer('IDMain').primaryKey({ autoIncrement: true }),
  // Date key in YYYYMMDD format (INTEGER like 20260101) — UNIQUE 1 row per day
  idDate: integer('IDDate').notNull().unique(),
  // Derived hierarchy keys (from IDDate)
  idWeek: integer('IDWeek'),     // YYYYMMW e.g. 2026011 = 2026-01 week 1 (Sat-start: 03/01 Sat→2026012, 10/01→2026013)
  idMonth: integer('IDMonth'),   // YYYYMM e.g. 202601
  idDateF: integer('IDDateF'),   // YYYYMMDD first day of month e.g. 20260101
  idDateL: integer('IDDateL'),   // YYYYMMDD last day of month e.g. 20260131
  idQuarter: integer('IDQuarter'), // YYYYQ e.g. 20261 = 2026 Q1
  idYear: integer('IDYear'),     // YYYY e.g. 2026

  // Financial totals - Capital
  cap_Debit: real('Cap_Debit').default(0),
  cap_DebitExpense: real('Cap_DebitExpense').default(0),
  cap_DebitPaid: real('Cap_DebitPaid').default(0),
  cap_Credit: real('Cap_Credit').default(0),
  cap_CreditIncome: real('Cap_CreditIncome').default(0),
  cap_CreditPaid: real('Cap_CreditPaid').default(0),
  cap_Asset: real('Cap_Asset').default(0),
  cap_AssetVat: real('Cap_AssetVat').default(0),
  cap_AssetPaid: real('Cap_AssetPaid').default(0),
  cap_Expense: real('Cap_Expense').default(0),
  cap_ExpenseVat: real('Cap_ExpenseVat').default(0),
  cap_ExpensePaid: real('Cap_ExpensePaid').default(0),
  cap_Income: real('Cap_Income').default(0),
  cap_IncomeVat: real('Cap_IncomeVat').default(0),
  cap_IncomePaid: real('Cap_IncomePaid').default(0),
  stake_Invest: real('Stake_Invest').default(0),
  stake_InvestWithdrawal: real('Stake_InvestWithdrawal').default(0),
  stake_InvestorProfit: real('Stake_InvestorProfit').default(0),
  stake_PartnerProfit: real('Stake_PartnerProfit').default(0),
  stake_OwnerProfit: real('Stake_OwnerProfit').default(0),
  stake_Paid: real('Stake_Paid').default(0),
  cash_DepositIN: real('Cash_DepositIN').default(0),
  cash_DepositOut: real('Cash_DepositOut').default(0),
  emp_Salary: real('Emp_Salary').default(0),
  emp_OverTime: real('Emp_OverTime').default(0),
  emp_Old_Balance: real('Emp_Old_Balance').default(0),
  emp_Extra: real('Emp_Extra').default(0),
  emp_Producer: real('Emp_Producer').default(0),
  emp_Director: real('Emp_Director').default(0),
  emp_Executor: real('Emp_Executor').default(0),
  emp_Helper: real('Emp_Helper').default(0),
  emp_Commission: real('Emp_Commission').default(0),
  emp_Paid: real('Emp_Paid').default(0),
  
  // Financial totals - Expenses
  exp_Daily: real('Exp_Daily').default(0),
  exp_DailyVat: real('Exp_DailyVat').default(0),
  exp_DailyPaid: real('Exp_DailyPaid').default(0),
  exp_Monthly: real('Exp_Monthly').default(0),
  exp_MonthlyVat: real('Exp_MonthlyVat').default(0),
  exp_MonthlyPaid: real('Exp_MonthlyPaid').default(0),
  exp_Yearly: real('Exp_Yearly').default(0),
  exp_YearlyVat: real('Exp_YearlyVat').default(0),
  exp_YearlyPaid: real('Exp_YearlyPaid').default(0),
  
  // Financial totals - Production
  prod_OpenStock: real('Prod_OpenStock').default(0),
  prod_OpenStockPaid: real('Prod_OpenStockPaid').default(0),
  prod_Damage: real('Prod_Damage').default(0),
  prod_DamagePaid: real('Prod_DamagePaid').default(0),
  prod_Correction: real('Prod_Correction').default(0),
  prod_CorrectionPaid: real('Prod_CorrectionPaid').default(0),
  
  // Financial totals - Sales
  sale_Sale: real('Sale_Sale').default(0),
  sale_Cost: real('Sale_SaleCost').default(0),
  sale_Vat: real('Sale_SaleVat').default(0),
  // sale_VatPaid: real('Sale_SaleVatPaid').default(0), // Removed — 0004_drop_vat_paid_columns
  sale_SalePaid: real('Sale_SalePaid').default(0),
  sale_Exp: real('Sale_SaleExp').default(0),
  sale_ExpPaid: real('Sale_SaleExpPaid').default(0),
  sale_Purchase: real('Sale_Purchase').default(0),
  sale_PurchaseFOC: real('Sale_PurchaseFOC').default(0),
  sale_PurchaseVat: real('Sale_PurchaseVat').default(0),
  sale_PurchasePaid: real('Sale_PurchasePaid').default(0),
  sale_PurchaseExp: real('Sale_PurchaseExp').default(0),
  sale_PurchaseExpPaid: real('Sale_PurchaseExpPaid').default(0),
  bulk_Purchase: real('Bulk_Purchase').default(0),
  bulk_PurchaseVat: real('Bulk_PurchaseVat').default(0),
  bulk_PurchasePaid: real('Bulk_PurchasePaid').default(0),
  
  // Financial totals - Production (Bulk)
  bulk_Prod_OpenStock: real('Bulk_ProdOpenStock').default(0),
  bulk_Prod_OpenStockPaid: real('Bulk_ProdOpenStockPaid').default(0),
  bulk_Prod_Correction: real('Bulk_ProdCorrection').default(0),
  bulk_Prod_CorrectionPaid: real('Bulk_ProdCorrectionPaid').default(0),
  
  // Financial totals - Work
  work_Work: real('Work_Work').default(0),
  work_WorkCost: real('Work_WorkCost').default(0),
  work_WorkVat: real('Work_WorkVat').default(0),
  // work_WorkVatPaid: real('Work_WorkVatPaid').default(0), // Removed — 0004_drop_vat_paid_columns
  work_WorkPaid: real('Work_WorkPaid').default(0),
  work_WorkExp: real('Work_WorkExp').default(0),
  work_WorkExpPaid: real('Work_WorkExpPaid').default(0),
  
  // Financial totals - Bulk
  bulk_Sale: real('Bulk_Sale').default(0),
  bulk_SaleCost: real('Bulk_SaleCost').default(0),
  bulk_SaleVat: real('Bulk_SaleVat').default(0),
  // bulk_SaleVatPaid: real('Bulk_SaleVatPaid').default(0), // Removed — 0004_drop_vat_paid_columns
  bulk_SalePaid: real('Bulk_SalePaid').default(0),
  bulk_SaleExp: real('Bulk_SaleExp').default(0),
  bulk_SaleExpPaid: real('Bulk_SaleExpPaid').default(0),
  
  // Generated columns for date formatting (derived from IDDate)
  date: text('Date'),  // Generated: DD/MM/YYYY e.g. 15/01/2026
  sDate: text('SDate'),  // Generated: DD/MM/YY e.g. 15/01/26
  week: integer('Week'),  // Generated: 1-7 Sat=1 (Sat 1, Sun 2 … Fri 7)
  wDay: text('WDay'),  // Generated: Sat..Fri abbrev (Sat, Sun, Mon, Tue, Wed, Thu, Fri)
  month: text('Month'),  // Generated: MM/YYYY e.g. 01/2026
  mDay: text('MDay'),  // Generated: DD/MM e.g. 15/01
})

// ComMain type (selected from database)
export type ComMain = typeof comMain.$inferSelect

// NewComMain type (for inserting into database)
export type NewComMain = typeof comMain.$inferInsert

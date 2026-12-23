//#region apps/api/src/slices/Total/TotalExp/TotalExp.handlers.ts
/**
 * Expense-specific handlers covering 4 sub-domains.
 *
 * Provides:
 * - getExpensesDayDetail(idDate): unified day-level query across all 4 types
 * - Daily: getExpDailyDetail, updateExpDaily, sub CRUD, cash CRUD
 * - Monthly: getExpMonthlyDetail, updateExpMonthly, overtime CRUD, paid CRUD
 * - Yearly: getExpYearlyDetail, updateExpYearly, sub CRUD, cash CRUD
 * - Lookups: categories, descriptions per sub-domain
 *
 * All queries use raw SQL (client.execute).
 */
//#endregion

import { client } from '../../../db/dbcontext.js'
import { toNumber, formatDateFromIDDate, getDayOfWeek } from '../Total.handlers.js'
import type {
  ExpItemDTO,
  ExpensesDetailDTO,
  ExpDailyDetailDTO,
  UpdateExpDailyInput,
  ExpDailySubDetailDTO,
  CreateExpDailySubInput,
  UpdateExpDailySubInput,
  ExpDailyCashDTO,
  CreateExpDailyCashInput,
  UpdateExpDailyCashInput,
  ExpMonthlyDetailDTO,
  UpdateExpMonthlyInput,
  ExpMonthlySubDetailDTO,
  CreateExpMonthlySubInput,
  UpdateExpMonthlySubInput,
  ExpMonthlyCashDTO,
  CreateExpMonthlyCashInput,
  UpdateExpMonthlyCashInput,
  ExpYearlyDetailDTO,
  UpdateExpYearlyInput,
  ExpYearlySubDetailDTO,
  CreateExpYearlySubInput,
  UpdateExpYearlySubInput,
  ExpYearlyCashDTO,
  CreateExpYearlyCashInput,
  UpdateExpYearlyCashInput,
} from './TotalExp.types.js'

// ── Helpers ─────────────────────────────────────────────────────────────────────────

function formatDate(idd: number): string {
  const str = String(idd)
  if (str.length !== 8) return str
  return `${str.slice(6, 8)}/${str.slice(4, 6)}/${str.slice(0, 4)}`
}

async function getDateHeader(idDate: number) {
  return {
    idDate,
    date: formatDateFromIDDate(idDate),
    wDay: getDayOfWeek(idDate),
  }
}

// ── Unified Day-Detail ─────────────────────────────────────────────────────────────

export async function getExpensesDayDetail(idDate: number): Promise<ExpensesDetailDTO> {
  const header = await getDateHeader(idDate)

  // Query all 3 types in parallel
  const [dailyRows, monthlyRows, yearlyRows] = await Promise.all([
    client.execute({
      sql: `SELECT d.IDDaily, d.IDD, d.Amount, d.Discount, d.Total, d.Paid, d.Balance, d.VAT, d.VAmount, d.Finalized,
                   COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS PartyName
            FROM Exp_Daily d
            LEFT JOIN Com_Supplier s ON d.IDSupplier = s.IDSupplier
            WHERE d.IDD = ?`,
      args: [idDate],
    }),
    client.execute({
      sql: `SELECT s.IDMonthlySub AS IDMonthly, s.IDD, s.AmountSub AS Amount, s.DiscountSub AS Discount,
                   s.PaidSub AS Paid, s.VAT, s.VAmountSub AS VAmount, s.Finalized,
                   COALESCE(sp.SupplierName, sp.FirstName || ' ' || COALESCE(sp.LastName, '')) AS PartyName
            FROM Exp_MonthlySub s
            LEFT JOIN Com_Supplier sp ON s.IDSupplier = sp.IDSupplier
            WHERE s.IDD = ?`,
      args: [idDate],
    }),
    client.execute({
      sql: `SELECT s.IDYearlySub AS IDYearly, s.IDD, s.AmountSub AS Amount, s.DiscountSub AS Discount,
                   s.PaidSub AS Paid, s.VAT, s.VAmountSub AS VAmount, s.Finalized,
                   COALESCE(sp.SupplierName, sp.FirstName || ' ' || COALESCE(sp.LastName, '')) AS PartyName
            FROM Exp_YearlySub s
            LEFT JOIN Com_Supplier sp ON s.IDSupplier = sp.IDSupplier
            WHERE s.IDD = ?`,
      args: [idDate],
    }),
  ])

  const items: ExpItemDTO[] = [
    ...(dailyRows.rows ?? []).map((r: Record<string, unknown>) => ({
      type: 'daily' as const,
      id: toNumber(r.IDDaily),
      idd: toNumber(r.IDD),
      partyName: String(r.PartyName ?? ''),
      amount: toNumber(r.Amount),
      discount: toNumber(r.Discount),
      paid: toNumber(r.Paid),
      vat: toNumber(r.VAT),
      vAmount: toNumber(r.VAmount),
      finalized: toNumber(r.Finalized),
    })),
    ...(monthlyRows.rows ?? []).map((r: Record<string, unknown>) => ({
      type: 'monthly' as const,
      id: toNumber(r.IDMonthly),
      idd: toNumber(r.IDD),
      partyName: String(r.PartyName ?? ''),
      amount: toNumber(r.Amount),
      discount: toNumber(r.Discount),
      paid: toNumber(r.Paid),
      vat: toNumber(r.VAT),
      vAmount: toNumber(r.VAmount),
      finalized: toNumber(r.Finalized),
    })),
    ...(yearlyRows.rows ?? []).map((r: Record<string, unknown>) => ({
      type: 'yearly' as const,
      id: toNumber(r.IDYearly),
      idd: toNumber(r.IDD),
      partyName: String(r.PartyName ?? ''),
      amount: toNumber(r.Amount ?? r.TAM),
      discount: toNumber(r.Discount),
      paid: toNumber(r.Paid),
      vat: toNumber(r.VAT),
      vAmount: toNumber(r.VAmount),
      finalized: toNumber(r.Finalized),
    })),
  ]

  return { ...header, items }
}

// ═══════════════════════════════════════════════════════════════════════════════════
//  EXP_DAILY HANDLERS
// ═══════════════════════════════════════════════════════════════════════════════════

// ── Daily Detail ──────

function mapRowToExpDailyDetailDTO(row: Record<string, unknown>): ExpDailyDetailDTO {
  return {
    idDaily: toNumber(row.IDDaily),
    idd: toNumber(row.IDD),
    iddFormatted: formatDate(toNumber(row.IDD)),
    idPaid: toNumber(row.IDPaid),
    idLogin: toNumber(row.IDLogin),
    loginName: String(row.LoginName ?? ''),
    idCashier: toNumber(row.IDCashier),
    cashierName: String(row.CashierName ?? ''),
    idSupplier: toNumber(row.IDSupplier),
    supplierName: String(row.SupplierName ?? ''),
    billNo: row.Bill_No != null ? String(row.Bill_No) : null,
    amount: toNumber(row.Amount),
    vAmount: toNumber(row.VAmount),
    discount: toNumber(row.Discount),
    total: toNumber(row.Total),
    paid: toNumber(row.Paid),
    balance: toNumber(row.Balance),
    vat: toNumber(row.VAT),
    finalized: toNumber(row.Finalized),
    pending: toNumber(row.Pending),
    return_: toNumber(row.Return),
    pay: toNumber(row.Pay),
  }
}

export async function getExpDailyDetail(idDaily: number): Promise<ExpDailyDetailDTO> {
  const result = await client.execute({
    sql: `SELECT d.*, COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS SupplierName, l.username AS LoginName, cs.username AS CashierName
          FROM Exp_Daily d
          LEFT JOIN Com_Supplier s ON d.IDSupplier = s.IDSupplier
          LEFT JOIN \`Auth_User\` l ON d.IDLogin = l.IDUser
          LEFT JOIN \`Auth_User\` cs ON d.IDCashier = cs.IDUser
          WHERE d.IDDaily = ?`,
    args: [idDaily],
  })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Daily expense ${idDaily} not found`)
  return mapRowToExpDailyDetailDTO(row)
}

export async function updateExpDaily(idDaily: number, input: UpdateExpDailyInput): Promise<ExpDailyDetailDTO> {
  const setClauses: string[] = []
  const args: unknown[] = []
  if (input.idd !== undefined) { setClauses.push('IDD = ?'); args.push(input.idd) }
  if (input.idPaid !== undefined) { setClauses.push('IDPaid = ?'); args.push(input.idPaid) }
  if (input.idSupplier !== undefined) { setClauses.push('IDSupplier = ?'); args.push(input.idSupplier) }
  if (input.vat !== undefined) { setClauses.push('VAT = ?'); args.push(input.vat) }
  if (input.amount !== undefined) { setClauses.push('Amount = ?'); args.push(input.amount) }
  if (input.vAmount !== undefined) { setClauses.push('VAmount = ?'); args.push(input.vAmount) }
  if (input.discount !== undefined) { setClauses.push('Discount = ?'); args.push(input.discount) }
  if (input.total !== undefined) { setClauses.push('Total = ?'); args.push(input.total) }
  if (input.paid !== undefined) { setClauses.push('Paid = ?'); args.push(input.paid) }
  if (input.balance !== undefined) { setClauses.push('Balance = ?'); args.push(input.balance) }
  if (input.finalized !== undefined) { setClauses.push('Finalized = ?'); args.push(input.finalized) }
  if (setClauses.length === 0) throw new Error('No fields to update')
  args.push(idDaily)
  await client.execute({ sql: `UPDATE Exp_Daily SET ${setClauses.join(', ')} WHERE IDDaily = ?`, args })
  return getExpDailyDetail(idDaily)
}

// ── Daily Sub CRUD ──────

function mapRowToExpDailySubDTO(row: Record<string, unknown>): ExpDailySubDetailDTO {
  return {
    idDailySub: toNumber(row.IDDailySub),
    idDaily: toNumber(row.IDDaily),
    idDescriptionSub: toNumber(row.IDDescriptionSub),
    descriptionName: String(row.DescriptionName ?? ''),
    vatSub: toNumber(row.VatSub),
    vAmountSub: toNumber(row.VAmountSub),
    qty: toNumber(row.Qty),
    rate: toNumber(row.Rate),
    amountSub: toNumber(row.AmountSub),
  }
}

async function getExpDailySubDetail(idDailySub: number): Promise<ExpDailySubDetailDTO> {
  const result = await client.execute({
    sql: `SELECT s.*, d.DescriptionSub AS DescriptionName FROM Exp_DailySub s
          LEFT JOIN Exp_DailyDescriptionSub d ON s.IDDescriptionSub = d.IDDescriptionSub
          WHERE s.IDDailySub = ?`,
    args: [idDailySub],
  })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Daily sub ${idDailySub} not found`)
  return mapRowToExpDailySubDTO(row)
}

export async function getExpDailySubs(idDaily: number): Promise<ExpDailySubDetailDTO[]> {
  const result = await client.execute({
    sql: `SELECT s.*, d.DescriptionSub AS DescriptionName FROM Exp_DailySub s
          LEFT JOIN Exp_DailyDescriptionSub d ON s.IDDescriptionSub = d.IDDescriptionSub
          WHERE s.IDDaily = ? ORDER BY s.IDDailySub ASC`,
    args: [idDaily],
  })
  return (result.rows ?? []).map((r) => mapRowToExpDailySubDTO(r))
}

export async function createExpDailySub(input: CreateExpDailySubInput): Promise<ExpDailySubDetailDTO> {
  await client.execute({
    sql: `INSERT INTO Exp_DailySub (IDDaily, IDDescriptionSub, Qty, Rate, AmountSub, VatSub, VAmountSub)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [input.idDaily, input.idDescriptionSub, input.qty ?? 1, input.rate ?? 0, input.amountSub ?? 0, input.vatSub ?? 0, input.vAmountSub ?? 0],
  })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create daily sub')
  return getExpDailySubDetail(id)
}

export async function updateExpDailySub(idDailySub: number, input: UpdateExpDailySubInput): Promise<ExpDailySubDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idDescriptionSub !== undefined) { set.push('IDDescriptionSub = ?'); a.push(input.idDescriptionSub) }
  if (input.vatSub !== undefined) { set.push('VatSub = ?'); a.push(input.vatSub) }
  if (input.vAmountSub !== undefined) { set.push('VAmountSub = ?'); a.push(input.vAmountSub) }
  if (input.qty !== undefined) { set.push('Qty = ?'); a.push(input.qty) }
  if (input.rate !== undefined) { set.push('Rate = ?'); a.push(input.rate) }
  if (input.amountSub !== undefined) { set.push('AmountSub = ?'); a.push(input.amountSub) }
  if (set.length === 0) throw new Error('No fields to update')
  a.push(idDailySub)
  await client.execute({ sql: `UPDATE Exp_DailySub SET ${set.join(', ')} WHERE IDDailySub = ?`, args: a })
  return getExpDailySubDetail(idDailySub)
}

export async function deleteExpDailySub(idDailySub: number): Promise<void> {
  await client.execute({ sql: `DELETE FROM Exp_DailySub WHERE IDDailySub = ?`, args: [idDailySub] })
}

// ── Daily Cash CRUD ──────

function mapRowToExpDailyCashDTO(row: Record<string, unknown>): ExpDailyCashDTO {
  return {
    idDailyCash: toNumber(row.IDDailyCash),
    idDaily: toNumber(row.IDDaily),
    idLogin: toNumber(row.IDLogin),
    idCashier: toNumber(row.IDCashier),
    idPaid: toNumber(row.IDPaid),
    paid: toNumber(row.DailyPaid ?? row.Paid),
  }
}

export async function getExpDailyCash(idDaily: number): Promise<ExpDailyCashDTO[]> {
  const result = await client.execute({
    sql: `SELECT * FROM Exp_DailyCash WHERE IDDaily = ? ORDER BY IDDailyCash ASC`,
    args: [idDaily],
  })
  return (result.rows ?? []).map((r) => mapRowToExpDailyCashDTO(r))
}

export async function createExpDailyCash(input: CreateExpDailyCashInput): Promise<ExpDailyCashDTO> {
  await client.execute({
    sql: `INSERT INTO Exp_DailyCash (IDDaily, IDLogin, IDCashier, IDPaid, DailyPaid) VALUES (?, ?, ?, ?, ?)`,
    args: [input.idDaily, input.idLogin, input.idCashier, input.idPaid ?? 1, input.paid ?? 0],
  })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create daily cash')
  const result = await client.execute({ sql: `SELECT * FROM Exp_DailyCash WHERE IDDailyCash = ?`, args: [id] })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Created daily cash ${id} not found`)
  return mapRowToExpDailyCashDTO(row)
}

export async function updateExpDailyCash(id: number, input: UpdateExpDailyCashInput): Promise<ExpDailyCashDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.paid !== undefined) { set.push('DailyPaid = ?'); a.push(input.paid) }
  if (set.length === 0) throw new Error('No fields to update')
  a.push(id)
  await client.execute({ sql: `UPDATE Exp_DailyCash SET ${set.join(', ')} WHERE IDDailyCash = ?`, args: a })
  const result = await client.execute({ sql: `SELECT * FROM Exp_DailyCash WHERE IDDailyCash = ?`, args: [id] })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Daily cash ${id} not found`)
  return mapRowToExpDailyCashDTO(row)
}

export async function deleteExpDailyCash(id: number): Promise<void> {
  await client.execute({ sql: `DELETE FROM Exp_DailyCash WHERE IDDailyCash = ?`, args: [id] })
}

// ═══════════════════════════════════════════════════════════════════════════════════
//  EXP_MONTHLY HANDLERS (category/sub/cash — mirrors Exp_Daily)
// ═══════════════════════════════════════════════════════════════════════════════════

function mapRowToExpMonthlyDetailDTO(row: Record<string, unknown>): ExpMonthlyDetailDTO {
  return {
    idMonthly: toNumber(row.IDMonthly),
    idMonth: toNumber(row.IDMonth),
    idMonthFormatted: formatDate(Number(row.IDMonth) * 100 + 1).slice(0, 7),
    idLogin: toNumber(row.IDLogin),
    loginName: String(row.LoginName ?? ''),
    idCategory: toNumber(row.IDCategory),
    categoryName: String(row.CategoryName ?? ''),
    amount: toNumber(row.Amount),
    vAmount: toNumber(row.VAmount),
    discount: toNumber(row.Discount),
    total: toNumber(row.Total),
    paid: toNumber(row.Paid),
    balance: toNumber(row.Balance),
  }
}

export async function getExpMonthlyDetail(idMonthly: number): Promise<ExpMonthlyDetailDTO> {
  const result = await client.execute({
    sql: `SELECT m.*, c.Category AS CategoryName, l.username AS LoginName
          FROM Exp_Monthly m
          LEFT JOIN Exp_MonthlyCategory c ON m.IDCategory = c.IDCategory
          LEFT JOIN \`Auth_User\` l ON m.IDLogin = l.IDUser
          WHERE m.IDMonthly = ?`,
    args: [idMonthly],
  })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Monthly expense ${idMonthly} not found`)
  return mapRowToExpMonthlyDetailDTO(row)
}

export async function updateExpMonthly(idMonthly: number, input: UpdateExpMonthlyInput): Promise<ExpMonthlyDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idCategory !== undefined) { set.push('IDCategory = ?'); a.push(input.idCategory) }
  if (input.amount !== undefined) { set.push('Amount = ?'); a.push(input.amount) }
  if (input.vAmount !== undefined) { set.push('VAmount = ?'); a.push(input.vAmount) }
  if (input.discount !== undefined) { set.push('Discount = ?'); a.push(input.discount) }
  if (input.total !== undefined) { set.push('Total = ?'); a.push(input.total) }
  if (input.paid !== undefined) { set.push('Paid = ?'); a.push(input.paid) }
  if (input.balance !== undefined) { set.push('Balance = ?'); a.push(input.balance) }
  if (set.length === 0) throw new Error('No fields to update')
  a.push(idMonthly)
  await client.execute({ sql: `UPDATE Exp_Monthly SET ${set.join(', ')} WHERE IDMonthly = ?`, args: a })
  return getExpMonthlyDetail(idMonthly)
}

// ── Monthly Sub CRUD ──────

function mapRowToExpMonthlySubDTO(row: Record<string, unknown>): ExpMonthlySubDetailDTO {
  return {
    idMonthlySub: toNumber(row.IDMonthlySub),
    idMonthly: toNumber(row.IDMonthly),
    idd: toNumber(row.IDD),
    iddFormatted: formatDate(toNumber(row.IDD)),
    idPaid: toNumber(row.IDPaid),
    idCashier: toNumber(row.IDCashier),
    cashierName: String(row.CashierName ?? ''),
    idSupplier: toNumber(row.IDSupplier),
    supplierName: String(row.SupplierName ?? ''),
    idLogin: toNumber(row.IDLogin),
    billNo: row.Bill_No != null ? String(row.Bill_No) : null,
    idDescription: toNumber(row.IDDescription),
    descriptionName: String(row.DescriptionName ?? ''),
    vat: toNumber(row.VAT),
    amountSub: toNumber(row.AmountSub),
    vAmountSub: toNumber(row.VAmountSub),
    discountSub: toNumber(row.DiscountSub),
    totalSub: toNumber(row.TotalSub),
    paidSub: toNumber(row.PaidSub),
    balanceSub: toNumber(row.BalanceSub),
    finalized: toNumber(row.Finalized),
  }
}

export async function getExpMonthlySubs(idMonthly: number): Promise<ExpMonthlySubDetailDTO[]> {
  const result = await client.execute({
    sql: `SELECT s.*, d.Description AS DescriptionName,
                 COALESCE(sp.SupplierName, sp.FirstName || ' ' || COALESCE(sp.LastName, '')) AS SupplierName,
                 cs.ResourceName AS CashierName
          FROM Exp_MonthlySub s
          LEFT JOIN Exp_MonthlyDescription d ON s.IDDescription = d.IDDescription
          LEFT JOIN Com_Supplier sp ON s.IDSupplier = sp.IDSupplier
          LEFT JOIN Com_Resources cs ON s.IDCashier = cs.IDResources
          WHERE s.IDMonthly = ? ORDER BY s.IDMonthlySub ASC`,
    args: [idMonthly],
  })
  return (result.rows ?? []).map((r) => mapRowToExpMonthlySubDTO(r))
}

async function getExpMonthlySubDetail(idMonthlySub: number): Promise<ExpMonthlySubDetailDTO> {
  const result = await client.execute({
    sql: `SELECT s.*, d.Description AS DescriptionName,
                 COALESCE(sp.SupplierName, sp.FirstName || ' ' || COALESCE(sp.LastName, '')) AS SupplierName,
                 cs.ResourceName AS CashierName
          FROM Exp_MonthlySub s
          LEFT JOIN Exp_MonthlyDescription d ON s.IDDescription = d.IDDescription
          LEFT JOIN Com_Supplier sp ON s.IDSupplier = sp.IDSupplier
          LEFT JOIN Com_Resources cs ON s.IDCashier = cs.IDResources
          WHERE s.IDMonthlySub = ?`,
    args: [idMonthlySub],
  })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Monthly sub ${idMonthlySub} not found`)
  return mapRowToExpMonthlySubDTO(row)
}

export async function createExpMonthlySub(input: CreateExpMonthlySubInput): Promise<ExpMonthlySubDetailDTO> {
  await client.execute({
    sql: `INSERT INTO Exp_MonthlySub (IDMonthly, IDD, IDPaid, IDCashier, IDSupplier, IDLogin, Bill_No, IDDescription, VAT, AmountSub, VAmountSub, DiscountSub, TotalSub, PaidSub, BalanceSub, Finalized)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      input.idMonthly,
      input.idd,
      input.idPaid,
      input.idCashier ?? 1,
      input.idSupplier,
      input.idLogin ?? 1,
      input.billNo ?? null,
      input.idDescription,
      input.vat ?? 0,
      input.amountSub ?? 0,
      input.vAmountSub ?? 0,
      input.discountSub ?? 0,
      input.totalSub ?? 0,
      input.paidSub ?? 0,
      input.balanceSub ?? 0,
      input.finalized ?? 0,
    ],
  })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create monthly sub')
  return getExpMonthlySubDetail(id)
}

export async function updateExpMonthlySub(id: number, input: UpdateExpMonthlySubInput): Promise<ExpMonthlySubDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idPaid !== undefined) { set.push('IDPaid = ?'); a.push(input.idPaid) }
  if (input.idCashier !== undefined) { set.push('IDCashier = ?'); a.push(input.idCashier) }
  if (input.idSupplier !== undefined) { set.push('IDSupplier = ?'); a.push(input.idSupplier) }
  if (input.billNo !== undefined) { set.push('Bill_No = ?'); a.push(input.billNo) }
  if (input.idDescription !== undefined) { set.push('IDDescription = ?'); a.push(input.idDescription) }
  if (input.vat !== undefined) { set.push('VAT = ?'); a.push(input.vat) }
  if (input.amountSub !== undefined) { set.push('AmountSub = ?'); a.push(input.amountSub) }
  if (input.vAmountSub !== undefined) { set.push('VAmountSub = ?'); a.push(input.vAmountSub) }
  if (input.discountSub !== undefined) { set.push('DiscountSub = ?'); a.push(input.discountSub) }
  if (input.totalSub !== undefined) { set.push('TotalSub = ?'); a.push(input.totalSub) }
  if (input.paidSub !== undefined) { set.push('PaidSub = ?'); a.push(input.paidSub) }
  if (input.balanceSub !== undefined) { set.push('BalanceSub = ?'); a.push(input.balanceSub) }
  if (input.finalized !== undefined) { set.push('Finalized = ?'); a.push(input.finalized) }
  if (set.length === 0) throw new Error('No fields to update')
  a.push(id)
  await client.execute({ sql: `UPDATE Exp_MonthlySub SET ${set.join(', ')} WHERE IDMonthlySub = ?`, args: a })
  return getExpMonthlySubDetail(id)
}

export async function deleteExpMonthlySub(id: number): Promise<void> {
  await client.execute({ sql: `DELETE FROM Exp_MonthlySub WHERE IDMonthlySub = ?`, args: [id] })
}

// ── Monthly Cash CRUD ──────

function mapRowToExpMonthlyCashDTO(row: Record<string, unknown>): ExpMonthlyCashDTO {
  return {
    idMonthlyCash: toNumber(row.IDMonthlyCash),
    idMonthlySub: toNumber(row.IDMonthlySub),
    idd: toNumber(row.IDD),
    idUpdate: toNumber(row.IDUpdate),
    idPaid: toNumber(row.IDPaid),
    idLogin: toNumber(row.IDLogin),
    idCashier: toNumber(row.IDCashier),
    monthlyPaid: toNumber(row.MonthlyPaid),
  }
}

export async function getExpMonthlyCash(idMonthly: number): Promise<ExpMonthlyCashDTO[]> {
  const result = await client.execute({
    sql: `SELECT c.* FROM Exp_MonthlyCash c
          INNER JOIN Exp_MonthlySub s ON c.IDMonthlySub = s.IDMonthlySub
          WHERE s.IDMonthly = ? ORDER BY c.IDMonthlyCash ASC`,
    args: [idMonthly],
  })
  return (result.rows ?? []).map((r) => mapRowToExpMonthlyCashDTO(r))
}

export async function createExpMonthlyCash(input: CreateExpMonthlyCashInput): Promise<ExpMonthlyCashDTO> {
  await client.execute({
    sql: `INSERT INTO Exp_MonthlyCash (IDMonthlySub, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, MonthlyPaid)
          SELECT s.IDMonthlySub, s.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), ?, ?, ?, ?
          FROM Exp_MonthlySub s WHERE s.IDMonthlySub = ?`,
    args: [input.idPaid ?? 1, input.idLogin, input.idCashier, input.monthlyPaid ?? 0, input.idMonthlySub],
  })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create monthly cash')
  const result = await client.execute({ sql: `SELECT * FROM Exp_MonthlyCash WHERE IDMonthlyCash = ?`, args: [id] })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Created monthly cash ${id} not found`)
  return mapRowToExpMonthlyCashDTO(row)
}

export async function updateExpMonthlyCash(id: number, input: UpdateExpMonthlyCashInput): Promise<ExpMonthlyCashDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.monthlyPaid !== undefined) { set.push('MonthlyPaid = ?'); a.push(input.monthlyPaid) }
  if (set.length === 0) throw new Error('No fields to update')
  a.push(id)
  await client.execute({ sql: `UPDATE Exp_MonthlyCash SET ${set.join(', ')} WHERE IDMonthlyCash = ?`, args: a })
  const result = await client.execute({ sql: `SELECT * FROM Exp_MonthlyCash WHERE IDMonthlyCash = ?`, args: [id] })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Monthly cash ${id} not found`)
  return mapRowToExpMonthlyCashDTO(row)
}

export async function deleteExpMonthlyCash(id: number): Promise<void> {
  await client.execute({ sql: `DELETE FROM Exp_MonthlyCash WHERE IDMonthlyCash = ?`, args: [id] })
}

// ═══════════════════════════════════════════════════════════════════════════════════
//  EXP_YEARLY HANDLERS
// ═══════════════════════════════════════════════════════════════════════════════════

function mapRowToExpYearlyDetailDTO(row: Record<string, unknown>): ExpYearlyDetailDTO {
  return {
    idYearly: toNumber(row.IDYearly),
    idd: toNumber(row.IDD),
    iddFormatted: formatDate(toNumber(row.IDD)),
    idPaid: toNumber(row.IDPaid),
    idLogin: toNumber(row.IDLogin),
    loginName: String(row.LoginName ?? ''),
    idCashier: toNumber(row.IDCashier),
    cashierName: String(row.CashierName ?? ''),
    idSupplier: toNumber(row.IDSupplier),
    supplierName: String(row.SupplierName ?? ''),
    billNo: row.Bill_No != null ? String(row.Bill_No) : null,
    vat: toNumber(row.VAT),
    amount: toNumber(row.Amount),
    vAmount: toNumber(row.VAmount),
    discount: toNumber(row.Discount),
    total: toNumber(row.Total),
    paid: toNumber(row.Paid),
    balance: toNumber(row.Balance),
    finalized: toNumber(row.Finalized),
    pending: toNumber(row.Pending),
    return_: toNumber(row.Return),
    pay: toNumber(row.Pay),
  }
}

export async function getExpYearlyDetail(idYearly: number): Promise<ExpYearlyDetailDTO> {
  const result = await client.execute({
    sql: `SELECT y.*, COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS SupplierName, l.username AS LoginName, cs.username AS CashierName
          FROM Exp_Yearly y
          LEFT JOIN Com_Supplier s ON y.IDSupplier = s.IDSupplier
          LEFT JOIN \`Auth_User\` l ON y.IDLogin = l.IDUser
          LEFT JOIN \`Auth_User\` cs ON y.IDCashier = cs.IDUser
          WHERE y.IDYearly = ?`,
    args: [idYearly],
  })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Yearly expense ${idYearly} not found`)
  return mapRowToExpYearlyDetailDTO(row)
}

export async function updateExpYearly(idYearly: number, input: UpdateExpYearlyInput): Promise<ExpYearlyDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idd !== undefined) { set.push('IDD = ?'); a.push(input.idd) }
  if (input.idPaid !== undefined) { set.push('IDPaid = ?'); a.push(input.idPaid) }
  if (input.idCashier !== undefined) { set.push('IDCashier = ?'); a.push(input.idCashier) }
  if (input.idSupplier !== undefined) { set.push('IDSupplier = ?'); a.push(input.idSupplier) }
  if (input.billNo !== undefined) { set.push('Bill_No = ?'); a.push(input.billNo) }
  if (input.vat !== undefined) { set.push('VAT = ?'); a.push(input.vat) }
  if (input.amount !== undefined) { set.push('Amount = ?'); a.push(input.amount) }
  if (input.vAmount !== undefined) { set.push('VAmount = ?'); a.push(input.vAmount) }
  if (input.discount !== undefined) { set.push('Discount = ?'); a.push(input.discount) }
  if (input.total !== undefined) { set.push('Total = ?'); a.push(input.total) }
  if (input.paid !== undefined) { set.push('Paid = ?'); a.push(input.paid) }
  if (input.balance !== undefined) { set.push('Balance = ?'); a.push(input.balance) }
  if (input.finalized !== undefined) { set.push('Finalized = ?'); a.push(input.finalized) }
  if (set.length === 0) throw new Error('No fields to update')
  a.push(idYearly)
  await client.execute({ sql: `UPDATE Exp_Yearly SET ${set.join(', ')} WHERE IDYearly = ?`, args: a })
  return getExpYearlyDetail(idYearly)
}

// ── Yearly Sub CRUD ──────

function mapRowToExpYearlySubDTO(row: Record<string, unknown>): ExpYearlySubDetailDTO {
  return {
    idYearlySub: toNumber(row.IDYearlySub),
    idYearly: toNumber(row.IDYearly),
    idDescriptionSub: toNumber(row.IDDescriptionSub ?? row.IDDescription),
    descriptionName: String(row.DescriptionName ?? ''),
    vat: toNumber(row.VAT),
    vAmountSub: toNumber(row.VAmountSub),
    qty: toNumber(row.Qty),
    rate: toNumber(row.Rate),
    amount: toNumber(row.Amount),
    evAmountSub: row.EVAmountSub != null ? toNumber(row.EVAmountSub) : null,
  }
}

async function getExpYearlySubDetail(idYearlySub: number): Promise<ExpYearlySubDetailDTO> {
  const result = await client.execute({
    sql: `SELECT s.*, d.Description AS DescriptionName FROM Exp_YearlySub s
          LEFT JOIN Exp_YearlyDescription d ON s.IDDescriptionSub = d.IDDescription
          WHERE s.IDYearlySub = ?`,
    args: [idYearlySub],
  })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Yearly sub ${idYearlySub} not found`)
  return mapRowToExpYearlySubDTO(row)
}

export async function getExpYearlySubs(idYearly: number): Promise<ExpYearlySubDetailDTO[]> {
  const result = await client.execute({
    sql: `SELECT s.*, d.Description AS DescriptionName FROM Exp_YearlySub s
          LEFT JOIN Exp_YearlyDescription d ON s.IDDescriptionSub = d.IDDescription
          WHERE s.IDYearly = ? ORDER BY s.IDYearlySub ASC`,
    args: [idYearly],
  })
  return (result.rows ?? []).map((r) => mapRowToExpYearlySubDTO(r))
}

export async function createExpYearlySub(input: CreateExpYearlySubInput): Promise<ExpYearlySubDetailDTO> {
  await client.execute({
    sql: `INSERT INTO Exp_YearlySub (IDYearly, IDDescriptionSub, VAT, VAmountSub, Qty, Rate, Amount, EVAmountSub)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [input.idYearly, (input as unknown as { idDescriptionSub: number }).idDescriptionSub ?? (input as unknown as { idDescription: number }).idDescription, input.vat ?? 0, input.vAmountSub ?? 0, input.qty ?? 1, input.rate ?? 0, input.amount ?? 0, (input as unknown as { evAmountSub?: number | null }).evAmountSub ?? null],
  })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create yearly sub')
  return getExpYearlySubDetail(id)
}

export async function updateExpYearlySub(id: number, input: UpdateExpYearlySubInput): Promise<ExpYearlySubDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if ((input as unknown as { idDescriptionSub?: number }).idDescriptionSub !== undefined) { set.push('IDDescriptionSub = ?'); a.push((input as unknown as { idDescriptionSub?: number }).idDescriptionSub) }
  else if ((input as unknown as { idDescription?: number }).idDescription !== undefined) { set.push('IDDescriptionSub = ?'); a.push((input as unknown as { idDescription?: number }).idDescription) }
  if (input.vat !== undefined) { set.push('VAT = ?'); a.push(input.vat) }
  if (input.vAmountSub !== undefined) { set.push('VAmountSub = ?'); a.push(input.vAmountSub) }
  if (input.qty !== undefined) { set.push('Qty = ?'); a.push(input.qty) }
  if (input.rate !== undefined) { set.push('Rate = ?'); a.push(input.rate) }
  if (input.amount !== undefined) { set.push('Amount = ?'); a.push(input.amount) }
  if ((input as unknown as { evAmountSub?: number | null }).evAmountSub !== undefined) { set.push('EVAmountSub = ?'); a.push((input as unknown as { evAmountSub?: number | null }).evAmountSub) }
  if (set.length === 0) throw new Error('No fields to update')
  a.push(id)
  await client.execute({ sql: `UPDATE Exp_YearlySub SET ${set.join(', ')} WHERE IDYearlySub = ?`, args: a })
  return getExpYearlySubDetail(id)
}

export async function deleteExpYearlySub(id: number): Promise<void> {
  await client.execute({ sql: `DELETE FROM Exp_YearlySub WHERE IDYearlySub = ?`, args: [id] })
}

// ── Yearly Cash CRUD ──────

function mapRowToExpYearlyCashDTO(row: Record<string, unknown>): ExpYearlyCashDTO {
  return {
    idYearlyCash: toNumber(row.IDYearlyCash),
    idYearly: toNumber(row.IDYearly),
    idd: toNumber(row.IDD),
    idUpdate: toNumber(row.IDUpdate),
    idPaid: toNumber(row.IDPaid),
    idLogin: toNumber(row.IDLogin),
    idCashier: toNumber(row.IDCashier),
    yearlyPaid: toNumber(row.YearlyPaid ?? row.Paid),
    paid: toNumber(row.YearlyPaid ?? row.Paid),
  }
}

export async function getExpYearlyCash(idYearly: number): Promise<ExpYearlyCashDTO[]> {
  const result = await client.execute({
    sql: `SELECT * FROM Exp_YearlyCash WHERE IDYearly = ? ORDER BY IDYearlyCash ASC`,
    args: [idYearly],
  })
  return (result.rows ?? []).map((r) => mapRowToExpYearlyCashDTO(r))
}

export async function createExpYearlyCash(input: CreateExpYearlyCashInput): Promise<ExpYearlyCashDTO> {
  const idUpdate = (input as unknown as { idUpdate?: number }).idUpdate ?? Number(String(Date.now()).slice(2, 12))
  await client.execute({
    sql: `INSERT INTO Exp_YearlyCash (IDYearly, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, YearlyPaid) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [input.idYearly, (input as unknown as { idd?: number }).idd ?? 0, idUpdate, input.idPaid ?? 1, input.idLogin, input.idCashier, input.yearlyPaid ?? (input as unknown as { paid?: number }).paid ?? 0],
  })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create yearly cash')
  const result = await client.execute({ sql: `SELECT * FROM Exp_YearlyCash WHERE IDYearlyCash = ?`, args: [id] })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Yearly cash ${id} not found`)
  return mapRowToExpYearlyCashDTO(row)
}

export async function updateExpYearlyCash(id: number, input: UpdateExpYearlyCashInput): Promise<ExpYearlyCashDTO> {
  const set: string[] = []; const a: unknown[] = []
  if ((input as unknown as { yearlyPaid?: number }).yearlyPaid !== undefined) { set.push('YearlyPaid = ?'); a.push((input as unknown as { yearlyPaid?: number }).yearlyPaid) }
  else if ((input as unknown as { paid?: number }).paid !== undefined) { set.push('YearlyPaid = ?'); a.push((input as unknown as { paid?: number }).paid) }
  if (set.length === 0) throw new Error('No fields to update')
  a.push(id)
  await client.execute({ sql: `UPDATE Exp_YearlyCash SET ${set.join(', ')} WHERE IDYearlyCash = ?`, args: a })
  const result = await client.execute({ sql: `SELECT * FROM Exp_YearlyCash WHERE IDYearlyCash = ?`, args: [id] })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Yearly cash ${id} not found`)
  return mapRowToExpYearlyCashDTO(row)
}

export async function deleteExpYearlyCash(id: number): Promise<void> {
  await client.execute({ sql: `DELETE FROM Exp_YearlyCash WHERE IDYearlyCash = ?`, args: [id] })
}

// ── Lookup Handlers ──────

export async function getExpDailyCategories(): Promise<{ idCategory: number; category: string }[]> {
  const r = await client.execute({ sql: `SELECT IDCategory, Category FROM Exp_DailyCategory ORDER BY IDCategory ASC`, args: [] })
  return (r.rows ?? []).map((row: Record<string, unknown>) => ({
    idCategory: toNumber(row.IDCategory), category: String(row.Category ?? ''),
  }))
}

export async function getExpDailyDescriptionSubs(): Promise<{ idDescriptionSub: number; descriptionSub: string }[]> {
  const r = await client.execute({ sql: `SELECT IDDescriptionSub, DescriptionSub FROM Exp_DailyDescriptionSub ORDER BY IDDescriptionSub ASC`, args: [] })
  return (r.rows ?? []).map((row: Record<string, unknown>) => ({
    idDescriptionSub: toNumber(row.IDDescriptionSub), descriptionSub: String(row.DescriptionSub ?? ''),
  }))
}

export async function getExpYearlyCategories(): Promise<{ idCategory: number; category: string }[]> {
  const r = await client.execute({ sql: `SELECT IDCategory, Category FROM Exp_YearlyCategory ORDER BY IDCategory ASC`, args: [] })
  return (r.rows ?? []).map((row: Record<string, unknown>) => ({
    idCategory: toNumber(row.IDCategory), category: String(row.Category ?? ''),
  }))
}

export async function getExpYearlyDescriptions(): Promise<{ idDescription: number; description: string }[]> {
  const r = await client.execute({ sql: `SELECT IDDescription, Description FROM Exp_YearlyDescription ORDER BY IDDescription ASC`, args: [] })
  return (r.rows ?? []).map((row: Record<string, unknown>) => ({
    idDescription: toNumber(row.IDDescription), description: String(row.Description ?? ''),
  }))
}

export async function getExpMonthlyCategories(): Promise<{ idCategory: number; category: string }[]> {
  const r = await client.execute({ sql: `SELECT IDCategory, Category FROM Exp_MonthlyCategory ORDER BY IDCategory ASC`, args: [] })
  return (r.rows ?? []).map((row: Record<string, unknown>) => ({
    idCategory: toNumber(row.IDCategory), category: String(row.Category ?? ''),
  }))
}

export async function createExpMonthlyCategory(input: { category: string }): Promise<{ idCategory: number; category: string }> {
  await client.execute({ sql: `INSERT INTO Exp_MonthlyCategory (Category) VALUES (?)`, args: [input.category] })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create monthly category')
  return { idCategory: id, category: input.category }
}

export async function updateExpMonthlyCategory(id: number, input: { category?: string }): Promise<{ idCategory: number; category: string }> {
  if (input.category === undefined) throw new Error('category is required')
  await client.execute({ sql: `UPDATE Exp_MonthlyCategory SET Category = ? WHERE IDCategory = ?`, args: [input.category, id] })
  return { idCategory: id, category: input.category }
}

export async function getExpMonthlyDescriptionSubs(): Promise<{ idDescription: number; description: string }[]> {
  const r = await client.execute({ sql: `SELECT IDDescription, Description FROM Exp_MonthlyDescription ORDER BY IDDescription ASC`, args: [] })
  return (r.rows ?? []).map((row: Record<string, unknown>) => ({
    idDescription: toNumber(row.IDDescription), description: String(row.Description ?? ''),
  }))
}

export async function createExpMonthlyDescriptionSub(input: { descriptionSub: string }): Promise<{ idDescription: number; description: string }> {
  await client.execute({ sql: `INSERT INTO Exp_MonthlyDescription (Description) VALUES (?)`, args: [input.descriptionSub] })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create monthly description sub')
  return { idDescription: id, description: input.descriptionSub }
}

export async function updateExpMonthlyDescriptionSub(id: number, input: { descriptionSub?: string }): Promise<{ idDescription: number; description: string }> {
  if (input.descriptionSub === undefined) throw new Error('descriptionSub is required')
  await client.execute({ sql: `UPDATE Exp_MonthlyDescription SET Description = ? WHERE IDDescription = ?`, args: [input.descriptionSub, id] })
  return { idDescription: id, description: input.descriptionSub }
}

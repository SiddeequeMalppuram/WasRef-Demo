//#region apps/api/src/slices/Exp/Exp.handlers.ts
/**
 * Expense-specific handlers covering 3 sub-domains.
 *
 * Provides:
 * - getExpensesDayDetail(idDate): unified day-level query across all 3 types
 * - Daily: getExpDailyDetail, updateExpDaily, sub CRUD, cash CRUD, list-by-day
 * - Monthly: getExpMonthlyDetail, updateExpMonthly, overtime CRUD, paid CRUD
 * - Yearly: getExpYearlyDetail, updateExpYearly, sub CRUD, cash CRUD
 * - Lookups: categories, descriptions per sub-domain
 * - Create/delete for the 3 parent expense rows
 *
 * All queries use raw SQL (client.execute) — consistent with TotalExp handlers
 * and the Total slice conventions.
 */
//#endregion

import { client } from '../../db/dbcontext.js'
import type {
  ExpItemDTO,
  ExpensesDetailDTO,
  ExpDailyDetailDTO,
  UpdateExpDailyInput,
  CreateExpDailyInput,
  CreateExpDailyCategoryInput,
  UpdateExpDailyCategoryInput,
  CreateExpDailyDescriptionSubInput,
  UpdateExpDailyDescriptionSubInput,
  ExpDailySubDetailDTO,
  CreateExpDailySubInput,
  UpdateExpDailySubInput,
  ExpDailyCashDTO,
  CreateExpDailyCashInput,
  UpdateExpDailyCashInput,
  ExpMonthlyDetailDTO,
  UpdateExpMonthlyInput,
  CreateExpMonthlyInput,
  ExpMonthlySubDetailDTO,
  CreateExpMonthlySubInput,
  UpdateExpMonthlySubInput,
  ExpMonthlyCashDTO,
  CreateExpMonthlyCashInput,
  UpdateExpMonthlyCashInput,
  CreateExpMonthlyCategoryInput,
  UpdateExpMonthlyCategoryInput,
  CreateExpMonthlyDescriptionSubInput,
  UpdateExpMonthlyDescriptionSubInput,
  ExpYearlyDetailDTO,
  UpdateExpYearlyInput,
  CreateExpYearlyInput,
  ExpYearlySubDetailDTO,
  CreateExpYearlySubInput,
  UpdateExpYearlySubInput,
  ExpYearlyCashDTO,
  CreateExpYearlyCashInput,
  UpdateExpYearlyCashInput,
  CreateExpYearlyCategoryInput,
  UpdateExpYearlyCategoryInput,
  CreateExpYearlyDescriptionSubInput,
  UpdateExpYearlyDescriptionSubInput,
  ExpEmployeeDetailDTO,
  CreateExpEmployeeInput,
  UpdateExpEmployeeInput,
  ExpEmpSalaryDetailDTO,
  CreateExpEmpSalaryInput,
  UpdateExpEmpSalaryInput,
  ExpEmpOverTimeDetailDTO,
  CreateExpEmpOverTimeInput,
  UpdateExpEmpOverTimeInput,
  ExpEmpPaidDetailDTO,
  CreateExpEmpPaidInput,
  UpdateExpEmpPaidInput,
  ExpEmployeeCashDTO,
  CreateExpEmployeeCashInput,
  UpdateExpEmployeeCashInput,
  ExpEmployeeIDDDTO,
} from './Exp.types.js'

// ── Helpers ─────────────────────────────────────────────────────────────────────────

function toNumber(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : 0
}

function formatDate(idd: number): string {
  const str = String(idd)
  if (str.length !== 8) return str
  return `${str.slice(6, 8)}/${str.slice(4, 6)}/${str.slice(0, 4)}`
}

function formatMonth(ym: number): string {
  const str = String(ym)
  if (str.length !== 6) return str
  return `${str.slice(4, 6)}/${str.slice(0, 4)}`
}

function weekdayOf(idd: number): string {
  const y = Math.floor(idd / 10000)
  const m = Math.floor((idd % 10000) / 100)
  const d = Math.floor(idd % 100)
  if (!y || !m || !d) return ''
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const date = new Date(y, m - 1, d)
  if (Number.isNaN(date.getTime())) return ''
  return names[date.getDay()]
}

// ── Unified Day-Detail ─────────────────────────────────────────────────────────────

export async function getExpensesDayDetail(idDate: number): Promise<ExpensesDetailDTO> {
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

  return { idDate, date: formatDate(idDate), wDay: weekdayOf(idDate), items }
}

// ═══════════════════════════════════════════════════════════════════════════════════
//  EXP_DAILY HANDLERS
// ═══════════════════════════════════════════════════════════════════════════════════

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
    idCategory: toNumber(row.IDCategory),
    idSupplier: toNumber(row.IDSupplier),
    categoryName: String(row.CategoryName ?? ''),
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
    sql: `SELECT d.*, COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS SupplierName, l.username AS LoginName, cs.ResourceName AS CashierName
          FROM Exp_Daily d
          LEFT JOIN Com_Supplier s ON d.IDSupplier = s.IDSupplier
          LEFT JOIN \`Auth_User\` l ON d.IDLogin = l.IDUser
          LEFT JOIN Com_Resources cs ON d.IDCashier = cs.IDResources
          WHERE d.IDDaily = ?`,
    args: [idDaily],
  })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Daily expense ${idDaily} not found`)
  return mapRowToExpDailyDetailDTO(row)
}

export async function getExpDailyByDay(idDate: number): Promise<ExpDailyDetailDTO[]> {
  const result = await client.execute({
    sql: `SELECT d.*,
            COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS SupplierName,
            c.Category AS CategoryName,
            l.username AS LoginName, cs.ResourceName AS CashierName
          FROM Exp_Daily d
          LEFT JOIN Com_Supplier s ON d.IDSupplier = s.IDSupplier
          LEFT JOIN Exp_DailyCategory c ON d.IDCategory = c.IDCategory
          LEFT JOIN \`Auth_User\` l ON d.IDLogin = l.IDUser
          LEFT JOIN Com_Resources cs ON d.IDCashier = cs.IDResources
          WHERE d.IDD = ?
          ORDER BY d.IDDaily ASC`,
    args: [idDate],
  })
  return (result.rows ?? []).map((r) => mapRowToExpDailyDetailDTO(r))
}

export async function createExpDaily(input: CreateExpDailyInput): Promise<ExpDailyDetailDTO> {
  await client.execute({
    sql: `INSERT INTO Exp_Daily (IDCategory, IDD, IDPaid, IDLogin, IDBatch, IDCashier, IDSupplier, Bill_No, VAT, Amount, VAmount, Discount, Total, Paid, Balance, Finalized, Pending, "Return", Pay)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      input.idCategory ?? null,
      input.idd,
      input.idPaid,
      input.idLogin ?? 1,
      input.idBatch ?? 1,
      input.idCashier ?? 1,
      input.idSupplier,
      input.billNo ?? null,
      input.vat ?? 0,
      input.amount ?? 0,
      input.vAmount ?? 0,
      input.discount ?? 0,
      input.total ?? 0,
      input.paid ?? 0,
      input.balance ?? 0,
      input.finalized ?? 0,
      input.pending ?? 0,
      input.return_ ?? 0,
      input.pay ?? 0,
    ],
  })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create daily expense')
  return getExpDailyDetail(id)
}

export async function updateExpDaily(idDaily: number, input: UpdateExpDailyInput): Promise<ExpDailyDetailDTO> {
  const setClauses: string[] = []
  const args: unknown[] = []
  if (input.idd !== undefined) { setClauses.push('IDD = ?'); args.push(input.idd) }
  if (input.idPaid !== undefined) { setClauses.push('IDPaid = ?'); args.push(input.idPaid) }
  if (input.idCashier !== undefined) { setClauses.push('IDCashier = ?'); args.push(input.idCashier) }
  if (input.idCategory !== undefined) { setClauses.push('IDCategory = ?'); args.push(input.idCategory) }
  if (input.idSupplier !== undefined) { setClauses.push('IDSupplier = ?'); args.push(input.idSupplier) }
  if (input.billNo !== undefined) { setClauses.push('Bill_No = ?'); args.push(input.billNo) }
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

export async function deleteExpDaily(idDaily: number): Promise<void> {
  await client.execute({ sql: `DELETE FROM Exp_Daily WHERE IDDaily = ?`, args: [idDaily] })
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
  const idd = toNumber(row.IDD)
  const idPaid = toNumber(row.IDPaid)
  return {
    idMonthly: toNumber(row.IDMonthly),
    idMonth: toNumber(row.IDMonth),
    idMonthFormatted: formatMonth(toNumber(row.IDMonth)),
    idd,
    iddFormatted: idd ? formatDate(idd) : '',
    idCashier: toNumber(row.IDCashier),
    cashierName: String(row.CashierName ?? ''),
    idPaid,
    idPaidFormatted: idPaid ? formatDate(idPaid) : '',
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
    sql: `SELECT m.*, c.Category AS CategoryName, l.username AS LoginName, cs.ResourceName AS CashierName
          FROM Exp_Monthly m
          LEFT JOIN Exp_MonthlyCategory c ON m.IDCategory = c.IDCategory
          LEFT JOIN \`Auth_User\` l ON m.IDLogin = l.IDUser
          LEFT JOIN Com_Resources cs ON m.IDCashier = cs.IDResources
          WHERE m.IDMonthly = ?`,
    args: [idMonthly],
  })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Monthly expense ${idMonthly} not found`)
  return mapRowToExpMonthlyDetailDTO(row)
}

export async function getExpMonthlyByDay(idDate: number): Promise<ExpMonthlyDetailDTO[]> {
  const idMonth = Math.floor(idDate / 100)
  const result = await client.execute({
    sql: `SELECT m.*, c.Category AS CategoryName, l.username AS LoginName, cs.ResourceName AS CashierName
          FROM Exp_Monthly m
          LEFT JOIN Exp_MonthlyCategory c ON m.IDCategory = c.IDCategory
          LEFT JOIN \`Auth_User\` l ON m.IDLogin = l.IDUser
          LEFT JOIN Com_Resources cs ON m.IDCashier = cs.IDResources
          WHERE m.IDMonth = ?
          ORDER BY m.IDMonthly ASC`,
    args: [idMonth],
  })
  return (result.rows ?? []).map((r) => mapRowToExpMonthlyDetailDTO(r))
}

export async function createExpMonthly(input: CreateExpMonthlyInput): Promise<ExpMonthlyDetailDTO> {
  await client.execute({
    sql: `INSERT INTO Exp_Monthly (IDMonth, IDD, IDCashier, IDPaid, IDLogin, IDCategory, Amount, VAmount, Discount, Total, Paid, Balance)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      input.idMonth,
      input.idd ?? 0,
      input.idCashier ?? 0,
      input.idPaid ?? 0,
      input.idLogin ?? 1,
      input.idCategory ?? null,
      input.amount ?? 0,
      input.vAmount ?? 0,
      input.discount ?? 0,
      input.total ?? 0,
      input.paid ?? 0,
      input.balance ?? 0,
    ],
  })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create monthly expense')
  return getExpMonthlyDetail(id)
}

export async function updateExpMonthly(idMonthly: number, input: UpdateExpMonthlyInput): Promise<ExpMonthlyDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idd !== undefined) { set.push('IDD = ?'); a.push(input.idd) }
  if (input.idCashier !== undefined) { set.push('IDCashier = ?'); a.push(input.idCashier) }
  if (input.idPaid !== undefined) { set.push('IDPaid = ?'); a.push(input.idPaid) }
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

export async function deleteExpMonthly(idMonthly: number): Promise<void> {
  await client.execute({ sql: `DELETE FROM Exp_Monthly WHERE IDMonthly = ?`, args: [idMonthly] })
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
//  EXP_YEARLY HANDLERS (category/sub/cash — mirrors Exp_Monthly, year-based IDYear)
// ═══════════════════════════════════════════════════════════════════════════════════

function formatYear(y: number): string {
  const str = String(y)
  if (str.length !== 4) return str
  return str
}

function mapRowToExpYearlyDetailDTO(row: Record<string, unknown>): ExpYearlyDetailDTO {
  const idd = toNumber(row.IDD)
  const idPaid = toNumber(row.IDPaid)
  return {
    idYearly: toNumber(row.IDYearly),
    idYear: toNumber(row.IDYear),
    idYearFormatted: formatYear(toNumber(row.IDYear)),
    idd,
    iddFormatted: idd ? formatDate(idd) : '',
    idCashier: toNumber(row.IDCashier),
    cashierName: String(row.CashierName ?? ''),
    idPaid,
    idPaidFormatted: idPaid ? formatDate(idPaid) : '',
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

export async function getExpYearlyDetail(idYearly: number): Promise<ExpYearlyDetailDTO> {
  const result = await client.execute({
    sql: `SELECT y.*, c.Category AS CategoryName, l.username AS LoginName, cs.ResourceName AS CashierName
          FROM Exp_Yearly y
          LEFT JOIN Exp_YearlyCategory c ON y.IDCategory = c.IDCategory
          LEFT JOIN \`Auth_User\` l ON y.IDLogin = l.IDUser
          LEFT JOIN Com_Resources cs ON y.IDCashier = cs.IDResources
          WHERE y.IDYearly = ?`,
    args: [idYearly],
  })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Yearly expense ${idYearly} not found`)
  return mapRowToExpYearlyDetailDTO(row)
}

export async function getExpYearlyByDay(idDate: number): Promise<ExpYearlyDetailDTO[]> {
  const idYear = Math.floor(idDate / 10000)
  const result = await client.execute({
    sql: `SELECT y.*, c.Category AS CategoryName, l.username AS LoginName, cs.ResourceName AS CashierName
          FROM Exp_Yearly y
          LEFT JOIN Exp_YearlyCategory c ON y.IDCategory = c.IDCategory
          LEFT JOIN \`Auth_User\` l ON y.IDLogin = l.IDUser
          LEFT JOIN Com_Resources cs ON y.IDCashier = cs.IDResources
          WHERE y.IDYear = ?
          ORDER BY y.IDYearly ASC`,
    args: [idYear],
  })
  return (result.rows ?? []).map((r) => mapRowToExpYearlyDetailDTO(r))
}

export async function createExpYearly(input: CreateExpYearlyInput): Promise<ExpYearlyDetailDTO> {
  await client.execute({
    sql: `INSERT INTO Exp_Yearly (IDYear, IDD, IDCashier, IDPaid, IDLogin, IDCategory, Amount, VAmount, Discount, Total, Paid, Balance)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      input.idYear,
      input.idd ?? 0,
      input.idCashier ?? 0,
      input.idPaid ?? 0,
      input.idLogin ?? 1,
      input.idCategory ?? null,
      input.amount ?? 0,
      input.vAmount ?? 0,
      input.discount ?? 0,
      input.total ?? 0,
      input.paid ?? 0,
      input.balance ?? 0,
    ],
  })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create yearly expense')
  return getExpYearlyDetail(id)
}

export async function updateExpYearly(idYearly: number, input: UpdateExpYearlyInput): Promise<ExpYearlyDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idd !== undefined) { set.push('IDD = ?'); a.push(input.idd) }
  if (input.idCashier !== undefined) { set.push('IDCashier = ?'); a.push(input.idCashier) }
  if (input.idPaid !== undefined) { set.push('IDPaid = ?'); a.push(input.idPaid) }
  if (input.idCategory !== undefined) { set.push('IDCategory = ?'); a.push(input.idCategory) }
  if (input.amount !== undefined) { set.push('Amount = ?'); a.push(input.amount) }
  if (input.vAmount !== undefined) { set.push('VAmount = ?'); a.push(input.vAmount) }
  if (input.discount !== undefined) { set.push('Discount = ?'); a.push(input.discount) }
  if (input.total !== undefined) { set.push('Total = ?'); a.push(input.total) }
  if (input.paid !== undefined) { set.push('Paid = ?'); a.push(input.paid) }
  if (input.balance !== undefined) { set.push('Balance = ?'); a.push(input.balance) }
  if (set.length === 0) throw new Error('No fields to update')
  a.push(idYearly)
  await client.execute({ sql: `UPDATE Exp_Yearly SET ${set.join(', ')} WHERE IDYearly = ?`, args: a })
  return getExpYearlyDetail(idYearly)
}

export async function deleteExpYearly(idYearly: number): Promise<void> {
  await client.execute({ sql: `DELETE FROM Exp_Yearly WHERE IDYearly = ?`, args: [idYearly] })
}

// ── Yearly Sub CRUD ──────

function mapRowToExpYearlySubDTO(row: Record<string, unknown>): ExpYearlySubDetailDTO {
  return {
    idYearlySub: toNumber(row.IDYearlySub),
    idYearly: toNumber(row.IDYearly),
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

async function getExpYearlySubDetail(idYearlySub: number): Promise<ExpYearlySubDetailDTO> {
  const result = await client.execute({
    sql: `SELECT s.*, d.Description AS DescriptionName,
                 COALESCE(sp.SupplierName, sp.FirstName || ' ' || COALESCE(sp.LastName, '')) AS SupplierName,
                 cs.ResourceName AS CashierName
          FROM Exp_YearlySub s
          LEFT JOIN Exp_YearlyDescription d ON s.IDDescription = d.IDDescription
          LEFT JOIN Com_Supplier sp ON s.IDSupplier = sp.IDSupplier
          LEFT JOIN Com_Resources cs ON s.IDCashier = cs.IDResources
          WHERE s.IDYearlySub = ?`,
    args: [idYearlySub],
  })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Yearly sub ${idYearlySub} not found`)
  return mapRowToExpYearlySubDTO(row)
}

export async function getExpYearlySubs(idYearly: number): Promise<ExpYearlySubDetailDTO[]> {
  const result = await client.execute({
    sql: `SELECT s.*, d.Description AS DescriptionName,
                 COALESCE(sp.SupplierName, sp.FirstName || ' ' || COALESCE(sp.LastName, '')) AS SupplierName,
                 cs.ResourceName AS CashierName
          FROM Exp_YearlySub s
          LEFT JOIN Exp_YearlyDescription d ON s.IDDescription = d.IDDescription
          LEFT JOIN Com_Supplier sp ON s.IDSupplier = sp.IDSupplier
          LEFT JOIN Com_Resources cs ON s.IDCashier = cs.IDResources
          WHERE s.IDYearly = ? ORDER BY s.IDYearlySub ASC`,
    args: [idYearly],
  })
  return (result.rows ?? []).map((r) => mapRowToExpYearlySubDTO(r))
}

export async function createExpYearlySub(input: CreateExpYearlySubInput): Promise<ExpYearlySubDetailDTO> {
  await client.execute({
    sql: `INSERT INTO Exp_YearlySub (IDYearly, IDD, IDPaid, IDCashier, IDSupplier, IDLogin, Bill_No, IDDescription, VAT, AmountSub, VAmountSub, DiscountSub, TotalSub, PaidSub, BalanceSub, Finalized)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      input.idYearly,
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
  if (!id) throw new Error('Failed to create yearly sub')
  return getExpYearlySubDetail(id)
}

export async function updateExpYearlySub(id: number, input: UpdateExpYearlySubInput): Promise<ExpYearlySubDetailDTO> {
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
    idYearlySub: toNumber(row.IDYearlySub),
    idd: toNumber(row.IDD),
    idUpdate: toNumber(row.IDUpdate),
    idPaid: toNumber(row.IDPaid),
    idLogin: toNumber(row.IDLogin),
    idCashier: toNumber(row.IDCashier),
    yearlyPaid: toNumber(row.YearlyPaid),
  }
}

export async function getExpYearlyCash(idYearly: number): Promise<ExpYearlyCashDTO[]> {
  const result = await client.execute({
    sql: `SELECT c.* FROM Exp_YearlyCash c
          INNER JOIN Exp_YearlySub s ON c.IDYearlySub = s.IDYearlySub
          WHERE s.IDYearly = ? ORDER BY c.IDYearlyCash ASC`,
    args: [idYearly],
  })
  return (result.rows ?? []).map((r) => mapRowToExpYearlyCashDTO(r))
}

export async function createExpYearlyCash(input: CreateExpYearlyCashInput): Promise<ExpYearlyCashDTO> {
  await client.execute({
    sql: `INSERT INTO Exp_YearlyCash (IDYearlySub, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, YearlyPaid)
          SELECT s.IDYearlySub, s.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), ?, ?, ?, ?
          FROM Exp_YearlySub s WHERE s.IDYearlySub = ?`,
    args: [input.idPaid ?? 1, input.idLogin, input.idCashier, input.yearlyPaid ?? 0, input.idYearlySub],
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
  if (input.yearlyPaid !== undefined) { set.push('YearlyPaid = ?'); a.push(input.yearlyPaid) }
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

// ── Yearly Lookups (category + description — mirrors monthly) ──────

export async function getExpYearlyCategories(): Promise<{ idCategory: number; category: string }[]> {
  const r = await client.execute({ sql: `SELECT IDCategory, Category FROM Exp_YearlyCategory ORDER BY IDCategory ASC`, args: [] })
  return (r.rows ?? []).map((row: Record<string, unknown>) => ({ idCategory: toNumber(row.IDCategory), category: String(row.Category ?? '') }))
}

export async function createExpYearlyCategory(input: CreateExpYearlyCategoryInput): Promise<{ idCategory: number; category: string }> {
  await client.execute({ sql: `INSERT INTO Exp_YearlyCategory (Category) VALUES (?)`, args: [input.category] })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create yearly category')
  return { idCategory: id, category: input.category }
}

export async function updateExpYearlyCategory(id: number, input: UpdateExpYearlyCategoryInput): Promise<{ idCategory: number; category: string }> {
  if (input.category === undefined) throw new Error('category is required')
  await client.execute({ sql: `UPDATE Exp_YearlyCategory SET Category = ? WHERE IDCategory = ?`, args: [input.category, id] })
  return { idCategory: id, category: input.category }
}

export async function getExpYearlyDescriptionSubs(): Promise<{ idDescription: number; description: string }[]> {
  const r = await client.execute({ sql: `SELECT IDDescription, Description FROM Exp_YearlyDescription ORDER BY IDDescription ASC`, args: [] })
  return (r.rows ?? []).map((row: Record<string, unknown>) => ({ idDescription: toNumber(row.IDDescription), description: String(row.Description ?? '') }))
}

export async function createExpYearlyDescriptionSub(input: CreateExpYearlyDescriptionSubInput): Promise<{ idDescription: number; description: string }> {
  await client.execute({ sql: `INSERT INTO Exp_YearlyDescription (Description) VALUES (?)`, args: [input.descriptionSub] })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create yearly description')
  return { idDescription: id, description: input.descriptionSub }
}

export async function updateExpYearlyDescriptionSub(id: number, input: UpdateExpYearlyDescriptionSubInput): Promise<{ idDescription: number; description: string }> {
  if (input.descriptionSub === undefined) throw new Error('descriptionSub is required')
  await client.execute({ sql: `UPDATE Exp_YearlyDescription SET Description = ? WHERE IDDescription = ?`, args: [input.descriptionSub, id] })
  return { idDescription: id, description: input.descriptionSub }
}

export async function getExpDailyCategories(): Promise<{ idCategory: number; category: string }[]> {
  const r = await client.execute({ sql: `SELECT IDCategory, Category FROM Exp_DailyCategory ORDER BY IDCategory ASC`, args: [] })
  return (r.rows ?? []).map((row: Record<string, unknown>) => ({ idCategory: toNumber(row.IDCategory), category: String(row.Category ?? '') }))
}

export async function getExpDailyDescriptionSubs(): Promise<{ idDescriptionSub: number; descriptionSub: string }[]> {
  const r = await client.execute({ sql: `SELECT IDDescriptionSub, DescriptionSub FROM Exp_DailyDescriptionSub ORDER BY IDDescriptionSub ASC`, args: [] })
  return (r.rows ?? []).map((row: Record<string, unknown>) => ({ idDescriptionSub: toNumber(row.IDDescriptionSub), descriptionSub: String(row.DescriptionSub ?? '') }))
}

export async function createExpDailyCategory(input: CreateExpDailyCategoryInput): Promise<{ idCategory: number; category: string }> {
  await client.execute({ sql: `INSERT INTO Exp_DailyCategory (Category) VALUES (?)`, args: [input.category] })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create daily category')
  return { idCategory: id, category: input.category }
}

export async function updateExpDailyCategory(id: number, input: UpdateExpDailyCategoryInput): Promise<{ idCategory: number; category: string }> {
  if (input.category === undefined) throw new Error('category is required')
  await client.execute({ sql: `UPDATE Exp_DailyCategory SET Category = ? WHERE IDCategory = ?`, args: [input.category, id] })
  return { idCategory: id, category: input.category }
}

export async function createExpDailyDescriptionSub(input: CreateExpDailyDescriptionSubInput): Promise<{ idDescriptionSub: number; descriptionSub: string }> {
  await client.execute({ sql: `INSERT INTO Exp_DailyDescriptionSub (DescriptionSub) VALUES (?)`, args: [input.descriptionSub] })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create daily description sub')
  return { idDescriptionSub: id, descriptionSub: input.descriptionSub }
}

export async function updateExpDailyDescriptionSub(id: number, input: UpdateExpDailyDescriptionSubInput): Promise<{ idDescriptionSub: number; descriptionSub: string }> {
  if (input.descriptionSub === undefined) throw new Error('descriptionSub is required')
  await client.execute({ sql: `UPDATE Exp_DailyDescriptionSub SET DescriptionSub = ? WHERE IDDescriptionSub = ?`, args: [input.descriptionSub, id] })
  return { idDescriptionSub: id, descriptionSub: input.descriptionSub }
}

export async function getExpMonthlyCategories(): Promise<{ idCategory: number; category: string }[]> {
  const r = await client.execute({ sql: `SELECT IDCategory, Category FROM Exp_MonthlyCategory ORDER BY IDCategory ASC`, args: [] })
  return (r.rows ?? []).map((row: Record<string, unknown>) => ({ idCategory: toNumber(row.IDCategory), category: String(row.Category ?? '') }))
}

export async function createExpMonthlyCategory(input: CreateExpMonthlyCategoryInput): Promise<{ idCategory: number; category: string }> {
  await client.execute({ sql: `INSERT INTO Exp_MonthlyCategory (Category) VALUES (?)`, args: [input.category] })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create monthly category')
  return { idCategory: id, category: input.category }
}

export async function updateExpMonthlyCategory(id: number, input: UpdateExpMonthlyCategoryInput): Promise<{ idCategory: number; category: string }> {
  if (input.category === undefined) throw new Error('category is required')
  await client.execute({ sql: `UPDATE Exp_MonthlyCategory SET Category = ? WHERE IDCategory = ?`, args: [input.category, id] })
  return { idCategory: id, category: input.category }
}

export async function getExpMonthlyDescriptionSubs(): Promise<{ idDescription: number; description: string }[]> {
  const r = await client.execute({ sql: `SELECT IDDescription, Description FROM Exp_MonthlyDescription ORDER BY IDDescription ASC`, args: [] })
  return (r.rows ?? []).map((row: Record<string, unknown>) => ({ idDescription: toNumber(row.IDDescription), description: String(row.Description ?? '') }))
}

export async function createExpMonthlyDescriptionSub(input: CreateExpMonthlyDescriptionSubInput): Promise<{ idDescription: number; description: string }> {
  await client.execute({ sql: `INSERT INTO Exp_MonthlyDescription (Description) VALUES (?)`, args: [input.descriptionSub] })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create monthly description sub')
  return { idDescription: id, description: input.descriptionSub }
}

export async function updateExpMonthlyDescriptionSub(id: number, input: UpdateExpMonthlyDescriptionSubInput): Promise<{ idDescription: number; description: string }> {
  if (input.descriptionSub === undefined) throw new Error('descriptionSub is required')
  await client.execute({ sql: `UPDATE Exp_MonthlyDescription SET Description = ? WHERE IDDescription = ?`, args: [input.descriptionSub, id] })
  return { idDescription: id, description: input.descriptionSub }
}

// ═══════════════════════════════════════════════════════════════════════════════════
//  EXP_EMPLOYEE HANDLERS
// ═══════════════════════════════════════════════════════════════════════════════════

function mapRowToExpEmployeeDetailDTO(row: Record<string, unknown>): ExpEmployeeDetailDTO {
  return {
    idEmployee: toNumber(row.IDEmployee),
    idd: toNumber(row.IDD),
    iddFormatted: formatDate(toNumber(row.IDD)),
    idLogin: toNumber(row.IDLogin),
    loginName: String(row.LoginName ?? ''),
    idResources: toNumber(row.IDResources),
    resourcesName: String(row.ResourcesName ?? ''),
    description: row.Description != null ? String(row.Description) : null,
    producer: toNumber(row.Producer),
    director: toNumber(row.Director),
    executor: toNumber(row.Executor),
    helper: toNumber(row.Helper),
    commission: toNumber(row.Commission),
    extra: toNumber(row.Extra),
    oldBalance: toNumber(row.Old_Balance),
    finalized: toNumber(row.Finalized),
  }
}

export async function getExpEmployeeDetail(idEmployee: number): Promise<ExpEmployeeDetailDTO> {
  const result = await client.execute({
    sql: `SELECT e.*, r.ResourceName AS ResourcesName,
                 l.username AS LoginName
           FROM Exp_Employee e
           LEFT JOIN Com_Resources r ON e.IDResources = r.IDResources
           LEFT JOIN \`Auth_User\` l ON e.IDLogin = l.IDUser
           WHERE e.IDEmployee = ?`,
    args: [idEmployee],
  })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Employee expense ${idEmployee} not found`)
  return mapRowToExpEmployeeDetailDTO(row)
}

export async function getExpEmployeesByDay(idDate: number): Promise<ExpEmployeeDetailDTO[]> {
  const result = await client.execute({
    sql: `SELECT e.*, r.ResourceName AS ResourcesName,
                 l.username AS LoginName
           FROM Exp_Employee e
           LEFT JOIN Com_Resources r ON e.IDResources = r.IDResources
           LEFT JOIN \`Auth_User\` l ON e.IDLogin = l.IDUser
           WHERE e.IDD = ?
           ORDER BY e.IDEmployee ASC`,
    args: [idDate],
  })
  return (result.rows ?? []).map((r) => mapRowToExpEmployeeDetailDTO(r))
}

export async function getExpEmployeeIDDs(idDate: number): Promise<ExpEmployeeIDDDTO[]> {
  const result = await client.execute({
    sql: `SELECT IDDate, Emp_Salary, Emp_OverTime, Emp_Old_Balance, Emp_Extra, Emp_Producer, Emp_Director, Emp_Executor, Emp_Helper, Emp_Commission, Emp_Paid FROM Com_Main WHERE IDDate = ? ORDER BY IDDate ASC`,
    args: [idDate],
  })
  return (result.rows ?? []).map((r) => {
    const idd = toNumber((r as Record<string, unknown>).IDDate)
    return {
      idd,
      salary: toNumber((r as Record<string, unknown>).Emp_Salary),
      overTime: toNumber((r as Record<string, unknown>).Emp_OverTime),
      oldBalance: toNumber((r as Record<string, unknown>).Emp_Old_Balance),
      extra: toNumber((r as Record<string, unknown>).Emp_Extra),
      producer: toNumber((r as Record<string, unknown>).Emp_Producer),
      director: toNumber((r as Record<string, unknown>).Emp_Director),
      executor: toNumber((r as Record<string, unknown>).Emp_Executor),
      helper: toNumber((r as Record<string, unknown>).Emp_Helper),
      commission: toNumber((r as Record<string, unknown>).Emp_Commission),
      paid: toNumber((r as Record<string, unknown>).Emp_Paid),
    }
  })
}

export async function createExpEmployee(input: CreateExpEmployeeInput): Promise<ExpEmployeeDetailDTO> {
  await client.execute({
    sql: `INSERT INTO Exp_Employee (IDD, IDLogin, IDResources, Description, Producer, Director, Executor, Helper, Commission, Extra, Old_Balance, Finalized)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      input.idd,
      input.idLogin ?? 1,
      input.idResources,
      input.description ?? null,
      input.producer ?? 0,
      input.director ?? 0,
      input.executor ?? 0,
      input.helper ?? 0,
      input.commission ?? 0,
      input.extra ?? 0,
      input.oldBalance ?? 0,
      input.finalized ?? 0,
    ],
  })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create employee expense')
  return getExpEmployeeDetail(id)
}

export async function updateExpEmployee(idEmployee: number, input: UpdateExpEmployeeInput): Promise<ExpEmployeeDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idd !== undefined) { set.push('IDD = ?'); a.push(input.idd) }
  if (input.idResources !== undefined) { set.push('IDResources = ?'); a.push(input.idResources) }
  if (input.description !== undefined) { set.push('Description = ?'); a.push(input.description) }
  if (input.producer !== undefined) { set.push('Producer = ?'); a.push(input.producer) }
  if (input.director !== undefined) { set.push('Director = ?'); a.push(input.director) }
  if (input.executor !== undefined) { set.push('Executor = ?'); a.push(input.executor) }
  if (input.helper !== undefined) { set.push('Helper = ?'); a.push(input.helper) }
  if (input.commission !== undefined) { set.push('Commission = ?'); a.push(input.commission) }
  if (input.extra !== undefined) { set.push('Extra = ?'); a.push(input.extra) }
  if (input.oldBalance !== undefined) { set.push('Old_Balance = ?'); a.push(input.oldBalance) }
  if (input.finalized !== undefined) { set.push('Finalized = ?'); a.push(input.finalized) }
  if (set.length === 0) throw new Error('No fields to update')
  a.push(idEmployee)
  await client.execute({ sql: `UPDATE Exp_Employee SET ${set.join(', ')} WHERE IDEmployee = ?`, args: a })
  return getExpEmployeeDetail(idEmployee)
}

export async function deleteExpEmployee(idEmployee: number): Promise<void> {
  await client.execute({ sql: `DELETE FROM Exp_Employee WHERE IDEmployee = ?`, args: [idEmployee] })
}

// ── Employee Cash CRUD ──────

function mapRowToExpEmployeeCashDTO(row: Record<string, unknown>): ExpEmployeeCashDTO {
  return {
    idEmployeeCash: toNumber(row.IDEmployeeCash),
    idLogin: toNumber(row.IDLogin),
    idBatch: toNumber(row.IDBatch),
    idCashier: toNumber(row.IDCashier),
    idPaid: toNumber(row.IDPaid),
    idEmployee: toNumber(row.IDEmployee),
    paid: toNumber(row.Paid),
  }
}

export async function getExpEmployeeCash(idEmployee: number): Promise<ExpEmployeeCashDTO[]> {
  const result = await client.execute({
    sql: `SELECT * FROM Exp_EmployeeCash WHERE IDEmployee = ? ORDER BY IDEmployeeCash ASC`,
    args: [idEmployee],
  })
  return (result.rows ?? []).map((r) => mapRowToExpEmployeeCashDTO(r))
}

export async function createExpEmployeeCash(input: CreateExpEmployeeCashInput): Promise<ExpEmployeeCashDTO> {
  await client.execute({
    sql: `INSERT INTO Exp_EmployeeCash (IDEmployee, IDLogin, IDBatch, IDCashier, IDPaid, Paid) VALUES (?, ?, ?, ?, ?, ?)`,
    args: [input.idEmployee, input.idLogin, input.idBatch ?? 1, input.idCashier, input.idPaid ?? 1, input.paid ?? 0],
  })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create employee cash')
  const result = await client.execute({ sql: `SELECT * FROM Exp_EmployeeCash WHERE IDEmployeeCash = ?`, args: [id] })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Created employee cash ${id} not found`)
  return mapRowToExpEmployeeCashDTO(row)
}

export async function updateExpEmployeeCash(id: number, input: UpdateExpEmployeeCashInput): Promise<ExpEmployeeCashDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.paid !== undefined) { set.push('Paid = ?'); a.push(input.paid) }
  if (set.length === 0) throw new Error('No fields to update')
  a.push(id)
  await client.execute({ sql: `UPDATE Exp_EmployeeCash SET ${set.join(', ')} WHERE IDEmployeeCash = ?`, args: a })
  const result = await client.execute({ sql: `SELECT * FROM Exp_EmployeeCash WHERE IDEmployeeCash = ?`, args: [id] })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Employee cash ${id} not found`)
  return mapRowToExpEmployeeCashDTO(row)
}

export async function deleteExpEmployeeCash(id: number): Promise<void> {
  await client.execute({ sql: `DELETE FROM Exp_EmployeeCash WHERE IDEmployeeCash = ?`, args: [id] })
}

// ═══════════════════════════════════════════════════════════════════════════════════
//  EXP_EMPLOYEE SALARY HANDLERS
// ═══════════════════════════════════════════════════════════════════════════════════

function mapRowToExpEmpSalaryDTO(row: Record<string, unknown>): ExpEmpSalaryDetailDTO {
  return {
    idEmpSalary: toNumber(row.IDEmpSalary),
    idd: toNumber(row.IDD),
    iddFormatted: formatDate(toNumber(row.IDD)),
    idLogin: toNumber(row.IDLogin),
    loginName: String(row.LoginName ?? ''),
    idResources: toNumber(row.IDResources),
    resourcesName: String(row.ResourcesName ?? ''),
    description: row.Description != null ? String(row.Description) : null,
    startIdd: row.StartIDD != null ? toNumber(row.StartIDD) : null,
    endIdd: row.EndIDD != null ? toNumber(row.EndIDD) : null,
    days: toNumber(row.Days),
    salary: toNumber(row.Salary),
    finalized: toNumber(row.Finalized),
  }
}

export async function getExpEmpSalaryDetail(idEmpSalary: number): Promise<ExpEmpSalaryDetailDTO> {
  const result = await client.execute({
    sql: `SELECT s.*, r.ResourceName AS ResourcesName, l.username AS LoginName
          FROM Exp_EmpSalary s
          LEFT JOIN Com_Resources r ON s.IDResources = r.IDResources
          LEFT JOIN \`Auth_User\` l ON s.IDLogin = l.IDUser
          WHERE s.IDEmpSalary = ?`,
    args: [idEmpSalary],
  })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Employee salary ${idEmpSalary} not found`)
  return mapRowToExpEmpSalaryDTO(row)
}

export async function getExpEmpSalariesByDay(idDate: number): Promise<ExpEmpSalaryDetailDTO[]> {
  const result = await client.execute({
    sql: `SELECT s.*, r.ResourceName AS ResourcesName, l.username AS LoginName
          FROM Exp_EmpSalary s
          LEFT JOIN Com_Resources r ON s.IDResources = r.IDResources
          LEFT JOIN \`Auth_User\` l ON s.IDLogin = l.IDUser
          WHERE s.IDD = ?
          ORDER BY s.IDEmpSalary ASC`,
    args: [idDate],
  })
  return (result.rows ?? []).map((r) => mapRowToExpEmpSalaryDTO(r))
}

export async function createExpEmpSalary(input: CreateExpEmpSalaryInput): Promise<ExpEmpSalaryDetailDTO> {
  await client.execute({
    sql: `INSERT INTO Exp_EmpSalary (IDD, IDLogin, IDResources, Description, StartIDD, EndIDD, Salary, Finalized)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      input.idd,
      input.idLogin ?? 1,
      input.idResources,
      input.description ?? null,
      input.startIdd ?? null,
      input.endIdd ?? null,
      input.salary ?? 0,
      input.finalized ?? 0,
    ],
  })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create employee salary')
  return getExpEmpSalaryDetail(id)
}

export async function updateExpEmpSalary(idEmpSalary: number, input: UpdateExpEmpSalaryInput): Promise<ExpEmpSalaryDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idd !== undefined) { set.push('IDD = ?'); a.push(input.idd) }
  if (input.idResources !== undefined) { set.push('IDResources = ?'); a.push(input.idResources) }
  if (input.description !== undefined) { set.push('Description = ?'); a.push(input.description) }
  if (input.startIdd !== undefined) { set.push('StartIDD = ?'); a.push(input.startIdd) }
  if (input.endIdd !== undefined) { set.push('EndIDD = ?'); a.push(input.endIdd) }
  if (input.salary !== undefined) { set.push('Salary = ?'); a.push(input.salary) }
  if (input.finalized !== undefined) { set.push('Finalized = ?'); a.push(input.finalized) }
  if (set.length === 0) throw new Error('No fields to update')
  a.push(idEmpSalary)
  await client.execute({ sql: `UPDATE Exp_EmpSalary SET ${set.join(', ')} WHERE IDEmpSalary = ?`, args: a })
  return getExpEmpSalaryDetail(idEmpSalary)
}

export async function deleteExpEmpSalary(idEmpSalary: number): Promise<void> {
  await client.execute({ sql: `DELETE FROM Exp_EmpSalary WHERE IDEmpSalary = ?`, args: [idEmpSalary] })
}

// ═══════════════════════════════════════════════════════════════════════════════════
//  EXP_EMPLOYEE OVERTIME HANDLERS
// ═══════════════════════════════════════════════════════════════════════════════════

function mapRowToExpEmpOverTimeDTO(row: Record<string, unknown>): ExpEmpOverTimeDetailDTO {
  return {
    idEmpOverTime: toNumber(row.IDEmpOverTime),
    idd: toNumber(row.IDD),
    iddFormatted: formatDate(toNumber(row.IDD)),
    idLogin: toNumber(row.IDLogin),
    loginName: String(row.LoginName ?? ''),
    idResources: toNumber(row.IDResources),
    resourcesName: String(row.ResourcesName ?? ''),
    description: row.Description != null ? String(row.Description) : null,
    hours: toNumber(row.Hours),
    overTime: toNumber(row.OverTime),
    finalized: toNumber(row.Finalized),
  }
}

export async function getExpEmpOverTimeDetail(idEmpOverTime: number): Promise<ExpEmpOverTimeDetailDTO> {
  const result = await client.execute({
    sql: `SELECT o.*, r.ResourceName AS ResourcesName, l.username AS LoginName
          FROM Exp_EmpOverTime o
          LEFT JOIN Com_Resources r ON o.IDResources = r.IDResources
          LEFT JOIN \`Auth_User\` l ON o.IDLogin = l.IDUser
          WHERE o.IDEmpOverTime = ?`,
    args: [idEmpOverTime],
  })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Employee overtime ${idEmpOverTime} not found`)
  return mapRowToExpEmpOverTimeDTO(row)
}

export async function getExpEmpOverTimesByDay(idDate: number): Promise<ExpEmpOverTimeDetailDTO[]> {
  const result = await client.execute({
    sql: `SELECT o.*, r.ResourceName AS ResourcesName, l.username AS LoginName
          FROM Exp_EmpOverTime o
          LEFT JOIN Com_Resources r ON o.IDResources = r.IDResources
          LEFT JOIN \`Auth_User\` l ON o.IDLogin = l.IDUser
          WHERE o.IDD = ?
          ORDER BY o.IDEmpOverTime ASC`,
    args: [idDate],
  })
  return (result.rows ?? []).map((r) => mapRowToExpEmpOverTimeDTO(r))
}

export async function createExpEmpOverTime(input: CreateExpEmpOverTimeInput): Promise<ExpEmpOverTimeDetailDTO> {
  await client.execute({
    sql: `INSERT INTO Exp_EmpOverTime (IDD, IDLogin, IDResources, Description, Hours, OverTime, Finalized)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [
      input.idd,
      input.idLogin ?? 1,
      input.idResources,
      input.description ?? null,
      input.hours ?? 0,
      input.overTime ?? 0,
      input.finalized ?? 0,
    ],
  })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create employee overtime')
  return getExpEmpOverTimeDetail(id)
}

export async function updateExpEmpOverTime(idEmpOverTime: number, input: UpdateExpEmpOverTimeInput): Promise<ExpEmpOverTimeDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idd !== undefined) { set.push('IDD = ?'); a.push(input.idd) }
  if (input.idResources !== undefined) { set.push('IDResources = ?'); a.push(input.idResources) }
  if (input.description !== undefined) { set.push('Description = ?'); a.push(input.description) }
  if (input.hours !== undefined) { set.push('Hours = ?'); a.push(input.hours) }
  if (input.overTime !== undefined) { set.push('OverTime = ?'); a.push(input.overTime) }
  if (input.finalized !== undefined) { set.push('Finalized = ?'); a.push(input.finalized) }
  if (set.length === 0) throw new Error('No fields to update')
  a.push(idEmpOverTime)
  await client.execute({ sql: `UPDATE Exp_EmpOverTime SET ${set.join(', ')} WHERE IDEmpOverTime = ?`, args: a })
  return getExpEmpOverTimeDetail(idEmpOverTime)
}

export async function deleteExpEmpOverTime(idEmpOverTime: number): Promise<void> {
  await client.execute({ sql: `DELETE FROM Exp_EmpOverTime WHERE IDEmpOverTime = ?`, args: [idEmpOverTime] })
}

// ═══════════════════════════════════════════════════════════════════════════════════
//  EXP_EMPLOYEE PAID HANDLERS
// ═══════════════════════════════════════════════════════════════════════════════════

function mapRowToExpEmpPaidDTO(row: Record<string, unknown>): ExpEmpPaidDetailDTO {
  return {
    idEmpPaid: toNumber(row.IDEmpPaid),
    idd: toNumber(row.IDD),
    iddFormatted: formatDate(toNumber(row.IDD)),
    idLogin: toNumber(row.IDLogin),
    loginName: String(row.LoginName ?? ''),
    idPaid: toNumber(row.IDPaid),
    idCashier: toNumber(row.IDCashier),
    cashierName: String(row.CashierName ?? ''),
    idResources: toNumber(row.IDResources),
    resourcesName: String(row.ResourcesName ?? ''),
    description: row.Description != null ? String(row.Description) : null,
    paid: toNumber(row.Paid),
    finalized: toNumber(row.Finalized),
  }
}

export async function getExpEmpPaidDetail(idEmpPaid: number): Promise<ExpEmpPaidDetailDTO> {
  const result = await client.execute({
    sql: `SELECT p.*, r.ResourceName AS ResourcesName, l.username AS LoginName, cr.ResourceName AS CashierName
          FROM Exp_EmpPaid p
          LEFT JOIN Com_Resources r ON p.IDResources = r.IDResources
          LEFT JOIN \`Auth_User\` l ON p.IDLogin = l.IDUser
          LEFT JOIN Com_Resources cr ON p.IDCashier = cr.IDResources
          WHERE p.IDEmpPaid = ?`,
    args: [idEmpPaid],
  })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Employee paid ${idEmpPaid} not found`)
  return mapRowToExpEmpPaidDTO(row)
}

export async function getExpEmpPaidsByDay(idDate: number): Promise<ExpEmpPaidDetailDTO[]> {
  const result = await client.execute({
    sql: `SELECT p.*, r.ResourceName AS ResourcesName, l.username AS LoginName, cr.ResourceName AS CashierName
          FROM Exp_EmpPaid p
          LEFT JOIN Com_Resources r ON p.IDResources = r.IDResources
          LEFT JOIN \`Auth_User\` l ON p.IDLogin = l.IDUser
          LEFT JOIN Com_Resources cr ON p.IDCashier = cr.IDResources
          WHERE p.IDD = ?
          ORDER BY p.IDEmpPaid ASC`,
    args: [idDate],
  })
  return (result.rows ?? []).map((r) => mapRowToExpEmpPaidDTO(r))
}

export async function createExpEmpPaid(input: CreateExpEmpPaidInput): Promise<ExpEmpPaidDetailDTO> {
  await client.execute({
    sql: `INSERT INTO Exp_EmpPaid (IDD, IDLogin, IDPaid, IDCashier, IDResources, Description, Paid, Finalized)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      input.idd,
      input.idLogin ?? 1,
      input.idPaid,
      input.idCashier ?? 1,
      input.idResources,
      input.description ?? null,
      input.paid ?? 0,
      input.finalized ?? 0,
    ],
  })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create employee paid')
  return getExpEmpPaidDetail(id)
}

export async function updateExpEmpPaid(idEmpPaid: number, input: UpdateExpEmpPaidInput): Promise<ExpEmpPaidDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idd !== undefined) { set.push('IDD = ?'); a.push(input.idd) }
  if (input.idPaid !== undefined) { set.push('IDPaid = ?'); a.push(input.idPaid) }
  if (input.idCashier !== undefined) { set.push('IDCashier = ?'); a.push(input.idCashier) }
  if (input.idResources !== undefined) { set.push('IDResources = ?'); a.push(input.idResources) }
  if (input.description !== undefined) { set.push('Description = ?'); a.push(input.description) }
  if (input.paid !== undefined) { set.push('Paid = ?'); a.push(input.paid) }
  if (input.finalized !== undefined) { set.push('Finalized = ?'); a.push(input.finalized) }
  if (set.length === 0) throw new Error('No fields to update')
  a.push(idEmpPaid)
  await client.execute({ sql: `UPDATE Exp_EmpPaid SET ${set.join(', ')} WHERE IDEmpPaid = ?`, args: a })
  return getExpEmpPaidDetail(idEmpPaid)
}

export async function deleteExpEmpPaid(idEmpPaid: number): Promise<void> {
  await client.execute({ sql: `DELETE FROM Exp_EmpPaid WHERE IDEmpPaid = ?`, args: [idEmpPaid] })
}

export async function getExpEmpPaidDescriptions(): Promise<string[]> {
  const r = await client.execute({
    sql: `SELECT DISTINCT TRIM(Description) AS Description FROM Exp_EmpPaid WHERE Description IS NOT NULL AND TRIM(Description) != '' ORDER BY Description COLLATE NOCASE ASC`,
    args: [],
  })
  return (r.rows ?? []).map((row: Record<string, unknown>) => String(row.Description ?? '')).filter((v) => v !== '')
}

// ── Exp_EmpCash (append-only event log) ──────

function mapRowToExpEmpCashDTO(row: Record<string, unknown>): import('./Exp.types.js').ExpEmpCashDetailDTO {
  return {
    idEmpCash: toNumber(row.IDEmpCash),
    idEmpPaid: toNumber(row.IDEmpPaid),
    idd: toNumber(row.IDD),
    idUpdate: toNumber(row.IDUpdate),
    idPaid: toNumber(row.IDPaid),
    idLogin: toNumber(row.IDLogin),
    loginName: String(row.LoginName ?? ''),
    idCashier: toNumber(row.IDCashier),
    cashierName: String(row.CashierName ?? ''),
    empPaid: toNumber(row.EmpPaid),
  }
}

export async function getExpEmpCashByDay(idDate: number): Promise<import('./Exp.types.js').ExpEmpCashDetailDTO[]> {
  const result = await client.execute({
    sql: `SELECT c.*, l.username AS LoginName, cr.ResourceName AS CashierName
          FROM Exp_EmpCash c
          LEFT JOIN \`Auth_User\` l ON c.IDLogin = l.IDUser
          LEFT JOIN Com_Resources cr ON c.IDCashier = cr.IDResources
          WHERE c.IDD = ?
          ORDER BY c.IDEmpCash ASC`,
    args: [idDate],
  })
  return (result.rows ?? []).map((r) => mapRowToExpEmpCashDTO(r as Record<string, unknown>))
}

export async function getExpEmpCashByPaidId(idEmpPaid: number): Promise<import('./Exp.types.js').ExpEmpCashDetailDTO[]> {
  const result = await client.execute({
    sql: `SELECT c.*, l.username AS LoginName, cr.ResourceName AS CashierName
          FROM Exp_EmpCash c
          LEFT JOIN \`Auth_User\` l ON c.IDLogin = l.IDUser
          LEFT JOIN Com_Resources cr ON c.IDCashier = cr.IDResources
          WHERE c.IDEmpPaid = ?
          ORDER BY c.IDEmpCash ASC`,
    args: [idEmpPaid],
  })
  return (result.rows ?? []).map((r) => mapRowToExpEmpCashDTO(r as Record<string, unknown>))
}



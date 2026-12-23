//#region apps/api/src/slices/Cap/Cap.handlers.ts
/**
 * Capital-specific handlers covering 7 sub-domains in order: Asset, Expense, Deposit, Income, Credit, Debit, Stake
 *
 * Provides:
 * - getCapitalsDayDetail(idDate): unified day-level query across all types
 * - Asset: getCapAssetDetail, getCapAssetByDay, create/update/delete, sub CRUD, cash, lookups
 * - Expense: same
 * - Deposit: master CRUD
 * - Income: same as Asset but customer-based
 * - Credit: master, income lines, payment lines, cash, category
 * - Debit: master, expense lines, payment lines, cash, category
 * - Stake: stake master, stakePaid, stakeInvest + cash logs
 *
 * All queries use raw SQL (client.execute) — consistent with Exp handlers.
 */
//#endregion

import { client } from '../../db/dbcontext.js'
import type {
  CapItemDTO,
  CapitalsDetailDTO,
  CapAssetDetailDTO, CreateCapAssetInput, UpdateCapAssetInput,
  CapAssetSubDetailDTO, CreateCapAssetSubInput, UpdateCapAssetSubInput,
  CapAssetCashDTO,
  CapExpenseDetailDTO, CreateCapExpenseInput, UpdateCapExpenseInput,
  CapExpenseSubDetailDTO, CreateCapExpenseSubInput, UpdateCapExpenseSubInput,
  CapExpenseCashDTO,
  CapDepositDetailDTO, CreateCapDepositInput, UpdateCapDepositInput,
  CapDepositCashDTO,
  CapIncomeDetailDTO, CreateCapIncomeInput, UpdateCapIncomeInput,
  CapIncomeSubDetailDTO, CreateCapIncomeSubInput, UpdateCapIncomeSubInput,
  CapIncomeCashDTO,
  CapCreditDetailDTO, CreateCapCreditInput, UpdateCapCreditInput,
  CapCreditIncomeDetailDTO, CreateCapCreditIncomeInput, UpdateCapCreditIncomeInput,
  CapCreditPaymentDetailDTO, CreateCapCreditPaymentInput, UpdateCapCreditPaymentInput,
  CapCreditCashDTO,
  CapDebitDetailDTO, CreateCapDebitInput, UpdateCapDebitInput,
  CapDebitExpenseDetailDTO, CreateCapDebitExpenseInput, UpdateCapDebitExpenseInput,
  CapDebitPaymentDetailDTO, CreateCapDebitPaymentInput, UpdateCapDebitPaymentInput,
  CapDebitCashDTO,
  CapStakeDetailDTO, CreateCapStakeInput, UpdateCapStakeInput,
  CapStakePaidDetailDTO, CreateCapStakePaidInput, UpdateCapStakePaidInput,
  CapStakePaidCashDTO,
  CapStakeInvestDetailDTO, CreateCapStakeInvestInput, UpdateCapStakeInvestInput,
  CapStakeInvestCashDTO,
} from './Cap.types.js'

// ── Helpers ────────────────────────────────────────────────────────────────

function toNumber(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : 0
}

function formatDate(idd: number): string {
  const str = String(idd)
  if (str.length !== 8) return str
  return `${str.slice(6, 8)}/${str.slice(4, 6)}/${str.slice(0, 4)}`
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

// ── Unified Day-Detail ────────────────────────────────────────────────────

export async function getCapitalsDayDetail(idDate: number): Promise<CapitalsDetailDTO> {
  const [assetRows, expenseRows, depositRows, incomeRows, creditRows, debitRows, stakeRows, stakePaidRows, stakeInvestRows] = await Promise.all([
    client.execute({ sql: `SELECT a.IDAsset, a.IDD, a.Amount, a.Discount, a.Total, a.Paid, a.Balance, a.VAT, a.VAmount, a.Finalized, COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS PartyName FROM Cap_Asset a LEFT JOIN Com_Supplier s ON a.IDSupplier = s.IDSupplier WHERE a.IDD = ?`, args: [idDate] }),
    client.execute({ sql: `SELECT e.IDExpense, e.IDD, e.Amount, e.Discount, e.Total, e.Paid, e.Balance, e.VAT, e.VAmount, e.Finalized, COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS PartyName FROM Cap_Expense e LEFT JOIN Com_Supplier s ON e.IDSupplier = s.IDSupplier WHERE e.IDD = ?`, args: [idDate] }),
    client.execute({ sql: `SELECT d.IDDeposit, d.IDD, d.CashIn AS Amount, 0 AS Discount, d.CashIn + d.CashOut AS Total, d.CashIn AS Paid, 0 AS VAT, 0 AS VAmount, 0 AS Finalized, COALESCE(r.ResourceName, '') AS PartyName FROM Cap_Deposit d LEFT JOIN Com_Resources r ON d.IDResources = r.IDResources WHERE d.IDD = ?`, args: [idDate] }),
    client.execute({ sql: `SELECT i.IDIncome, i.IDD, i.Amount, i.Discount, i.Total, i.Paid, i.Balance, i.VAT, i.VAmount, i.Finalized, COALESCE(c.CustomerName, c.FirstName || ' ' || COALESCE(c.LastName, '')) AS PartyName FROM Cap_Income i LEFT JOIN Com_Customer c ON i.IDCustomer = c.IDCustomer WHERE i.IDD = ?`, args: [idDate] }),
    client.execute({ sql: `SELECT cr.IDCredit, cr.IDD, cr.Credit AS Amount, 0 AS Discount, cr.Paid, 0 AS VAT, 0 AS VAmount, COALESCE(c.CustomerName, c.FirstName || ' ' || COALESCE(c.LastName, '')) AS PartyName FROM Cap_Credit cr LEFT JOIN Com_Customer c ON cr.IDCustomer = c.IDCustomer WHERE cr.IDD = ?`, args: [idDate] }),
    client.execute({ sql: `SELECT d.IDDebit, d.IDD, d.Debit AS Amount, 0 AS Discount, d.Total, d.Paid, d.Balance, 0 AS VAT, 0 AS VAmount, d.Finalized, COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS PartyName FROM Cap_Debit d LEFT JOIN Com_Supplier s ON d.IDSupplier = s.IDSupplier WHERE d.IDD = ?`, args: [idDate] }),
    client.execute({ sql: `SELECT s.IDStake, s.IDD, s.InvestorProfit + s.PartnerProfit + s.OwnerProfit AS Amount, 0 AS Discount, 0 AS Total, 0 AS Paid, 0 AS VAT, 0 AS VAmount, s.Finalized, COALESCE(r.ResourceName,'') AS PartyName FROM Cap_Stake s LEFT JOIN Com_Resources r ON s.IDResources = r.IDResources WHERE s.IDD = ?`, args: [idDate] }),
    client.execute({ sql: `SELECT p.IDStakePaid, p.IDD, p.Paid AS Amount, 0 AS Discount, 0 AS Total, p.Paid, 0 AS VAT, 0 AS VAmount, p.Finalized, COALESCE(r.ResourceName,'') AS PartyName FROM Cap_StakePaid p LEFT JOIN Com_Resources r ON p.IDResources = r.IDResources WHERE p.IDD = ?`, args: [idDate] }),
    client.execute({ sql: `SELECT i.IDStakeInvest, i.IDD, i.InvestDeposit AS Amount, 0 AS Discount, 0 AS Total, i.InvestDeposit AS Paid, 0 AS VAT, 0 AS VAmount, i.Finalized, COALESCE(r.ResourceName,'') AS PartyName FROM Cap_StakeInvest i LEFT JOIN Com_Resources r ON i.IDResources = r.IDResources WHERE i.IDD = ?`, args: [idDate] }),
  ])

  const items: CapItemDTO[] = [
    ...(assetRows.rows ?? []).map((r: Record<string, unknown>) => ({ type: 'asset' as const, id: toNumber(r.IDAsset), idd: toNumber(r.IDD), partyName: String(r.PartyName ?? ''), amount: toNumber(r.Amount), discount: toNumber(r.Discount), paid: toNumber(r.Paid), vat: toNumber(r.VAT), vAmount: toNumber(r.VAmount), finalized: toNumber(r.Finalized) })),
    ...(expenseRows.rows ?? []).map((r: Record<string, unknown>) => ({ type: 'expense' as const, id: toNumber(r.IDExpense), idd: toNumber(r.IDD), partyName: String(r.PartyName ?? ''), amount: toNumber(r.Amount), discount: toNumber(r.Discount), paid: toNumber(r.Paid), vat: toNumber(r.VAT), vAmount: toNumber(r.VAmount), finalized: toNumber(r.Finalized) })),
    ...(depositRows.rows ?? []).map((r: Record<string, unknown>) => ({ type: 'deposit' as const, id: toNumber(r.IDDeposit), idd: toNumber(r.IDD), partyName: String(r.PartyName ?? ''), amount: toNumber(r.Amount), discount: 0, paid: toNumber(r.Paid), vat: 0, vAmount: 0, finalized: 0 })),
    ...(incomeRows.rows ?? []).map((r: Record<string, unknown>) => ({ type: 'income' as const, id: toNumber(r.IDIncome), idd: toNumber(r.IDD), partyName: String(r.PartyName ?? ''), amount: toNumber(r.Amount), discount: toNumber(r.Discount), paid: toNumber(r.Paid), vat: toNumber(r.VAT), vAmount: toNumber(r.VAmount), finalized: toNumber(r.Finalized) })),
    ...(creditRows.rows ?? []).map((r: Record<string, unknown>) => ({ type: 'credit' as const, id: toNumber(r.IDCredit), idd: toNumber(r.IDD), partyName: String(r.PartyName ?? ''), amount: toNumber(r.Credit ?? r.Amount), discount: 0, paid: toNumber(r.Paid), vat: 0, vAmount: 0, finalized: 0 })),
    ...(debitRows.rows ?? []).map((r: Record<string, unknown>) => ({ type: 'debit' as const, id: toNumber(r.IDDebit), idd: toNumber(r.IDD), partyName: String(r.PartyName ?? ''), amount: toNumber(r.Debit ?? r.Amount), discount: 0, paid: toNumber(r.Paid), vat: 0, vAmount: 0, finalized: toNumber(r.Finalized) })),
    ...(stakeRows.rows ?? []).map((r: Record<string, unknown>) => ({ type: 'stake' as const, id: toNumber(r.IDStake), idd: toNumber(r.IDD), partyName: String(r.PartyName ?? ''), amount: toNumber(r.Amount), discount: 0, paid: 0, vat: 0, vAmount: 0, finalized: toNumber(r.Finalized) })),
    ...(stakePaidRows.rows ?? []).map((r: Record<string, unknown>) => ({ type: 'stakePaid' as const, id: toNumber(r.IDStakePaid), idd: toNumber(r.IDD), partyName: String(r.PartyName ?? ''), amount: toNumber(r.Amount), discount: 0, paid: toNumber(r.Paid), vat: 0, vAmount: 0, finalized: toNumber(r.Finalized) })),
    ...(stakeInvestRows.rows ?? []).map((r: Record<string, unknown>) => ({ type: 'stakeInvest' as const, id: toNumber(r.IDStakeInvest), idd: toNumber(r.IDD), partyName: String(r.PartyName ?? ''), amount: toNumber(r.Amount), discount: 0, paid: toNumber(r.Paid), vat: 0, vAmount: 0, finalized: toNumber(r.Finalized) })),
  ]

  return { idDate, date: formatDate(idDate), wDay: weekdayOf(idDate), items }
}

// ════════════════════════════════════════════════════════════════
//  CAP_ASSET HANDLERS
// ════════════════════════════════════════════════════════════════

function mapRowToCapAssetDTO(row: Record<string, unknown>): CapAssetDetailDTO {
  return {
    idAsset: toNumber(row.IDAsset), idd: toNumber(row.IDD), iddFormatted: formatDate(toNumber(row.IDD)),
    idPaid: toNumber(row.IDPaid), idLogin: toNumber(row.IDLogin), loginName: String(row.LoginName ?? ''),
    idCashier: toNumber(row.IDCashier), cashierName: String(row.CashierName ?? ''),
    idCategory: row.IDCategory != null ? toNumber(row.IDCategory) : null,
    idSupplier: toNumber(row.IDSupplier), categoryName: String(row.CategoryName ?? ''), supplierName: String(row.SupplierName ?? ''),
    billNo: row.Bill_No != null ? String(row.Bill_No) : null,
    vat: toNumber(row.VAT), amount: toNumber(row.Amount), vAmount: toNumber(row.VAmount), discount: toNumber(row.Discount),
    total: toNumber(row.Total), paid: toNumber(row.Paid), balance: toNumber(row.Balance), finalized: toNumber(row.Finalized),
  }
}

export async function getCapAssetDetail(idAsset: number): Promise<CapAssetDetailDTO> {
  const result = await client.execute({
    sql: `SELECT a.*, COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS SupplierName, c.Category AS CategoryName, l.username AS LoginName, cs.ResourceName AS CashierName
          FROM Cap_Asset a LEFT JOIN Com_Supplier s ON a.IDSupplier = s.IDSupplier LEFT JOIN Cap_AssetCategory c ON a.IDCategory = c.IDCategory LEFT JOIN \`Auth_User\` l ON a.IDLogin = l.IDUser LEFT JOIN Com_Resources cs ON a.IDCashier = cs.IDResources WHERE a.IDAsset = ?`,
    args: [idAsset],
  })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Cap asset ${idAsset} not found`)
  return mapRowToCapAssetDTO(row)
}

export async function getCapAssetByDay(idDate: number): Promise<CapAssetDetailDTO[]> {
  const result = await client.execute({
    sql: `SELECT a.*, COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS SupplierName, c.Category AS CategoryName, l.username AS LoginName, cs.ResourceName AS CashierName
          FROM Cap_Asset a LEFT JOIN Com_Supplier s ON a.IDSupplier = s.IDSupplier LEFT JOIN Cap_AssetCategory c ON a.IDCategory = c.IDCategory LEFT JOIN \`Auth_User\` l ON a.IDLogin = l.IDUser LEFT JOIN Com_Resources cs ON a.IDCashier = cs.IDResources WHERE a.IDD = ? ORDER BY a.IDAsset ASC`,
    args: [idDate],
  })
  return (result.rows ?? []).map((r) => mapRowToCapAssetDTO(r))
}

export async function createCapAsset(input: CreateCapAssetInput): Promise<CapAssetDetailDTO> {
  await client.execute({
    sql: `INSERT INTO Cap_Asset (IDCategory, IDD, IDPaid, IDLogin, IDBatch, IDCashier, IDSupplier, Bill_No, VAT, Amount, VAmount, Discount, Total, Paid, Balance, Finalized) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [input.idCategory ?? null, input.idd, input.idPaid, input.idLogin ?? 1, input.idBatch ?? 1, input.idCashier ?? 1, input.idSupplier, input.billNo ?? null, input.vat ?? 0, input.amount ?? 0, input.vAmount ?? 0, input.discount ?? 0, input.total ?? 0, input.paid ?? 0, input.balance ?? 0, input.finalized ?? 0],
  })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create cap asset')
  return getCapAssetDetail(id)
}

export async function updateCapAsset(idAsset: number, input: UpdateCapAssetInput): Promise<CapAssetDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idd !== undefined) { set.push('IDD = ?'); a.push(input.idd) }
  if (input.idPaid !== undefined) { set.push('IDPaid = ?'); a.push(input.idPaid) }
  if (input.idCashier !== undefined) { set.push('IDCashier = ?'); a.push(input.idCashier) }
  if (input.idCategory !== undefined) { set.push('IDCategory = ?'); a.push(input.idCategory) }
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
  a.push(idAsset)
  await client.execute({ sql: `UPDATE Cap_Asset SET ${set.join(', ')} WHERE IDAsset = ?`, args: a })
  return getCapAssetDetail(idAsset)
}

export async function deleteCapAsset(idAsset: number): Promise<void> {
  await client.execute({ sql: `DELETE FROM Cap_Asset WHERE IDAsset = ?`, args: [idAsset] })
}

// ── Asset Sub ──────
function mapRowToCapAssetSubDTO(row: Record<string, unknown>): CapAssetSubDetailDTO {
  return { idAssetSub: toNumber(row.IDAssetSub), idAsset: toNumber(row.IDAsset), idDescriptionSub: toNumber(row.IDDescriptionSub), descriptionName: String(row.DescriptionName ?? ''), vatSub: toNumber(row.VatSub), vAmountSub: toNumber(row.VAmountSub), qty: toNumber(row.Qty), rate: toNumber(row.Rate), amountSub: toNumber(row.AmountSub) }
}
async function getCapAssetSubDetail(id: number): Promise<CapAssetSubDetailDTO> {
  const r = await client.execute({ sql: `SELECT s.*, d.DescriptionSub AS DescriptionName FROM Cap_AssetSub s LEFT JOIN Cap_AssetDescriptionSub d ON s.IDDescriptionSub = d.IDDescriptionSub WHERE s.IDAssetSub = ?`, args: [id] })
  const row = r.rows?.[0]; if (!row) throw new Error(`Asset sub ${id} not found`); return mapRowToCapAssetSubDTO(row)
}
export async function getCapAssetSubs(idAsset: number): Promise<CapAssetSubDetailDTO[]> {
  const r = await client.execute({ sql: `SELECT s.*, d.DescriptionSub AS DescriptionName FROM Cap_AssetSub s LEFT JOIN Cap_AssetDescriptionSub d ON s.IDDescriptionSub = d.IDDescriptionSub WHERE s.IDAsset = ? ORDER BY s.IDAssetSub ASC`, args: [idAsset] })
  return (r.rows ?? []).map((x) => mapRowToCapAssetSubDTO(x))
}
export async function createCapAssetSub(input: CreateCapAssetSubInput): Promise<CapAssetSubDetailDTO> {
  await client.execute({ sql: `INSERT INTO Cap_AssetSub (IDAsset, IDDescriptionSub, Qty, Rate, AmountSub, VatSub, VAmountSub) VALUES (?, ?, ?, ?, ?, ?, ?)`, args: [input.idAsset, input.idDescriptionSub, input.qty ?? 1, input.rate ?? 0, input.amountSub ?? 0, input.vatSub ?? 0, input.vAmountSub ?? 0] })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`); const id = toNumber(idRes.rows?.[0]?.id); if (!id) throw new Error('Failed to create asset sub'); return getCapAssetSubDetail(id)
}
export async function updateCapAssetSub(id: number, input: UpdateCapAssetSubInput): Promise<CapAssetSubDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idDescriptionSub !== undefined) { set.push('IDDescriptionSub = ?'); a.push(input.idDescriptionSub) }
  if (input.vatSub !== undefined) { set.push('VatSub = ?'); a.push(input.vatSub) }
  if (input.vAmountSub !== undefined) { set.push('VAmountSub = ?'); a.push(input.vAmountSub) }
  if (input.qty !== undefined) { set.push('Qty = ?'); a.push(input.qty) }
  if (input.rate !== undefined) { set.push('Rate = ?'); a.push(input.rate) }
  if (input.amountSub !== undefined) { set.push('AmountSub = ?'); a.push(input.amountSub) }
  if (set.length === 0) throw new Error('No fields to update'); a.push(id)
  await client.execute({ sql: `UPDATE Cap_AssetSub SET ${set.join(', ')} WHERE IDAssetSub = ?`, args: a }); return getCapAssetSubDetail(id)
}
export async function deleteCapAssetSub(id: number): Promise<void> { await client.execute({ sql: `DELETE FROM Cap_AssetSub WHERE IDAssetSub = ?`, args: [id] }) }

// ── Asset Cash ──────
function mapRowToCapAssetCashDTO(row: Record<string, unknown>): CapAssetCashDTO {
  return { idAssetCash: toNumber(row.IDAssetCash), idAsset: toNumber(row.IDAsset), idd: toNumber(row.IDD), idUpdate: toNumber(row.IDUpdate), idPaid: toNumber(row.IDPaid), idLogin: toNumber(row.IDLogin), idCashier: toNumber(row.IDCashier), assetPaid: toNumber(row.AssetPaid) }
}
export async function getCapAssetCash(idAsset: number): Promise<CapAssetCashDTO[]> {
  const r = await client.execute({ sql: `SELECT * FROM Cap_AssetCash WHERE IDAsset = ? ORDER BY IDAssetCash ASC`, args: [idAsset] }); return (r.rows ?? []).map((x) => mapRowToCapAssetCashDTO(x))
}

// ── Asset Lookups ──────
export async function getCapAssetCategories(): Promise<{ idCategory: number; category: string }[]> {
  const r = await client.execute({ sql: `SELECT IDCategory, Category FROM Cap_AssetCategory ORDER BY IDCategory ASC`, args: [] }); return (r.rows ?? []).map((row: Record<string, unknown>) => ({ idCategory: toNumber(row.IDCategory), category: String(row.Category ?? '') }))
}
export async function createCapAssetCategory(input: { category: string }): Promise<{ idCategory: number; category: string }> {
  await client.execute({ sql: `INSERT INTO Cap_AssetCategory (Category) VALUES (?)`, args: [input.category] }); const idRes = await client.execute(`SELECT last_insert_rowid() AS id`); const id = toNumber(idRes.rows?.[0]?.id); if (!id) throw new Error('Failed to create asset category'); return { idCategory: id, category: input.category }
}
export async function updateCapAssetCategory(id: number, input: { category?: string }): Promise<{ idCategory: number; category: string }> {
  if (input.category === undefined) throw new Error('category is required'); await client.execute({ sql: `UPDATE Cap_AssetCategory SET Category = ? WHERE IDCategory = ?`, args: [input.category, id] }); return { idCategory: id, category: input.category }
}
export async function getCapAssetDescriptionSubs(): Promise<{ idDescriptionSub: number; descriptionSub: string }[]> {
  const r = await client.execute({ sql: `SELECT IDDescriptionSub, DescriptionSub FROM Cap_AssetDescriptionSub ORDER BY IDDescriptionSub ASC`, args: [] }); return (r.rows ?? []).map((row: Record<string, unknown>) => ({ idDescriptionSub: toNumber(row.IDDescriptionSub), descriptionSub: String(row.DescriptionSub ?? '') }))
}
export async function createCapAssetDescriptionSub(input: { descriptionSub: string }): Promise<{ idDescriptionSub: number; descriptionSub: string }> {
  await client.execute({ sql: `INSERT INTO Cap_AssetDescriptionSub (DescriptionSub) VALUES (?)`, args: [input.descriptionSub] }); const idRes = await client.execute(`SELECT last_insert_rowid() AS id`); const id = toNumber(idRes.rows?.[0]?.id); if (!id) throw new Error('Failed to create asset description'); return { idDescriptionSub: id, descriptionSub: input.descriptionSub }
}
export async function updateCapAssetDescriptionSub(id: number, input: { descriptionSub?: string }): Promise<{ idDescriptionSub: number; descriptionSub: string }> {
  if (input.descriptionSub === undefined) throw new Error('descriptionSub is required'); await client.execute({ sql: `UPDATE Cap_AssetDescriptionSub SET DescriptionSub = ? WHERE IDDescriptionSub = ?`, args: [input.descriptionSub, id] }); return { idDescriptionSub: id, descriptionSub: input.descriptionSub }
}

// ════════════════════════════════════════════════════════════════
//  CAP_EXPENSE HANDLERS
// ════════════════════════════════════════════════════════════════

function mapRowToCapExpenseDTO(row: Record<string, unknown>): CapExpenseDetailDTO {
  return {
    idExpense: toNumber(row.IDExpense), idd: toNumber(row.IDD), iddFormatted: formatDate(toNumber(row.IDD)),
    idPaid: toNumber(row.IDPaid), idLogin: toNumber(row.IDLogin), loginName: String(row.LoginName ?? ''),
    idCashier: toNumber(row.IDCashier), cashierName: String(row.CashierName ?? ''),
    idCategory: row.IDCategory != null ? toNumber(row.IDCategory) : null,
    idSupplier: toNumber(row.IDSupplier), categoryName: String(row.CategoryName ?? ''), supplierName: String(row.SupplierName ?? ''),
    billNo: row.Bill_No != null ? String(row.Bill_No) : null,
    vat: toNumber(row.VAT), amount: toNumber(row.Amount), vAmount: toNumber(row.VAmount), discount: toNumber(row.Discount),
    total: toNumber(row.Total), paid: toNumber(row.Paid), balance: toNumber(row.Balance), finalized: toNumber(row.Finalized),
  }
}
export async function getCapExpenseDetail(idExpense: number): Promise<CapExpenseDetailDTO> {
  const r = await client.execute({ sql: `SELECT e.*, COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS SupplierName, c.Category AS CategoryName, l.username AS LoginName, cs.ResourceName AS CashierName FROM Cap_Expense e LEFT JOIN Com_Supplier s ON e.IDSupplier = s.IDSupplier LEFT JOIN Cap_ExpenseCategory c ON e.IDCategory = c.IDCategory LEFT JOIN \`Auth_User\` l ON e.IDLogin = l.IDUser LEFT JOIN Com_Resources cs ON e.IDCashier = cs.IDResources WHERE e.IDExpense = ?`, args: [idExpense] })
  const row = r.rows?.[0]; if (!row) throw new Error(`Cap expense ${idExpense} not found`); return mapRowToCapExpenseDTO(row)
}
export async function getCapExpenseByDay(idDate: number): Promise<CapExpenseDetailDTO[]> {
  const r = await client.execute({ sql: `SELECT e.*, COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS SupplierName, c.Category AS CategoryName, l.username AS LoginName, cs.ResourceName AS CashierName FROM Cap_Expense e LEFT JOIN Com_Supplier s ON e.IDSupplier = s.IDSupplier LEFT JOIN Cap_ExpenseCategory c ON e.IDCategory = c.IDCategory LEFT JOIN \`Auth_User\` l ON e.IDLogin = l.IDUser LEFT JOIN Com_Resources cs ON e.IDCashier = cs.IDResources WHERE e.IDD = ? ORDER BY e.IDExpense ASC`, args: [idDate] })
  return (r.rows ?? []).map((x) => mapRowToCapExpenseDTO(x))
}
export async function createCapExpense(input: CreateCapExpenseInput): Promise<CapExpenseDetailDTO> {
  await client.execute({ sql: `INSERT INTO Cap_Expense (IDCategory, IDD, IDPaid, IDLogin, IDBatch, IDCashier, IDSupplier, Bill_No, VAT, Amount, VAmount, Discount, Total, Paid, Balance, Finalized) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, args: [input.idCategory ?? null, input.idd, input.idPaid, input.idLogin ?? 1, input.idBatch ?? 1, input.idCashier ?? 1, input.idSupplier, input.billNo ?? null, input.vat ?? 0, input.amount ?? 0, input.vAmount ?? 0, input.discount ?? 0, input.total ?? 0, input.paid ?? 0, input.balance ?? 0, input.finalized ?? 0] })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`); const id = toNumber(idRes.rows?.[0]?.id); if (!id) throw new Error('Failed to create cap expense'); return getCapExpenseDetail(id)
}
export async function updateCapExpense(idExpense: number, input: UpdateCapExpenseInput): Promise<CapExpenseDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idd !== undefined) { set.push('IDD = ?'); a.push(input.idd) }
  if (input.idPaid !== undefined) { set.push('IDPaid = ?'); a.push(input.idPaid) }
  if (input.idCashier !== undefined) { set.push('IDCashier = ?'); a.push(input.idCashier) }
  if (input.idCategory !== undefined) { set.push('IDCategory = ?'); a.push(input.idCategory) }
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
  if (set.length === 0) throw new Error('No fields to update'); a.push(idExpense); await client.execute({ sql: `UPDATE Cap_Expense SET ${set.join(', ')} WHERE IDExpense = ?`, args: a }); return getCapExpenseDetail(idExpense)
}
export async function deleteCapExpense(idExpense: number): Promise<void> { await client.execute({ sql: `DELETE FROM Cap_Expense WHERE IDExpense = ?`, args: [idExpense] }) }

function mapRowToCapExpenseSubDTO(row: Record<string, unknown>): CapExpenseSubDetailDTO {
  return { idExpenseSub: toNumber(row.IDExpenseSub), idExpense: toNumber(row.IDExpense), idDescriptionSub: toNumber(row.IDDescriptionSub), descriptionName: String(row.DescriptionName ?? ''), vatSub: toNumber(row.VatSub), vAmountSub: toNumber(row.VAmountSub), qty: toNumber(row.Qty), rate: toNumber(row.Rate), amountSub: toNumber(row.AmountSub) }
}
async function getCapExpenseSubDetail(id: number): Promise<CapExpenseSubDetailDTO> {
  const r = await client.execute({ sql: `SELECT s.*, d.DescriptionSub AS DescriptionName FROM Cap_ExpenseSub s LEFT JOIN Cap_ExpenseDescriptionSub d ON s.IDDescriptionSub = d.IDDescriptionSub WHERE s.IDExpenseSub = ?`, args: [id] }); const row = r.rows?.[0]; if (!row) throw new Error(`Expense sub ${id} not found`); return mapRowToCapExpenseSubDTO(row)
}
export async function getCapExpenseSubs(idExpense: number): Promise<CapExpenseSubDetailDTO[]> {
  const r = await client.execute({ sql: `SELECT s.*, d.DescriptionSub AS DescriptionName FROM Cap_ExpenseSub s LEFT JOIN Cap_ExpenseDescriptionSub d ON s.IDDescriptionSub = d.IDDescriptionSub WHERE s.IDExpense = ? ORDER BY s.IDExpenseSub ASC`, args: [idExpense] }); return (r.rows ?? []).map((x) => mapRowToCapExpenseSubDTO(x))
}
export async function createCapExpenseSub(input: CreateCapExpenseSubInput): Promise<CapExpenseSubDetailDTO> {
  await client.execute({ sql: `INSERT INTO Cap_ExpenseSub (IDExpense, IDDescriptionSub, Qty, Rate, AmountSub, VatSub, VAmountSub) VALUES (?, ?, ?, ?, ?, ?, ?)`, args: [input.idExpense, input.idDescriptionSub, input.qty ?? 1, input.rate ?? 0, input.amountSub ?? 0, input.vatSub ?? 0, input.vAmountSub ?? 0] })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`); const id = toNumber(idRes.rows?.[0]?.id); if (!id) throw new Error('Failed to create expense sub'); return getCapExpenseSubDetail(id)
}
export async function updateCapExpenseSub(id: number, input: UpdateCapExpenseSubInput): Promise<CapExpenseSubDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idDescriptionSub !== undefined) { set.push('IDDescriptionSub = ?'); a.push(input.idDescriptionSub) }
  if (input.vatSub !== undefined) { set.push('VatSub = ?'); a.push(input.vatSub) }
  if (input.vAmountSub !== undefined) { set.push('VAmountSub = ?'); a.push(input.vAmountSub) }
  if (input.qty !== undefined) { set.push('Qty = ?'); a.push(input.qty) }
  if (input.rate !== undefined) { set.push('Rate = ?'); a.push(input.rate) }
  if (input.amountSub !== undefined) { set.push('AmountSub = ?'); a.push(input.amountSub) }
  if (set.length === 0) throw new Error('No fields to update'); a.push(id); await client.execute({ sql: `UPDATE Cap_ExpenseSub SET ${set.join(', ')} WHERE IDExpenseSub = ?`, args: a }); return getCapExpenseSubDetail(id)
}
export async function deleteCapExpenseSub(id: number): Promise<void> { await client.execute({ sql: `DELETE FROM Cap_ExpenseSub WHERE IDExpenseSub = ?`, args: [id] }) }

function mapRowToCapExpenseCashDTO(row: Record<string, unknown>): CapExpenseCashDTO {
  return { idExpenseCash: toNumber(row.IDExpenseCash), idExpense: toNumber(row.IDExpense), idd: toNumber(row.IDD), idUpdate: toNumber(row.IDUpdate), idPaid: toNumber(row.IDPaid), idLogin: toNumber(row.IDLogin), idCashier: toNumber(row.IDCashier), expensePaid: toNumber(row.ExpensePaid) }
}
export async function getCapExpenseCash(idExpense: number): Promise<CapExpenseCashDTO[]> {
  const r = await client.execute({ sql: `SELECT * FROM Cap_ExpenseCash WHERE IDExpense = ? ORDER BY IDExpenseCash ASC`, args: [idExpense] }); return (r.rows ?? []).map((x) => mapRowToCapExpenseCashDTO(x))
}
export async function getCapExpenseCategories(): Promise<{ idCategory: number; category: string }[]> {
  const r = await client.execute({ sql: `SELECT IDCategory, Category FROM Cap_ExpenseCategory ORDER BY IDCategory ASC`, args: [] }); return (r.rows ?? []).map((row: Record<string, unknown>) => ({ idCategory: toNumber(row.IDCategory), category: String(row.Category ?? '') }))
}
export async function createCapExpenseCategory(input: { category: string }): Promise<{ idCategory: number; category: string }> {
  await client.execute({ sql: `INSERT INTO Cap_ExpenseCategory (Category) VALUES (?)`, args: [input.category] }); const idRes = await client.execute(`SELECT last_insert_rowid() AS id`); const id = toNumber(idRes.rows?.[0]?.id); if (!id) throw new Error('Failed to create expense category'); return { idCategory: id, category: input.category }
}
export async function updateCapExpenseCategory(id: number, input: { category?: string }): Promise<{ idCategory: number; category: string }> {
  if (input.category === undefined) throw new Error('category is required'); await client.execute({ sql: `UPDATE Cap_ExpenseCategory SET Category = ? WHERE IDCategory = ?`, args: [input.category, id] }); return { idCategory: id, category: input.category }
}
export async function getCapExpenseDescriptionSubs(): Promise<{ idDescriptionSub: number; descriptionSub: string }[]> {
  const r = await client.execute({ sql: `SELECT IDDescriptionSub, DescriptionSub FROM Cap_ExpenseDescriptionSub ORDER BY IDDescriptionSub ASC`, args: [] }); return (r.rows ?? []).map((row: Record<string, unknown>) => ({ idDescriptionSub: toNumber(row.IDDescriptionSub), descriptionSub: String(row.DescriptionSub ?? '') }))
}
export async function createCapExpenseDescriptionSub(input: { descriptionSub: string }): Promise<{ idDescriptionSub: number; descriptionSub: string }> {
  await client.execute({ sql: `INSERT INTO Cap_ExpenseDescriptionSub (DescriptionSub) VALUES (?)`, args: [input.descriptionSub] }); const idRes = await client.execute(`SELECT last_insert_rowid() AS id`); const id = toNumber(idRes.rows?.[0]?.id); if (!id) throw new Error('Failed to create expense description'); return { idDescriptionSub: id, descriptionSub: input.descriptionSub }
}
export async function updateCapExpenseDescriptionSub(id: number, input: { descriptionSub?: string }): Promise<{ idDescriptionSub: number; descriptionSub: string }> {
  if (input.descriptionSub === undefined) throw new Error('descriptionSub is required'); await client.execute({ sql: `UPDATE Cap_ExpenseDescriptionSub SET DescriptionSub = ? WHERE IDDescriptionSub = ?`, args: [input.descriptionSub, id] }); return { idDescriptionSub: id, descriptionSub: input.descriptionSub }
}

// ════════════════════════════════════════════════════════════════
//  CAP_DEPOSIT HANDLERS
// ════════════════════════════════════════════════════════════════

function mapRowToCapDepositDTO(row: Record<string, unknown>): CapDepositDetailDTO {
  return {
    idDeposit: toNumber(row.IDDeposit), idd: toNumber(row.IDD), iddFormatted: formatDate(toNumber(row.IDD)),
    idPaid: toNumber(row.IDPaid), idLogin: toNumber(row.IDLogin), loginName: String(row.LoginName ?? ''),
    idCashier: toNumber(row.IDCashier), cashierName: String(row.CashierName ?? ''),
    idResources: toNumber(row.IDResources), resourcesName: String(row.ResourcesName ?? ''),
    description: row.Description != null ? String(row.Description) : null,
    cashOut: toNumber(row.CashOut), cashIn: toNumber(row.CashIn),
  }
}
export async function getCapDepositDetail(idDeposit: number): Promise<CapDepositDetailDTO> {
  const r = await client.execute({ sql: `SELECT d.*, r.ResourceName AS ResourcesName, l.username AS LoginName, cs.ResourceName AS CashierName FROM Cap_Deposit d LEFT JOIN Com_Resources r ON d.IDResources = r.IDResources LEFT JOIN \`Auth_User\` l ON d.IDLogin = l.IDUser LEFT JOIN Com_Resources cs ON d.IDCashier = cs.IDResources WHERE d.IDDeposit = ?`, args: [idDeposit] })
  const row = r.rows?.[0]; if (!row) throw new Error(`Cap deposit ${idDeposit} not found`); return mapRowToCapDepositDTO(row)
}
export async function getCapDepositByDay(idDate: number): Promise<CapDepositDetailDTO[]> {
  const r = await client.execute({ sql: `SELECT d.*, r.ResourceName AS ResourcesName, l.username AS LoginName, cs.ResourceName AS CashierName FROM Cap_Deposit d LEFT JOIN Com_Resources r ON d.IDResources = r.IDResources LEFT JOIN \`Auth_User\` l ON d.IDLogin = l.IDUser LEFT JOIN Com_Resources cs ON d.IDCashier = cs.IDResources WHERE d.IDD = ? ORDER BY d.IDDeposit ASC`, args: [idDate] })
  return (r.rows ?? []).map((x) => mapRowToCapDepositDTO(x))
}
export async function createCapDeposit(input: CreateCapDepositInput): Promise<CapDepositDetailDTO> {
  await client.execute({ sql: `INSERT INTO Cap_Deposit (IDD, IDPaid, IDLogin, IDCashier, IDResources, Description, CashOut, CashIn) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, args: [input.idd, input.idPaid, input.idLogin ?? 1, input.idCashier ?? 1, input.idResources, input.description ?? null, input.cashOut ?? 0, input.cashIn ?? 0] })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`); const id = toNumber(idRes.rows?.[0]?.id); if (!id) throw new Error('Failed to create cap deposit'); return getCapDepositDetail(id)
}
export async function updateCapDeposit(idDeposit: number, input: UpdateCapDepositInput): Promise<CapDepositDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idd !== undefined) { set.push('IDD = ?'); a.push(input.idd) }
  if (input.idPaid !== undefined) { set.push('IDPaid = ?'); a.push(input.idPaid) }
  if (input.idCashier !== undefined) { set.push('IDCashier = ?'); a.push(input.idCashier) }
  if (input.idResources !== undefined) { set.push('IDResources = ?'); a.push(input.idResources) }
  if (input.description !== undefined) { set.push('Description = ?'); a.push(input.description) }
  if (input.cashOut !== undefined) { set.push('CashOut = ?'); a.push(input.cashOut) }
  if (input.cashIn !== undefined) { set.push('CashIn = ?'); a.push(input.cashIn) }
  if (set.length === 0) throw new Error('No fields to update'); a.push(idDeposit); await client.execute({ sql: `UPDATE Cap_Deposit SET ${set.join(', ')} WHERE IDDeposit = ?`, args: a }); return getCapDepositDetail(idDeposit)
}
export async function deleteCapDeposit(idDeposit: number): Promise<void> { await client.execute({ sql: `DELETE FROM Cap_Deposit WHERE IDDeposit = ?`, args: [idDeposit] }) }
export async function getCapDepositDescriptions(): Promise<string[]> {
  const r = await client.execute({ sql: `SELECT DISTINCT TRIM(Description) AS Description FROM Cap_Deposit WHERE Description IS NOT NULL AND TRIM(Description) != '' ORDER BY Description COLLATE NOCASE ASC`, args: [] })
  return (r.rows ?? []).map((row: Record<string, unknown>) => String(row.Description ?? '')).filter((v) => v !== '')
}

function mapRowToCapDepositCashDTO(row: Record<string, unknown>): CapDepositCashDTO {
  return { idDepositCash: toNumber(row.IDDepositCash), idDeposit: toNumber(row.IDDeposit), idd: toNumber(row.IDD), idUpdate: toNumber(row.IDUpdate), idPaid: toNumber(row.IDPaid), idLogin: toNumber(row.IDLogin), idCashier: toNumber(row.IDCashier), cashOut: toNumber(row.CashOut), cashIn: toNumber(row.CashIn) }
}
export async function getCapDepositCash(idDeposit: number): Promise<CapDepositCashDTO[]> {
  const r = await client.execute({ sql: `SELECT * FROM Cap_DepositCash WHERE IDDeposit = ? ORDER BY IDDepositCash ASC`, args: [idDeposit] }); return (r.rows ?? []).map((x) => mapRowToCapDepositCashDTO(x))
}

// ════════════════════════════════════════════════════════════════
//  CAP_INCOME HANDLERS
// ════════════════════════════════════════════════════════════════

function mapRowToCapIncomeDTO(row: Record<string, unknown>): CapIncomeDetailDTO {
  return {
    idIncome: toNumber(row.IDIncome), idd: toNumber(row.IDD), iddFormatted: formatDate(toNumber(row.IDD)),
    idPaid: toNumber(row.IDPaid), idLogin: toNumber(row.IDLogin), loginName: String(row.LoginName ?? ''),
    idCashier: toNumber(row.IDCashier), cashierName: String(row.CashierName ?? ''),
    idCategory: row.IDCategory != null ? toNumber(row.IDCategory) : null,
    idCustomer: toNumber(row.IDCustomer), categoryName: String(row.CategoryName ?? ''), customerName: String(row.CustomerName ?? ''),
    billNo: row.Bill_No != null ? String(row.Bill_No) : null,
    vat: toNumber(row.VAT), amount: toNumber(row.Amount), vAmount: toNumber(row.VAmount), discount: toNumber(row.Discount),
    total: toNumber(row.Total), paid: toNumber(row.Paid), balance: toNumber(row.Balance), finalized: toNumber(row.Finalized),
  }
}
export async function getCapIncomeDetail(idIncome: number): Promise<CapIncomeDetailDTO> {
  const r = await client.execute({ sql: `SELECT i.*, COALESCE(cu.CustomerName, cu.FirstName || ' ' || COALESCE(cu.LastName, '')) AS CustomerName, cat.Category AS CategoryName, l.username AS LoginName, cs.ResourceName AS CashierName FROM Cap_Income i LEFT JOIN Com_Customer cu ON i.IDCustomer = cu.IDCustomer LEFT JOIN Cap_IncomeCategory cat ON i.IDCategory = cat.IDCategory LEFT JOIN \`Auth_User\` l ON i.IDLogin = l.IDUser LEFT JOIN Com_Resources cs ON i.IDCashier = cs.IDResources WHERE i.IDIncome = ?`, args: [idIncome] })
  const row = r.rows?.[0]; if (!row) throw new Error(`Cap income ${idIncome} not found`); return mapRowToCapIncomeDTO(row)
}
export async function getCapIncomeByDay(idDate: number): Promise<CapIncomeDetailDTO[]> {
  const r = await client.execute({ sql: `SELECT i.*, COALESCE(cu.CustomerName, cu.FirstName || ' ' || COALESCE(cu.LastName, '')) AS CustomerName, cat.Category AS CategoryName, l.username AS LoginName, cs.ResourceName AS CashierName FROM Cap_Income i LEFT JOIN Com_Customer cu ON i.IDCustomer = cu.IDCustomer LEFT JOIN Cap_IncomeCategory cat ON i.IDCategory = cat.IDCategory LEFT JOIN \`Auth_User\` l ON i.IDLogin = l.IDUser LEFT JOIN Com_Resources cs ON i.IDCashier = cs.IDResources WHERE i.IDD = ? ORDER BY i.IDIncome ASC`, args: [idDate] })
  return (r.rows ?? []).map((x) => mapRowToCapIncomeDTO(x))
}
export async function createCapIncome(input: CreateCapIncomeInput): Promise<CapIncomeDetailDTO> {
  await client.execute({ sql: `INSERT INTO Cap_Income (IDCategory, IDD, IDPaid, IDLogin, IDBatch, IDCashier, IDCustomer, Bill_No, VAT, Amount, VAmount, Discount, Total, Paid, Balance, Finalized) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, args: [input.idCategory ?? null, input.idd, input.idPaid, input.idLogin ?? 1, input.idBatch ?? 1, input.idCashier ?? 1, input.idCustomer, input.billNo ?? null, input.vat ?? 0, input.amount ?? 0, input.vAmount ?? 0, input.discount ?? 0, input.total ?? 0, input.paid ?? 0, input.balance ?? 0, input.finalized ?? 0] })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`); const id = toNumber(idRes.rows?.[0]?.id); if (!id) throw new Error('Failed to create cap income'); return getCapIncomeDetail(id)
}
export async function updateCapIncome(idIncome: number, input: UpdateCapIncomeInput): Promise<CapIncomeDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idd !== undefined) { set.push('IDD = ?'); a.push(input.idd) }
  if (input.idPaid !== undefined) { set.push('IDPaid = ?'); a.push(input.idPaid) }
  if (input.idCashier !== undefined) { set.push('IDCashier = ?'); a.push(input.idCashier) }
  if (input.idCategory !== undefined) { set.push('IDCategory = ?'); a.push(input.idCategory) }
  if (input.idCustomer !== undefined) { set.push('IDCustomer = ?'); a.push(input.idCustomer) }
  if (input.billNo !== undefined) { set.push('Bill_No = ?'); a.push(input.billNo) }
  if (input.vat !== undefined) { set.push('VAT = ?'); a.push(input.vat) }
  if (input.amount !== undefined) { set.push('Amount = ?'); a.push(input.amount) }
  if (input.vAmount !== undefined) { set.push('VAmount = ?'); a.push(input.vAmount) }
  if (input.discount !== undefined) { set.push('Discount = ?'); a.push(input.discount) }
  if (input.total !== undefined) { set.push('Total = ?'); a.push(input.total) }
  if (input.paid !== undefined) { set.push('Paid = ?'); a.push(input.paid) }
  if (input.balance !== undefined) { set.push('Balance = ?'); a.push(input.balance) }
  if (input.finalized !== undefined) { set.push('Finalized = ?'); a.push(input.finalized) }
  if (set.length === 0) throw new Error('No fields to update'); a.push(idIncome); await client.execute({ sql: `UPDATE Cap_Income SET ${set.join(', ')} WHERE IDIncome = ?`, args: a }); return getCapIncomeDetail(idIncome)
}
export async function deleteCapIncome(idIncome: number): Promise<void> { await client.execute({ sql: `DELETE FROM Cap_Income WHERE IDIncome = ?`, args: [idIncome] }) }

function mapRowToCapIncomeSubDTO(row: Record<string, unknown>): CapIncomeSubDetailDTO {
  return { idIncomeSub: toNumber(row.IDIncomeSub), idIncome: toNumber(row.IDIncome), idDescriptionSub: toNumber(row.IDDescriptionSub), descriptionName: String(row.DescriptionName ?? ''), vatSub: toNumber(row.VatSub), vAmountSub: toNumber(row.VAmountSub), qty: toNumber(row.Qty), rate: toNumber(row.Rate), amountSub: toNumber(row.AmountSub) }
}
async function getCapIncomeSubDetail(id: number): Promise<CapIncomeSubDetailDTO> {
  const r = await client.execute({ sql: `SELECT s.*, d.DescriptionSub AS DescriptionName FROM Cap_IncomeSub s LEFT JOIN Cap_IncomeDescriptionSub d ON s.IDDescriptionSub = d.IDDescriptionSub WHERE s.IDIncomeSub = ?`, args: [id] }); const row = r.rows?.[0]; if (!row) throw new Error(`Income sub ${id} not found`); return mapRowToCapIncomeSubDTO(row)
}
export async function getCapIncomeSubs(idIncome: number): Promise<CapIncomeSubDetailDTO[]> {
  const r = await client.execute({ sql: `SELECT s.*, d.DescriptionSub AS DescriptionName FROM Cap_IncomeSub s LEFT JOIN Cap_IncomeDescriptionSub d ON s.IDDescriptionSub = d.IDDescriptionSub WHERE s.IDIncome = ? ORDER BY s.IDIncomeSub ASC`, args: [idIncome] }); return (r.rows ?? []).map((x) => mapRowToCapIncomeSubDTO(x))
}
export async function createCapIncomeSub(input: CreateCapIncomeSubInput): Promise<CapIncomeSubDetailDTO> {
  await client.execute({ sql: `INSERT INTO Cap_IncomeSub (IDIncome, IDDescriptionSub, Qty, Rate, AmountSub, VatSub, VAmountSub) VALUES (?, ?, ?, ?, ?, ?, ?)`, args: [input.idIncome, input.idDescriptionSub, input.qty ?? 1, input.rate ?? 0, input.amountSub ?? 0, input.vatSub ?? 0, input.vAmountSub ?? 0] })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`); const id = toNumber(idRes.rows?.[0]?.id); if (!id) throw new Error('Failed to create income sub'); return getCapIncomeSubDetail(id)
}
export async function updateCapIncomeSub(id: number, input: UpdateCapIncomeSubInput): Promise<CapIncomeSubDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idDescriptionSub !== undefined) { set.push('IDDescriptionSub = ?'); a.push(input.idDescriptionSub) }
  if (input.vatSub !== undefined) { set.push('VatSub = ?'); a.push(input.vatSub) }
  if (input.vAmountSub !== undefined) { set.push('VAmountSub = ?'); a.push(input.vAmountSub) }
  if (input.qty !== undefined) { set.push('Qty = ?'); a.push(input.qty) }
  if (input.rate !== undefined) { set.push('Rate = ?'); a.push(input.rate) }
  if (input.amountSub !== undefined) { set.push('AmountSub = ?'); a.push(input.amountSub) }
  if (set.length === 0) throw new Error('No fields to update'); a.push(id); await client.execute({ sql: `UPDATE Cap_IncomeSub SET ${set.join(', ')} WHERE IDIncomeSub = ?`, args: a }); return getCapIncomeSubDetail(id)
}
export async function deleteCapIncomeSub(id: number): Promise<void> { await client.execute({ sql: `DELETE FROM Cap_IncomeSub WHERE IDIncomeSub = ?`, args: [id] }) }

function mapRowToCapIncomeCashDTO(row: Record<string, unknown>): CapIncomeCashDTO {
  return { idIncomeCash: toNumber(row.IDIncomeCash), idIncome: toNumber(row.IDIncome), idd: toNumber(row.IDD), idUpdate: toNumber(row.IDUpdate), idPaid: toNumber(row.IDPaid), idLogin: toNumber(row.IDLogin), idCashier: toNumber(row.IDCashier), incomePaid: toNumber(row.IncomePaid) }
}
export async function getCapIncomeCash(idIncome: number): Promise<CapIncomeCashDTO[]> {
  const r = await client.execute({ sql: `SELECT * FROM Cap_IncomeCash WHERE IDIncome = ? ORDER BY IDIncomeCash ASC`, args: [idIncome] }); return (r.rows ?? []).map((x) => mapRowToCapIncomeCashDTO(x))
}
export async function getCapIncomeCategories(): Promise<{ idCategory: number; category: string }[]> {
  const r = await client.execute({ sql: `SELECT IDCategory, Category FROM Cap_IncomeCategory ORDER BY IDCategory ASC`, args: [] }); return (r.rows ?? []).map((row: Record<string, unknown>) => ({ idCategory: toNumber(row.IDCategory), category: String(row.Category ?? '') }))
}
export async function createCapIncomeCategory(input: { category: string }): Promise<{ idCategory: number; category: string }> {
  await client.execute({ sql: `INSERT INTO Cap_IncomeCategory (Category) VALUES (?)`, args: [input.category] }); const idRes = await client.execute(`SELECT last_insert_rowid() AS id`); const id = toNumber(idRes.rows?.[0]?.id); if (!id) throw new Error('Failed to create income category'); return { idCategory: id, category: input.category }
}
export async function updateCapIncomeCategory(id: number, input: { category?: string }): Promise<{ idCategory: number; category: string }> {
  if (input.category === undefined) throw new Error('category is required'); await client.execute({ sql: `UPDATE Cap_IncomeCategory SET Category = ? WHERE IDCategory = ?`, args: [input.category, id] }); return { idCategory: id, category: input.category }
}
export async function getCapIncomeDescriptionSubs(): Promise<{ idDescriptionSub: number; descriptionSub: string }[]> {
  const r = await client.execute({ sql: `SELECT IDDescriptionSub, DescriptionSub FROM Cap_IncomeDescriptionSub ORDER BY IDDescriptionSub ASC`, args: [] }); return (r.rows ?? []).map((row: Record<string, unknown>) => ({ idDescriptionSub: toNumber(row.IDDescriptionSub), descriptionSub: String(row.DescriptionSub ?? '') }))
}
export async function createCapIncomeDescriptionSub(input: { descriptionSub: string }): Promise<{ idDescriptionSub: number; descriptionSub: string }> {
  await client.execute({ sql: `INSERT INTO Cap_IncomeDescriptionSub (DescriptionSub) VALUES (?)`, args: [input.descriptionSub] }); const idRes = await client.execute(`SELECT last_insert_rowid() AS id`); const id = toNumber(idRes.rows?.[0]?.id); if (!id) throw new Error('Failed to create income description'); return { idDescriptionSub: id, descriptionSub: input.descriptionSub }
}
export async function updateCapIncomeDescriptionSub(id: number, input: { descriptionSub?: string }): Promise<{ idDescriptionSub: number; descriptionSub: string }> {
  if (input.descriptionSub === undefined) throw new Error('descriptionSub is required'); await client.execute({ sql: `UPDATE Cap_IncomeDescriptionSub SET DescriptionSub = ? WHERE IDDescriptionSub = ?`, args: [input.descriptionSub, id] }); return { idDescriptionSub: id, descriptionSub: input.descriptionSub }
}

// ════════════════════════════════════════════════════════════════
//  CAP_CREDIT HANDLERS
// ════════════════════════════════════════════════════════════════

function mapRowToCapCreditDTO(row: Record<string, unknown>): CapCreditDetailDTO {
  return {
    idCredit: toNumber(row.IDCredit), idd: toNumber(row.IDD), iddFormatted: formatDate(toNumber(row.IDD)),
    idPaid: toNumber(row.IDPaid), idLogin: toNumber(row.IDLogin), loginName: String(row.LoginName ?? ''),
    idCashier: toNumber(row.IDCashier), cashierName: String(row.CashierName ?? ''),
    idCategory: row.IDCategory != null ? toNumber(row.IDCategory) : null,
    idCustomer: toNumber(row.IDCustomer), categoryName: String(row.CategoryName ?? ''), customerName: String(row.CustomerName ?? ''),
    credit: toNumber(row.Credit), creditIncome: toNumber(row.CreditIncome), paid: toNumber(row.Paid),
  }
}
export async function getCapCreditDetail(idCredit: number): Promise<CapCreditDetailDTO> {
  const r = await client.execute({ sql: `SELECT cr.*, COALESCE(cu.CustomerName, cu.FirstName || ' ' || COALESCE(cu.LastName, '')) AS CustomerName, cat.Category AS CategoryName, l.username AS LoginName, cs.ResourceName AS CashierName FROM Cap_Credit cr LEFT JOIN Com_Customer cu ON cr.IDCustomer = cu.IDCustomer LEFT JOIN Cap_CreditCategory cat ON cr.IDCategory = cat.IDCategory LEFT JOIN \`Auth_User\` l ON cr.IDLogin = l.IDUser LEFT JOIN Com_Resources cs ON cr.IDCashier = cs.IDResources WHERE cr.IDCredit = ?`, args: [idCredit] })
  const row = r.rows?.[0]; if (!row) throw new Error(`Cap credit ${idCredit} not found`); return mapRowToCapCreditDTO(row)
}
export async function getCapCreditByDay(idDate: number): Promise<CapCreditDetailDTO[]> {
  const r = await client.execute({ sql: `SELECT cr.*, COALESCE(cu.CustomerName, cu.FirstName || ' ' || COALESCE(cu.LastName, '')) AS CustomerName, cat.Category AS CategoryName, l.username AS LoginName, cs.ResourceName AS CashierName FROM Cap_Credit cr LEFT JOIN Com_Customer cu ON cr.IDCustomer = cu.IDCustomer LEFT JOIN Cap_CreditCategory cat ON cr.IDCategory = cat.IDCategory LEFT JOIN \`Auth_User\` l ON cr.IDLogin = l.IDUser LEFT JOIN Com_Resources cs ON cr.IDCashier = cs.IDResources WHERE cr.IDD = ? ORDER BY cr.IDCredit ASC`, args: [idDate] })
  return (r.rows ?? []).map((x) => mapRowToCapCreditDTO(x))
}
export async function createCapCredit(input: CreateCapCreditInput): Promise<CapCreditDetailDTO> {
  await client.execute({ sql: `INSERT INTO Cap_Credit (IDCategory, IDD, IDPaid, IDLogin, IDCashier, IDCustomer, Credit, CreditIncome, Paid) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, args: [input.idCategory ?? null, input.idd, input.idPaid, input.idLogin ?? 1, input.idCashier ?? 1, input.idCustomer, input.credit ?? 0, input.creditIncome ?? 0, input.paid ?? 0] })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`); const id = toNumber(idRes.rows?.[0]?.id); if (!id) throw new Error('Failed to create cap credit'); return getCapCreditDetail(id)
}
export async function updateCapCredit(idCredit: number, input: UpdateCapCreditInput): Promise<CapCreditDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idd !== undefined) { set.push('IDD = ?'); a.push(input.idd) }
  if (input.idPaid !== undefined) { set.push('IDPaid = ?'); a.push(input.idPaid) }
  if (input.idCashier !== undefined) { set.push('IDCashier = ?'); a.push(input.idCashier) }
  if (input.idCategory !== undefined) { set.push('IDCategory = ?'); a.push(input.idCategory) }
  if (input.idCustomer !== undefined) { set.push('IDCustomer = ?'); a.push(input.idCustomer) }
  if (input.credit !== undefined) { set.push('Credit = ?'); a.push(input.credit) }
  if (input.creditIncome !== undefined) { set.push('CreditIncome = ?'); a.push(input.creditIncome) }
  if (input.paid !== undefined) { set.push('Paid = ?'); a.push(input.paid) }
  if (set.length === 0) throw new Error('No fields to update'); a.push(idCredit); await client.execute({ sql: `UPDATE Cap_Credit SET ${set.join(', ')} WHERE IDCredit = ?`, args: a }); return getCapCreditDetail(idCredit)
}
export async function deleteCapCredit(idCredit: number): Promise<void> { await client.execute({ sql: `DELETE FROM Cap_Credit WHERE IDCredit = ?`, args: [idCredit] }) }

// ── Credit Income ──────
function mapRowToCapCreditIncomeDTO(row: Record<string, unknown>): CapCreditIncomeDetailDTO {
  return { idCreditIncome: toNumber(row.IDCreditIncome), idCredit: toNumber(row.IDCredit), idd: toNumber(row.IDD), iddFormatted: formatDate(toNumber(row.IDD)), idPaid: toNumber(row.IDPaid), idLogin: toNumber(row.IDLogin), loginName: String(row.LoginName ?? ''), idCashier: toNumber(row.IDCashier), cashierName: String(row.CashierName ?? ''), description: String(row.Description ?? '_'), creditIncome: toNumber(row.CreditIncome) }
}
async function getCapCreditIncomeDetail(id: number): Promise<CapCreditIncomeDetailDTO> {
  const r = await client.execute({ sql: `SELECT ci.*, l.username AS LoginName, cs.ResourceName AS CashierName FROM Cap_CreditIncome ci LEFT JOIN \`Auth_User\` l ON ci.IDLogin = l.IDUser LEFT JOIN Com_Resources cs ON ci.IDCashier = cs.IDResources WHERE ci.IDCreditIncome = ?`, args: [id] }); const row = r.rows?.[0]; if (!row) throw new Error(`Credit income ${id} not found`); return mapRowToCapCreditIncomeDTO(row)
}
export async function getCapCreditIncomes(idCredit: number): Promise<CapCreditIncomeDetailDTO[]> {
  const r = await client.execute({ sql: `SELECT ci.*, l.username AS LoginName, cs.ResourceName AS CashierName FROM Cap_CreditIncome ci LEFT JOIN \`Auth_User\` l ON ci.IDLogin = l.IDUser LEFT JOIN Com_Resources cs ON ci.IDCashier = cs.IDResources WHERE ci.IDCredit = ? ORDER BY ci.IDCreditIncome ASC`, args: [idCredit] }); return (r.rows ?? []).map((x) => mapRowToCapCreditIncomeDTO(x))
}
export async function createCapCreditIncome(input: CreateCapCreditIncomeInput): Promise<CapCreditIncomeDetailDTO> {
  await client.execute({ sql: `INSERT INTO Cap_CreditIncome (IDCredit, IDD, IDPaid, IDLogin, IDCashier, Description, CreditIncome) VALUES (?, ?, ?, ?, ?, ?, ?)`, args: [input.idCredit, input.idd, input.idPaid, input.idLogin ?? 0, input.idCashier ?? 10, input.description ?? '_', input.creditIncome ?? 0] })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`); const id = toNumber(idRes.rows?.[0]?.id); if (!id) throw new Error('Failed to create credit income'); return getCapCreditIncomeDetail(id)
}
export async function updateCapCreditIncome(id: number, input: UpdateCapCreditIncomeInput): Promise<CapCreditIncomeDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idd !== undefined) { set.push('IDD = ?'); a.push(input.idd) }
  if (input.idPaid !== undefined) { set.push('IDPaid = ?'); a.push(input.idPaid) }
  if (input.idCashier !== undefined) { set.push('IDCashier = ?'); a.push(input.idCashier) }
  if (input.description !== undefined) { set.push('Description = ?'); a.push(input.description) }
  if (input.creditIncome !== undefined) { set.push('CreditIncome = ?'); a.push(input.creditIncome) }
  if (set.length === 0) throw new Error('No fields to update'); a.push(id); await client.execute({ sql: `UPDATE Cap_CreditIncome SET ${set.join(', ')} WHERE IDCreditIncome = ?`, args: a }); return getCapCreditIncomeDetail(id)
}
export async function deleteCapCreditIncome(id: number): Promise<void> { await client.execute({ sql: `DELETE FROM Cap_CreditIncome WHERE IDCreditIncome = ?`, args: [id] }) }

// ── Credit Payment ──────
function mapRowToCapCreditPaymentDTO(row: Record<string, unknown>): CapCreditPaymentDetailDTO {
  return { idCreditPayment: toNumber(row.IDCreditPayment), idCredit: toNumber(row.IDCredit), idd: toNumber(row.IDD), iddFormatted: formatDate(toNumber(row.IDD)), idPaid: toNumber(row.IDPaid), idLogin: toNumber(row.IDLogin), loginName: String(row.LoginName ?? ''), idCashier: toNumber(row.IDCashier), cashierName: String(row.CashierName ?? ''), paymentType: String(row.PaymentType ?? 'Cash'), dateSchedule: toNumber(row.Date_Schedule), amoutSchedule: toNumber(row.Amout_Schedule), description: String(row.Description ?? '_'), paid: toNumber(row.Paid) }
}
async function getCapCreditPaymentDetail(id: number): Promise<CapCreditPaymentDetailDTO> {
  const r = await client.execute({ sql: `SELECT cp.*, l.username AS LoginName, cs.ResourceName AS CashierName FROM Cap_CreditPayment cp LEFT JOIN \`Auth_User\` l ON cp.IDLogin = l.IDUser LEFT JOIN Com_Resources cs ON cp.IDCashier = cs.IDResources WHERE cp.IDCreditPayment = ?`, args: [id] }); const row = r.rows?.[0]; if (!row) throw new Error(`Credit payment ${id} not found`); return mapRowToCapCreditPaymentDTO(row)
}
export async function getCapCreditPayments(idCredit: number): Promise<CapCreditPaymentDetailDTO[]> {
  const r = await client.execute({ sql: `SELECT cp.*, l.username AS LoginName, cs.ResourceName AS CashierName FROM Cap_CreditPayment cp LEFT JOIN \`Auth_User\` l ON cp.IDLogin = l.IDUser LEFT JOIN Com_Resources cs ON cp.IDCashier = cs.IDResources WHERE cp.IDCredit = ? ORDER BY cp.IDCreditPayment ASC`, args: [idCredit] }); return (r.rows ?? []).map((x) => mapRowToCapCreditPaymentDTO(x))
}
export async function createCapCreditPayment(input: CreateCapCreditPaymentInput): Promise<CapCreditPaymentDetailDTO> {
  await client.execute({ sql: `INSERT INTO Cap_CreditPayment (IDCredit, IDD, IDPaid, IDLogin, IDCashier, PaymentType, Date_Schedule, Amout_Schedule, Description, Paid) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, args: [input.idCredit, input.idd, input.idPaid, input.idLogin ?? 0, input.idCashier ?? 10, input.paymentType ?? 'Cash', input.dateSchedule ?? 0, input.amoutSchedule ?? 0, input.description ?? '_', input.paid ?? 0] })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`); const id = toNumber(idRes.rows?.[0]?.id); if (!id) throw new Error('Failed to create credit payment'); return getCapCreditPaymentDetail(id)
}
export async function updateCapCreditPayment(id: number, input: UpdateCapCreditPaymentInput): Promise<CapCreditPaymentDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idd !== undefined) { set.push('IDD = ?'); a.push(input.idd) }
  if (input.idPaid !== undefined) { set.push('IDPaid = ?'); a.push(input.idPaid) }
  if (input.paymentType !== undefined) { set.push('PaymentType = ?'); a.push(input.paymentType) }
  if (input.dateSchedule !== undefined) { set.push('Date_Schedule = ?'); a.push(input.dateSchedule) }
  if (input.amoutSchedule !== undefined) { set.push('Amout_Schedule = ?'); a.push(input.amoutSchedule) }
  if (input.description !== undefined) { set.push('Description = ?'); a.push(input.description) }
  if (input.paid !== undefined) { set.push('Paid = ?'); a.push(input.paid) }
  if (set.length === 0) throw new Error('No fields to update'); a.push(id); await client.execute({ sql: `UPDATE Cap_CreditPayment SET ${set.join(', ')} WHERE IDCreditPayment = ?`, args: a }); return getCapCreditPaymentDetail(id)
}
export async function deleteCapCreditPayment(id: number): Promise<void> { await client.execute({ sql: `DELETE FROM Cap_CreditPayment WHERE IDCreditPayment = ?`, args: [id] }) }

function mapRowToCapCreditCashDTO(row: Record<string, unknown>): CapCreditCashDTO {
  return { idCreditCash: toNumber(row.IDCreditCash), idCreditPayment: toNumber(row.IDCreditPayment), idd: toNumber(row.IDD), idUpdate: toNumber(row.IDUpdate), idPaid: toNumber(row.IDPaid), idLogin: toNumber(row.IDLogin), idCashier: toNumber(row.IDCashier), creditCash: toNumber(row.Credit_Cash) }
}
export async function getCapCreditCash(idCredit: number): Promise<CapCreditCashDTO[]> {
  const r = await client.execute({ sql: `SELECT cc.* FROM Cap_CreditPaymentCash cc INNER JOIN Cap_CreditPayment cp ON cc.IDCreditPayment = cp.IDCreditPayment WHERE cp.IDCredit = ? ORDER BY cc.IDCreditCash ASC`, args: [idCredit] }); return (r.rows ?? []).map((x) => mapRowToCapCreditCashDTO(x))
}
export async function getCapCreditCategories(): Promise<{ idCategory: number; category: string }[]> {
  const r = await client.execute({ sql: `SELECT IDCategory, Category FROM Cap_CreditCategory ORDER BY IDCategory ASC`, args: [] }); return (r.rows ?? []).map((row: Record<string, unknown>) => ({ idCategory: toNumber(row.IDCategory), category: String(row.Category ?? '') }))
}
export async function createCapCreditCategory(input: { category: string }): Promise<{ idCategory: number; category: string }> {
  await client.execute({ sql: `INSERT INTO Cap_CreditCategory (Category) VALUES (?)`, args: [input.category] }); const idRes = await client.execute(`SELECT last_insert_rowid() AS id`); const id = toNumber(idRes.rows?.[0]?.id); if (!id) throw new Error('Failed to create credit category'); return { idCategory: id, category: input.category }
}
export async function updateCapCreditCategory(id: number, input: { category?: string }): Promise<{ idCategory: number; category: string }> {
  if (input.category === undefined) throw new Error('category is required'); await client.execute({ sql: `UPDATE Cap_CreditCategory SET Category = ? WHERE IDCategory = ?`, args: [input.category, id] }); return { idCategory: id, category: input.category }
}

// ════════════════════════════════════════════════════════════════
//  CAP_DEBIT HANDLERS
// ════════════════════════════════════════════════════════════════

function mapRowToCapDebitDTO(row: Record<string, unknown>): CapDebitDetailDTO {
  return {
    idDebit: toNumber(row.IDDebit), idd: toNumber(row.IDD), iddFormatted: formatDate(toNumber(row.IDD)),
    idPaid: toNumber(row.IDPaid), idLogin: toNumber(row.IDLogin), loginName: String(row.LoginName ?? ''),
    idCashier: toNumber(row.IDCashier), cashierName: String(row.CashierName ?? ''),
    idCategory: row.IDCategory != null ? toNumber(row.IDCategory) : null,
    idSupplier: toNumber(row.IDSupplier), categoryName: String(row.CategoryName ?? ''), supplierName: String(row.SupplierName ?? ''),
    debit: toNumber(row.Debit), debitExpense: toNumber(row.DebitExpense), total: toNumber(row.Total), paid: toNumber(row.Paid), balance: toNumber(row.Balance), finalized: toNumber(row.Finalized),
  }
}
export async function getCapDebitDetail(idDebit: number): Promise<CapDebitDetailDTO> {
  const r = await client.execute({ sql: `SELECT d.*, COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS SupplierName, c.Category AS CategoryName, l.username AS LoginName, cs.ResourceName AS CashierName FROM Cap_Debit d LEFT JOIN Com_Supplier s ON d.IDSupplier = s.IDSupplier LEFT JOIN Cap_DebitCategory c ON d.IDCategory = c.IDCategory LEFT JOIN \`Auth_User\` l ON d.IDLogin = l.IDUser LEFT JOIN Com_Resources cs ON d.IDCashier = cs.IDResources WHERE d.IDDebit = ?`, args: [idDebit] })
  const row = r.rows?.[0]; if (!row) throw new Error(`Cap debit ${idDebit} not found`); return mapRowToCapDebitDTO(row)
}
export async function getCapDebitByDay(idDate: number): Promise<CapDebitDetailDTO[]> {
  const r = await client.execute({ sql: `SELECT d.*, COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS SupplierName, c.Category AS CategoryName, l.username AS LoginName, cs.ResourceName AS CashierName FROM Cap_Debit d LEFT JOIN Com_Supplier s ON d.IDSupplier = s.IDSupplier LEFT JOIN Cap_DebitCategory c ON d.IDCategory = c.IDCategory LEFT JOIN \`Auth_User\` l ON d.IDLogin = l.IDUser LEFT JOIN Com_Resources cs ON d.IDCashier = cs.IDResources WHERE d.IDD = ? ORDER BY d.IDDebit ASC`, args: [idDate] })
  return (r.rows ?? []).map((x) => mapRowToCapDebitDTO(x))
}
export async function createCapDebit(input: CreateCapDebitInput): Promise<CapDebitDetailDTO> {
  await client.execute({ sql: `INSERT INTO Cap_Debit (IDCategory, IDD, IDPaid, IDLogin, IDCashier, IDSupplier, Debit, DebitExpense, Total, Paid, Balance, Finalized) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, args: [input.idCategory ?? null, input.idd, input.idPaid, input.idLogin ?? 1, input.idCashier ?? 1, input.idSupplier, input.debit ?? 0, input.debitExpense ?? 0, input.total ?? 0, input.paid ?? 0, input.balance ?? 0, input.finalized ?? 0] })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`); const id = toNumber(idRes.rows?.[0]?.id); if (!id) throw new Error('Failed to create cap debit'); return getCapDebitDetail(id)
}
export async function updateCapDebit(idDebit: number, input: UpdateCapDebitInput): Promise<CapDebitDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idd !== undefined) { set.push('IDD = ?'); a.push(input.idd) }
  if (input.idPaid !== undefined) { set.push('IDPaid = ?'); a.push(input.idPaid) }
  if (input.idCashier !== undefined) { set.push('IDCashier = ?'); a.push(input.idCashier) }
  if (input.idCategory !== undefined) { set.push('IDCategory = ?'); a.push(input.idCategory) }
  if (input.idSupplier !== undefined) { set.push('IDSupplier = ?'); a.push(input.idSupplier) }
  if (input.debit !== undefined) { set.push('Debit = ?'); a.push(input.debit) }
  if (input.debitExpense !== undefined) { set.push('DebitExpense = ?'); a.push(input.debitExpense) }
  if (input.total !== undefined) { set.push('Total = ?'); a.push(input.total) }
  if (input.paid !== undefined) { set.push('Paid = ?'); a.push(input.paid) }
  if (input.balance !== undefined) { set.push('Balance = ?'); a.push(input.balance) }
  if (input.finalized !== undefined) { set.push('Finalized = ?'); a.push(input.finalized) }
  if (set.length === 0) throw new Error('No fields to update'); a.push(idDebit); await client.execute({ sql: `UPDATE Cap_Debit SET ${set.join(', ')} WHERE IDDebit = ?`, args: a }); return getCapDebitDetail(idDebit)
}
export async function deleteCapDebit(idDebit: number): Promise<void> { await client.execute({ sql: `DELETE FROM Cap_Debit WHERE IDDebit = ?`, args: [idDebit] }) }

function mapRowToCapDebitExpenseDTO(row: Record<string, unknown>): CapDebitExpenseDetailDTO {
  return { idDebitExpense: toNumber(row.IDDebitExpense), idDebit: toNumber(row.IDDebit), idd: toNumber(row.IDD), iddFormatted: formatDate(toNumber(row.IDD)), idPaid: toNumber(row.IDPaid), idLogin: toNumber(row.IDLogin), loginName: String(row.LoginName ?? ''), idCashier: toNumber(row.IDCashier), cashierName: String(row.CashierName ?? ''), description: String(row.Description ?? '_'), debitExpense: toNumber(row.DebitExpense) }
}
async function getCapDebitExpenseDetail(id: number): Promise<CapDebitExpenseDetailDTO> {
  const r = await client.execute({ sql: `SELECT de.*, l.username AS LoginName, cs.ResourceName AS CashierName FROM Cap_DebitExpense de LEFT JOIN \`Auth_User\` l ON de.IDLogin = l.IDUser LEFT JOIN Com_Resources cs ON de.IDCashier = cs.IDResources WHERE de.IDDebitExpense = ?`, args: [id] }); const row = r.rows?.[0]; if (!row) throw new Error(`Debit expense ${id} not found`); return mapRowToCapDebitExpenseDTO(row)
}
export async function getCapDebitExpenses(idDebit: number): Promise<CapDebitExpenseDetailDTO[]> {
  const r = await client.execute({ sql: `SELECT de.*, l.username AS LoginName, cs.ResourceName AS CashierName FROM Cap_DebitExpense de LEFT JOIN \`Auth_User\` l ON de.IDLogin = l.IDUser LEFT JOIN Com_Resources cs ON de.IDCashier = cs.IDResources WHERE de.IDDebit = ? ORDER BY de.IDDebitExpense ASC`, args: [idDebit] }); return (r.rows ?? []).map((x) => mapRowToCapDebitExpenseDTO(x))
}
export async function createCapDebitExpense(input: CreateCapDebitExpenseInput): Promise<CapDebitExpenseDetailDTO> {
  await client.execute({ sql: `INSERT INTO Cap_DebitExpense (IDDebit, IDD, IDPaid, IDLogin, IDCashier, Description, DebitExpense) VALUES (?, ?, ?, ?, ?, ?, ?)`, args: [input.idDebit, input.idd, input.idPaid, input.idLogin ?? 0, input.idCashier ?? 10, input.description ?? '_', input.debitExpense ?? 0] })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`); const id = toNumber(idRes.rows?.[0]?.id); if (!id) throw new Error('Failed to create debit expense'); return getCapDebitExpenseDetail(id)
}
export async function updateCapDebitExpense(id: number, input: UpdateCapDebitExpenseInput): Promise<CapDebitExpenseDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idd !== undefined) { set.push('IDD = ?'); a.push(input.idd) }
  if (input.idPaid !== undefined) { set.push('IDPaid = ?'); a.push(input.idPaid) }
  if (input.idCashier !== undefined) { set.push('IDCashier = ?'); a.push(input.idCashier) }
  if (input.description !== undefined) { set.push('Description = ?'); a.push(input.description) }
  if (input.debitExpense !== undefined) { set.push('DebitExpense = ?'); a.push(input.debitExpense) }
  if (set.length === 0) throw new Error('No fields to update'); a.push(id); await client.execute({ sql: `UPDATE Cap_DebitExpense SET ${set.join(', ')} WHERE IDDebitExpense = ?`, args: a }); return getCapDebitExpenseDetail(id)
}
export async function deleteCapDebitExpense(id: number): Promise<void> { await client.execute({ sql: `DELETE FROM Cap_DebitExpense WHERE IDDebitExpense = ?`, args: [id] }) }

function mapRowToCapDebitPaymentDTO(row: Record<string, unknown>): CapDebitPaymentDetailDTO {
  return { idDebitPayment: toNumber(row.IDDebitPayment), idDebit: toNumber(row.IDDebit), idd: toNumber(row.IDD), iddFormatted: formatDate(toNumber(row.IDD)), idPaid: toNumber(row.IDPaid), idLogin: toNumber(row.IDLogin), loginName: String(row.LoginName ?? ''), idCashier: toNumber(row.IDCashier), cashierName: String(row.CashierName ?? ''), paymentType: String(row.PaymentType ?? 'Cash'), dateSchedule: toNumber(row.Date_Schedule), amoutSchedule: toNumber(row.Amout_Schedule), description: String(row.Description ?? '_'), paid: toNumber(row.Paid) }
}
async function getCapDebitPaymentDetail(id: number): Promise<CapDebitPaymentDetailDTO> {
  const r = await client.execute({ sql: `SELECT dp.*, l.username AS LoginName, cs.ResourceName AS CashierName FROM Cap_DebitPayment dp LEFT JOIN \`Auth_User\` l ON dp.IDLogin = l.IDUser LEFT JOIN Com_Resources cs ON dp.IDCashier = cs.IDResources WHERE dp.IDDebitPayment = ?`, args: [id] }); const row = r.rows?.[0]; if (!row) throw new Error(`Debit payment ${id} not found`); return mapRowToCapDebitPaymentDTO(row)
}
export async function getCapDebitPayments(idDebit: number): Promise<CapDebitPaymentDetailDTO[]> {
  const r = await client.execute({ sql: `SELECT dp.*, l.username AS LoginName, cs.ResourceName AS CashierName FROM Cap_DebitPayment dp LEFT JOIN \`Auth_User\` l ON dp.IDLogin = l.IDUser LEFT JOIN Com_Resources cs ON dp.IDCashier = cs.IDResources WHERE dp.IDDebit = ? ORDER BY dp.IDDebitPayment ASC`, args: [idDebit] }); return (r.rows ?? []).map((x) => mapRowToCapDebitPaymentDTO(x))
}
export async function createCapDebitPayment(input: CreateCapDebitPaymentInput): Promise<CapDebitPaymentDetailDTO> {
  await client.execute({ sql: `INSERT INTO Cap_DebitPayment (IDDebit, IDD, IDPaid, IDLogin, IDCashier, PaymentType, Date_Schedule, Amout_Schedule, Description, Paid) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, args: [input.idDebit, input.idd, input.idPaid, input.idLogin ?? 0, input.idCashier ?? 10, input.paymentType ?? 'Cash', input.dateSchedule ?? 0, input.amoutSchedule ?? 0, input.description ?? '_', input.paid ?? 0] })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`); const id = toNumber(idRes.rows?.[0]?.id); if (!id) throw new Error('Failed to create debit payment'); return getCapDebitPaymentDetail(id)
}
export async function updateCapDebitPayment(id: number, input: UpdateCapDebitPaymentInput): Promise<CapDebitPaymentDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idd !== undefined) { set.push('IDD = ?'); a.push(input.idd) }
  if (input.idPaid !== undefined) { set.push('IDPaid = ?'); a.push(input.idPaid) }
  if (input.idCashier !== undefined) { set.push('IDCashier = ?'); a.push(input.idCashier) }
  if (input.paymentType !== undefined) { set.push('PaymentType = ?'); a.push(input.paymentType) }
  if (input.dateSchedule !== undefined) { set.push('Date_Schedule = ?'); a.push(input.dateSchedule) }
  if (input.amoutSchedule !== undefined) { set.push('Amout_Schedule = ?'); a.push(input.amoutSchedule) }
  if (input.description !== undefined) { set.push('Description = ?'); a.push(input.description) }
  if (input.paid !== undefined) { set.push('Paid = ?'); a.push(input.paid) }
  if (set.length === 0) throw new Error('No fields to update'); a.push(id); await client.execute({ sql: `UPDATE Cap_DebitPayment SET ${set.join(', ')} WHERE IDDebitPayment = ?`, args: a }); return getCapDebitPaymentDetail(id)
}
export async function deleteCapDebitPayment(id: number): Promise<void> { await client.execute({ sql: `DELETE FROM Cap_DebitPayment WHERE IDDebitPayment = ?`, args: [id] }) }

function mapRowToCapDebitCashDTO(row: Record<string, unknown>): CapDebitCashDTO {
  return { idDebitCash: toNumber(row.IDDebitCash), idDebitPayment: toNumber(row.IDDebitPayment), idd: toNumber(row.IDD), idUpdate: toNumber(row.IDUpdate), idPaid: toNumber(row.IDPaid), idLogin: toNumber(row.IDLogin), idCashier: toNumber(row.IDCashier), debitPaid: toNumber(row.DebitPaid) }
}
export async function getCapDebitCash(idDebit: number): Promise<CapDebitCashDTO[]> {
  const r = await client.execute({ sql: `SELECT dc.* FROM Cap_DebitPaymentCash dc INNER JOIN Cap_DebitPayment dp ON dc.IDDebitPayment = dp.IDDebitPayment WHERE dp.IDDebit = ? ORDER BY dc.IDDebitCash ASC`, args: [idDebit] }); return (r.rows ?? []).map((x) => mapRowToCapDebitCashDTO(x))
}
export async function getCapDebitCategories(): Promise<{ idCategory: number; category: string }[]> {
  const r = await client.execute({ sql: `SELECT IDCategory, Category FROM Cap_DebitCategory ORDER BY IDCategory ASC`, args: [] }); return (r.rows ?? []).map((row: Record<string, unknown>) => ({ idCategory: toNumber(row.IDCategory), category: String(row.Category ?? '') }))
}
export async function createCapDebitCategory(input: { category: string }): Promise<{ idCategory: number; category: string }> {
  await client.execute({ sql: `INSERT INTO Cap_DebitCategory (Category) VALUES (?)`, args: [input.category] }); const idRes = await client.execute(`SELECT last_insert_rowid() AS id`); const id = toNumber(idRes.rows?.[0]?.id); if (!id) throw new Error('Failed to create debit category'); return { idCategory: id, category: input.category }
}
export async function updateCapDebitCategory(id: number, input: { category?: string }): Promise<{ idCategory: number; category: string }> {
  if (input.category === undefined) throw new Error('category is required'); await client.execute({ sql: `UPDATE Cap_DebitCategory SET Category = ? WHERE IDCategory = ?`, args: [input.category, id] }); return { idCategory: id, category: input.category }
}

// ════════════════════════════════════════════════════════════════
//  CAP_STAKE HANDLERS
// ════════════════════════════════════════════════════════════════

function mapRowToCapStakeDTO(row: Record<string, unknown>): CapStakeDetailDTO {
  return { idStake: toNumber(row.IDStake), idd: toNumber(row.IDD), iddFormatted: formatDate(toNumber(row.IDD)), idLogin: toNumber(row.IDLogin), loginName: String(row.LoginName ?? ''), idResources: toNumber(row.IDResources), resourcesName: String(row.ResourcesName ?? ''), description: row.Description != null ? String(row.Description) : null, investorProfit: toNumber(row.InvestorProfit), partnerProfit: toNumber(row.PartnerProfit), ownerProfit: toNumber(row.OwnerProfit), finalized: toNumber(row.Finalized) }
}
export async function getCapStakeDetail(idStake: number): Promise<CapStakeDetailDTO> {
  const r = await client.execute({ sql: `SELECT s.*, r.ResourceName AS ResourcesName, l.username AS LoginName FROM Cap_Stake s LEFT JOIN Com_Resources r ON s.IDResources = r.IDResources LEFT JOIN \`Auth_User\` l ON s.IDLogin = l.IDUser WHERE s.IDStake = ?`, args: [idStake] }); const row = r.rows?.[0]; if (!row) throw new Error(`Cap stake ${idStake} not found`); return mapRowToCapStakeDTO(row)
}
export async function getCapStakeByDay(idDate: number): Promise<CapStakeDetailDTO[]> {
  const r = await client.execute({ sql: `SELECT s.*, r.ResourceName AS ResourcesName, l.username AS LoginName FROM Cap_Stake s LEFT JOIN Com_Resources r ON s.IDResources = r.IDResources LEFT JOIN \`Auth_User\` l ON s.IDLogin = l.IDUser WHERE s.IDD = ? ORDER BY s.IDStake ASC`, args: [idDate] }); return (r.rows ?? []).map((x) => mapRowToCapStakeDTO(x))
}
export async function createCapStake(input: CreateCapStakeInput): Promise<CapStakeDetailDTO> {
  await client.execute({ sql: `INSERT INTO Cap_Stake (IDD, IDLogin, IDResources, Description, InvestorProfit, PartnerProfit, OwnerProfit, Finalized) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, args: [input.idd, input.idLogin ?? 1, input.idResources, input.description ?? null, input.investorProfit ?? 0, input.partnerProfit ?? 0, input.ownerProfit ?? 0, input.finalized ?? 0] })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`); const id = toNumber(idRes.rows?.[0]?.id); if (!id) throw new Error('Failed to create cap stake'); return getCapStakeDetail(id)
}
export async function updateCapStake(idStake: number, input: UpdateCapStakeInput): Promise<CapStakeDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idd !== undefined) { set.push('IDD = ?'); a.push(input.idd) }
  if (input.idResources !== undefined) { set.push('IDResources = ?'); a.push(input.idResources) }
  if (input.description !== undefined) { set.push('Description = ?'); a.push(input.description) }
  if (input.investorProfit !== undefined) { set.push('InvestorProfit = ?'); a.push(input.investorProfit) }
  if (input.partnerProfit !== undefined) { set.push('PartnerProfit = ?'); a.push(input.partnerProfit) }
  if (input.ownerProfit !== undefined) { set.push('OwnerProfit = ?'); a.push(input.ownerProfit) }
  if (input.finalized !== undefined) { set.push('Finalized = ?'); a.push(input.finalized) }
  if (set.length === 0) throw new Error('No fields to update'); a.push(idStake); await client.execute({ sql: `UPDATE Cap_Stake SET ${set.join(', ')} WHERE IDStake = ?`, args: a }); return getCapStakeDetail(idStake)
}
export async function deleteCapStake(idStake: number): Promise<void> { await client.execute({ sql: `DELETE FROM Cap_Stake WHERE IDStake = ?`, args: [idStake] }) }

// ── StakePaid ──────
function mapRowToCapStakePaidDTO(row: Record<string, unknown>): CapStakePaidDetailDTO {
  return { idStakePaid: toNumber(row.IDStakePaid), idd: toNumber(row.IDD), iddFormatted: formatDate(toNumber(row.IDD)), idLogin: toNumber(row.IDLogin), loginName: String(row.LoginName ?? ''), idPaid: toNumber(row.IDPaid), idCashier: toNumber(row.IDCashier), cashierName: String(row.CashierName ?? ''), idResources: toNumber(row.IDResources), resourcesName: String(row.ResourcesName ?? ''), description: row.Description != null ? String(row.Description) : null, paid: toNumber(row.Paid), finalized: toNumber(row.Finalized) }
}
export async function getCapStakePaidDetail(id: number): Promise<CapStakePaidDetailDTO> {
  const r = await client.execute({ sql: `SELECT p.*, r.ResourceName AS ResourcesName, l.username AS LoginName, cs.ResourceName AS CashierName FROM Cap_StakePaid p LEFT JOIN Com_Resources r ON p.IDResources = r.IDResources LEFT JOIN \`Auth_User\` l ON p.IDLogin = l.IDUser LEFT JOIN Com_Resources cs ON p.IDCashier = cs.IDResources WHERE p.IDStakePaid = ?`, args: [id] }); const row = r.rows?.[0]; if (!row) throw new Error(`Stake paid ${id} not found`); return mapRowToCapStakePaidDTO(row)
}
export async function getCapStakePaidByDay(idDate: number): Promise<CapStakePaidDetailDTO[]> {
  const r = await client.execute({ sql: `SELECT p.*, r.ResourceName AS ResourcesName, l.username AS LoginName, cs.ResourceName AS CashierName FROM Cap_StakePaid p LEFT JOIN Com_Resources r ON p.IDResources = r.IDResources LEFT JOIN \`Auth_User\` l ON p.IDLogin = l.IDUser LEFT JOIN Com_Resources cs ON p.IDCashier = cs.IDResources WHERE p.IDD = ? ORDER BY p.IDStakePaid ASC`, args: [idDate] }); return (r.rows ?? []).map((x) => mapRowToCapStakePaidDTO(x))
}
export async function createCapStakePaid(input: CreateCapStakePaidInput): Promise<CapStakePaidDetailDTO> {
  await client.execute({ sql: `INSERT INTO Cap_StakePaid (IDD, IDLogin, IDPaid, IDCashier, IDResources, Description, Paid, Finalized) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, args: [input.idd, input.idLogin ?? 1, input.idPaid, input.idCashier ?? 1, input.idResources, input.description ?? null, input.paid ?? 0, input.finalized ?? 0] })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`); const id = toNumber(idRes.rows?.[0]?.id); if (!id) throw new Error('Failed to create stake paid'); return getCapStakePaidDetail(id)
}
export async function updateCapStakePaid(id: number, input: UpdateCapStakePaidInput): Promise<CapStakePaidDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idd !== undefined) { set.push('IDD = ?'); a.push(input.idd) }
  if (input.idPaid !== undefined) { set.push('IDPaid = ?'); a.push(input.idPaid) }
  if (input.idCashier !== undefined) { set.push('IDCashier = ?'); a.push(input.idCashier) }
  if (input.idResources !== undefined) { set.push('IDResources = ?'); a.push(input.idResources) }
  if (input.description !== undefined) { set.push('Description = ?'); a.push(input.description) }
  if (input.paid !== undefined) { set.push('Paid = ?'); a.push(input.paid) }
  if (input.finalized !== undefined) { set.push('Finalized = ?'); a.push(input.finalized) }
  if (set.length === 0) throw new Error('No fields to update'); a.push(id); await client.execute({ sql: `UPDATE Cap_StakePaid SET ${set.join(', ')} WHERE IDStakePaid = ?`, args: a }); return getCapStakePaidDetail(id)
}
export async function deleteCapStakePaid(id: number): Promise<void> { await client.execute({ sql: `DELETE FROM Cap_StakePaid WHERE IDStakePaid = ?`, args: [id] }) }

function mapRowToCapStakePaidCashDTO(row: Record<string, unknown>): CapStakePaidCashDTO {
  return { idStakePaidCash: toNumber(row.IDStakePaidCash), idStakePaid: toNumber(row.IDStakePaid), idd: toNumber(row.IDD), idUpdate: toNumber(row.IDUpdate), idPaid: toNumber(row.IDPaid), idLogin: toNumber(row.IDLogin), idCashier: toNumber(row.IDCashier), stakePaid: toNumber(row.StakePaid) }
}
export async function getCapStakePaidCash(idStakePaid: number): Promise<CapStakePaidCashDTO[]> {
  const r = await client.execute({ sql: `SELECT * FROM Cap_StakePaidCash WHERE IDStakePaid = ? ORDER BY IDStakePaidCash ASC`, args: [idStakePaid] }); return (r.rows ?? []).map((x) => mapRowToCapStakePaidCashDTO(x))
}
export async function getCapStakePaidCashByDay(idDate: number): Promise<CapStakePaidCashDTO[]> {
  const r = await client.execute({ sql: `SELECT * FROM Cap_StakePaidCash WHERE IDD = ? ORDER BY IDStakePaidCash ASC`, args: [idDate] }); return (r.rows ?? []).map((x) => mapRowToCapStakePaidCashDTO(x))
}

// ── StakeInvest ──────
function mapRowToCapStakeInvestDTO(row: Record<string, unknown>): CapStakeInvestDetailDTO {
  return { idStakeInvest: toNumber(row.IDStakeInvest), idd: toNumber(row.IDD), iddFormatted: formatDate(toNumber(row.IDD)), idLogin: toNumber(row.IDLogin), loginName: String(row.LoginName ?? ''), idPaid: toNumber(row.IDPaid), idCashier: toNumber(row.IDCashier), cashierName: String(row.CashierName ?? ''), idResources: toNumber(row.IDResources), resourcesName: String(row.ResourcesName ?? ''), description: row.Description != null ? String(row.Description) : null, investDeposit: toNumber(row.InvestDeposit), investWithdrawal: toNumber(row.InvestWithdrawal), finalized: toNumber(row.Finalized) }
}
export async function getCapStakeInvestDetail(id: number): Promise<CapStakeInvestDetailDTO> {
  const r = await client.execute({ sql: `SELECT i.*, r.ResourceName AS ResourcesName, l.username AS LoginName, cs.ResourceName AS CashierName FROM Cap_StakeInvest i LEFT JOIN Com_Resources r ON i.IDResources = r.IDResources LEFT JOIN \`Auth_User\` l ON i.IDLogin = l.IDUser LEFT JOIN Com_Resources cs ON i.IDCashier = cs.IDResources WHERE i.IDStakeInvest = ?`, args: [id] }); const row = r.rows?.[0]; if (!row) throw new Error(`Stake invest ${id} not found`); return mapRowToCapStakeInvestDTO(row)
}
export async function getCapStakeInvestByDay(idDate: number): Promise<CapStakeInvestDetailDTO[]> {
  const r = await client.execute({ sql: `SELECT i.*, r.ResourceName AS ResourcesName, l.username AS LoginName, cs.ResourceName AS CashierName FROM Cap_StakeInvest i LEFT JOIN Com_Resources r ON i.IDResources = r.IDResources LEFT JOIN \`Auth_User\` l ON i.IDLogin = l.IDUser LEFT JOIN Com_Resources cs ON i.IDCashier = cs.IDResources WHERE i.IDD = ? ORDER BY i.IDStakeInvest ASC`, args: [idDate] }); return (r.rows ?? []).map((x) => mapRowToCapStakeInvestDTO(x))
}
export async function createCapStakeInvest(input: CreateCapStakeInvestInput): Promise<CapStakeInvestDetailDTO> {
  await client.execute({ sql: `INSERT INTO Cap_StakeInvest (IDD, IDLogin, IDPaid, IDCashier, IDResources, Description, InvestDeposit, InvestWithdrawal, Finalized) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, args: [input.idd, input.idLogin ?? 1, input.idPaid, input.idCashier ?? 1, input.idResources, input.description ?? null, input.investDeposit ?? 0, input.investWithdrawal ?? 0, input.finalized ?? 0] })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`); const id = toNumber(idRes.rows?.[0]?.id); if (!id) throw new Error('Failed to create stake invest'); return getCapStakeInvestDetail(id)
}
export async function updateCapStakeInvest(id: number, input: UpdateCapStakeInvestInput): Promise<CapStakeInvestDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idd !== undefined) { set.push('IDD = ?'); a.push(input.idd) }
  if (input.idPaid !== undefined) { set.push('IDPaid = ?'); a.push(input.idPaid) }
  if (input.idCashier !== undefined) { set.push('IDCashier = ?'); a.push(input.idCashier) }
  if (input.idResources !== undefined) { set.push('IDResources = ?'); a.push(input.idResources) }
  if (input.description !== undefined) { set.push('Description = ?'); a.push(input.description) }
  if (input.investDeposit !== undefined) { set.push('InvestDeposit = ?'); a.push(input.investDeposit) }
  if (input.investWithdrawal !== undefined) { set.push('InvestWithdrawal = ?'); a.push(input.investWithdrawal) }
  if (input.finalized !== undefined) { set.push('Finalized = ?'); a.push(input.finalized) }
  if (set.length === 0) throw new Error('No fields to update'); a.push(id); await client.execute({ sql: `UPDATE Cap_StakeInvest SET ${set.join(', ')} WHERE IDStakeInvest = ?`, args: a }); return getCapStakeInvestDetail(id)
}
export async function deleteCapStakeInvest(id: number): Promise<void> { await client.execute({ sql: `DELETE FROM Cap_StakeInvest WHERE IDStakeInvest = ?`, args: [id] }) }

function mapRowToCapStakeInvestCashDTO(row: Record<string, unknown>): CapStakeInvestCashDTO {
  return { idStakeInvestCash: toNumber(row.IDStakeInvestCash), idStakeInvest: toNumber(row.IDStakeInvest), idd: toNumber(row.IDD), idUpdate: toNumber(row.IDUpdate), idPaid: toNumber(row.IDPaid), idLogin: toNumber(row.IDLogin), idCashier: toNumber(row.IDCashier), investDeposit: toNumber(row.InvestDeposit), investWithdrawal: toNumber(row.InvestWithdrawal) }
}
export async function getCapStakeInvestCashByDay(idDate: number): Promise<CapStakeInvestCashDTO[]> {
  const r = await client.execute({ sql: `SELECT * FROM Cap_StakeInvestCash WHERE IDD = ? ORDER BY IDStakeInvestCash ASC`, args: [idDate] }); return (r.rows ?? []).map((x) => mapRowToCapStakeInvestCashDTO(x))
}
export async function getCapStakeInvestCash(idStakeInvest: number): Promise<CapStakeInvestCashDTO[]> {
  const r = await client.execute({ sql: `SELECT * FROM Cap_StakeInvestCash WHERE IDStakeInvest = ? ORDER BY IDStakeInvestCash ASC`, args: [idStakeInvest] }); return (r.rows ?? []).map((x) => mapRowToCapStakeInvestCashDTO(x))
}

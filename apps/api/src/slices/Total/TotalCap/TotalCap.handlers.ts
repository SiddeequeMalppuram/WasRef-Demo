//#region apps/api/src/slices/Total/TotalCap/TotalCap.handlers.ts
/**
 * Capital-specific handlers covering 2 sub-domains.
 *
 * Provides:
 * - getCapitalsDayDetail(idDate): unified day-level query across both types
 * - Asset: getCapAssetDetail, updateCapAsset
 * - Expense: getCapExpenseDetail, updateCapExpense
 * - Lookups: categories, descriptions per sub-domain
 *
 * All queries use raw SQL (client.execute).
 */
//#endregion

import { client } from '../../../db/dbcontext.js'
import { toNumber, formatDateFromIDDate, getDayOfWeek } from '../Total.handlers.js'
import type {
  CapItemDTO,
  CapitalsDetailDTO,
  CapAssetDetailDTO,
  UpdateCapAssetInput,
  CapExpenseDetailDTO,
  UpdateCapExpenseInput,
} from './TotalCap.types.js'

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

export async function getCapitalsDayDetail(idDate: number): Promise<CapitalsDetailDTO> {
  const header = await getDateHeader(idDate)

  const [assetRows, expenseRows] = await Promise.all([
    client.execute({
      sql: `SELECT a.IDAsset, a.IDD, a.Amount, a.VAmount, a.Discount, a.Total, a.Paid, a.Finalized,
                   COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS PartyName
            FROM Cap_Asset a
            LEFT JOIN Com_Supplier s ON a.IDSupplier = s.IDSupplier
            WHERE a.IDD = ?`,
      args: [idDate],
    }),
    client.execute({
      sql: `SELECT x.IDExpense, x.IDD, x.Amount, x.VAmount, x.Discount, x.Total, x.Paid, x.Finalized,
                   COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS PartyName
            FROM Cap_Expense x
            LEFT JOIN Com_Supplier s ON x.IDSupplier = s.IDSupplier
            WHERE x.IDD = ?`,
      args: [idDate],
    }),
  ])

  const items: CapItemDTO[] = [
    ...(assetRows.rows ?? []).map((r: Record<string, unknown>) => ({
      type: 'asset' as const,
      id: toNumber(r.IDAsset),
      idd: toNumber(r.IDD),
      partyName: String(r.PartyName ?? ''),
      amount: toNumber(r.Total) || (toNumber(r.Amount) - toNumber(r.Discount) + toNumber(r.VAmount)),
      discount: toNumber(r.Discount),
      paid: toNumber(r.Paid),
      vat: toNumber(r.VAmount),
      vAmount: toNumber(r.VAmount),
      finalized: toNumber(r.Finalized),
    })),

    ...(expenseRows.rows ?? []).map((r: Record<string, unknown>) => ({
      type: 'expense' as const,
      id: toNumber(r.IDExpense),
      idd: toNumber(r.IDD),
      partyName: String(r.PartyName ?? ''),
      amount: toNumber(r.Total) || (toNumber(r.Amount) - toNumber(r.Discount) + toNumber(r.VAmount)),
      discount: toNumber(r.Discount),
      paid: toNumber(r.Paid),
      vat: toNumber(r.VAmount),
      vAmount: toNumber(r.VAmount),
      finalized: toNumber(r.Finalized),
    })),
  ]

  return { ...header, items }
}

// ═══════════════════════════════════════════════════════════════════════════════════
//  CAP_ASSET HANDLERS
// ═══════════════════════════════════════════════════════════════════════════════════

function mapRowToCapAssetDetailDTO(row: Record<string, unknown>): CapAssetDetailDTO {
  return {
    idAsset: toNumber(row.IDAsset),
    idd: toNumber(row.IDD),
    iddFormatted: formatDate(toNumber(row.IDD)),
    idLogin: toNumber(row.IDLogin),
    loginName: String(row.LoginName ?? ''),
    idCashier: toNumber(row.IDCashier),
    cashierName: String(row.CashierName ?? ''),
    idSupplier: toNumber(row.IDSupplier),
    supplierName: String(row.SupplierName ?? ''),
    idCategory: toNumber(row.IDCategory ?? 0),
    categoryName: String(row.CategoryName ?? ''),
    billNo: row.Bill_No != null ? String(row.Bill_No) : null,
    tam: toNumber(row.Total) || (toNumber(row.Amount) - toNumber(row.Discount) + toNumber(row.VAmount)),
    discount: toNumber(row.Discount),
    paid: toNumber(row.Paid),
    finalized: toNumber(row.Finalized),
    pending: 0,
    return_: 0,
    pay: 0,
  }
}

export async function getCapAssetDetail(idAsset: number): Promise<CapAssetDetailDTO> {
  const result = await client.execute({
    sql: `SELECT a.*, COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS SupplierName,
                 l.username AS LoginName, cs.username AS CashierName,
                 ac.Category AS CategoryName
          FROM Cap_Asset a
          LEFT JOIN Com_Supplier s ON a.IDSupplier = s.IDSupplier
          LEFT JOIN \`Auth_User\` l ON a.IDLogin = l.IDUser
          LEFT JOIN \`Auth_User\` cs ON a.IDCashier = cs.IDUser
          LEFT JOIN Cap_AssetCategory ac ON a.IDCategory = ac.IDCategory
          WHERE a.IDAsset = ?`,
    args: [idAsset],
  })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Capital asset ${idAsset} not found`)
  return mapRowToCapAssetDetailDTO(row)
}

export async function updateCapAsset(idAsset: number, input: UpdateCapAssetInput): Promise<CapAssetDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idd !== undefined) { set.push('IDD = ?'); a.push(input.idd) }
  if (input.idSupplier !== undefined) { set.push('IDSupplier = ?'); a.push(input.idSupplier) }
  if (input.idCategory !== undefined) { set.push('IDCategory = ?'); a.push(input.idCategory) }
  if (input.discount !== undefined) { set.push('Discount = ?'); a.push(input.discount) }
  if (input.paid !== undefined) { set.push('Paid = ?'); a.push(input.paid) }
  if (input.finalized !== undefined) { set.push('Finalized = ?'); a.push(input.finalized) }
  if (set.length === 0) throw new Error('No fields to update')
  a.push(idAsset)
  await client.execute({ sql: `UPDATE Cap_Asset SET ${set.join(', ')} WHERE IDAsset = ?`, args: a })
  return getCapAssetDetail(idAsset)
}

// ═══════════════════════════════════════════════════════════════════════════════════
//  CAP_EXPENSE HANDLERS
// ═══════════════════════════════════════════════════════════════════════════════════

function mapRowToCapExpenseDetailDTO(row: Record<string, unknown>): CapExpenseDetailDTO {
  return {
    idExpense: toNumber(row.IDExpense),
    idd: toNumber(row.IDD),
    iddFormatted: formatDate(toNumber(row.IDD)),
    idLogin: toNumber(row.IDLogin),
    loginName: String(row.LoginName ?? ''),
    idCashier: toNumber(row.IDCashier),
    cashierName: String(row.CashierName ?? ''),
    idSupplier: toNumber(row.IDSupplier),
    supplierName: String(row.SupplierName ?? ''),
    idCategory: toNumber(row.IDCategory ?? 0),
    categoryName: String(row.CategoryName ?? ''),
    billNo: row.Bill_No != null ? String(row.Bill_No) : null,
    tam: toNumber(row.Total) || (toNumber(row.Amount) - toNumber(row.Discount) + toNumber(row.VAmount)),
    discount: toNumber(row.Discount),
    paid: toNumber(row.Paid),
    finalized: toNumber(row.Finalized),
    pending: 0,
    return_: 0,
    pay: 0,
  }
}

export async function getCapExpenseDetail(idExpense: number): Promise<CapExpenseDetailDTO> {
  const result = await client.execute({
    sql: `SELECT x.*, COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS SupplierName,
                 l.username AS LoginName, cs.username AS CashierName,
                 ec.Category AS CategoryName
          FROM Cap_Expense x
          LEFT JOIN Com_Supplier s ON x.IDSupplier = s.IDSupplier
          LEFT JOIN \`Auth_User\` l ON x.IDLogin = l.IDUser
          LEFT JOIN \`Auth_User\` cs ON x.IDCashier = cs.IDUser
          LEFT JOIN Cap_ExpenseCategory ec ON x.IDCategory = ec.IDCategory
          WHERE x.IDExpense = ?`,
    args: [idExpense],
  })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Capital expense ${idExpense} not found`)
  return mapRowToCapExpenseDetailDTO(row)
}

export async function updateCapExpense(idExpense: number, input: UpdateCapExpenseInput): Promise<CapExpenseDetailDTO> {
  const set: string[] = []; const a: unknown[] = []
  if (input.idd !== undefined) { set.push('IDD = ?'); a.push(input.idd) }
  if (input.idSupplier !== undefined) { set.push('IDSupplier = ?'); a.push(input.idSupplier) }
  if (input.idCategory !== undefined) { set.push('IDCategory = ?'); a.push(input.idCategory) }
  if (input.discount !== undefined) { set.push('Discount = ?'); a.push(input.discount) }
  if (input.paid !== undefined) { set.push('Paid = ?'); a.push(input.paid) }
  if (input.finalized !== undefined) { set.push('Finalized = ?'); a.push(input.finalized) }
  if (set.length === 0) throw new Error('No fields to update')
  a.push(idExpense)
  await client.execute({ sql: `UPDATE Cap_Expense SET ${set.join(', ')} WHERE IDExpense = ?`, args: a })
  return getCapExpenseDetail(idExpense)
}

// ── Lookup Handlers ──────

export async function getCapAssetCategories(): Promise<{ idCategory: number; category: string }[]> {
  const r = await client.execute({ sql: `SELECT IDCategory, Category FROM Cap_AssetCategory ORDER BY IDCategory ASC`, args: [] })
  return (r.rows ?? []).map((row: Record<string, unknown>) => ({
    idCategory: toNumber(row.IDCategory), category: String(row.Category ?? ''),
  }))
}

export async function getCapAssetDescriptions(): Promise<{ idDescription: number; description: string }[]> {
  const r = await client.execute({ sql: `SELECT IDDescriptionSub AS IDDescription, DescriptionSub AS Description FROM Cap_AssetDescriptionSub ORDER BY IDDescriptionSub ASC`, args: [] })
  return (r.rows ?? []).map((row: Record<string, unknown>) => ({
    idDescription: toNumber(row.IDDescription), description: String(row.Description ?? ''),
  }))
}

export async function getCapExpenseCategories(): Promise<{ idCategory: number; category: string }[]> {
  const r = await client.execute({ sql: `SELECT IDCategory, Category FROM Cap_ExpenseCategory ORDER BY IDCategory ASC`, args: [] })
  return (r.rows ?? []).map((row: Record<string, unknown>) => ({
    idCategory: toNumber(row.IDCategory), category: String(row.Category ?? ''),
  }))
}

export async function getCapExpenseDescriptions(): Promise<{ idDescription: number; description: string }[]> {
  const r = await client.execute({ sql: `SELECT IDDescriptionSub AS IDDescription, DescriptionSub AS Description FROM Cap_ExpenseDescriptionSub ORDER BY IDDescriptionSub ASC`, args: [] })
  return (r.rows ?? []).map((row: Record<string, unknown>) => ({
    idDescription: toNumber(row.IDDescription), description: String(row.Description ?? ''),
  }))
}

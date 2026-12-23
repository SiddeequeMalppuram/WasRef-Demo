//#region apps/web/src/features/Quotation/Quotation.utils.ts
/**
 * Shared helpers for the Quotation feature:
 * totals math, today's IDD, row <-> input conversion, status styling.
 */
//#endregion

import type {
  QuotationDTO,
  QuotationItemInput,
  QuotationItemRow,
  QuotationTotals,
} from './Quotation.types'

export function round2(n: number): number {
  return Math.round((Number(n) || 0) * 100) / 100
}

/** Today as YYYYMMDD (IDD). */
export function todayIDD(): number {
  const t = new Date()
  return t.getFullYear() * 10000 + (t.getMonth() + 1) * 100 + t.getDate()
}

/** Add `days` to a YYYYMMDD IDD and return a new IDD. */
export function addDaysIDD(idd: number, days: number): number {
  const s = String(idd).padStart(8, '0')
  const date = new Date(
    parseInt(s.slice(0, 4), 10),
    parseInt(s.slice(4, 6), 10) - 1,
    parseInt(s.slice(6, 8), 10),
  )
  date.setDate(date.getDate() + days)
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate()
}

export function computeTotals(items: QuotationItemInput[], vatPercent: number): QuotationTotals {
  const subTotal = round2(
    items.reduce((sum, it) => sum + (Number(it.qty) || 0) * (Number(it.price) || 0), 0),
  )
  const vatAmount = round2((subTotal * (Number(vatPercent) || 0)) / 100)
  const totalAmount = round2(subTotal + vatAmount)
  return { subTotal, vatAmount, totalAmount }
}

export function lineTotal(row: QuotationItemRow): number {
  return round2((Number(row.qty) || 0) * (Number(row.price) || 0))
}

let rowSeq = 0
export function newItemRow(description = '', qty = '0.00', price = '0.00'): QuotationItemRow {
  rowSeq += 1
  return { key: `qtn-row-${Date.now()}-${rowSeq}`, description, qty, price }
}

export function dtoToItemRows(dto: QuotationDTO | null): QuotationItemRow[] {
  if (!dto?.items?.length) return [newItemRow()]
  return dto.items
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((it) => newItemRow(it.description, String(it.qty ?? 0), String(it.price ?? 0)))
}

export function rowsToItemInputs(rows: QuotationItemRow[]): QuotationItemInput[] {
  return rows
    .filter((row) => row.description.trim() !== '' || Number(row.qty) !== 0 || Number(row.price) !== 0)
    .map((row) => ({
      description: row.description.trim(),
      qty: Number(row.qty) || 0,
      price: Number(row.price) || 0,
    }))
}

/** YYYYMMDD -> HTML date input value (YYYY-MM-DD). */
export function iddToDateInput(idd: number | null | undefined): string {
  if (!idd) return ''
  const s = String(idd).padStart(8, '0')
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`
}

/** HTML date input value (YYYY-MM-DD) -> YYYYMMDD. */
export function dateInputToIDD(value: string): number | null {
  if (!value) return null
  const digits = value.replace(/-/g, '')
  const idd = parseInt(digits, 10)
  return Number.isNaN(idd) ? null : idd
}

/** Tailwind classes for a status badge. */
export function statusBadgeClass(label: string | null | undefined): string {
  switch ((label ?? '').toLowerCase()) {
    case 'draft':
      return 'bg-slate-500/20 text-slate-200 border-slate-400/30'
    case 'sent':
      return 'bg-blue-500/20 text-blue-200 border-blue-400/30'
    case 'accepted':
      return 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30'
    case 'rejected':
      return 'bg-rose-500/20 text-rose-200 border-rose-400/30'
    case 'expired':
      return 'bg-amber-500/20 text-amber-200 border-amber-400/30'
    default:
      return 'bg-white/10 text-white/80 border-white/20'
  }
}

/** True when the quotation can be edited in place (Draft + latest). */
export function isEditable(dto: QuotationDTO | null): boolean {
  return !!dto && dto.idStatus === 1 && dto.isLatest === 1 && dto.isDeleted === 0
}

//#region apps/web/src/features/Exp/Exp.utils.ts
/**
 * Shared Expense feature utilities.
 */
//#endregion

import { formatDecimal } from '@/core/lib/Aib.utils'
import type { DayDTO } from '@/features/Total/Total.types'
import type { ExpColumnDef } from './Exp.types'

/** Format a number with comma separators (en-US). Zero renders as "0". */
export function formatNumber(value: number): string {
  if (value == null || Number.isNaN(value)) return '0'
  return value.toLocaleString('en-US')
}

/** IDD number → DD/MM/YYYY label. */
export function formatIDDLabel(idd: number): string {
  const s = String(idd).padStart(8, '0')
  if (s.length !== 8) return String(idd)
  return `${s.slice(6, 8)}/${s.slice(4, 6)}/${s.slice(0, 4)}`
}

/** Today as an IDD number (YYYYMMDD). */
export function todayIDD(): number {
  const t = new Date()
  return t.getFullYear() * 10000 + (t.getMonth() + 1) * 100 + t.getDate()
}

/**
 * Map a column key to its expense group key (daily | emp | monthly | yearly).
 * Used to pick the right value source for the desktop row and mobile group cards.
 */
export function expenseGroupKeyForColumn(columnKey: string): string {
  if (columnKey.startsWith('Exp_Monthly')) return 'monthly'
  if (columnKey.startsWith('Exp_Yearly')) return 'yearly'
  if (columnKey.startsWith('Exp_Emp')) return 'emp'
  return 'daily'
}

/**
 * Value source for one expense group.
 * Monthly/Yearly are period aggregates (month totals / year totals);
 * Daily/Emp come from the selected Com_Main day row.
 */
export function getExpColumnSource(
  groupKey: string,
  day: DayDTO | null,
  monthlyTotals: Record<string, number>,
  yearlyTotals: Record<string, number>,
): Record<string, unknown> {
  if (groupKey === 'monthly') return monthlyTotals as unknown as Record<string, unknown>
  if (groupKey === 'yearly') return yearlyTotals as unknown as Record<string, unknown>
  return (day?.totals ?? {}) as unknown as Record<string, unknown>
}

/** Format one expense cell (uses the column compute when present). */
export function formatExpCell(col: ExpColumnDef, source: Record<string, unknown>): string {
  const raw = col.compute ? col.compute(source) : source[col.key]
  return typeof raw === 'number' ? formatDecimal(raw) : String(raw ?? '')
}

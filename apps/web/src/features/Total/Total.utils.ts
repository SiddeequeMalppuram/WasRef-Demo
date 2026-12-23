//#region apps/web/src/features/Total/Total.utils.ts
/**
 * Total hierarchy utility functions.
 *
 * Formatting helpers for numbers, dates, and month keys,
 * plus a zero-check helper for column groups.
 */
//#endregion

import { COLUMN_GROUPS, type ComMainTotalsDTO } from './Total.types'
import { parseIDD, getDayNameFromIDD, formatIDDDateShort } from '@/core/lib/Aib.utils'

// ── Number Formatting ──────

/**
 * Format a number with comma separators (en-US locale).
 * Zero renders as "0" (not empty).
 */
export function formatNumber(value: number): string {
  if (value == null || Number.isNaN(value)) return '0'
  return value.toLocaleString('en-US')
}

// ── Date / Label Formatting ──────

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

/**
 * Format a month number (1-12) as its full English name.
 */
export function formatMonthName(month: number): string {
  return MONTH_NAMES[month - 1] ?? String(month)
}

/**
 * Format a year number as a plain string label.
 */
export function formatYearLabel(year: number): string {
  return String(year)
}

// ── Group Zero Check ──────

/**
 * Check whether every numeric column in the given group is zero.
 *
 * @param totals   A ComMainTotalsDTO row (any level of the hierarchy)
 * @param groupKey Key of the column group to inspect (e.g. 'capital')
 * @returns true when all member columns === 0
 */
export function getGroupIsAllZero(
  totals: ComMainTotalsDTO,
  groupKey: string,
): boolean {
  const group = COLUMN_GROUPS.find((g) => g.key === groupKey)
  if (!group) return true
  return group.columns.every((col) => totals[col.key as keyof ComMainTotalsDTO] === 0)
}

// ── IDDate Parsing ──────

/**
 * Format a day label from a DayDTO.
 * Always computes from idDate (wDay from the API is just a day abbreviation).
 * Format: "DayName DD/MM/YYYY" (e.g. "Mon 15/06/2026")
 */
export function formatDayLabel(day: { idDate: number; wDay: string }): string {
  return `${getDayNameFromIDD(day.idDate)} ${formatIDDDateShort(day.idDate)}`
}

// ── Month Key Builder ──────

/**
 * Build a canonical month key string: "YYYY-MM".
 *
 * Used for expanded-month tracking and day-cache keys.
 */
export function buildMonthKey(year: number, month: number): string {
  return `${year}-${month.toString().padStart(2, '0')}`
}

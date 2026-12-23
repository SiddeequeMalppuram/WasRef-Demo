//#region apps/web/src/features/Cap/Cap.utils.ts
/**
 * Shared Capital feature utilities.
 */
//#endregion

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

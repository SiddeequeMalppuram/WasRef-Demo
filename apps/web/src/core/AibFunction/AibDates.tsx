//#region apps/web/src/core/AibFunction/AibDates.tsx
import { formatIDDDateShortYY } from '@/core/lib/Aib.utils'

/** A date row for ID-main lookups (IDDate YYYYMMDD + display fields). */
export interface AibDate {
  IDDate: number
  WDay: string
  Month: string
  SDate: string
}

/**
 * Merge existing ID-main dates with generated future days (tomorrow .. +N)
 * so Schedule Date lookups can pick upcoming payment/deposit dates.
 * Dedupes and sorts ascending (earliest first).
 */
export function AibDate360(existing: AibDate[], futureDays: number = 360): AibDate[] {
  const seen = new Set<number>(existing.map((i) => i.IDDate))
  const options: AibDate[] = [...existing]
  const start = new Date()
  for (let i = 1; i <= futureDays; i++) {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    const idd = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()
    if (!seen.has(idd)) {
      seen.add(idd)
      options.push({ IDDate: idd, WDay: '', Month: '', SDate: formatIDDDateShortYY(idd) })
    }
  }
  return options.sort((a, b) => a.IDDate - b.IDDate)
}

/** Merge existing ID-main dates with the next 30 future days. */
export function AibDate30(existing: AibDate[]): AibDate[] {
  return AibDate360(existing, 30)
}

/** Merge existing ID-main dates with the next 90 future days. */
export function AibDate90(existing: AibDate[]): AibDate[] {
  return AibDate360(existing, 90)
}

/** Merge existing ID-main dates with the next 180 future days. */
export function AibDate180(existing: AibDate[]): AibDate[] {
  return AibDate360(existing, 180)
}
//#endregion
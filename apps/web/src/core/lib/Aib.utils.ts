/**
 * Format a number as US decimal with 2 decimal places (no currency symbol).
 */
export function formatDecimal(value: number): string {
  const num = Number(value) || 0
  return new Intl.NumberFormat('en-US', {
    style: 'decimal',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num)
}

/**
 * Parse an IDD integer (YYYYMMDD) into its date components.
 * Returns non-null — caller must ensure input is a valid 8-digit integer.
 */
export function parseIDD(idd: number): { year: number; month: number; day: number } {
  const s = String(idd).padStart(8, '0')
  return {
    year: parseInt(s.slice(0, 4), 10),
    month: parseInt(s.slice(4, 6), 10),
    day: parseInt(s.slice(6, 8), 10),
  }
}

/**
 * Format an IDD integer (YYYYMMDD) as a short date string (DD/MM/YYYY).
 */
export function formatIDDDateShort(idd: number): string {
  const { year, month, day } = parseIDD(idd)
  return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`
}

/**
 * Format an IDD integer (YYYYMMDD) as a short date string (DD/MM/YY).
 */
export function formatIDDDateShortYY(idd: number): string {
  const { year, month, day } = parseIDD(idd)
  return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${String(year % 100).padStart(2, '0')}`
}

/**
 * Get the day name from an IDD integer (YYYYMMDD).
 * Returns 3-letter abbreviation: Sun, Mon, Tue, Wed, Thu, Fri, Sat.
 */
export function getDayNameFromIDD(idd: number): string {
  const { year, month, day } = parseIDD(idd)
  const date = new Date(year, month - 1, day)
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  return dayNames[date.getDay()]
}

/**
 * Format an IDUpdate integer (YYMMDDHHMMSS, 12 digits, as stored in Exp_EmpCash.IDUpdate)
 * as "WDay HH:MM:SS" — e.g. 260901143522 → "Tue 14:35:22".
 * YY is mapped to 2000+YY (00→2000 .. 99→2099).
 */
export function formatIDUpdate(idUpdate: number): string {
  const s = String(idUpdate).padStart(12, '0')
  const yy = parseInt(s.slice(0, 2), 10)
  const month = parseInt(s.slice(2, 4), 10)
  const day = parseInt(s.slice(4, 6), 10)
  const hh = s.slice(6, 8)
  const mm = s.slice(8, 10)
  const ss = s.slice(10, 12)
  const year = 2000 + yy
  const date = new Date(year, month - 1, day)
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const wDay = Number.isNaN(date.getTime()) ? '---' : dayNames[date.getDay()]
  return `${wDay} ${hh}:${mm}:${ss}`
}

/**
 * Generate a short code from a lookup name (first 3 chars of each word, lowercase).
 * Example: "Compressor Change" → "comcha", "Refrigeration" → "ref"
 */
export function generateLookupCode(text: string): string {
  if (!text) return ''
  return text
    .split(/\s+/)
    .map(word => word.slice(0, 3).toLowerCase())
    .join('')
}

/**
 * Convert text to Title Case (first letter of each word capitalized, rest lowercase).
 * Example: "boiler FIX" → "Boiler Fix", "AC REPAIR" → "Ac Repair"
 */
export function toTitleCase(text: string): string {
  if (!text) return ''
  return text
    .trim()
    .split(/\s+/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}

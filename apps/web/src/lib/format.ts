/**
 * Format a phone number into UAE international form (+971).
 *
 * Mobile   (10-digit local, 05x):        0506280800 -> +97150 6280 800
 * Landline ( 9-digit local, 0[234679]x): 068826103  -> +9716 8826 103
 * Already international (+971... / 00971...): normalizes the spacing
 * Unknown / foreign / still being typed:  digits only (a leading `+` is kept)
 */

/**
 * UAE landline area codes — 2 Abu Dhabi, 3 Al Ain, 4 Dubai, 6 Sharjah,
 * 7 Ras Al Khaimah, 9 Fujairah. `5` and `8` are mobile prefixes, so they must
 * never be read as a landline area code.
 */
const UAE_LANDLINE_AREAS = '234679'

export function formatPhone(raw: string): string {
  const s = raw.trim()
  const hasPlus = s.startsWith('+')
  let digits = s.replace(/\D/g, '')

  // `00971…` is the international dialling prefix for the same country — treat it
  // exactly like `+971…` so the spacing is normalized too.
  const international = hasPlus || digits.startsWith('00971')
  if (digits.startsWith('00971')) digits = digits.slice(2)

  // Local numbers → international (drop the trunk 0). The prefix decides the shape:
  // `05x` is a mobile, `0[234679]` is a landline. Treating every 9-digit local
  // number as a landline mangled half-typed mobiles (`050628080` → `+9715 0628 080`)
  // while the user was still typing.
  if (!international && digits.startsWith('0')) {
    const isMobile = digits.length === 10 && digits[1] === '5'
    const isLandline = digits.length === 9 && UAE_LANDLINE_AREAS.includes(digits[1])
    if (isMobile || isLandline) digits = '971' + digits.slice(1)
  }

  // Canonical UAE grouping. Applied progressively so the field never falls back to
  // an unspaced blob while the number is still being typed, and so legacy/imported
  // rows with a missing digit still read as `+97150 1798 11` rather than
  // `+97150179811`.
  if (digits.length > 3 && digits.startsWith('971')) {
    const body = digits.slice(3)

    // Mobile: 0506280800 -> +97150 6280 800 (group 2-4-3)
    if (body[0] === '5') {
      const parts = [body.slice(0, 2), body.slice(2, 6), body.slice(6)].filter(Boolean)
      return `+971${parts.join(' ')}`
    }

    // Landline: 068826103 -> +9716 8826 103 (group 1-4-3)
    if (UAE_LANDLINE_AREAS.includes(body[0])) {
      const parts = [body.slice(0, 1), body.slice(1, 5), body.slice(5)].filter(Boolean)
      return `+971${parts.join(' ')}`
    }
  }

  if (international) return '+' + digits
  return digits
}

/**
 * Build a wa.me deep link from a stored number — wa.me needs the full international
 * form with no "+" or spaces ("+97150 7676 157" -> "971507676157"); a legacy local
 * "0501234567" is lifted to "971501234567" and an existing "00971…" prefix drops its
 * leading zeros.
 *
 * Returns null when the value holds no digits so callers can hide the WhatsApp
 * control instead of opening a dead chat.
 */
export function whatsappHrefOf(raw: string | null | undefined): string | null {
  let digits = (raw ?? '').replace(/\D/g, '')
  if (!digits) return null
  if (digits.startsWith('00')) digits = digits.slice(2)
  if (digits.startsWith('0')) digits = `971${digits.slice(1)}`
  return `https://wa.me/${digits}`
}

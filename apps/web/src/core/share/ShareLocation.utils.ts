//#region web/src/core/share/ShareLocation.utils.ts
/**
 * ShareLocation.utils — pure parsers for location text shared from Google Maps,
 * WhatsApp or typed coordinates.
 *
 * parseShareText(text) returns:
 *   - coords      → direct coordinates found in the text / URL (no network needed)
 *   - needsResolve → a Google Maps link with no visible coordinates (e.g. maps.app.goo.gl)
 *                    must be expanded by POST /api/com-customer-map/resolve-link
 */
//#endregion

export interface ShareCoords {
  latitude: string
  longitude: string
}

export interface ParsedShareText {
  /** First URL found in the shared text, if any. */
  url: string | null
  /** Coordinates parsed directly from the text / URL. */
  coords: ShareCoords | null
  /** True when the URL must be resolved server-side to get coordinates. */
  needsResolve: boolean
}

function validCoords(latText: string, lngText: string): ShareCoords | null {
  const lat = Number(latText)
  const lng = Number(lngText)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null
  return { latitude: latText, longitude: lngText }
}

/**
 * Extract lat/lng from a Google Maps URL or shared text — !3d!4d, q=, @lat,lng.
 */
export function extractCoordsFromMapsText(input: string): ShareCoords | null {
  let decoded = input
  try {
    decoded = decodeURIComponent(input)
  } catch {
    decoded = input
  }
  const patterns: RegExp[] = [
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|query|ll|center|destination)=(-?\d+(?:\.\d+)?)(?:,|%2C|\s+)(-?\d+(?:\.\d+)?)/i,
    /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
  ]
  for (const pattern of patterns) {
    const match = decoded.match(pattern)
    if (!match) continue
    const coords = validCoords(match[1], match[2])
    if (coords) return coords
  }
  return null
}

/** Pull the place FTID (0x…:0x…) and name out of an expanded Google Maps place URL. */
export function parsePlaceTarget(url: string): { ftid: string; name: string } | null {
  let text = url
  try {
    text = decodeURIComponent(url)
  } catch {
    text = url
  }
  const ftid =
    text.match(/!1s(0x[0-9a-f]+:0x[0-9a-f]+)/i)?.[1] ??
    text.match(/[?&]ftid=(0x[0-9a-f]+:0x[0-9a-f]+)/i)?.[1]
  if (!ftid) return null
  const namePath = text.match(/\/maps\/place\/([^/@?]+)/)?.[1] ?? ''
  const name = namePath.replace(/\+/g, ' ').trim()
  return name ? { ftid, name } : null
}

/**
 * Read the marker position out of a Google Maps place-preview JSON response.
 * The preview carries the exact place coordinates as [null,null,<lat>,<lng>]
 * (noisy floats — trimmed to 7 decimals), unlike the page viewport camera.
 */
export function extractPlacePreviewCoords(text: string): ShareCoords | null {
  const match = /\[null,null,(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)\]/.exec(text)
  if (!match) return null
  const lat = Number(match[1])
  const lng = Number(match[2])
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  return validCoords(String(Number(lat.toFixed(7))), String(Number(lng.toFixed(7))))
}

/** Parse shared text into a URL and/or direct coordinates. */
export function parseShareText(text: string): ParsedShareText {
  const trimmed = text.trim()
  const urlMatch = trimmed.match(/https?:\/\/[^\s]+/i)
  const url = urlMatch ? urlMatch[0].replace(/[)\],.;]+$/g, '') : null
  if (url) {
    const coords = extractCoordsFromMapsText(url)
    return { url, coords, needsResolve: !coords }
  }
  // Plain "lat, lng" text (WhatsApp labels often look like "25.203232, 55.945997")
  const plain = trimmed.match(/(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)/)
  const coords = plain ? validCoords(plain[1], plain[2]) : null
  return { url: null, coords, needsResolve: false }
}

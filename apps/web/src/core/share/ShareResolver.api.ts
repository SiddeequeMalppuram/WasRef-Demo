//#region web/src/core/share/ShareResolver.api.ts
/**
 * ShareResolver.api — resolve a Google Maps share link on the device itself.
 *
 * Google blocks / poisons datacenter egress IPs (the Cloudflare Worker gets
 * HTTP 429 "sorry" pages or decoy coordinates), so the server route
 * POST /api/com-customer-map/resolve-link cannot read place-only links
 * (maps.app.goo.gl → /maps/place/…/data=!4m2!3m1!1s0x…). The Android WebView
 * uses the phone's own connection via CapacitorHttp (no CORS):
 *   1. GET the share link (redirects followed) → final URL
 *   2. coordinates in the final URL (!3d!4d, q=, @lat,lng) → done
 *   3. place-only link → GET /maps/preview/place with the FTID → JSON carries
 *      the exact marker as [null,null,<lat>,<lng>]
 */
//#endregion

import { CapacitorHttp } from '@capacitor/core'
import {
  extractCoordsFromMapsText,
  extractPlacePreviewCoords,
  parsePlaceTarget,
  type ShareCoords,
} from './ShareLocation.utils'

const MOBILE_UA =
  'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'
const TIMEOUT_MS = 10000

interface DeviceHttpText {
  status: number
  url: string
  text: string
}

/** Native GET returning text (CapacitorHttp follows redirects and skips CORS). */
async function httpGetText(url: string, accept: string): Promise<DeviceHttpText | null> {
  try {
    const response = await CapacitorHttp.get({
      url,
      responseType: 'text',
      headers: { 'User-Agent': MOBILE_UA, Accept: accept },
      connectTimeout: TIMEOUT_MS,
      readTimeout: TIMEOUT_MS,
    })
    const text =
      typeof response.data === 'string'
        ? response.data
        : response.data === undefined || response.data === null
          ? ''
          : JSON.stringify(response.data)
    return {
      status: response.status ?? 0,
      url: typeof response.url === 'string' ? response.url : '',
      text,
    }
  } catch {
    return null
  }
}

/** Fetch the Maps place preview JSON for an FTID and read its marker coordinates. */
async function resolvePlacePreview(ftid: string, name: string): Promise<ShareCoords | null> {
  const encName = encodeURIComponent(name)
  const pb = `!1m15!1s${ftid}!2s${encName}!3m12!1m3!1d1000!2d0!3d0!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1`
  const url = `https://www.google.com/maps/preview/place?authuser=0&hl=en&gl=ae&q=${encName}&pb=${pb}`
  const preview = await httpGetText(url, 'application/json,text/plain,*/*')
  if (!preview || preview.status < 200 || preview.status >= 300) return null
  return extractPlacePreviewCoords(preview.text)
}

/** Resolve a Google Maps share link to coordinates from the phone's connection. */
export async function resolveMapLinkOnDevice(url: string): Promise<ShareCoords | null> {
  const direct = extractCoordsFromMapsText(url)
  if (direct) return direct

  // 1. Expand the share link (short links 302 to /maps/place/… or /maps/@…).
  const page = await httpGetText(url, 'text/html,application/xhtml+xml')
  if (!page || page.status < 200 || page.status >= 400) return null
  const finalUrl = page.url || url
  const fromUrl = extractCoordsFromMapsText(finalUrl)
  if (fromUrl) return fromUrl

  // 2. Place-only link: ask the place-preview endpoint for the marker position.
  const place = parsePlaceTarget(finalUrl)
  if (!place) return null
  return resolvePlacePreview(place.ftid, place.name)
}

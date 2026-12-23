//#region src/slices/Com/CustomerMap/CustomerMap.handlers.ts
/**
 * This file handles all database interactions for Com_CustomerMap
 * (saved personal map landmarks):
 * - Listing all saved maps
 * - Getting a single saved map by ID
 * - Creating a saved map
 * - Updating an existing saved map
 * - Deleting a saved map by ID
 */
//#endregion

import { asc, eq } from 'drizzle-orm'
import { db } from '../../../db/dbcontext.js'
import { comCustomerMap } from '../../../db/schema/Com/ComCustomerMap.schema.js'
import type {
  ComCustomerMapDTO,
  CreateComCustomerMapInput,
  UpdateComCustomerMapInput,
} from './CustomerMap.types.js'

/** Map a Drizzle row to the API DTO (keeps the exact column names). */
function toDTO(row: any): ComCustomerMapDTO {
  return {
    idMap: row.idMap,
    mapName: row.mapName,
    latitude: String(row.latitude ?? ''),
    longitude: String(row.longitude ?? ''),
    createdAt: row.createdAt ?? null,
    updatedAt: row.updatedAt ?? null,
  }
}

/** Get all saved customer maps ordered by IDMap ascending. */
export async function getAllComCustomerMaps(): Promise<ComCustomerMapDTO[]> {
  const rows = await db.select().from(comCustomerMap).orderBy(asc(comCustomerMap.idMap))
  return rows.map(toDTO)
}

/** Get a single saved customer map by ID. */
export async function getComCustomerMapById(id: number): Promise<ComCustomerMapDTO | null> {
  const rows = await db.select().from(comCustomerMap).where(eq(comCustomerMap.idMap, id)).limit(1)
  return rows[0] ? toDTO(rows[0]) : null
}

/** Create a saved customer map. */
export async function createComCustomerMap(input: CreateComCustomerMapInput): Promise<ComCustomerMapDTO> {
  const [created] = await db
    .insert(comCustomerMap)
    .values({
      mapName: input.mapName,
      latitude: input.latitude,
      longitude: input.longitude,
    })
    .returning()
  return toDTO(created)
}

/** Update an existing saved customer map (name and/or coordinates). */
export async function updateComCustomerMap(
  id: number,
  input: UpdateComCustomerMapInput,
): Promise<ComCustomerMapDTO | null> {
  const values: Record<string, unknown> = { updatedAt: Math.floor(Date.now() / 1000) }
  if (input.mapName !== undefined) values.mapName = input.mapName
  if (input.latitude !== undefined) values.latitude = input.latitude
  if (input.longitude !== undefined) values.longitude = input.longitude

  const [updated] = await db
    .update(comCustomerMap)
    .set(values)
    .where(eq(comCustomerMap.idMap, id))
    .returning()
  return updated ? toDTO(updated) : null
}

/** Parse "lat,lng" (or URL/markup patterns) from a Google Maps link or shared text. */
export function extractCoords(text: string): { latitude: string; longitude: string } | null {
  const decoded = (() => {
    try {
      return decodeURIComponent(text)
    } catch {
      return text
    }
  })()
  const patterns: RegExp[] = [
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|query|ll|center|destination)=(-?\d+(?:\.\d+)?)(?:,|%2C|\s+)(-?\d+(?:\.\d+)?)/i,
    /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
  ]
  for (const pattern of patterns) {
    const match = decoded.match(pattern)
    if (!match) continue
    const lat = Number(match[1])
    const lng = Number(match[2])
    if (
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      lat >= -90 &&
      lat <= 90 &&
      lng >= -180 &&
      lng <= 180
    ) {
      return { latitude: match[1], longitude: match[2] }
    }
  }
  return null
}

/** Trim float noise from scraped coordinate digits (…000006 → 7 decimals). */
function cleanCoord(raw: string): string {
  const num = Number(raw)
  return Number.isFinite(num) ? String(Number(num.toFixed(7))) : raw
}

/** Valid coordinate pair from raw numeric text, or null when out of range. */
function coordsFromText(latText: string, lngText: string): { latitude: string; longitude: string } | null {
  const lat = Number(latText)
  const lng = Number(lngText)
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return null
  }
  return { latitude: latText, longitude: lngText }
}

/** True when the URL points at a Google Maps host (guards the server-side fetch). */
function isAllowedMapHost(rawUrl: string): boolean {
  try {
    const url = new URL(rawUrl)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return false
    return /(^|\.)google\.[a-z.]+$/i.test(url.hostname) || /(^|\.)goo\.gl$/i.test(url.hostname)
  } catch {
    return false
  }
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
 * Ask Google Maps' place-preview endpoint for a place by FTID.
 *
 * Place-only share links (maps.app.goo.gl → /maps/place/…/data=!4m2!3m1!1s0x…:0x…)
 * carry no coordinates in the URL, and the HTML served to non-browser clients is
 * a "mapslite" shell whose viewport camera is not the place (Google also returns
 * 429 / decoy pages to datacenter egress IPs). The preview JSON is small and
 * carries the exact marker position as [null,null,<lat>,<lng>].
 */
async function fetchPlacePreviewCoords(
  ftid: string,
  name: string,
  signal: AbortSignal,
  headers: Record<string, string>,
): Promise<{ latitude: string; longitude: string } | null> {
  const encName = encodeURIComponent(name)
  const pb = `!1m15!1s${ftid}!2s${encName}!3m12!1m3!1d1000!2d0!3d0!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1`
  const url = `https://www.google.com/maps/preview/place?authuser=0&hl=en&gl=ae&q=${encName}&pb=${pb}`
  const res = await fetch(url, {
    signal,
    headers: { ...headers, Accept: 'application/json,text/plain,*/*' },
  })
  if (!res.ok) return null
  const text = await res.text()
  const match = /\[null,null,(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)\]/.exec(text)
  if (!match) return null
  const coords = coordsFromText(cleanCoord(match[1]), cleanCoord(match[2]))
  return coords
}

/**
 * Expand a Google Maps share link (including maps.app.goo.gl short links) and
 * return the coordinates it points at. Only Google Maps hosts are fetched.
 */
export async function resolveMapLink(
  rawUrl: string,
): Promise<{ latitude: string; longitude: string; resolvedUrl: string } | null> {
  const startUrl = rawUrl.trim()
  if (!isAllowedMapHost(startUrl)) return null

  const direct = extractCoords(startUrl)
  if (direct) return { ...direct, resolvedUrl: startUrl }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  const headers = {
    'User-Agent':
      'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36',
    Accept: 'text/html,application/xhtml+xml',
  }
  try {
    // Expand short links without downloading the place page first: Google rate-limits
    // datacenter egress IPs (HTTP 429 / decoy pages), so only read the 3xx redirect.
    let resolvedUrl = startUrl
    try {
      const res = await fetch(startUrl, { redirect: 'manual', signal: controller.signal, headers })
      const location = res.headers.get('location')
      if (location && /^https?:\/\//i.test(location)) {
        resolvedUrl = location
        const coords = extractCoords(location)
        if (coords) return { ...coords, resolvedUrl: location }
      }
    } catch {
      // manual redirect unsupported — fall through to a normal follow
    }

    // Place-only link: resolve the exact marker position through the place preview.
    const place = parsePlaceTarget(resolvedUrl)
    if (place) {
      const coords = await fetchPlacePreviewCoords(
        place.ftid,
        place.name,
        controller.signal,
        headers,
      )
      if (coords) return { ...coords, resolvedUrl }
    }

    const res = await fetch(resolvedUrl, {
      redirect: 'follow',
      signal: controller.signal,
      headers,
    })
    const finalUrl = res.url || resolvedUrl
    let coords = extractCoords(finalUrl)
    if (!coords) {
      const html = await res.text()
      coords = extractCoords(html)
    }
    if (!coords) return null
    return { ...coords, resolvedUrl: finalUrl }
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

/** Delete a saved customer map by ID. */
export async function deleteComCustomerMap(id: number): Promise<boolean> {
  const [deleted] = await db
    .delete(comCustomerMap)
    .where(eq(comCustomerMap.idMap, id))
    .returning({ idMap: comCustomerMap.idMap })
  return Boolean(deleted)
}

//#region web/src/core/AibComponents/AibMapGoogle.tsx
/**
 * AibMapGoogle — keyless interactive map (MapLibre GL + OpenFreeMap vector tiles) that
 * lets the user click to drop a pin, filling the Latitude/Longitude fields of a form.
 *
 * - No API key, no Google Maps JavaScript API. The OpenFreeMap "liberty" style is fetched
 *   once and every label layer's `text-field` is rewritten to prefer English
 *   (`name:en` → `name:latin` → `name`), so places read in English instead of the local
 *   Arabic labels.
 * - Flag button at the top-left opens the saved-landmarks panel; right of it is the
 *   `Search customer` lookup (customers with a saved location) and the top-right has the
 *   locate-me button + full-screen toggle.
 * - Locate button jumps to the device's current GPS position, drops the pin and fills
 *   Latitude/Longitude (same failure toasts as the form buttons).
 * - Expand button pinned at the top-right opens the map full screen; the same button
 *   (Minimize2) or the Android back gesture collapses it back into the form.
 * - Landmarks: the flag panel (top-left) shows ALL saved landmarks
 *   (from `Com_CustomerMap` via `/api/com-customer-map`) as a lookup list. Saving takes a
 *   name + the current pin (or map center when no pin): an existing name updates that row,
 *   a new name creates one. Each row has a Go action (jump) and a Remove (trash) action,
 *   and every landmark is drawn as a red pin on the map.
 * - `apiKey` / `mapId` props are still accepted for compatibility but ignored.
 */
//#endregion

import { useEffect, useRef, useState } from 'react'
import { Flag, LocateFixed, Maximize2, Minimize2, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import {
  Map as MaplibreMap,
  Marker,
  NavigationControl,
  setWorkerUrl,
  type Map as MaplibreMapInstance,
} from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
// MapLibre v6 resolves its worker relative to import.meta.url, which breaks in a Vite production
// build (the worker file is not emitted). Import it with `?url` so Vite emits a hashed asset.
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import { pushBackHandler } from '@/core/lib/backButton'
import { fetchAPI } from '@/core/lib/Aib.api'

setWorkerUrl(maplibreWorkerUrl)

interface AibMapGoogleProps {
  /** Current latitude value (from locLatitude state). */
  lat: string
  /** Current longitude value (from locLongitude state). */
  lng: string
  /** Called when the user clicks the map (rounded to 6 decimals). */
  onChange: (lat: string, lng: string) => void
  /** Deprecated — kept for compatibility; the map is keyless (MapLibre + OpenFreeMap). */
  apiKey?: string
  /** Deprecated — kept for compatibility; no Map ID is used. */
  mapId?: string
  /** Optional override for the default map center when no coordinates are set. */
  defaultCenter?: { lat: number; lng: number }
}

/** Default center when no coordinates are set yet. {lat, lng} */
const DEFAULT_CENTER = { lat: 25.203442, lng: 55.945973 } // 25.203442° N, 55.945973° E (Sharjah)
const DEFAULT_ZOOM = 13

/** OpenFreeMap public vector style (keyless) */
const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty'

/** Personal landmark (one shown per device, stored in Com_CustomerMap) */
interface Landmark {
  idMap: number
  mapName: string
  latitude: string
  longitude: string
  createdAt?: number | null
  updatedAt?: number | null
}

const CUSTOMER_MAP_API = '/api/com-customer-map'
const CUSTOMER_API = '/api/com-customers'

/** Customer row used by the bottom map lookup (only rows with a location) */
interface CustomerLocation {
  idCustomer: number
  firstname?: string | null
  lastname?: string | null
  customerName?: string | null
  locLatitude?: string | null
  locLongitude?: string | null
}

/** Display label for a customer in the map lookup: "Aisha Khan - 1001" */
function customerMapLabel(c: CustomerLocation): string {
  const name = (c.customerName || [c.firstname, c.lastname].filter(Boolean).join(' ')).trim() || `Customer ${c.idCustomer}`
  return `${name} - ${c.idCustomer}`
}

/**
 * Parse a coordinate string; returns null when empty, non-numeric, or outside
 * the valid range. Guarding the range here prevents garbage DB values (e.g.
 * junk `locLatitude` rows) from crashing the Map with "InvalidLatLng".
 */
function parseCoord(value: string, min: number, max: number): number | null {
  if (!value) return null
  const n = Number(value)
  if (!Number.isFinite(n)) return null
  if (n < min || n > max) return null
  return n
}

/** Rewrite every place / road / POI label layer to prefer English names over local ones. */
function forceEnglishLabels(map: MaplibreMapInstance) {
  const layers = map.getStyle()?.layers ?? []
  for (const layer of layers) {
    if (layer.type !== 'symbol') continue
    const layout = layer.layout as Record<string, unknown> | undefined
    const textField = layout?.['text-field']
    if (textField === undefined) continue
    const json = JSON.stringify(textField)
    // Skip route shields (they use `ref`) and anything without a name expression
    if (!json.includes('name') || json.includes('"ref"')) continue
    map.setLayoutProperty(layer.id, 'text-field', [
      'coalesce',
      ['get', 'name:en'],
      ['get', 'name:latin'],
      ['get', 'name'],
    ])
  }
}

export function AibMapGoogle({ lat, lng, onChange, defaultCenter }: AibMapGoogleProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MaplibreMapInstance | null>(null)
  const markerRef = useRef<Marker | null>(null)
  const onChangeRef = useRef(onChange)
  const lastClickRef = useRef<string>('')
  const [expanded, setExpanded] = useState(false)
  const [locatingMe, setLocatingMe] = useState(false)
  const [landmarks, setLandmarks] = useState<Landmark[]>([])
  const [landmarkOpen, setLandmarkOpen] = useState(false)
  const [landmarkName, setLandmarkName] = useState('')
  const [landmarkBusy, setLandmarkBusy] = useState(false)
  const landmarkMarkersRef = useRef<Marker[]>([])
  const [customers, setCustomers] = useState<CustomerLocation[]>([])
  const [selectedCustomerId, setSelectedCustomerId] = useState('')
  const customerMarkerRef = useRef<Marker | null>(null)

  const latVal = parseCoord(lat, -90, 90)
  const lngVal = parseCoord(lng, -180, 180)
  const position = latVal !== null && lngVal !== null ? { lat: latVal, lng: lngVal } : null
  const posLat = position?.lat
  const posLng = position?.lng

  // Uncontrolled initial center — captured once before the map exists
  const initialRef = useRef<{ lat: number; lng: number }>(position ?? defaultCenter ?? DEFAULT_CENTER)

  // Keep the latest onChange for the click handler without re-creating the map
  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  // -----------------------------------------------------------------------------
  // -- Map instance: create once on mount, remove on unmount ---------------------
  // -----------------------------------------------------------------------------

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const start = initialRef.current ?? DEFAULT_CENTER
    const map = new MaplibreMap({
      container: el,
      style: MAP_STYLE_URL,
      center: [start.lng, start.lat],
      zoom: DEFAULT_ZOOM,
      attributionControl: { compact: true },
    })
    /* Zoom control for  bottom-right corner */
    map.addControl(new NavigationControl({ showCompass: false }), 'bottom-right')
    /* English labels for  place / road / POI names once the style is ready */
    map.on('load', () => {
      forceEnglishLabels(map)
      map.resize()
    })
    /* Map click → drop pin + fill Latitude/Longitude */
    map.on('click', (e) => {
      const nextLat = e.lngLat.lat.toFixed(6)
      const nextLng = e.lngLat.lng.toFixed(6)
      // Remember our own click so the position effect doesn't recenter on it
      lastClickRef.current = `${nextLat},${nextLng}`
      onChangeRef.current(nextLat, nextLng)
    })
    mapRef.current = map
    // Container is mounted inside a collapsible block — let MapLibre size itself after layout
    const timer = window.setTimeout(() => map.resize(), 60)
    return () => {
      window.clearTimeout(timer)
      map.remove()
      mapRef.current = null
      markerRef.current = null
      landmarkMarkersRef.current = []
      customerMarkerRef.current = null
    }
  }, [])

  // -----------------------------------------------------------------------------
  // -- Marker sync: update/remove pin + recenter on external coordinate changes --
  // -----------------------------------------------------------------------------

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (posLat === undefined || posLng === undefined) {
      markerRef.current?.remove()
      markerRef.current = null
      return
    }
    if (markerRef.current) {
      markerRef.current.setLngLat([posLng, posLat])
    } else {
      /* Marker for  pinned location */
      markerRef.current = new Marker({ color: '#2563eb' })
        .setLngLat([posLng, posLat])
        .addTo(map)
    }
    const key = `${posLat.toFixed(6)},${posLng.toFixed(6)}`
    if (lastClickRef.current !== key) {
      // Typed coordinates / "Use Current" / picked search result — bring the map to the pin
      map.jumpTo({ center: [posLng, posLat] })
    }
    lastClickRef.current = ''
  }, [posLat, posLng])

  // -----------------------------------------------------------------------------
  // -- Landmarks: all saved places from Com_CustomerMap (pins + lookup panel) -----
  // -----------------------------------------------------------------------------

  // Load every saved landmark on mount (GET /api/com-customer-map)
  useEffect(() => {
    let alive = true
    void (async () => {
      try {
        const rows = await fetchAPI<Landmark[]>(CUSTOMER_MAP_API)
        if (alive) setLandmarks(rows)
      } catch {
        /* map still works without saved landmarks */
      }
    })()
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    landmarkMarkersRef.current.forEach((m) => m.remove())
    landmarkMarkersRef.current = []
    if (landmarks.length === 0) return
    /* Markers for  every saved landmark (red pin + named label with flag icon) */
    landmarkMarkersRef.current = landmarks.flatMap((lm) => {
      const latNum = Number(lm.latitude)
      const lngNum = Number(lm.longitude)
      if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) return []

      /* Element for  landmark marker (label above pin) */
      const el = document.createElement('div')
      el.style.pointerEvents = 'none'
      el.style.display = 'flex'
      el.style.flexDirection = 'column'
      el.style.alignItems = 'center'
      el.style.gap = '1px'

      /* Label for  landmark name on the map */
      const label = document.createElement('div')
      label.style.cssText =
        'display:inline-flex;align-items:center;gap:2px;border-radius:9999px;background:rgba(255,255,255,.95);border:1px solid #fca5a5;padding:0 5px;font:600 10px/1.45 system-ui,sans-serif;color:#991b1b;box-shadow:0 1px 2px rgba(0,0,0,.15);white-space:nowrap;max-width:130px'
      /* Icon for  landmark label (Landmark building) */
      const icon = document.createElement('span')
      icon.style.cssText = 'display:inline-flex;flex:none'
      icon.innerHTML =
        '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#dc2626" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/></svg>'
      /* Name for  landmark label (textContent — never HTML) */
      const nameEl = document.createElement('span')
      nameEl.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap'
      nameEl.textContent = lm.mapName
      label.append(icon, nameEl)

      /* Pin for  landmark location */
      const pin = document.createElement('div')
      pin.style.cssText = 'display:flex;line-height:0'
      pin.innerHTML =
        '<svg width="21" height="27" viewBox="0 0 28 36" xmlns="http://www.w3.org/2000/svg"><path d="M14 1C7.4 1 2 6.3 2 12.9 2 21.7 14 35 14 35s12-13.3 12-22.1C26 6.3 20.6 1 14 1Z" fill="#dc2626" stroke="#b91c1c" stroke-width="1.5"/><circle cx="14" cy="13" r="4.2" fill="#fff"/></svg>'

      el.append(label, pin)
      return [new Marker({ element: el, anchor: 'bottom' }).setLngLat([lngNum, latNum]).addTo(map)]
    })
  }, [landmarks])

  const handleSaveLandmark = async () => {
    const map = mapRef.current
    if (!map) return
    let nextLat = posLat
    let nextLng = posLng
    if (nextLat === undefined || nextLng === undefined) {
      const center = map.getCenter()
      nextLat = Number(center.lat.toFixed(6))
      nextLng = Number(center.lng.toFixed(6))
    }
    const mapName = landmarkName.trim() || 'My landmark'
    const payload = {
      mapName,
      latitude: String(nextLat),
      longitude: String(nextLng),
    }
    // Same name (case-insensitive) updates that landmark; a new name adds another
    const existing = landmarks.find((lm) => lm.mapName.toLowerCase() === mapName.toLowerCase())
    setLandmarkBusy(true)
    try {
      const saved = existing
        ? await fetchAPI<Landmark>(`${CUSTOMER_MAP_API}/${existing.idMap}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await fetchAPI<Landmark>(CUSTOMER_MAP_API, {
            method: 'POST',
            body: JSON.stringify(payload),
          })
      setLandmarks((prev) =>
        prev.some((lm) => lm.idMap === saved.idMap)
          ? prev.map((lm) => (lm.idMap === saved.idMap ? saved : lm))
          : [...prev, saved],
      )
      setLandmarkName('')
      setLandmarkOpen(false)
      toast.success(`Landmark "${saved.mapName}" saved`)
    } catch (err) {
      toast.error(`Could not save landmark: ${err instanceof Error ? err.message : 'request failed'}`)
    } finally {
      setLandmarkBusy(false)
    }
  }

  const handleGoLandmark = (lm: Landmark) => {
    const map = mapRef.current
    if (!map) return
    const latNum = Number(lm.latitude)
    const lngNum = Number(lm.longitude)
    if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) return
    map.jumpTo({ center: [lngNum, latNum], zoom: Math.max(map.getZoom(), 15) })
  }

  const handleRemoveLandmark = async (lm: Landmark) => {
    setLandmarkBusy(true)
    try {
      await fetchAPI<{ id: number }>(`${CUSTOMER_MAP_API}/${lm.idMap}`, {
        method: 'DELETE',
      })
      setLandmarks((prev) => prev.filter((row) => row.idMap !== lm.idMap))
      toast.success(`Landmark "${lm.mapName}" removed`)
    } catch (err) {
      toast.error(`Could not remove landmark: ${err instanceof Error ? err.message : 'request failed'}`)
    } finally {
      setLandmarkBusy(false)
    }
  }

  // Load customers that have a saved location for the bottom lookup (hasLocation=1)
  useEffect(() => {
    let alive = true
    void (async () => {
      try {
        const rows = await fetchAPI<CustomerLocation[]>(`${CUSTOMER_API}?hasLocation=1`)
        if (alive) setCustomers(rows)
      } catch {
        /* lookup stays empty */
      }
    })()
    return () => {
      alive = false
    }
  }, [])

  const handleCustomerPick = (value: string) => {
    setSelectedCustomerId(value)
    if (!value) return
    const customer = customers.find((c) => String(c.idCustomer) === value)
    if (!customer) return
    const latNum = parseCoord(customer.locLatitude ?? undefined, -90, 90)
    const lngNum = parseCoord(customer.locLongitude ?? undefined, -180, 180)
    const map = mapRef.current
    if (latNum === null || lngNum === null || !map) return
    map.jumpTo({ center: [lngNum, latNum], zoom: Math.max(map.getZoom(), 14) })
  }

  // Selected customer marker: blue pin with a person icon + labelled pill
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    customerMarkerRef.current?.remove()
    customerMarkerRef.current = null
    if (!selectedCustomerId) return
    const customer = customers.find((c) => String(c.idCustomer) === selectedCustomerId)
    if (!customer) return
    const latNum = parseCoord(customer.locLatitude ?? undefined, -90, 90)
    const lngNum = parseCoord(customer.locLongitude ?? undefined, -180, 180)
    if (latNum === null || lngNum === null) return

    /* Element for  selected customer marker (label above pin) */
    const el = document.createElement('div')
    el.style.pointerEvents = 'none'
    el.style.display = 'flex'
    el.style.flexDirection = 'column'
    el.style.alignItems = 'center'
    el.style.gap = '1px'

    /* Label for  selected customer name on the map */
    const label = document.createElement('div')
    label.style.cssText =
      'display:inline-flex;align-items:center;gap:2px;border-radius:9999px;background:rgba(240,253,244,.97);border:1px solid #86efac;padding:0 5px;font:600 10px/1.45 system-ui,sans-serif;color:#166534;box-shadow:0 1px 2px rgba(0,0,0,.15);white-space:nowrap;max-width:150px'
    /* Icon for  selected customer label (person) */
    const icon = document.createElement('span')
    icon.style.cssText = 'display:inline-flex;flex:none'
    icon.innerHTML =
      '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#16a34a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>'
    /* Name for  selected customer label (textContent — never HTML) */
    const nameEl = document.createElement('span')
    nameEl.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap'
    nameEl.textContent = customerMapLabel(customer)
    label.append(icon, nameEl)

    /* Pin for  selected customer location (green with person glyph) */
    const pin = document.createElement('div')
    pin.style.cssText = 'display:flex;line-height:0'
    pin.innerHTML =
      '<svg width="22" height="28" viewBox="0 0 28 36" xmlns="http://www.w3.org/2000/svg"><path d="M14 1C7.4 1 2 6.3 2 12.9 2 21.7 14 35 14 35s12-13.3 12-22.1C26 6.3 20.6 1 14 1Z" fill="#16a34a" stroke="#15803d" stroke-width="1.5"/><circle cx="14" cy="12.4" r="5" fill="#fff"/><circle cx="14" cy="10.7" r="1.6" fill="#16a34a"/><path d="M11 14.6a3 3 0 0 1 6 0" fill="none" stroke="#16a34a" stroke-width="1.4" stroke-linecap="round"/></svg>'

    el.append(label, pin)
    customerMarkerRef.current = new Marker({ element: el, anchor: 'bottom' })
      .setLngLat([lngNum, latNum])
      .addTo(map)
  }, [selectedCustomerId, customers])

  // -----------------------------------------------------------------------------
  // -- Full screen toggle: resize MapLibre + Android back collapses it -----------
  // -----------------------------------------------------------------------------

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const timer = window.setTimeout(() => map.resize(), 60)
    return () => window.clearTimeout(timer)
  }, [expanded])

  useEffect(() => {
    if (!expanded) return
    return pushBackHandler(() => {
      setExpanded(false)
    })
  }, [expanded])

  // -----------------------------------------------------------------------------
  // -- Locate me: GPS position → pin + Latitude/Longitude ------------------------
  // -----------------------------------------------------------------------------

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      toast.error('Location is not supported on this device.')
      return
    }
    setLocatingMe(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocatingMe(false)
        const nextLat = pos.coords.latitude.toFixed(6)
        const nextLng = pos.coords.longitude.toFixed(6)
        lastClickRef.current = `${nextLat},${nextLng}`
        onChangeRef.current(nextLat, nextLng)
        const map = mapRef.current
        if (map) {
          map.jumpTo({ center: [Number(nextLng), Number(nextLat)], zoom: Math.max(map.getZoom(), 15) })
        }
      },
      (err) => {
        setLocatingMe(false)
        toast.error(
          err.code === 1
            ? 'Location permission denied — allow Location for WasRef in Android settings.'
            : err.code === 3
              ? 'Location request timed out — turn on GPS and try again.'
              : 'Location unavailable — turn on GPS / Location and try again.',
        )
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    )
  }

  return (
    /* Card for  Map (MapLibre + OpenFreeMap — full screen when expanded) */
    <div
      className={
        expanded
          ? 'fixed inset-0 z-[9999] w-screen h-[100dvh] rounded-none border-0 bg-white overflow-hidden'
          : 'relative w-full h-[250px] rounded-md border border-input overflow-hidden'
      }
    >
      {/* Map canvas for  click-to-pin location */}
      <div ref={containerRef} className="w-full h-full z-0" aria-label="Map — click to pick a location" />

      {/* Button for  Go to my current location */}
      <button
        type="button"
        onClick={handleLocateMe}
        disabled={locatingMe}
        aria-label="Go to my current location"
        className="absolute right-[42px] top-1.5 z-[1100] inline-flex h-8 w-8 items-center justify-center rounded-md border border-gray-300 bg-white text-blue-600 shadow-sm active:bg-gray-100 disabled:opacity-50"
      >
        <LocateFixed className={`h-4 w-4 ${locatingMe ? 'animate-pulse' : ''}`} />
      </button>

      {/* Button for  Toggle full screen map */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-label={expanded ? 'Exit full screen map' : 'Open map in full screen'}
        aria-pressed={expanded}
        className="absolute right-1.5 top-1.5 z-[1100] inline-flex h-8 w-8 items-center justify-center rounded-md border border-gray-300 bg-white text-gray-700 shadow-sm active:bg-gray-100"
      >
        {expanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
      </button>

      {/* Customer lookup for  Jump to a customer location (customers with location only) */}
      <div className="absolute left-[42px] right-[78px] top-1.5 z-[1100]">
        {/* Select for  Customer lookup */}
        <select
          value={selectedCustomerId}
          onChange={(e) => handleCustomerPick(e.target.value)}
          aria-label="Search customer"
          className="h-8 w-full rounded-md border border-gray-300 bg-white/90 px-2 text-sm text-gray-800 shadow-sm outline-none"
        >
          <option value="">Search customer…</option>
          {customers.map((c) => (
            <option key={c.idCustomer} value={String(c.idCustomer)}>
              {customerMapLabel(c)}
            </option>
          ))}
        </select>
      </div>

      {/* Button for  My landmarks (toggle saved-landmarks lookup panel) */}
      <button
        type="button"
        onClick={() => setLandmarkOpen((v) => !v)}
        aria-label={landmarks.length ? `My landmarks (${landmarks.length})` : 'Add my landmark location'}
        aria-expanded={landmarkOpen}
        className={`absolute left-1.5 top-1.5 z-[1100] inline-flex h-8 w-8 items-center justify-center rounded-md border shadow-sm active:bg-gray-100 ${
          landmarks.length ? 'border-amber-500 bg-amber-50 text-amber-700' : 'border-gray-300 bg-white text-gray-700'
        }`}
      >
        <Flag className={`h-4 w-4 ${landmarks.length ? 'fill-amber-400' : ''}`} />
      </button>

      {/* Panel for  My landmarks lookup */}
      {landmarkOpen ? (
        <div className="absolute left-1.5 top-11 z-[1100] max-h-[calc(100%-3.25rem)] w-64 space-y-1.5 overflow-y-auto rounded-md border border-gray-200 bg-white/95 p-2 shadow-lg">
          {/* Header row for  Landmarks panel title + close */}
          <div className="flex items-center justify-between gap-1">
            {/* Label for  Landmarks panel */}
            <div className="text-xs font-semibold uppercase text-gray-600">
              My landmarks{landmarks.length ? ` · ${landmarks.length}` : ''}
            </div>
            {/* Button for  Close landmarks panel */}
            <button
              type="button"
              onClick={() => setLandmarkOpen(false)}
              aria-label="Close landmarks"
              className="-mr-1 -mt-1 inline-flex h-6 w-6 items-center justify-center rounded text-gray-500 active:bg-gray-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {/* Input for  Landmark name */}
          <input
            value={landmarkName}
            onChange={(e) => setLandmarkName(e.target.value)}
            placeholder="Name (existing name updates it)"
            aria-label="Landmark name"
            className="h-8 w-full rounded border border-gray-300 px-1.5 text-sm text-gray-800 outline-none placeholder:text-gray-400"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !landmarkBusy) {
                e.preventDefault()
                void handleSaveLandmark()
              }
            }}
          />
          {/* Button for  Save landmark */}
          <button
            type="button"
            onClick={() => void handleSaveLandmark()}
            disabled={landmarkBusy}
            className="h-8 w-full rounded bg-blue-600 px-2 text-xs font-semibold text-white active:bg-blue-700 disabled:opacity-50"
          >
            Save here
          </button>
          {/* Lookup list for  Saved landmarks */}
          {landmarks.length ? (
            <div className="space-y-1">
              {/* Rows for  Saved landmark lookup */}
              {landmarks.map((lm) => (
                <div key={lm.idMap} className="flex items-stretch gap-1">
                  {/* Button for  Go to landmark */}
                  <button
                    type="button"
                    onClick={() => handleGoLandmark(lm)}
                    disabled={landmarkBusy}
                    className="min-w-0 flex-1 rounded border border-gray-200 bg-white px-1.5 py-1 text-left active:bg-gray-100 disabled:opacity-50"
                  >
                    <div className="truncate text-xs font-medium text-gray-800">{lm.mapName}</div>
                    <div className="text-[10px] text-gray-500">
                      {Number(lm.latitude).toFixed(4)}, {Number(lm.longitude).toFixed(4)}
                    </div>
                  </button>
                  {/* Button for  Remove landmark */}
                  <button
                    type="button"
                    onClick={() => void handleRemoveLandmark(lm)}
                    disabled={landmarkBusy}
                    aria-label={`Remove ${lm.mapName}`}
                    className="inline-flex w-8 items-center justify-center rounded border border-red-200 bg-white text-red-600 active:bg-red-50 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            /* Empty state for  Saved landmarks */
            <div className="rounded border border-dashed border-gray-200 px-1.5 py-2 text-center text-[11px] text-gray-500">
              No saved landmarks yet.
            </div>
          )}
        </div>
      ) : null}
    </div>
  )
}

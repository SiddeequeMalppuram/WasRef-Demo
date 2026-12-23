# AibMapGoogle: Keyless Location Picker (MapLibre GL + OpenFreeMap)

`AibMapGoogle` is a keyless interactive map (MapLibre GL on OpenFreeMap vector tiles) that lets the user click to drop a pin, filling the Latitude/Longitude fields of a form. No Google Maps API key, no billing — and place labels are forced to **English** instead of the local Arabic names. A search box over the map looks up places in English (Nominatim) and jumps the pin there.

---

## Quick Reference

| Feature | Supported |
|---------|-----------|
| Click to set lat/lng | Yes |
| Marker synced with lat/lng props | Yes |
| Place labels in English | Yes (`name:en` → `name:latin` → `name` on every symbol layer) |
| Place search field | **No** (removed — the map has no place search bar) |
| Current-location button | Yes (LocateFixed button beside the expand button; jumps to GPS position, drops pin, fills lat/lng, toasts on failure) |
| My landmark | Yes (flag button top-left; lookup list of all `Com_CustomerMap` rows; name + Save here adds/updates; each row Go + trash remove; compact named red pin with landmark icon per landmark) |
| Customer lookup | Yes (top bar `Search customer` select; loads `/api/com-customers?hasLocation=1` — only customers with Latitude/Longitude; picking jumps the map there and drops a distinct green person pin + label) |
| Zoom controls | Yes (bottom-right NavigationControl) |
| Full screen toggle | Yes (top-right expand button; Android back collapses) |
| API key required | **No** (keyless — OpenFreeMap vector tiles + OpenStreetMap data) |

---

## API Reference

Source: `AibMapGoogle.tsx`

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `lat` | `string` | — | Current latitude value (from `locLatitude` state) |
| `lng` | `string` | — | Current longitude value (from `locLongitude` state) |
| `onChange` | `(lat: string, lng: string) => void` | — | Called when the user clicks the map or picks a search result (rounded to 6 decimals) |
| `apiKey` | `string` | `undefined` | Deprecated — kept for compatibility, ignored (map is keyless) |
| `mapId` | `string` | `undefined` | Deprecated — kept for compatibility, ignored |
| `defaultCenter` | `{ lat: number; lng: number }` | `{ lat: 25.203442, lng: 55.945973 }` (Sharjah) | Override the default map center when no coordinates are set. |

---

## Setup

No API key or env var is needed. The component imports MapLibre GL (JS + CSS); Vite bundles both.

```bash
cd apps/web
pnpm add maplibre-gl
```

> **CSP:** the style (`https://tiles.openfreemap.org/styles/liberty`), vector tiles, glyphs, and Nominatim (`https://nominatim.openstreetmap.org`) are `https:` fetches — covered by `connect-src … https:` in `apps/web/index.html`. MapLibre's Web Worker is covered by `worker-src 'self' blob:`. No external script tags.

---

## Usage

```tsx
import { AibMapGoogle } from '@/core/AibComponents/AibMapGoogle'

function CustomerForm() {
  const [locLatitude, setLocLatitude] = useState('')
  const [locLongitude, setLocLongitude] = useState('')

  return (
    <div className="space-y-1">
      <AibLabel>Map — click to set location</AibLabel>
      <AibMapGoogle
        lat={locLatitude}
        lng={locLongitude}
        onChange={(lat, lng) => {
          setLocLatitude(lat)
          setLocLongitude(lng)
        }}
      />
    </div>
  )
}
```

---

## Behavior Notes

- **English labels**: on the style's `load` event, every symbol layer whose `text-field` references `name` (but not route shields using `ref`) is rewritten to `['coalesce', ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']]`.
- **My landmarks**: the `Flag` button at the top-left opens a scrollable lookup panel (`w-64`, `max-h-[calc(100%-3.5rem)]`, sitting below the flag at `top-12`) listing **all** rows of `Com_CustomerMap` loaded on mount via `GET /api/com-customer-map`. Saving takes the name input + current pin (or map center when no pin): an existing name (case-insensitive) `PATCH /:id` updates that row; a new name `POST`s another row. Each lookup row shows the name + coords and jumps the map there (`jumpTo`, zoom ≥ 15) without changing the form's coordinates; the trash button beside it `DELETE /:id`s that row. Every valid landmark is drawn as a custom red pin (`#dc2626` inline SVG, anchored at its tip, `pointer-events: none` so map clicks still drop the record pin) with a white pill label above it showing a landmark-building (museum) icon + the landmark name (`textContent`, truncated at 130px); the flag turns amber with a count when any landmark exists. Enter in the name input saves; failures toast the API error.
- **Locate me**: the `LocateFixed` button (top-right, left of the expand button) requests `navigator.geolocation.getCurrentPosition` (high accuracy, 10 s timeout), drops the pin at the fix, calls `onChange` with the coordinates and jumps the map there (zoom ≥ 15; pulses while locating). Failures toast the same reasons as the form's "Use Current" (permission denied / timeout / unavailable) — Android needs the manifest location permission (declared).
- **Customer lookup**: top bar (`left-12 right-[88px] top-1.5`, between the flag and the locate/expand buttons) with a native select (no label above; placeholder `Search customer…`) listing customers that have a valid Latitude/Longitude, loaded via `GET /api/com-customers?hasLocation=1`. Option label is `Name - IDCustomer` (customerName or firstname+lastname). Picking one jumps the map to their coordinates (zoom ≥ 14) without touching the form's Latitude/Longitude and drops a distinct **green pin** (`#16a34a`, person glyph) with a green pill label (`person` icon + `Name - IDCustomer`) at the customer's location (pointer-events none); choosing the placeholder again removes that pin. The selected customer stays displayed.
- **Marker sync**: editing the Latitude/Longitude number inputs or "Use Current" moves the pin and recenters the map; clicking the map drops the pin there without recentering.
- **Full screen**: the top-right button (Maximize2 / Minimize2) toggles the wrapper between its 250px card and a `fixed inset-0 z-[9999] h-[100dvh]` overlay; MapLibre re-measures via `map.resize()`. Android back collapses the overlay first (`pushBackHandler`).
- **Invalid coordinates**: non-numeric or out-of-range values (`lat` outside −90…90, `lng` outside −180…180) are treated as "no location" — no marker, map keeps its view.
- **Offline**: tiles/glyphs need internet access. The style is fetched from OpenFreeMap on mount.

---

## Changelog

- **v1.0.0** — Initial release: Google Maps click-to-pin picker, env-var API key, optional Map ID.
- **v1.0.1** — `AibMaplibre` (MapLibre GL) removed from the codebase; `AibMapGoogle` was the only map picker component.
- **v1.1.0** — Switched to Leaflet + OpenStreetMap raster tiles: keyless (`@vis.gl/react-google-maps` removed).
- **v1.1.1** — Full screen toggle button (top-right expand/minimize icon); Android back collapses the full-screen map.
- **v1.2.0** — Switched to MapLibre GL + OpenFreeMap vector tiles (English label override `name:en`), added English place search (Nominatim) at the top-left, zoom controls bottom-right; Leaflet removed.
- **v1.2.1** — Added a "go to my current location" button (`LocateFixed`, beside the full-screen button) that centers the pin on the GPS fix and fills Latitude/Longitude.
- **v1.3.0** — Added "My landmark": flag button (bottom-left) + panel to save one named landmark (localStorage), red marker on the map, Go / Save here / Remove.
- **v1.4.0** — Landmark now persists in `Com_CustomerMap` via `/api/com-customer-map` (GET/POST/PATCH/DELETE) instead of localStorage; first saved row shown.
- **v1.5.0** — Multiple landmarks: the panel shows ALL saved landmarks as a lookup list (tap row = Go, trash = Remove), every landmark gets a red pin, Save here updates an existing name or adds a new one.
- **v1.6.0** — Each landmark marker is a custom red pin with a white label pill above it (flag icon + landmark name).
- **v1.6.1** — Landmark label icon switched to a landmark-building glyph; label (10px, max 130px) and pin (21×27) reduced.
- **v1.6.2** — Removed the hint text under the landmark name input (the panel goes straight from the name input to `Save here`).
- **v1.6.3** — Added a close (X) icon at the top-right of the landmark panel header to dismiss it without toggling the flag.
- **v1.7.0** — Added the `Search customer` bottom lookup (only customers with Latitude/Longitude via `GET /api/com-customers?hasLocation=1`); picking jumps the map there.
- **v1.7.1** — Selecting a customer now drops a distinct blue person-icon pin + blue labelled pill at that customer's location (removed when the select is cleared).
- **v1.8.0** — Removed the top-left "Search place in English" bar (and its Nominatim search code); moved the landmark flag + `Search customer` lookup from the bottom to the top of the map; landmark panel now opens below the flag.
- **v1.8.1** — Removed the `Search customer` caption above the customer lookup select (the placeholder carries the text).
- **v1.8.2** — Selected-customer marker changed from blue to green (`#16a34a` pin, `#166534`/`#86efac` label pill, green person icon).

//#region web/src/features/Com/Customer/Tab/TabCustomerEdit/TabCustomerCard.tsx
/**
 * TabCustomerCard — Touch card for one customer in the mobile Customers list.
 * Touch-optimized tap zones (min 40px): tap card body → edit sheet; Phone 1 / Phone 2 →
 * Android dialer via the tel: URI; MapPin → saved Google Maps location (or the edit sheet
 * when no coordinates are saved).
 * Mirrors the desktop table row (name, phones, city, mark, director) plus the active
 * Sale / Work / Parts / Bulk flags.
 *
 * Hierarchy:
 *   Card root (tap → edit)
 *     ├─ Header   → customer name + mark chip
 *     ├─ Meta     → director + contact count
 *     ├─ Flags    → Sale / Work / Parts / Bulk badges
 *     └─ Contact  → Phone 1 | Phone 2 (tel links) + city + MapPin
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import type { MouseEvent } from 'react'
import { MapPin, Phone } from 'lucide-react'
import type { ComCustomerDTO } from '../../Customer.types'

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface TabCustomerCardProps {
  customer: ComCustomerDTO
  directorName?: string
  onEdit: () => void
}

// -------------------------------------------------------------------------------
// -- Helpers: phone links, maps and mark colors ---------------------------------
// -------------------------------------------------------------------------------

// Builds a tel: URI from a stored number; returns null when the value holds no digits.
function telHref(raw: string | null | undefined): string | null {
  const number = (raw ?? '').replace(/[^\d+]/g, '')
  return number ? `tel:${number}` : null
}

// Builds a Google Maps search URI when both coordinates are present and valid.
function mapsHref(lat: string | null | undefined, lng: string | null | undefined): string | null {
  // Guard empty/null before Number(): Number(null) and Number('') are 0, which would
  // otherwise open Google Maps at 0°00'00.0"N 0°00'00.0"E.
  if (!lat || !lng) return null
  const latN = Number(lat)
  const lngN = Number(lng)
  if (!Number.isFinite(latN) || !Number.isFinite(lngN)) return null
  if (latN < -90 || latN > 90 || lngN < -180 || lngN > 180) return null
  return `https://www.google.com/maps/search/?api=1&query=${latN},${lngN}`
}

const MARK_LABELS: Record<string, string> = {
  '1': '1 - Premium',
  '2': '2 - Good',
  '3': '3 - Risky',
  '4': '4 - Bad',
}

const MARK_CLASSES: Record<string, string> = {
  '1': 'border-green-200 bg-green-50 text-green-700',
  '2': 'border-blue-200 bg-blue-50 text-blue-700',
  '3': 'border-yellow-200 bg-yellow-50 text-yellow-700',
  '4': 'border-red-200 bg-red-50 text-red-700',
}

// -------------------------------------------------------------------------------
// -- TabCustomerCard -------------------------------------------------------------
// -------------------------------------------------------------------------------

export function TabCustomerCard({ customer, directorName, onEdit }: TabCustomerCardProps) {
  const displayName = customer.customerName || customer.firstname || '(No name)'
  const phone1Link = telHref(customer.phone1)
  const phone2Link = telHref(customer.phone2)
  const mapLink = mapsHref(customer.locLatitude, customer.locLongitude)
  const markClass = (customer.mark && MARK_CLASSES[customer.mark]) || 'border-gray-200 bg-gray-50 text-gray-600'
  const markLabel = (customer.mark && MARK_LABELS[customer.mark]) || 'No mark'

  const flags = [
    customer.sale ? 'Sale' : null,
    customer.work ? 'Work' : null,
    customer.parts ? 'Parts' : null,
    customer.bulk ? 'Bulk' : null,
  ].filter(Boolean) as string[]

  // Open the saved location in Google Maps; fall back to the edit sheet when there is none.
  const handleMapClick = (event: MouseEvent) => {
    event.stopPropagation()
    if (mapLink) {
      window.open(mapLink, '_blank')
    } else {
      onEdit()
    }
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onEdit}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onEdit()
        }
      }}
      className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm transition-colors active:bg-gray-50"
    >
      {/* ======================================================================== */}
      {/* Header — customer name + mark chip                                      */}
      {/* ======================================================================== */}

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="truncate text-base font-semibold text-gray-900">{displayName}</div>
          <div className="mt-0.5 truncate text-xs text-gray-500">
            {/* Label for  Director chip */}
            {directorName ? `Director: ${directorName}` : 'Director: —'}
            {typeof customer.contactCount === 'number' && customer.contactCount > 0 && (
              <span className="ml-2">{customer.contactCount} contact{customer.contactCount === 1 ? '' : 's'}</span>
            )}
          </div>
        </div>
        {/* Label for  Mark chip */}
        <span className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium ${markClass}`}>
          {markLabel}
        </span>
      </div>

      {/* ======================================================================== */}
      {/* Flags — Sale / Work / Parts / Bulk                                       */}
      {/* ======================================================================== */}

      {flags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {flags.map((flag) => (
            <span
              key={flag}
              className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-600"
            >
              {flag}
            </span>
          ))}
        </div>
      )}

      {/* ======================================================================== */}
      {/* Contact — phones, city, map pin                                          */}
      {/* ======================================================================== */}

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        {/* Button for Call Phone 1 */}
        {phone1Link ? (
          <a
            href={phone1Link}
            onClick={(e) => e.stopPropagation()}
            className="flex min-h-8 items-center gap-1 text-blue-700"
          >
            <Phone className="h-3.5 w-3.5" />
            {customer.phone1}
          </a>
        ) : (
          <span className="text-gray-400">Phone 1: —</span>
        )}

        {/* Button for Call Phone 2 */}
        {phone2Link ? (
          <a
            href={phone2Link}
            onClick={(e) => e.stopPropagation()}
            className="flex min-h-8 items-center gap-1 text-blue-700"
          >
            <Phone className="h-3.5 w-3.5" />
            {customer.phone2}
          </a>
        ) : (
          <span className="text-gray-400">Phone 2: —</span>
        )}

        {/* Label for  City chip */}
        <span className="truncate text-gray-500">{customer.city || '—'}</span>
      </div>

      <div className="mt-1 flex items-center justify-between">
        {/* Label for  Tap to edit hint */}
        <span className="text-xs text-gray-400">Tap to edit</span>
        {/* Button for Open Location */}
        <button
          type="button"
          onClick={handleMapClick}
          className={`flex min-h-9 min-w-9 items-center justify-center rounded-md active:bg-gray-100 ${mapLink ? 'text-gray-500' : 'text-gray-300'}`}
          aria-label={mapLink ? `Open map for ${displayName}` : `Set location for ${displayName}`}
          title={mapLink ? 'Open in Google Maps' : 'No saved location — tap to add'}
        >
          <MapPin className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

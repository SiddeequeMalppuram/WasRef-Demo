//#region web/src/core/share/SharedLocationSheet.tsx
/**
 * SharedLocationSheet — receives a location shared to WasRef from Google Maps /
 * WhatsApp (Android share sheet) and saves it as a My-landmark row.
 *
 * Hierarchy:
 *   Shared location sheet
 *     ├─ Listener    → cold-start getShared() + warm `shared` event
 *     ├─ Resolver    → parse text/URL locally, else POST /api/com-customer-map/resolve-link
 *     ├─ Details     → coordinates preview + landmark name input
 *     ├─ Landmarks   → Save to My landmarks (POST/PATCH)
 *     └─ Customer    → search a customer → PATCH /api/com-customers/:id locLatitude/locLongitude
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useCallback, useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { toast } from 'sonner'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Input } from '@/components/ui/input'
import { AibCardError } from '@/core/AibComponents/AibCard'
import { fetchAPI } from '@/core/lib/Aib.api'
import { isNativePlatform } from '@/core/lib/Aib.env'
import {
  getInitialSharedText,
  isShareReceiverSupported,
  onSharedText,
} from './ShareReceiver.api'
import { resolveMapLinkOnDevice } from './ShareResolver.api'
import { parseShareText } from './ShareLocation.utils'
import { TabCustomerSheet } from '@/features/Com/Customer/Tab/TabCustomerSheet/TabCustomerSheet'

// -------------------------------------------------------------------------------
// -- Constants ------------------------------------------------------------------
// -------------------------------------------------------------------------------

const CUSTOMER_MAP_API = '/api/com-customer-map'
const CUSTOMERS_API = '/api/com-customers'

interface LandmarkRow {
  idMap: number
  mapName: string
  latitude: string
  longitude: string
}

interface CustomerOption {
  idCustomer: number
  customerName: string
  city: string | null
  phone1: string | null
  locLatitude: string | null
  locLongitude: string | null
}

// -------------------------------------------------------------------------------
// -- SharedLocationSheet --------------------------------------------------------
// -------------------------------------------------------------------------------

export function SharedLocationSheet() {
  const [open, setOpen] = useState(false)
  const [rawText, setRawText] = useState('')
  const [resolving, setResolving] = useState(false)
  const [coords, setCoords] = useState<{ latitude: string; longitude: string } | null>(null)
  const [name, setName] = useState('Shared location')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Save-to-customer picker state
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerOption | null>(null)
  const [customerQuery, setCustomerQuery] = useState('')
  const [customerResults, setCustomerResults] = useState<CustomerOption[]>([])
  const [searchingCustomers, setSearchingCustomers] = useState(false)
  const [customerError, setCustomerError] = useState<string | null>(null)
  const [savingCustomer, setSavingCustomer] = useState(false)
  const [addCustomerOpen, setAddCustomerOpen] = useState(false)
  const queryClient = useQueryClient()

  // -----------------------------------------------------------------------------
  // -- Shared text → coordinates -------------------------------------------------
  // -----------------------------------------------------------------------------

  const processSharedText = useCallback(async (text: string) => {
    setOpen(true)
    setRawText(text)
    setCoords(null)
    setError(null)
    setName('Shared location')
    setSelectedCustomer(null)
    setCustomerQuery('')
    setCustomerResults([])
    setCustomerError(null)
    setAddCustomerOpen(false)
    const parsed = parseShareText(text)
    if (parsed.coords) {
      setCoords(parsed.coords)
      return
    }
    if (!parsed.url) {
      setError('No coordinates or map link found in the shared text.')
      return
    }
    setResolving(true)
    try {
      // Native: Google blocks / poisons the Worker's datacenter egress IPs, so resolve
      // the map link from the phone's own connection first (CapacitorHttp, no CORS).
      if (isNativePlatform()) {
        const local = await resolveMapLinkOnDevice(parsed.url)
        if (local) {
          setCoords(local)
          return
        }
      }
      const result = await fetchAPI<{ latitude: string; longitude: string }>(
        `${CUSTOMER_MAP_API}/resolve-link`,
        {
          method: 'POST',
          body: JSON.stringify({ url: parsed.url }),
        },
      )
      setCoords({ latitude: result.latitude, longitude: result.longitude })
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not read coordinates from this link. Open it in Google Maps and share the location again.',
      )
    } finally {
      setResolving(false)
    }
  }, [])

  // -----------------------------------------------------------------------------
  // -- Native share listener (cold start + warm shares) --------------------------
  // -----------------------------------------------------------------------------

  useEffect(() => {
    if (!isShareReceiverSupported()) return
    let active = true
    let removeListener: (() => void) | null = null
    getInitialSharedText().then((text) => {
      if (active && text) void processSharedText(text)
    })
    onSharedText((text) => {
      if (active) void processSharedText(text)
    }).then((remove) => {
      removeListener = remove
      if (!active) remove()
    })
    return () => {
      active = false
      removeListener?.()
    }
  }, [processSharedText])

  // -----------------------------------------------------------------------------
  // -- Customer search (debounced) for Save to customer location -----------------
  // -----------------------------------------------------------------------------

  useEffect(() => {
    if (!open) return
    const query = customerQuery.trim()
    if (query.length < 2) {
      setCustomerResults([])
      setSearchingCustomers(false)
      return
    }
    let alive = true
    const timer = window.setTimeout(() => {
      setSearchingCustomers(true)
      setCustomerError(null)
      fetchAPI<CustomerOption[]>(`${CUSTOMERS_API}?search=${encodeURIComponent(query)}`)
        .then((rows) => {
          if (alive) setCustomerResults(rows.slice(0, 10))
        })
        .catch((err) => {
          if (alive) {
            setCustomerError(err instanceof Error ? err.message : 'Could not search customers')
          }
        })
        .finally(() => {
          if (alive) setSearchingCustomers(false)
        })
    }, 350)
    return () => {
      alive = false
      window.clearTimeout(timer)
    }
  }, [customerQuery, open])

  // -----------------------------------------------------------------------------
  // -- Save as customer's map location (PATCH /api/com-customers/:id) ------------
  // -----------------------------------------------------------------------------

  const handleSaveToCustomer = async () => {
    if (!coords || !selectedCustomer) return
    setSavingCustomer(true)
    setCustomerError(null)
    try {
      await fetchAPI<CustomerOption>(`${CUSTOMERS_API}/${selectedCustomer.idCustomer}`, {
        method: 'PATCH',
        body: JSON.stringify({
          locLatitude: coords.latitude,
          locLongitude: coords.longitude,
        }),
      })
      void queryClient.invalidateQueries({ queryKey: ['customers'] })
      toast.success(`Saved location to ${selectedCustomer.customerName}`)
      setOpen(false)
    } catch (err) {
      setCustomerError(
        err instanceof Error ? err.message : 'Could not save the location to the customer',
      )
    } finally {
      setSavingCustomer(false)
    }
  }

  // -----------------------------------------------------------------------------
  // -- Save as My landmark (POST new / PATCH same name) ---------------------------
  // -----------------------------------------------------------------------------

  const handleSave = async () => {
    if (!coords) return
    const mapName = name.trim() || 'Shared location'
    setSaving(true)
    setError(null)
    try {
      const existingRows = await fetchAPI<LandmarkRow[]>(CUSTOMER_MAP_API)
      const existing = existingRows.find(
        (row) => row.mapName.toLowerCase() === mapName.toLowerCase(),
      )
      const payload = { mapName, latitude: coords.latitude, longitude: coords.longitude }
      const saved = existing
        ? await fetchAPI<LandmarkRow>(`${CUSTOMER_MAP_API}/${existing.idMap}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await fetchAPI<LandmarkRow>(CUSTOMER_MAP_API, {
            method: 'POST',
            body: JSON.stringify(payload),
          })
      toast.success(`Saved "${saved.mapName}" to My landmarks`)
      setOpen(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the shared location')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
    <Sheet open={open} onOpenChange={(next) => { if (!next) setOpen(false) }}>
      {/* Sheet for  Shared location */}
      <SheetContent side="bottom" className="max-h-[92dvh] overflow-y-auto rounded-t-xl px-3 pb-4 pt-1">
        <SheetHeader className="px-0 py-0">
          <SheetTitle className="text-base">Shared location</SheetTitle>
        </SheetHeader>

        {/* Body for  Shared location details */}
        <div className="mt-2 space-y-2">
          {resolving ? (
            /* Message for  Resolving shared link */
            <div className="rounded-md border border-gray-200 bg-gray-50 px-2 py-2 text-sm text-gray-600">
              Reading location link…
            </div>
          ) : coords ? (
            <>
              {/* Card for  Shared coordinates */}
              <div className="rounded-md border border-green-200 bg-green-50 px-2 py-1.5 text-center text-sm font-semibold tabular-nums text-green-800">
                {coords.latitude}, {coords.longitude}
              </div>
              {/* Label for  Landmark name */}
              <div className="text-xs font-medium text-gray-600">Landmark name</div>
              {/* Input for  Landmark name */}
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Landmark name"
                aria-label="Landmark name"
                className="h-9 text-sm"
              />
              <div className="text-[11px] text-gray-500">
                Saves to My landmarks — open the map and tap the flag to see it.
              </div>
              {/* Row for  Shared location actions */}
              <div className="flex gap-2 pt-1">
                {/* Button for  Save shared location as landmark */}
                <button
                  type="button"
                  onClick={() => void handleSave()}
                  disabled={saving}
                  className="h-9 flex-1 rounded-md bg-blue-600 px-3 text-sm font-semibold text-white active:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save to My landmarks'}
                </button>
                {/* Button for  Close shared location sheet */}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="h-9 rounded-md border border-gray-300 bg-white px-3 text-sm font-medium text-gray-700 active:bg-gray-100"
                >
                  Close
                </button>
              </div>

              {/* Section for  Save location to customer */}
              <div className="space-y-1.5 border-t border-gray-200 pt-2">
                {/* Label for  Customer location section */}
                <div className="text-xs font-medium text-gray-600">Save to customer location</div>
                {selectedCustomer ? (
                  /* Card for  Selected customer */
                  <div className="flex items-center justify-between gap-2 rounded-md border border-sky-200 bg-sky-50 px-2 py-1.5">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-sky-900">
                        {selectedCustomer.customerName}
                      </div>
                      <div className="truncate text-[11px] text-sky-700">
                        IDC {selectedCustomer.idCustomer}
                        {selectedCustomer.city ? ` · ${selectedCustomer.city}` : ''}
                        {selectedCustomer.phone1 ? ` · ${selectedCustomer.phone1}` : ''}
                      </div>
                    </div>
                    {/* Button for  Clear selected customer */}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCustomer(null)
                        setCustomerQuery('')
                        setCustomerResults([])
                        setCustomerError(null)
                      }}
                      aria-label="Clear selected customer"
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-sky-800 active:bg-sky-200"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Input for  Search customer */}
                    <Input
                      value={customerQuery}
                      onChange={(e) => setCustomerQuery(e.target.value)}
                      placeholder="Search customer by name, phone or city…"
                      aria-label="Search customer"
                      className="h-9 text-sm"
                    />
                    {searchingCustomers ? (
                      /* Message for  Searching customers */
                      <div className="text-[11px] text-gray-500">Searching customers…</div>
                    ) : null}
                    {customerResults.length > 0 ? (
                      /* List for  Customer search results */
                      <div className="max-h-40 space-y-1 overflow-y-auto">
                        {customerResults.map((customer) => (
                          <button
                            key={customer.idCustomer}
                            type="button"
                            onClick={() => {
                              setSelectedCustomer(customer)
                              setCustomerQuery('')
                              setCustomerResults([])
                              setCustomerError(null)
                            }}
                            className="flex w-full items-center justify-between gap-2 rounded-md border border-gray-200 bg-white px-2 py-1.5 text-left active:bg-gray-50"
                          >
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-medium text-gray-800">
                                {customer.customerName}
                              </span>
                              <span className="block truncate text-[11px] text-gray-500">
                                IDC {customer.idCustomer}
                                {customer.city ? ` · ${customer.city}` : ''}
                                {customer.phone1 ? ` · ${customer.phone1}` : ''}
                              </span>
                            </span>
                            {customer.locLatitude && customer.locLongitude ? (
                              /* Badge for  Customer already has a location */
                              <span className="shrink-0 rounded bg-emerald-100 px-1.5 text-[10px] font-medium text-emerald-700">
                                Has location
                              </span>
                            ) : null}
                          </button>
                        ))}
                      </div>
                    ) : null}
                    {customerQuery.trim().length >= 2 &&
                    !searchingCustomers &&
                    customerResults.length === 0 &&
                    !customerError ? (
                      /* Box for  No customer matches + add new customer */
                      <div className="space-y-1 rounded-md border border-dashed border-gray-300 bg-gray-50 px-2 py-2">
                        {/* Message for  No customer matches */}
                        <div className="text-[11px] text-gray-500">No customers found.</div>
                        {/* Button for  Add searched name as a new customer */}
                        <button
                          type="button"
                          onClick={() => setAddCustomerOpen(true)}
                          className="h-8 w-full rounded-md border border-emerald-300 bg-white px-2 text-xs font-semibold text-emerald-700 active:bg-emerald-50"
                        >
                          Add "{customerQuery.trim()}" as new customer
                        </button>
                      </div>
                    ) : null}
                  </>
                )}
                {/* Card for  Customer save error */}
                {customerError ? <AibCardError error={customerError} /> : null}
                {/* Button for  Save location to selected customer */}
                <button
                  type="button"
                  onClick={() => void handleSaveToCustomer()}
                  disabled={!selectedCustomer || savingCustomer}
                  className="h-9 w-full rounded-md bg-emerald-600 px-3 text-sm font-semibold text-white active:bg-emerald-700 disabled:opacity-50"
                >
                  {savingCustomer
                    ? 'Saving…'
                    : selectedCustomer
                      ? `Save location to ${selectedCustomer.customerName}`
                      : 'Select a customer to save location'}
                </button>
                {/* Text for  Customer location hint */}
                <div className="text-[11px] text-gray-500">
                  Sets this location as the customer's saved map location (Latitude / Longitude).
                </div>
              </div>
            </>
          ) : null}

          {/* Card for  Shared location error */}
          {error ? <AibCardError error={error} /> : null}

          {/* Text for  Raw shared text (when nothing parsed) */}
          {!coords && !resolving ? (
            <div className="break-all rounded-md border border-gray-200 bg-gray-50 px-2 py-1 text-xs text-gray-500">
              {rawText}
            </div>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>

    {/* Sheet for  New Customer prefilled with the shared location (when search has no match) */}
    {coords ? (
      <TabCustomerSheet
        isOpen={addCustomerOpen}
        onClose={() => setAddCustomerOpen(false)}
        initialFirstname={customerQuery.trim()}
        initialLocLatitude={coords.latitude}
        initialLocLongitude={coords.longitude}
        onCreated={(customer) => {
          void queryClient.invalidateQueries({ queryKey: ['customers'] })
          toast.success(`Added ${customer.customerName} with this location`)
          setAddCustomerOpen(false)
          setOpen(false)
          setSelectedCustomer(null)
        }}
      />
    ) : null}
    </>
  )
}

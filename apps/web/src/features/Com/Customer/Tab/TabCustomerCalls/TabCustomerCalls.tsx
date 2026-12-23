//#region web/src/features/Com/Customer/Tab/TabCustomerCalls/TabCustomerCalls.tsx
/**
 * TabCustomerCalls — the global calls sheet behind the toolbar call-history icon.
 *
 * Shows the device's own incoming / outgoing / missed history (Android
 * `CallLog.Calls` through the project-local `CallLog` plugin), resolves every row
 * to a WasRef customer and lets the user call back in one tap. Nothing is
 * uploaded — the list is read on demand and kept in component state only.
 *
 * Double-tapping a row's `#ID` chip opens the Work feature's Add Work Order
 * sheet above this one, pre-filled with that customer (the same gesture the
 * global dialer uses): lookups load on the first double-tap and the save stays
 * on this screen — no navigation.
 *
 * Hierarchy:
 *   State
 *     ├─ store     → isOpen / close
 *     ├─ data      → calls, notice, loading, customers
 *     ├─ filters   → query, missedOnly
 *     └─ handoffs  → editingCustomer + workOrder* (lookups / sheet / saving)
 *   Render
 *     ├─ Header    → title + count + filters + actions + search
 *     ├─ Body      → day groups of CallRow
 *     ├─ Sheet     → TabWorkOrderAddSheet (opened by an ID-chip double-tap)
 *     └─ Sheet     → TabCustomerSheet for the tapped customer
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Ban,
  Loader2,
  Pencil,
  PhoneCall,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  RefreshCw,
  UserPlus,
  Voicemail,
  X,
} from 'lucide-react'
import { Sheet, SheetContent, SheetHeader } from '@/components/ui/sheet'
import { Input } from '@/components/ui/input'
import { AibTooltip } from '@/core/AibComponents/AibTooltip'
import { formatPhone } from '@/lib/format'
import { createWorkWork } from '@/features/Work/Work.api'
import { loadLookupData } from '@/features/Work/Work.utils'
import type { LookupData } from '@/features/Work/Work.types'
import { TabWorkOrderAddSheet } from '@/features/Work/WorkOrder/Tab/TabWorkOrderAddSheet'
import type { ComCustomerDTO } from '../../Customer.types'
import { useCustomers } from '../../hooks/useCustomers'
import { useCustomerGoogleSync } from '../../hooks/useCustomerGoogleSync'
import { digitsOnly, toTelHref } from '../TabCustomerDialer/TabCustomerDialer.utils'
import { TabCustomerSheet } from '../TabCustomerSheet/TabCustomerSheet'
import { CALL_LOG_PAGE_SIZE, getDeviceCallLog, type DeviceCall } from './TabCustomerCalls.api'
import { useTabCustomerCallsStore } from './TabCustomerCalls.store'
import {
  buildCustomerIndex,
  callCachedName,
  callDirection,
  callDisplayName,
  filterCalls,
  formatCallClock,
  formatCallDuration,
  groupCallsByDay,
  resolveCallCustomer,
} from './TabCustomerCalls.utils'
import { TabCustomerCallsIcon } from './TabCustomerCallsIcon'

// -------------------------------------------------------------------------------
// -- Row presentation -----------------------------------------------------------
// -------------------------------------------------------------------------------

/** Icon + colour per direction family. */
const DIRECTION_STYLE = {
  incoming: { Icon: PhoneIncoming, className: 'text-emerald-600' },
  outgoing: { Icon: PhoneOutgoing, className: 'text-sky-600' },
  missed: { Icon: PhoneMissed, className: 'text-red-600' },
  other: { Icon: Voicemail, className: 'text-gray-500' },
} as const

/** Two taps inside this window count as one double-tap. */
const DOUBLE_TAP_MS = 350

// -------------------------------------------------------------------------------
// -- Component ------------------------------------------------------------------
// -------------------------------------------------------------------------------

export function TabCustomerCalls() {
  // -----------------------------------------------------------------------------
  // -- Store --------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const isOpen = useTabCustomerCallsStore((s) => s.isOpen)
  const close = useTabCustomerCallsStore((s) => s.close)

  // -----------------------------------------------------------------------------
  // -- State --------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const [calls, setCalls] = useState<DeviceCall[]>([])
  const [notice, setNotice] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [query, setQuery] = useState('')
  const [missedOnly, setMissedOnly] = useState(false)

  // Customers are only needed to put names on numbers — loaded on first open.
  const { data: customers = [], refetch } = useCustomers(isOpen)

  // Pushing a freshly created customer to Google writes the `#IDCustomer` tag
  // into the contact's family name, so the NEXT call from this number resolves
  // on its own. The hook is in create mode here (no sheet record).
  const google = useCustomerGoogleSync({
    customer: null,
    onCustomerUpdated: () => {},
  })

  // -----------------------------------------------------------------------------
  // -- State: handoffs ----------------------------------------------------------
  // -----------------------------------------------------------------------------

  const [editingCustomer, setEditingCustomer] = useState<ComCustomerDTO | null>(null)

  // "Add customer" from an unknown number: the create sheet carries the number,
  // and the save pushes the new record to Google, then opens the Add Work Order
  // sheet for it — call → customer → Google (#IDCustomer) → order, in one flow.
  const [creatingCall, setCreatingCall] = useState<DeviceCall | null>(null)
  const [customerNotice, setCustomerNotice] = useState<string | null>(null)

  // The Add Work Order sheet opens on top of the call list — the user never
  // leaves this screen. Lookups load on the first double-tap, then stay cached.
  const [workOrderLookups, setWorkOrderLookups] = useState<LookupData | null>(null)
  const [workOrderCustomerId, setWorkOrderCustomerId] = useState<number | null>(null)
  const [workOrderSheetOpen, setWorkOrderSheetOpen] = useState(false)
  const [workOrderLookupsLoading, setWorkOrderLookupsLoading] = useState(false)
  const [workOrderSaving, setWorkOrderSaving] = useState(false)
  const [workOrderError, setWorkOrderError] = useState<string | null>(null)
  const [workOrderSuccess, setWorkOrderSuccess] = useState<string | null>(null)

  // -----------------------------------------------------------------------------
  // -- Data ---------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const result = await getDeviceCallLog({ limit: CALL_LOG_PAGE_SIZE })
      setCalls(result.calls)
      setNotice(result.notice)
    } finally {
      setLoading(false)
    }
  }, [])

  // Every open re-reads the device log — it changes outside the app, so there is
  // nothing to cache.
  useEffect(() => {
    if (!isOpen) return
    setQuery('')
    setMissedOnly(false)
    setWorkOrderError(null)
    setWorkOrderSuccess(null)
    void load()
  }, [isOpen, load])

  // -----------------------------------------------------------------------------
  // -- Handlers: Work Order handoff ---------------------------------------------
  // -----------------------------------------------------------------------------

  // Double-tap on a customer ID loads the Work lookups (once) and opens the Add
  // Work Order sheet above the call list, pre-filled with that customer.
  const handleAddToWorkOrder = async (customerId: number) => {
    setWorkOrderError(null)
    setWorkOrderSuccess(null)
    setWorkOrderCustomerId(customerId)

    if (workOrderLookups) {
      setWorkOrderSheetOpen(true)
      return
    }

    setWorkOrderLookupsLoading(true)
    try {
      setWorkOrderLookups(await loadLookupData())
      setWorkOrderSheetOpen(true)
    } catch (err) {
      setWorkOrderError(
        err instanceof Error ? err.message : 'Failed to open the Work Order form',
      )
    } finally {
      setWorkOrderLookupsLoading(false)
    }
  }

  // The Add sheet closes itself right after handing over the payload.
  const handleCreateWorkOrder = async (data: any) => {
    setWorkOrderSaving(true)
    setWorkOrderError(null)
    try {
      const created = await createWorkWork(data)
      setWorkOrderSuccess(`Work order #${created.idWork} created`)
      setWorkOrderCustomerId(null)
      setTimeout(() => setWorkOrderSuccess(null), 4000)
    } catch (err) {
      setWorkOrderError(
        err instanceof Error ? err.message : 'Failed to create the work order',
      )
    } finally {
      setWorkOrderSaving(false)
    }
  }

  // -----------------------------------------------------------------------------
  // -- Handler: add customer from an unknown number -----------------------------
  // -----------------------------------------------------------------------------

  /**
   * Save from the "Add customer" sheet — the full chain in one gesture:
   *   1. refresh the customer cache so this row picks up the new `#ID`
   *   2. push the record to Google, which writes `#IDCustomer` as the contact's
   *      family name, so the NEXT call from this number resolves by itself
   *   3. "Save & Order" also opens the Add Work Order sheet for the new customer
   */
  const handleCustomerCreated = async (customer: ComCustomerDTO, options?: { order?: boolean }) => {
    setCreatingCall(null)
    setCustomerNotice(`Customer #${customer.idCustomer} added`)
    await refetch()

    const outcome = await google.pushCustomer(customer)
    if (outcome.status === 'updated') {
      setCustomerNotice(
        `Customer #${customer.idCustomer} ${outcome.created ? 'created' : 'linked'} in Google Contacts`,
      )
      void refetch()
    } else if (outcome.status === 'candidates') {
      setCustomerNotice(
        `Customer #${customer.idCustomer} added — ${outcome.candidates.length} Google contacts match. Link one from Google Contacts.`,
      )
    } else {
      setCustomerNotice(
        `Customer #${customer.idCustomer} added — Google Contacts: ${outcome.text}`,
      )
    }
    setTimeout(() => setCustomerNotice(null), 6000)

    // Only "Save & Order" carries the new customer into the order form.
    if (options?.order) void handleAddToWorkOrder(customer.idCustomer)
  }

  // -----------------------------------------------------------------------------
  // -- Handler: customer ID double-tap ------------------------------------------
  // -----------------------------------------------------------------------------

  // Double-tap detection works for both touch (two taps < 350 ms) and desktop
  // double-click (two click events), without firing on a single tap. The ref is
  // keyed by customer, so tapping two different rows never counts as a double.
  const lastIdTapRef = useRef<{ idCustomer: number; at: number }>({ idCustomer: 0, at: 0 })
  const handleIdTap = (customerId: number) => {
    const now = Date.now()
    const last = lastIdTapRef.current
    if (last.idCustomer === customerId && now - last.at <= DOUBLE_TAP_MS) {
      lastIdTapRef.current = { idCustomer: 0, at: 0 }
      void handleAddToWorkOrder(customerId)
      return
    }
    lastIdTapRef.current = { idCustomer: customerId, at: now }
  }

  // Double-tap on the customer NAME opens the customer editor (the pencil does
  // the same with one tap — the name is the bigger, easier target).
  const lastNameTapRef = useRef<{ idCustomer: number; at: number }>({ idCustomer: 0, at: 0 })
  const handleNameTap = (customer: ComCustomerDTO) => {
    const now = Date.now()
    const last = lastNameTapRef.current
    if (last.idCustomer === customer.idCustomer && now - last.at <= DOUBLE_TAP_MS) {
      lastNameTapRef.current = { idCustomer: 0, at: 0 }
      setEditingCustomer(customer)
      return
    }
    lastNameTapRef.current = { idCustomer: customer.idCustomer, at: now }
  }

  // -----------------------------------------------------------------------------
  // -- Derived ------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const index = useMemo(() => buildCustomerIndex(customers), [customers])
  const visibleCalls = useMemo(
    () => filterCalls(calls, query, index, missedOnly),
    [calls, query, index, missedOnly],
  )
  const dayGroups = useMemo(() => groupCallsByDay(visibleCalls), [visibleCalls])
  const missedCount = useMemo(
    () => calls.filter((call) => callDirection(call.type).kind === 'missed').length,
    [calls],
  )

  // -----------------------------------------------------------------------------
  // -- Render -------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  return (
    <>
      <Sheet
        open={isOpen}
        // Never close the call list while one of its child sheets (customer edit
        // / add, work order) is on top — dismissing that sheet must not fall
        // through to this one.
        onOpenChange={(open) => {
          if (open) return
          if (editingCustomer !== null || creatingCall !== null || workOrderSheetOpen) return
          close()
        }}
      >
        {/* Sheet for  Calls */}
        <SheetContent
          side="bottom"
          className="top-0 flex h-[100dvh] max-h-none w-full flex-col gap-0 rounded-none border-0 px-2 py-1"
        >
          {/* Card for  Calls header */}
          <SheetHeader className="sticky top-0 z-10 shrink-0 border-b px-0 py-0">
            {/* Card for  Calls title and actions */}
            <div className="flex items-center justify-between gap-1 rounded-md border bg-blue-100 py-1 text-left">
              {/* Card for  Calls title */}
              <div className="flex min-w-0 flex-1 items-center gap-1 px-1">
                <TabCustomerCallsIcon size={16} className="shrink-0 text-gray-700" />
                {/* Label for  Calls title */}
                <h2 className="truncate text-sm font-semibold text-gray-900">Calls</h2>
                {/* Label for  Call count */}
                <span className="shrink-0 rounded-full border border-gray-200 bg-gray-50 px-1 py-0.5 text-xs font-medium tabular-nums text-gray-600">
                  {loading ? '...' : `${visibleCalls.length}/${calls.length}`}
                </span>
                {/* Label for  Missed count */}
                {missedCount > 0 && (
                  <span className="shrink-0 rounded-full border border-red-200 bg-red-50 px-1 py-0.5 text-xs font-medium tabular-nums text-red-700">
                    {missedCount} missed
                  </span>
                )}
              </div>
              {/* Card for  Calls header actions */}
              <div className="flex shrink-0 items-center gap-1">
                {/* Tooltip for  Reload call history */}
                <AibTooltip align="end" label="Read the device call history again">
                  {/* Button for Refresh calls */}
                  <button
                    type="button"
                    onClick={() => void load()}
                    disabled={loading}
                    className="flex min-h-9 min-w-9 items-center justify-center rounded-md border bg-white text-gray-700 active:bg-gray-100 disabled:opacity-50"
                    aria-label="Refresh calls"
                  >
                    <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                  </button>
                </AibTooltip>
                {/* Tooltip for  Close calls */}
                <AibTooltip align="end" label="Close calls">
                  {/* Button for Close calls */}
                  <button
                    type="button"
                    onClick={close}
                    className="flex min-h-9 min-w-9 items-center justify-center rounded-md border bg-white text-gray-600 active:bg-gray-100"
                    aria-label="Close calls"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </AibTooltip>
              </div>
            </div>

            {/* Card for  Calls search and filter */}
            <div className="mt-2 flex items-center gap-2 text-left">
              {/* Input for  Search calls */}
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search name, phone, ID..."
                className="ionic-input-compact h-9 min-h-0 flex-1 text-sm"
                aria-label="Search the call history"
              />
              {/* Button for  Missed-only filter */}
              <button
                type="button"
                onClick={() => setMissedOnly((value) => !value)}
                className={`flex min-h-9 shrink-0 items-center gap-1 rounded-md border px-2 text-xs font-medium ${
                  missedOnly
                    ? 'border-red-300 bg-red-50 text-red-700'
                    : 'bg-white text-gray-600'
                }`}
                aria-pressed={missedOnly}
                aria-label="Show missed calls only"
              >
                <PhoneMissed className="h-4 w-4" />
                Missed
              </button>
            </div>
          </SheetHeader>

          {/* Card for  Calls body */}
          <div className="flex-1 overflow-y-auto px-1 py-1 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            {/* AibCard for  Error / unsupported platform */}
            {notice && (
              <div className="mb-2 rounded-lg border border-red-200 bg-red-50 p-2 text-sm text-red-700" role="alert">
                {notice}
              </div>
            )}

            {/* AibCard for  Customer created / Google notice */}
            {customerNotice && (
              <div className="mb-2 rounded-lg border border-green-200 bg-green-50 p-2 text-sm text-green-700" role="status">
                {customerNotice}
              </div>
            )}

            {/* AibCard for  Work Order error */}
            {workOrderError && (
              <div className="mb-2 rounded-lg border border-red-200 bg-red-50 p-2 text-sm text-red-700" role="alert">
                {workOrderError}
              </div>
            )}

            {/* AibCard for  Work Order success */}
            {workOrderSuccess && (
              <div className="mb-2 rounded-lg border border-green-200 bg-green-50 p-2 text-sm text-green-700" role="status">
                {workOrderSuccess}
              </div>
            )}

            {/* Card for  Work Order lookups progress */}
            {workOrderLookupsLoading && (
              <div className="mb-2 flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 p-2 text-sm text-sky-700">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading the work order form...
              </div>
            )}

            {/* Card for  Calls loading state */}
            {loading && calls.length === 0 && (
              <div className="flex items-center justify-center py-12 text-gray-500">
                <Loader2 className="h-6 w-6 animate-spin" />
                {/* Label for  Calls loading status */}
                <span className="ml-2 text-sm">Reading the call history...</span>
              </div>
            )}

            {/* Card for  Calls empty state */}
            {!loading && !notice && visibleCalls.length === 0 && (
              <div className="rounded-lg border border-gray-200 bg-white p-3 text-center text-sm text-gray-500">
                {missedOnly ? 'No missed calls in the device history.' : 'No calls in the device history.'}
              </div>
            )}

            {/* Card for  Call day groups */}
            <div className="space-y-3">
              {dayGroups.map((group) => (
                /* Card for  Call day group */
                <section key={group.key}>
                  {/* Label for  Call day */}
                  <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    {group.label}
                  </h3>
                  {/* Card for  Call rows */}
                  <div className="space-y-1">
                    {group.calls.map((call) => {
                      const customer = resolveCallCustomer(call, index)
                      const direction = callDirection(call.type)
                      const style = DIRECTION_STYLE[direction.kind]
                      const href = toTelHref(call.number)
                      const numberLabel = formatPhone(call.number) || call.number || 'Private number'

                      return (
                        /* Card for  Call row */
                        <div
                          key={call.id}
                          className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-2 py-1.5"
                        >
                          {/* Card for  Call direction icon */}
                          <span className={`shrink-0 ${style.className}`} aria-hidden="true">
                            {call.type === 'BLOCKED' || call.type === 'REJECTED' ? (
                              <Ban className="h-4 w-4" />
                            ) : (
                              <style.Icon className="h-4 w-4" />
                            )}
                          </span>

                          {/* Card for  Call details */}
                          <div className="min-w-0 flex-1">
                            {/* Label for  Call name */}
                            <div className="flex items-center gap-1">
                              {/* Button for Customer Name (double-tap → edit the customer) */}
                              {customer ? (
                                <span
                                  role="button"
                                  tabIndex={0}
                                  onClick={() => handleNameTap(customer)}
                                  onKeyDown={(event) => {
                                    if (event.key === 'Enter' || event.key === ' ') {
                                      event.preventDefault()
                                      setEditingCustomer(customer)
                                    }
                                  }}
                                  className="truncate text-sm font-medium text-gray-900 cursor-pointer select-none active:text-sky-700"
                                  title="Double-tap to edit the customer"
                                >
                                  {callDisplayName(call, customer)}
                                </span>
                              ) : (
                                /* Label for  Call name (no customer to edit) */
                                <span className="truncate text-sm font-medium text-gray-900">
                                  {callDisplayName(call, customer)}
                                </span>
                              )}
                              {/* Button for Customer ID (double-tap → add a Work Order) */}
                              {customer && (
                                <span
                                  role="button"
                                  tabIndex={0}
                                  onClick={() => handleIdTap(customer.idCustomer)}
                                  onKeyDown={(event) => {
                                    if (event.key === 'Enter' || event.key === ' ') {
                                      event.preventDefault()
                                      void handleAddToWorkOrder(customer.idCustomer)
                                    }
                                  }}
                                  className="shrink-0 cursor-pointer select-none rounded-full border border-gray-200 bg-gray-50 px-1 text-[10px] font-medium tabular-nums text-gray-600 transition-colors active:border-sky-300 active:bg-sky-100 active:text-sky-700"
                                  title="Double-tap to add a Work Order"
                                  aria-label={`Customer #${customer.idCustomer} — double-tap to add a work order`}
                                >
                                  #{customer.idCustomer}
                                </span>
                              )}
                            </div>
                            {/* Label for  Call number and outcome */}
                            <div className="flex min-w-0 items-center gap-1 text-xs text-gray-500">
                              <span className="truncate tabular-nums" dir="ltr">{numberLabel}</span>
                              <span className="shrink-0">·</span>
                              <span className={`shrink-0 ${style.className}`}>{direction.label}</span>
                              {call.duration > 0 && (
                                <>
                                  <span className="shrink-0">·</span>
                                  <span className="shrink-0 tabular-nums">{formatCallDuration(call.duration)}</span>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Card for  Call time and actions */}
                          <div className="flex shrink-0 items-center gap-1">
                            {/* Label for  Call time */}
                            <span className="text-xs tabular-nums text-gray-500">{formatCallClock(call.date)}</span>
                            {/* Button for  Add this number as a customer (then Google + Work Order) */}
                            {!customer && call.number && (
                              <button
                                type="button"
                                onClick={() => setCreatingCall(call)}
                                className="flex min-h-9 min-w-9 items-center justify-center rounded-md border border-sky-200 bg-sky-50 text-sky-700 active:bg-sky-100"
                                aria-label={`Add ${numberLabel} as a customer`}
                                title="Add as a customer → save to Google → add a Work Order"
                              >
                                <UserPlus className="h-4 w-4" />
                              </button>
                            )}
                            {/* Button for  Edit matched customer */}
                            {customer && (
                              <button
                                type="button"
                                onClick={() => setEditingCustomer(customer)}
                                className="flex min-h-9 min-w-9 items-center justify-center rounded-md border bg-white text-gray-600 active:bg-gray-100"
                                aria-label={`Open ${callDisplayName(call, customer)}`}
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                            )}
                            {/* Button for  Call back */}
                            <a
                              href={href ?? undefined}
                              className={`flex min-h-9 min-w-9 items-center justify-center rounded-md border ${
                                href
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 active:bg-emerald-100'
                                  : 'pointer-events-none border-gray-200 bg-gray-50 text-gray-400'
                              }`}
                              aria-label={`Call ${numberLabel}`}
                            >
                              <PhoneCall className="h-4 w-4" />
                            </a>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </section>
              ))}
            </div>

            {/* Label for  Call history privacy note */}
            <p className="mt-3 text-center text-[11px] text-gray-400">
              Read from this device's call log. Nothing is uploaded. Double-tap the name to edit the customer, a #ID for a Work Order, or ✚ to save a new number.
            </p>
          </div>

          {/* Sheet for  Add Work Order (opened by double-tapping a customer ID) */}
          {workOrderLookups && workOrderCustomerId !== null && (
            <TabWorkOrderAddSheet
              isOpen={workOrderSheetOpen}
              onClose={() => setWorkOrderSheetOpen(false)}
              lookupData={workOrderLookups}
              saving={workOrderSaving}
              onCreate={handleCreateWorkOrder}
              initialCustomerId={workOrderCustomerId}
            />
          )}

          {/* Sheet for  Customer — opened from a matched call row. Nested INSIDE
              this sheet (like the dialer does), so closing it never reads as an
              outside-click on the call list and cannot close this sheet. */}
          <TabCustomerSheet
            isOpen={editingCustomer !== null}
            onClose={() => setEditingCustomer(null)}
            customer={editingCustomer}
            allowDelete={false}
          />

          {/* Sheet for  Add Customer from an unknown call number (save → Google → order) */}
          <TabCustomerSheet
            isOpen={creatingCall !== null}
            onClose={() => setCreatingCall(null)}
            allowDelete={false}
            initialFirstname={creatingCall ? callCachedName(creatingCall) : ''}
            initialPhone={creatingCall ? digitsOnly(creatingCall.number) : ''}
            onCreated={(customer) => void handleCustomerCreated(customer)}
            onSaveAndOrder={(customer) => void handleCustomerCreated(customer, { order: true })}
          />
        </SheetContent>
      </Sheet>
    </>
  )
}

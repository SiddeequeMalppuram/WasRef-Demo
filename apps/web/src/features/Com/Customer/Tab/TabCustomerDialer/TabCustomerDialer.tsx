//#region web/src/features/Com/Customer/Tab/TabCustomerDialer/TabCustomerDialer.tsx
/**
 * TabCustomerDialer — global customer quick-call sheet.
 *
 * Opened from the shell toolbar phone button (core/routes/IonicRoute/IonicRouteFrame.tsx)
 * and mounted once in core/layouts/AppLayout.tsx, so it works from every page.
 * - Search by name / first name / last name / city, or by 3+ phone digits.
 * - Every customer row exposes per-phone call buttons, a WhatsApp button on the
 *   identity line (Phone 2 first, Phone 1 fallback), Group and Mark pickers,
 *   double-tap Group management, and the customer edit sheet.
 * - Typing a number also offers a free "Call <digits>" row (no keypad).
 * - An empty result set offers "Add ... as a customer": the search text seeds
 *   First Name, a typed number seeds Phone 1, and the active Group / Mark
 *   filters seed the new record so it stays visible after the save.
 * - Double-tap a customer ID chip → the Add Work Order sheet opens above the
 *   dialer, pre-filled with that customer (no navigation; lookups load on the
 *   first double-tap and the save stays on this screen).
 *
 * Hierarchy:
 *   Sheet root (bottom, full-screen)
 *     ├─ Header controls → Customer Group / Mark filters + result count + Google + Refresh + Close
 *     ├─ Search row      → query input + conditional clear button
 *     ├─ Filter error    → Customer Group lookup failure message
 *     ├─ Customer body   → work-order feedback + lookup feedback + customer rows and controls
 *     ├─ Customer editor → half-height TabCustomerSheet opened by the edit icon
 *     ├─ Customer creator → full-screen TabCustomerSheet opened from the empty results
 *     ├─ Group editor    → add / rename customer groups
 *     ├─ Google picker   → TabCustomerGoogle (opened by the header Google button)
 *     └─ Work Order sheet → Add Work Order (opened by double-tapping a customer ID)
 *
 * Data: React Query `['customers']` via useCustomers(enabled) — fetched on the
 * first open and shared with the Customers page cache (5-minute stale time).
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Loader2, Pencil, Phone, PhoneCall, RefreshCw, UserPlus, X } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Input } from '@/components/ui/input'
import { AibTooltip } from '@/core/AibComponents/AibTooltip'
import { formatPhone, whatsappHrefOf } from '@/lib/format'
import { AibIconWhatsApp } from '@/core/AibComponents/AibIconWhatsApp'
import { updateComCustomer } from '../../Customer.api'
import type { UpdateComCustomerInput } from '../../Customer.types'
import type { LookupData } from '@/features/Work/Work.types'
import { createWorkWork } from '@/features/Work/Work.api'
import { loadLookupData } from '@/features/Work/Work.utils'
import { TabWorkOrderAddSheet } from '@/features/Work/WorkOrder/Tab/TabWorkOrderAddSheet'
import type { ComCustomerDTO, ComCustomerGroupDTO } from '../../Customer.types'
import { TabCustomerSheet } from '../TabCustomerSheet/TabCustomerSheet'
import { TabCustomerGroupSheet } from './TabCustomerGroupSheet'
import { TabCustomerGoogle } from '../TabCustomerGoogle/TabCustomerGoogle'
import { useTabCustomerGoogleStore } from '../TabCustomerGoogle/TabCustomerGoogle.store'
import { useCustomerGroups, useCustomers } from '../../hooks/useCustomers'
import { useTabCustomerDialerStore } from './TabCustomerDialer.store'
import {
  customerPhones,
  DEFAULT_DIALER_MARK,
  DIALER_MARK_OPTIONS,
  dialerDisplayName,
  filterDialCustomers,
  newCustomerDraft,
  resolveDefaultDialerGroupId,
  typedNumberDigits,
} from './TabCustomerDialer.utils'

// -------------------------------------------------------------------------------
// -- Constants ------------------------------------------------------------------
// -------------------------------------------------------------------------------

// Mobile page size — keeps the DOM small with ~4k customers loaded.
const PAGE_SIZE = 60

// -------------------------------------------------------------------------------
// -- TabCustomerDialer -----------------------------------------------------------
// -------------------------------------------------------------------------------

export function TabCustomerDialer() {
  // -----------------------------------------------------------------------------
  // -- Store + customer data -----------------------------------------------------
  // -----------------------------------------------------------------------------

  const isOpen = useTabCustomerDialerStore((s) => s.isOpen)
  const close = useTabCustomerDialerStore((s) => s.close)
  // The Google Contacts picker moved into this sheet — its header button opens it
  // through the shared store the picker reads.
  const openGoogleContacts = useTabCustomerGoogleStore((s) => s.open)
  const queryClient = useQueryClient()
  const { data, isLoading, isFetching, isError, error, refetch } = useCustomers(isOpen)
  const {
    data: customerGroups = [],
    isError: customerGroupsError,
    isLoading: customerGroupsLoading,
  } = useCustomerGroups(isOpen)

  // -----------------------------------------------------------------------------
  // -- Local state: search, filters and paging ----------------------------------
  // -----------------------------------------------------------------------------

  const [query, setQuery] = useState('')
  const [customerGroupFilter, setCustomerGroupFilter] = useState<string | null>(null)
  const [markFilter, setMarkFilter] = useState(DEFAULT_DIALER_MARK)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  // -----------------------------------------------------------------------------
  // -- Work Order handoff: customer ID double-tap --------------------------------
  // -----------------------------------------------------------------------------

  // The Add Work Order sheet opens on top of the dialer — the user never leaves
  // this page. Lookups load on the first double-tap and are cached afterwards.
  const [workOrderLookups, setWorkOrderLookups] = useState<LookupData | null>(null)
  const [workOrderCustomerId, setWorkOrderCustomerId] = useState<number | null>(null)
  const [workOrderSheetOpen, setWorkOrderSheetOpen] = useState(false)
  const [workOrderLookupsLoading, setWorkOrderLookupsLoading] = useState(false)
  const [workOrderSaving, setWorkOrderSaving] = useState(false)
  const [workOrderError, setWorkOrderError] = useState<string | null>(null)
  const [workOrderSuccess, setWorkOrderSuccess] = useState<string | null>(null)

  // -----------------------------------------------------------------------------
  // -- Customer editor: edit icon opens the shared customer sheet ---------------
  // -----------------------------------------------------------------------------

  const [customerEditorOpen, setCustomerEditorOpen] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<ComCustomerDTO | null>(null)
  const [customerGroupSheetOpen, setCustomerGroupSheetOpen] = useState(false)
  const [groupManagerCurrentId, setGroupManagerCurrentId] = useState<number | null>(null)
  const [savingCustomerIds, setSavingCustomerIds] = useState<Set<number>>(() => new Set())
  const [customerLookupError, setCustomerLookupError] = useState<string | null>(null)

  // -----------------------------------------------------------------------------
  // -- Customer creator: "no results" shortcut -----------------------------------
  // -----------------------------------------------------------------------------

  // Empty search → the query seeds the new form (name or phone) and the active
  // filters seed Group / Mark so the created row is not hidden by them.
  const [addCustomerOpen, setAddCustomerOpen] = useState(false)
  const [addCustomerDraft, setAddCustomerDraft] = useState({ firstname: '', phone: '' })
  const [createdCustomerName, setCreatedCustomerName] = useState<string | null>(null)

  // -----------------------------------------------------------------------------
  // -- Effects: reset search and paging state -----------------------------------
  // -----------------------------------------------------------------------------

  // Every open starts from a clean search and the default customer filters.
  useEffect(() => {
    if (!isOpen) return
    setQuery('')
    setCustomerGroupFilter(null)
    setMarkFilter(DEFAULT_DIALER_MARK)
    setVisibleCount(PAGE_SIZE)
    setAddCustomerOpen(false)
    setCreatedCustomerName(null)
  }, [isOpen])

  // Reset the page size whenever the filter changes.
  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [query, customerGroupFilter, markFilter])

  // -----------------------------------------------------------------------------
  // -- Derived rows: filtered customers and typed-number shortcut ----------------
  // -----------------------------------------------------------------------------

  const customers = useMemo<ComCustomerDTO[]>(() => data ?? [], [data])
  const defaultGroupId = resolveDefaultDialerGroupId(customerGroups)
  const activeCustomerGroupFilter =
    customerGroupFilter ?? (defaultGroupId === null ? '' : String(defaultGroupId))

  const filteredCustomers = useMemo(
    () => filterDialCustomers(customers, query, activeCustomerGroupFilter, markFilter),
    [customers, query, activeCustomerGroupFilter, markFilter],
  )

  const visibleCustomers = useMemo(
    () => filteredCustomers.slice(0, visibleCount),
    [filteredCustomers, visibleCount],
  )

  const typedDigits = typedNumberDigits(query)

  // Empty-results button label — echoes the query so the pre-fill is explicit.
  const addCustomerLabel = useMemo(() => {
    if (typedDigits) return `Add ${formatPhone(typedDigits)} as a customer`
    const trimmed = query.trim()
    return trimmed ? `Add "${trimmed}" as a customer` : 'Add a new customer'
  }, [query, typedDigits])

  // -----------------------------------------------------------------------------
  // -- Handlers ------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const handleEditCustomer = (customer: ComCustomerDTO) => {
    setEditingCustomer(customer)
    setCustomerEditorOpen(true)
  }

  const handleUpdateCustomerLookup = async (
    customerId: number,
    input: Pick<UpdateComCustomerInput, 'idGroup' | 'mark'>,
  ) => {
    setCustomerLookupError(null)
    setSavingCustomerIds((previous) => new Set(previous).add(customerId))
    try {
      await updateComCustomer(customerId, input)
      await refetch()
    } catch (err) {
      setCustomerLookupError(
        err instanceof Error ? err.message : 'Failed to update customer Group or Mark',
      )
    } finally {
      setSavingCustomerIds((previous) => {
        const next = new Set(previous)
        next.delete(customerId)
        return next
      })
    }
  }

  const handleManageCustomerGroups = (currentGroupId: number) => {
    setGroupManagerCurrentId(currentGroupId)
    setCustomerGroupSheetOpen(true)
  }

  // Empty-results shortcut: the query seeds the create form (name or phone).
  const handleAddCustomer = () => {
    setCreatedCustomerName(null)
    setAddCustomerDraft(newCustomerDraft(query))
    setAddCustomerOpen(true)
  }

  // The create sheet closes itself — keep the search when the new row satisfies
  // it (the customer then shows up at once), otherwise drop the query and the
  // filters that would hide it.
  const handleCustomerCreated = async (customer: ComCustomerDTO) => {
    setAddCustomerOpen(false)
    setAddCustomerDraft({ firstname: '', phone: '' })
    const stillVisible =
      filterDialCustomers([customer], query, activeCustomerGroupFilter, markFilter).length > 0
    if (!stillVisible) {
      setQuery('')
      setCustomerGroupFilter('')
      setMarkFilter('')
    }
    await refetch()
    setCreatedCustomerName(dialerDisplayName(customer))
    setTimeout(() => setCreatedCustomerName(null), 4000)
  }

  // Double-tap on a customer ID loads the Work lookups (once) and opens the Add
  // Work Order sheet above the dialer, pre-filled with that customer.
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
  // -- Derived error message ----------------------------------------------------
  // -----------------------------------------------------------------------------

  const errorMessage =
    error instanceof Error ? error.message : 'Failed to load customers'

  // -----------------------------------------------------------------------------
  // -- Render --------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  return (
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) close() }}>
      {/* Sheet for  Dialer */}
      <SheetContent
        side="bottom"
        className="top-0 flex h-[100dvh] max-h-none w-full flex-col gap-0 rounded-none border-0 px-2 py-1"
      >
        {/* ====================================================================== */}
        {/* Header — count + filters + actions + search                             */}
        {/* ====================================================================== */}

        {/* Card for  Dialer header */}
        <SheetHeader className="sticky top-0 z-10 shrink-0 border-b bg- px-0 py-0">
          {/* ====================================================================== */}
          {/* Header controls — result count + filters + refresh / close             */}
          {/* ====================================================================== */}

          {/* Card for  Dialer header controls */}
          <div className="flex items-center justify-between bg-blue-100 gap-1 rounded-md border py-1 px-0 text-left">
            {/* Card for  Dialer title and filters */}
            <div className="flex min-w-0 flex-1 items-center gap-1 px-1 py-1">

              {/* Select for  Customer Group filter */}
              <select
                value={activeCustomerGroupFilter}
                onChange={(event) => setCustomerGroupFilter(event.target.value)}
                className="dialer-filter-select min-w-0 max-w-32 flex-1 bg-background text-xs"
                aria-label="Filter customers by customer group"
              >
                <option value="">All groups</option>
                {customerGroups.map((group) => (
                  <option key={group.idGroup} value={group.idGroup}>{group.groupName}</option>
                ))}
              </select>
              {/* Select for  Customer Mark filter */}
              <select
                value={markFilter}
                onChange={(event) => setMarkFilter(event.target.value)}
                className="dialer-filter-select min-w-0 max-w-32 flex-1 bg-background text-xs"
                aria-label="Filter customers by mark"
              >
                <option value="">All marks</option>
                {DIALER_MARK_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
              {/* Label for  Result count */}
              <span className="shrink-0 rounded-full border border-gray-200 bg-gray-50 px-0.5 py-0.5 text-xs font-medium tabular-nums text-gray-600">
                {isLoading ? '...' : `${filteredCustomers.length}/${customers.length}`}
              </span>
            </div>
            {/* Card for  Dialer header actions */}
            <div className="flex shrink-0 items-center gap-1">
              {/* Tooltip for  Google Contacts (moved from the shell toolbar; opens the picker above the dialer) */}
              <AibTooltip align="end" label="Google Contacts">
                {/* Button for Google Contacts (before Reload) */}
                <button
                  type="button"
                  onClick={openGoogleContacts}
                  className="flex min-h-9 min-w-9 items-center justify-center rounded-md border bg-white text-gray-700 active:bg-gray-100"
                  aria-label="Google Contacts"
                >
                  <UserPlus className="h-4 w-4" />
                </button>
              </AibTooltip>
              {/* Tooltip for  Refresh customers */}
              <AibTooltip align="end" label="Reload the customer list">
                {/* Button for Refresh customers */}
                <button
                  type="button"
                  onClick={() => void refetch()}
                  disabled={isFetching}
                  className="flex min-h-9 min-w-9 items-center justify-center rounded-md border bg-white text-gray-700 active:bg-gray-100 disabled:opacity-50"
                  aria-label="Refresh customers"
                >
                  <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
                </button>
              </AibTooltip>
              {/* Tooltip for  Close dialer */}
              <AibTooltip align="end" label="Close dialer">
                {/* Button for Close dialer */}
                <button
                  type="button"
                  onClick={close}
                  className="flex min-h-9 min-w-9 items-center justify-center rounded-md border bg-white text-gray-600 active:bg-gray-100"
                  aria-label="Close dialer"
                >
                  <X className="h-4 w-4" />
                </button>
              </AibTooltip>
            </div>
          </div>

          {/* ====================================================================== */}
          {/* Search row — customer query + conditional clear                       */}
          {/* ====================================================================== */}

          {/* Card for  Customer search controls */}
          <div className="mt-2 flex items-center gap-2 text-left">
            {/* Input for  Search customers */}
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, phone, city, ID..."
              className="ionic-input-compact h-9 min-h-0 flex-1 text-sm"
              aria-label="Search customers to call"
            />
            {/* Button for Clear search */}
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-md border bg-white text-gray-600 active:bg-gray-100"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </SheetHeader>
        {/* ====================================================================== */}
        {/* Customer Group filter error                                           */}
        {/* ====================================================================== */}

        {/* AibCard for  Error */}
        {customerGroupsError && (
          <div className="px-3 py-1 text-xs text-destructive" role="alert">
            Customer group filters could not be loaded.
          </div>
        )}

        {/* ====================================================================== */}
        {/* Body — feedback + loading/error + customer results                     */}
        {/* ====================================================================== */}

        {/* Card for  Dialer body */}
        <div className="flex-1 overflow-y-auto px-1 py-1 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          {/* ====================================================================== */}
          {/* Work Order feedback — error, success and progress                     */}
          {/* ====================================================================== */}

          {/* AibCard for  Error */}
          {workOrderError && (
            <div className="mb-1 rounded-lg border border-red-200 bg-red-50 p-2 text-sm text-red-700">
              {workOrderError}
            </div>
          )}

          {/* AibCard for  Success */}
          {workOrderSuccess && (
            <div className="mb-1 rounded-lg border border-green-200 bg-green-50 p-2 text-sm text-green-700">
              {workOrderSuccess}
            </div>
          )}

          {/* AibCard for  Customer lookup update error */}
          {customerLookupError && (
            <div className="mb-1 rounded-lg border border-red-200 bg-red-50 p-2 text-sm text-red-700" role="alert">
              {customerLookupError}
            </div>
          )}

          {/* AibCard for  Success */}
          {createdCustomerName && (
            <div className="mb-1 rounded-lg border border-green-200 bg-green-50 p-2 text-sm text-green-700" role="status">
              Customer "{createdCustomerName}" added
            </div>
          )}

          {/* Card for  Work Order form progress */}
          {(workOrderLookupsLoading || workOrderSaving) && (
            <div className="mb-2 flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 p-2 text-sm text-sky-700">
              <Loader2 className="h-4 w-4 animate-spin" />
              {workOrderSaving ? 'Saving work order...' : 'Loading work order form...'}
            </div>
          )}

          {/* AibCard for  Error */}
          {isError ? (
            <div className="space-y-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <p>{errorMessage}</p>
              {/* Button for Retry */}
              <button
                type="button"
                onClick={() => void refetch()}
                className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-sm font-medium text-red-700 active:bg-red-100"
              >
                Retry
              </button>
            </div>
          ) : isLoading ? (
            /* Card for  Customer loading state */
            <div className="flex items-center justify-center py-12 text-gray-500">
              <Loader2 className="h-6 w-6 animate-spin" />
              {/* Label for  Customer loading status */}
              <span className="ml-2 text-sm">Loading customers...</span>
            </div>
          ) : (
            /* Card for  Customer results */
            <div className="space-y-3">
              {/* ------------------------------------------------------------------ */}
              {/* Typed number — free dial without a keypad                          */}
              {/* ------------------------------------------------------------------ */}

              {/* Card for  Typed number call */}
              {typedDigits && (
                <section>
                  {/* Label for  Typed number */}
                  <h2 className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Typed number
                  </h2>
                  {/* Button for Call the typed number */}
                  <a
                    href={`tel:${typedDigits}`}
                    className="flex min-h-11 items-center justify-between gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm font-semibold tabular-nums text-sky-700 active:bg-sky-100"
                  >
                    {/* Label for  Typed phone number */}
                    <span dir="ltr">Call {formatPhone(typedDigits)}</span>
                    <PhoneCall className="h-4 w-4" />
                  </a>
                </section>
              )}

              {/* ------------------------------------------------------------------ */}
              {/* Customer list — call buttons per phone                             */}
              {/* ------------------------------------------------------------------ */}

              {/* Card for  Customer list */}
              <section>
                {/* Card for  Customer results */}
                {visibleCustomers.length === 0 ? (
                  // Card for  Empty results
                  <div className="rounded-xl border border-dashed border-gray-300 bg-white px-3 py-6 text-center">
                    {/* Label for  Empty results message */}
                    <p className="text-sm text-gray-500">
                      {query.trim() ? `No customers match "${query.trim()}"` : 'No customers found'}
                    </p>
                    {/* Button for Add a new customer */}
                    <button
                      type="button"
                      onClick={handleAddCustomer}
                      className="mt-3 inline-flex max-w-full min-h-10 items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700 active:bg-emerald-100"
                    >
                      <UserPlus className="h-4 w-4 shrink-0" />
                      {/* Label for  Add customer action */}
                      <span className="min-w-0 break-words text-left">{addCustomerLabel}</span>
                    </button>
                  </div>
                ) : (
                  /* Card for  Customer rows */
                  <div className="space-y-1">
                    {visibleCustomers.map((customer) => (
                      // Card for  Customer call row
                      <DialerCustomerRow
                        key={customer.idCustomer}
                        customer={customer}
                        onAddToWorkOrder={handleAddToWorkOrder}
                        onEditCustomer={handleEditCustomer}
                        customerGroups={customerGroups}
                        customerGroupsLoading={customerGroupsLoading}
                        saving={savingCustomerIds.has(customer.idCustomer)}
                        onChangeGroup={(idGroup) => void handleUpdateCustomerLookup(customer.idCustomer, { idGroup })}
                        onChangeMark={(mark) => void handleUpdateCustomerLookup(customer.idCustomer, { mark })}
                        onManageGroups={() => handleManageCustomerGroups(customer.idGroup)}
                      />
                    ))}
                  </div>
                )}

                {/* Button for Show More */}
                {visibleCount < filteredCustomers.length && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                    className="mt-1 w-full rounded-xl border border-gray-300 bg-white py-3 text-sm font-medium text-gray-700 active:bg-gray-100"
                  >
                    Show more ({filteredCustomers.length - visibleCount} remaining)
                  </button>
                )}
              </section>
            </div>
          )}
        </div>

        {/* ====================================================================== */}
        {/* Add Work Order sheet — opened above the Dialer                          */}
        {/* ====================================================================== */}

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

        {/* ====================================================================== */}
        {/* Customer creator — full-screen sheet, seeded from the empty search     */}
        {/* ====================================================================== */}

        {/* Sheet for  Add Customer from the Dialer */}
        <TabCustomerSheet
          isOpen={addCustomerOpen}
          onClose={() => setAddCustomerOpen(false)}
          initialFirstname={addCustomerDraft.firstname}
          initialPhone={addCustomerDraft.phone}
          initialIdGroup={activeCustomerGroupFilter ? Number(activeCustomerGroupFilter) : 1}
          initialMark={markFilter || '2'}
          onCreated={(customer) => void handleCustomerCreated(customer)}
        />

        {/* ====================================================================== */}
        {/* Customer editor — half-height sheet                                    */}
        {/* ====================================================================== */}

        {/* Sheet for  Edit Customer from the Dialer */}
        {editingCustomer && (
          <TabCustomerSheet
            isOpen={customerEditorOpen}
            onClose={() => setCustomerEditorOpen(false)}
            customer={editingCustomer}
            allowDelete={false}
            onUpdated={() => void refetch()}
          />
        )}

        {/* ====================================================================== */}
        {/* Group editor — add and rename customer groups                          */}
        {/* ====================================================================== */}

        {/* Sheet for  Manage Customer Groups */}
        <TabCustomerGroupSheet
          isOpen={customerGroupSheetOpen}
          onClose={() => setCustomerGroupSheetOpen(false)}
          currentGroupId={groupManagerCurrentId}
          onChanged={(groups) => queryClient.setQueryData(['customer-groups'], groups)}
        />

        {/* Sheet for  Google Contacts picker (opened by the header Google button, above the Dialer) */}
        <TabCustomerGoogle />
      </SheetContent>
    </Sheet>
  )
}

// -------------------------------------------------------------------------------
// -- Props: DialerCustomerRow ----------------------------------------------------
// -------------------------------------------------------------------------------

interface DialerCustomerRowProps {
  customer: ComCustomerDTO
  /** Double-tap on the ID chip → Active Work Orders → Add sheet pre-filled. */
  onAddToWorkOrder: (customerId: number) => void
  onEditCustomer: (customer: ComCustomerDTO) => void
  customerGroups: ComCustomerGroupDTO[]
  customerGroupsLoading: boolean
  saving: boolean
  onChangeGroup: (idGroup: number) => void
  onChangeMark: (mark: string | null) => void
  onManageGroups: () => void
}

// -------------------------------------------------------------------------------
// -- DialerCustomerRow -----------------------------------------------------------
// -------------------------------------------------------------------------------

/** One customer row: display name + city + WhatsApp button on the identity line, and a `tel:` button per stored phone. */
function DialerCustomerRow({
  customer,
  onAddToWorkOrder,
  onEditCustomer,
  customerGroups,
  customerGroupsLoading,
  saving,
  onChangeGroup,
  onChangeMark,
  onManageGroups,
}: DialerCustomerRowProps) {
  // -----------------------------------------------------------------------------
  // -- Derived phones and customer name -----------------------------------------
  // -----------------------------------------------------------------------------

  const phones = customerPhones(customer)
  const displayName = dialerDisplayName(customer)
  // WhatsApp chat link for the customer — bound to Phone 2 with a Phone 1 fallback
  // (the same rule as the Work Order card); null hides the button on the identity line.
  const whatsappHref = whatsappHrefOf(customer.phone2 || customer.phone1)
  const lastGroupTapRef = useRef(0)

  // -----------------------------------------------------------------------------
  // -- Handler: customer ID double-tap ------------------------------------------
  // -----------------------------------------------------------------------------

  // Double-tap detection works for both touch (two taps < 350 ms) and desktop
  // double-click (two click events), without firing on a single tap.
  const lastIdTapRef = useRef(0)
  const handleIdTap = () => {
    const now = Date.now()
    if (now - lastIdTapRef.current <= 350) {
      lastIdTapRef.current = 0
      onAddToWorkOrder(customer.idCustomer)
      return
    }
    lastIdTapRef.current = now
  }

  // Double-tap the Group select to manage the customer group list.
  const handleGroupPickerTap = (event: ReactMouseEvent<HTMLSelectElement>) => {
    const now = Date.now()
    if (now - lastGroupTapRef.current <= 350) {
      event.preventDefault()
      lastGroupTapRef.current = 0
      onManageGroups()
      return
    }
    lastGroupTapRef.current = now
  }

  // -----------------------------------------------------------------------------
  // -- Render --------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  return (
    /* Card for  Customer call row */
    <div className="rounded-lg border border-gray-200 bg-white my-1 mx-0 px-1 py-1">
      {/* ======================================================================== */}
      {/* Identity — customer name, city and ID                                  */}
      {/* ======================================================================== */}
      {/* Card for  Customer identity row */}
      <div className="flex items-start justify-between gap-1">
        {/* Card for  Customer name and city */}
        <div className="min-w-0">
          {/* Label for  Customer name */}
          <div className="truncate text-sm font-semibold text-gray-900">{displayName}</div>
          {/* Label for  Customer city */}
          <div className="truncate text-xs text-gray-500">{customer.city || 'No city'}</div>
        </div>
        {/* Card for  Customer ID action */}
        <div className="flex shrink-0 items-center gap-1">
          {/* Tooltip for  WhatsApp customer (same line as the customer name; opens the customer's chat via wa.me) */}
          {whatsappHref && (
            <AibTooltip align="end" label="Open customer in WhatsApp">
              {/* Button for WhatsApp customer */}
              <button
                type="button"
                onClick={() => window.open(whatsappHref, '_blank', 'noopener,noreferrer')}
                aria-label={`Open ${displayName} in WhatsApp`}
                className="flex h-7 w-7 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-md bg-green-600 text-white shadow-sm transition-colors hover:bg-green-700 active:bg-green-800"
              >
                {/* Icon for  WhatsApp customer */}
                <AibIconWhatsApp className="h-3.5 w-3.5 shrink-0" />
              </button>
            </AibTooltip>
          )}
          {/* Button for Customer ID (double-tap → add to Work Order) */}
          <span
            role="button"
            tabIndex={0}
            onClick={handleIdTap}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                onAddToWorkOrder(customer.idCustomer)
              }
            }}
            className="cursor-pointer select-none rounded-full border border-gray-200 bg-gray-50 px-1.5 py-0.5 text-[11px] tabular-nums text-gray-500 transition-colors active:border-sky-300 active:bg-sky-100 active:text-sky-700"
            title="Double-tap to add a Work Order"
            aria-label={`Customer #${customer.idCustomer} — double-tap to add a work order`}
          >
            #{customer.idCustomer}
          </span>
        </div>
      </div>

      {/* ======================================================================== */}
      {/* Actions — phone links, Group, Mark and edit                            */}
      {/* ======================================================================== */}
      {/* Card for  Customer phone numbers */}
      <div className={`mt-1 mx-0.5 flex min-w-0 items-center gap-1 ${phones.length === 1 ? 'flex-nowrap' : 'flex-wrap'}`}>
        {phones.map((phone) => (
          // Button for Call {displayName} ({phone.label})
          <a
            key={phone.href}
            href={phone.href}
            className={`flex min-h-9 items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-1 text-sm font-medium tabular-nums text-sky-700 active:bg-sky-100 ${phones.length === 1 ? 'min-w-0 flex-1' : ''}`}
            title={`Call ${phone.label}`}
            aria-label={`Call ${displayName} on ${phone.label}`}
          >
            <Phone className="h-3.5 w-3.5 shrink-0" />
            {/* Label for  Customer phone number */}
            <span className={phones.length === 1 ? 'phone-number-tail min-w-0 flex-1' : undefined}>
              <span dir="ltr">{formatPhone(phone.value)}</span>
            </span>
          </a>
        ))}
        {/* Select for  Customer Group */}
        <select
          value={customer.idGroup}
          onClick={handleGroupPickerTap}
          onChange={(event) => {
            lastGroupTapRef.current = 0
            onChangeGroup(Number(event.target.value))
          }}
          className={`dialer-filter-select max-w-18 bg-background text-xs ${phones.length === 1 ? 'shrink-0' : ''}`}
          disabled={saving || customerGroupsLoading || customerGroups.length === 0}
          title="Double-tap to add or rename customer groups"
          aria-label={`Change Group for ${displayName}; double-tap to manage groups`}
        >
          {customerGroups.map((group) => (
            <option key={group.idGroup} value={group.idGroup}>{group.groupName}</option>
          ))}
        </select>
        {/* Select for  Customer Mark */}
        <select
          value={customer.mark ?? ''}
          onChange={(event) => onChangeMark(event.target.value || null)}
          className={`dialer-filter-select w-10 bg-background text-xs ${phones.length === 1 ? 'shrink-0' : ''}`}
          disabled={saving}
          aria-label={`Change Mark for ${displayName}`}
        >
          <option value="">No mark</option>
          {DIALER_MARK_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        {/* Tooltip for  Edit customer */}
        <AibTooltip align="end" label="Edit customer" className={phones.length === 1 ? 'shrink-0' : undefined}>
          {/* Button for Edit customer */}
          <button
            type="button"
            onClick={() => onEditCustomer(customer)}
            className="flex min-h-9 min-w-9 items-center justify-center rounded-md border border-blue-200 bg-blue-50 text-blue-700 active:bg-blue-100"
            aria-label={`Edit ${displayName}`}
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        </AibTooltip>
      </div>
    </div>
  )
}

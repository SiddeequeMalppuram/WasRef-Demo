//#region web/src/features/Com/Customer/Tab/TabCustomerEdit/TabCustomerEditFull.tsx
/**
 * TabCustomerEditFull — Mobile shell for the Customers page.
 * Replaces the desktop table + bulk-save form (Lap/LapCustomerEdit) when useIsTab() is true.
 * - Search + sort over the loaded customer list (name / city / mark).
 * - One touch card per customer (TabCustomerCard): tap → edit sheet, phones → dialer, MapPin → Maps.
 * - "Add Customer" opens the same bottom-sheet editor in create mode.
 * - Saves are per record: the sheet calls the API and returns the saved customer, which is
 *   merged into the list (new cities appear on the next sheet open).
 *
 * Hierarchy:
 *   Page root
 *     ├─ Header card    → title + count + Refresh | Search | Sort + direction
 *     ├─ Feedback       → error banner + success banner
 *     ├─ Card list      → TabCustomerCard per customer (or loading / empty)
 *     ├─ Add button     → floating "Add Customer" (opens edit sheet in create mode)
 *     ├─ Import sheet   → TabGoogleImportSheet (Google Contacts import)
 *     └─ Edit sheet     → TabCustomerSheet (create / update / delete)
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, ChevronUp, Download, Loader2, Plus, RefreshCw, UserPlus } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { AibTooltip } from '@/core/AibComponents/AibTooltip'
import { getComCustomer, getComCustomers } from '../../Customer.api'
import { getComResources } from '../../../Resources/Resources.api'
import type { ComCustomerDTO, GoogleImportResult } from '../../Customer.types'
import { TabCustomerCard } from './TabCustomerCard'
import { TabCustomerSheet } from '../TabCustomerSheet/TabCustomerSheet'
import { TabGoogleImportSheet } from '../TabGoogleImport/TabGoogleImportSheet'
import { useCustomerGoogleSync } from '../../hooks/useCustomerGoogleSync'
import { GoogleContactsPicker } from '../TabCustomerGoogle/TabCustomerGoogleSync'

// -------------------------------------------------------------------------------
// -- Types ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

type SortField = 'customerName' | 'city' | 'mark'
type SortDirection = 'asc' | 'desc'

interface DirectorOption {
  idResources: number
  resourceName: string
}

// Mobile list page size — keeps the DOM small with ~4k customers loaded.
const PAGE_SIZE = 60

// Search helper: match phone numbers typed without spaces or punctuation.
const digitsOnly = (value: string | null | undefined) => (value ?? '').replace(/\D/g, '')

// -------------------------------------------------------------------------------
// -- TabCustomerEditFull ---------------------------------------------------------
// -------------------------------------------------------------------------------

export function TabCustomerEditFull() {
  // -----------------------------------------------------------------------------
  // -- Local state ---------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const [customers, setCustomers] = useState<ComCustomerDTO[]>([])
  const [directors, setDirectors] = useState<DirectorOption[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Search + sort
  const [searchTerm, setSearchTerm] = useState('')
  const [sortBy, setSortBy] = useState<SortField>('customerName')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  // Editor sheet
  const [sheetOpen, setSheetOpen] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState<ComCustomerDTO | null>(null)

  // Google Contacts import sheet
  const [googleImportOpen, setGoogleImportOpen] = useState(false)

  // Google Contacts → customer picker (Create icon per Google contact)
  const [googlePickerOpen, setGooglePickerOpen] = useState(false)
  const google = useCustomerGoogleSync({
    // No single customer here — only list + create are used
    customer: null,
    onCustomerUpdated: () => undefined,
    onCustomerCreated: (result) => {
      void loadCustomers(false)
      setSuccess(
        result.created
          ? `Created ${result.customerName} from Google Contacts`
          : `${result.customerName} was already a customer — opened it`,
      )
      // Open the customer so the user can fill in the rest
      void getComCustomer(result.idCustomer)
        .then((saved) => {
          setSelectedCustomer(saved)
          setSheetOpen(true)
        })
        .catch(() => undefined)
    },
  })

  // -----------------------------------------------------------------------------
  // -- Effects: load customers and directors -------------------------------------
  // -----------------------------------------------------------------------------

  const loadCustomers = async (showSpinner = true) => {
    if (showSpinner) setLoading(true)
    setError(null)
    try {
      setCustomers(await getComCustomers())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load customers')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCustomers()
  }, [])

  useEffect(() => {
    const loadDirectors = async () => {
      try {
        const resources = await getComResources()
        setDirectors(
          resources
            .filter(r => r.Director === 1)
            .map(r => ({ idResources: r.idResources, resourceName: r.resourceName }))
        )
      } catch (err) {
        console.error('Failed to load directors:', err)
      }
    }
    loadDirectors()
  }, [])

  // -----------------------------------------------------------------------------
  // -- Derived labels: director names --------------------------------------------
  // -----------------------------------------------------------------------------

  const directorNameById = useMemo(() => {
    const map = new Map<number, string>()
    directors.forEach(d => map.set(d.idResources, d.resourceName))
    return map
  }, [directors])

  // -----------------------------------------------------------------------------
  // -- Feedback helpers ----------------------------------------------------------
  // -----------------------------------------------------------------------------

  const flashSuccess = (message: string) => {
    setSuccess(message)
    setTimeout(() => setSuccess(null), 2500)
  }

  // -----------------------------------------------------------------------------
  // -- Handlers: sheet open, saved and deleted -----------------------------------
  // -----------------------------------------------------------------------------

  const handleAdd = () => {
    setSelectedCustomer(null)
    setSheetOpen(true)
  }

  const handleEdit = (customer: ComCustomerDTO) => {
    setSelectedCustomer(customer)
    setSheetOpen(true)
  }

  const handleSaved = (saved: ComCustomerDTO, mode: 'created' | 'updated') => {
    setCustomers(prev => {
      const exists = prev.some(c => c.idCustomer === saved.idCustomer)
      if (exists) return prev.map(c => (c.idCustomer === saved.idCustomer ? saved : c))
      return [saved, ...prev]
    })
    flashSuccess(mode === 'created' ? 'Customer added' : 'Customer updated')
  }

  const handleDeleted = (customerId: number) => {
    setCustomers(prev => prev.filter(c => c.idCustomer !== customerId))
    flashSuccess('Customer deleted')
  }

  // Imported rows are created server-side, so reload the list instead of merging
  const handleGoogleImported = async (result: GoogleImportResult) => {
    flashSuccess(
      `${result.created} customer${result.created === 1 ? '' : 's'} imported` +
        (result.skipped > 0 ? ` · ${result.skipped} skipped` : '')
    )
    await loadCustomers(false)
  }

  // -----------------------------------------------------------------------------
  // -- Derived rows: filtered and sorted customers -------------------------------
  // -----------------------------------------------------------------------------

  const filteredAndSortedCustomers = useMemo(() => {
    let result = [...customers]

    if (searchTerm) {
      const term = searchTerm.trim().toLowerCase()
      const phoneTerm = digitsOnly(term)
      result = result.filter((customer) =>
        String(customer.idCustomer).includes(term) ||
        customer.customerName.toLowerCase().includes(term) ||
        customer.phone1?.toLowerCase().includes(term) ||
        customer.phone2?.toLowerCase().includes(term) ||
        (phoneTerm.length >= 3 && (
          digitsOnly(customer.phone1).includes(phoneTerm) ||
          digitsOnly(customer.phone2).includes(phoneTerm)
        )) ||
        customer.city?.toLowerCase().includes(term)
      )
    }

    result.sort((a, b) => {
      const aVal = a[sortBy]
      const bVal = b[sortBy]

      if (aVal === null || aVal === undefined) return 1
      if (bVal === null || bVal === undefined) return -1

      const comparison = String(aVal).localeCompare(String(bVal))
      return sortDirection === 'asc' ? comparison : -comparison
    })

    return result
  }, [customers, searchTerm, sortBy, sortDirection])

  const visibleCustomers = useMemo(
    () => filteredAndSortedCustomers.slice(0, visibleCount),
    [filteredAndSortedCustomers, visibleCount]
  )

  // Reset the page size whenever the filter/sort changes.
  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [searchTerm, sortBy, sortDirection])

  // -----------------------------------------------------------------------------
  // -- Render --------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  return (
    <div className="space-y-3 pb-24">
      {/* ======================================================================== */}
      {/* Header card — title, count, refresh, search, sort                       */}
      {/* ======================================================================== */}

      <div className="space-y-2 rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-lg font-semibold text-gray-900">Customers</h1>
            {/* Label for  Customer count */}
            <p className="text-xs text-gray-500">
              {loading ? 'Loading...' : `${filteredAndSortedCustomers.length} of ${customers.length}`}
            </p>
          </div>
          {/* Button for Import from Google Contacts */}
          <button
            onClick={() => setGoogleImportOpen(true)}
            className="flex min-h-10 shrink-0 items-center gap-1 rounded-md border bg-white px-3 text-sm text-gray-700 active:bg-gray-100"
            aria-label="Import customers from Google Contacts"
          >
            <Download className="h-4 w-4" />
            Google
          </button>
          {/* Button for Add customer from a Google contact (icon) */}
          {/* Tooltip for  Add customer from Google Contacts */}
          <AibTooltip
            align="end"
            label="Add a customer from a Google contact (Create icon per row)"
          >
            <button
              onClick={() => setGooglePickerOpen(true)}
              className="flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-md border border-blue-200 bg-blue-50 text-blue-700 active:bg-blue-100"
              aria-label="Add a customer from Google Contacts"
            >
              <UserPlus className="h-4 w-4" />
            </button>
          </AibTooltip>
          {/* Button for Refresh */}
          <button
            onClick={() => loadCustomers()}
            disabled={loading}
            className="flex min-h-10 min-w-10 items-center justify-center rounded-md border bg-white text-gray-700 active:bg-gray-100 disabled:opacity-50"
            aria-label="Refresh customers"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Input for  Search customers */}
        <Input
          placeholder="Search name, phone, city..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="h-10"
        />

        <div className="flex gap-2">
          {/* Select for  Sort By */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortField)}
            className="h-10 flex-1 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
            aria-label="Sort by"
          >
            <option value="customerName">Customer Name</option>
            <option value="city">City</option>
            <option value="mark">Mark</option>
          </select>
          {/* Button for Sort Direction */}
          <button
            onClick={() => setSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'))}
            className="flex min-h-10 min-w-10 items-center justify-center rounded-md border bg-white text-gray-700 active:bg-gray-100"
            aria-label={sortDirection === 'asc' ? 'Sort descending' : 'Sort ascending'}
          >
            {sortDirection === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* ======================================================================== */}
      {/* Feedback — error and success banners                                    */}
      {/* ======================================================================== */}

      {/* AibCard for  Error */}
      {error && (
        <div className="rounded border border-red-200 bg-red-50 p-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* AibCard for  Success */}
      {success && (
        <div className="rounded border border-green-200 bg-green-50 p-2 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* ======================================================================== */}
      {/* Card list — customers or loading / empty states                          */}
      {/* ======================================================================== */}

      {loading ? (
        <div className="flex items-center justify-center py-12 text-gray-500">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span className="ml-2 text-sm">Loading customers...</span>
        </div>
      ) : filteredAndSortedCustomers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white py-12 text-center text-sm text-gray-500">
          No customers found
        </div>
      ) : (
        <div className="space-y-2">
          {visibleCustomers.map((customer) => (
            <TabCustomerCard
              key={customer.idCustomer}
              customer={customer}
              directorName={directorNameById.get(customer.idDirector)}
              onEdit={() => handleEdit(customer)}
            />
          ))}

          {/* Button for Show More */}
          {visibleCount < filteredAndSortedCustomers.length && (
            <button
              onClick={() => setVisibleCount(count => count + PAGE_SIZE)}
              className="w-full rounded-xl border border-gray-300 bg-white py-3 text-sm font-medium text-gray-700 active:bg-gray-100"
            >
              Show more ({filteredAndSortedCustomers.length - visibleCount} remaining)
            </button>
          )}
        </div>
      )}

      {/* ======================================================================== */}
      {/* Add button — floating action button                                     */}
      {/* ======================================================================== */}

      {/* Button for Add Customer */}
      <button
        onClick={handleAdd}
        className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 z-20 flex min-h-12 items-center gap-2 rounded-full bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg active:bg-blue-700"
      >
        <Plus className="h-5 w-5" />
        Add Customer
      </button>

      {/* ======================================================================== */}
      {/* Editor sheet — create / update / delete                                 */}
      {/* ======================================================================== */}

      {/* ======================================================================== */}
      {/* Google Contacts import sheet                                            */}
      {/* ======================================================================== */}

      <TabGoogleImportSheet
        isOpen={googleImportOpen}
        onClose={() => setGoogleImportOpen(false)}
        onImported={handleGoogleImported}
      />

      {/* Google → Customer picker — Create icon per Google contact */}
      <GoogleContactsPicker
        isOpen={googlePickerOpen}
        heading="Add a customer from Google Contacts"
        busy={google.busy}
        onLoad={google.loadGoogleContacts}
        onLoadCustomers={async () => customers}
        onPick={(candidate) => void google.createFromContact(candidate.resourceName)}
        onOpenCustomer={(idCustomer) => {
          void getComCustomer(idCustomer)
            .then((saved) => {
              setSelectedCustomer(saved)
              setSheetOpen(true)
            })
            .catch(() => undefined)
        }}
        onClose={() => setGooglePickerOpen(false)}
      />

      <TabCustomerSheet
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        customer={selectedCustomer}
        onCreated={(saved) => handleSaved(saved, 'created')}
        onUpdated={(saved) => handleSaved(saved, 'updated')}
        onDeleted={handleDeleted}
        onEditCustomer={(idCustomer) => {
          void getComCustomer(idCustomer)
            .then((saved) => {
              setSelectedCustomer(saved)
              setSheetOpen(true)
            })
            .catch(() => undefined)
        }}
      />
    </div>
  )
}

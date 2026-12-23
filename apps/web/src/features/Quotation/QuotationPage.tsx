//#region apps/web/src/features/Quotation/QuotationPage.tsx
/**
 * Quotation list page: filters, history, edit, print, delete.
 */
//#endregion

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Printer, Eye, History, Pencil, Trash2, Settings, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { AibPageHeader } from '@/core/AibComponents/AibPageHeader'
import { AibButtonRefresh } from '@/core/AibComponents/AibButton'
import { AibCardError, AibCardSuccess } from '@/core/AibComponents/AibCard'
import { AibLabel } from '@/core/AibComponents/Aiblabel'
import type { AibComboCustomerOption } from '@/core/AibComponents/AibCombobox'
import { formatDecimal, formatIDDDateShort } from '@/core/lib/Aib.utils'
import { useAuthStore } from '../Auth'
import { getWorkCustomers } from '../Com/Customer/Customer.api'
import { getComResources } from '../Com/Resources/Resources.api'
import { getQuotations, getQuotation, getQuotationStatuses, getQuotationSettings, deleteQuotation } from './Quotation.api'
import { dateInputToIDD, statusBadgeClass } from './Quotation.utils'
import type { QuotationDTO, QuotationSettingsDTO, QuotationStatusDTO } from './Quotation.types'
import { QuotationFormSheet } from './QuotationFormSheet'
import { QuotationHistorySheet } from './QuotationHistorySheet'
import { QuotationSettingsSheet } from './QuotationSettingsSheet'

interface FilterState {
  from: string
  to: string
  idStatus: string
  search: string
}

const EMPTY_FILTERS: FilterState = { from: '', to: '', idStatus: '', search: '' }

export function QuotationPage() {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)

  const [quotations, setQuotations] = useState<QuotationDTO[]>([])
  const [statuses, setStatuses] = useState<QuotationStatusDTO[]>([])
  const [settings, setSettings] = useState<QuotationSettingsDTO | null>(null)
  const [customers, setCustomers] = useState<AibComboCustomerOption[]>([])
  const [salesmen, setSalesmen] = useState<{ value: number; label: string }[]>([])

  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<QuotationDTO | null>(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [historyId, setHistoryId] = useState<number | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const idLogin = user?.idLogin ?? 10
  const defaultVat = settings?.defaultVat ?? 5

  const loadQuotations = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const rows = await getQuotations({
        from: dateInputToIDD(filters.from) ?? undefined,
        to: dateInputToIDD(filters.to) ?? undefined,
        idStatus: filters.idStatus ? Number(filters.idStatus) : undefined,
        search: filters.search.trim() || undefined,
      })
      setQuotations(rows)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load quotations.')
    } finally {
      setLoading(false)
    }
  }, [filters])

  const loadLookups = useCallback(async () => {
    try {
      const [statusData, settingsData, customerRows, resourceRows] = await Promise.all([
        getQuotationStatuses(),
        getQuotationSettings(),
        getWorkCustomers(),
        getComResources(),
      ])
      setStatuses(statusData)
      setSettings(settingsData)
      setCustomers(
        customerRows.map((row) => ({
          value: row.idCustomer,
          label: row.customerName,
          data: {
            idCustomer: row.idCustomer,
            customerName: row.customerName,
            phone1: row.phone1,
            phone2: row.phone2,
            city: row.city,
            address: row.address,
            idDirector: row.idDirector,
          },
        })),
      )
      setSalesmen(resourceRows.map((row) => ({ value: row.idResources, label: row.resourceName })))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load lookups.')
    }
  }, [])

  useEffect(() => {
    loadLookups()
  }, [loadLookups])

  // Debounced reload when filters change.
  useEffect(() => {
    const timer = setTimeout(() => {
      loadQuotations()
    }, 250)
    return () => clearTimeout(timer)
  }, [loadQuotations])

  useEffect(() => {
    if (!success) return
    const timer = setTimeout(() => setSuccess(null), 3000)
    return () => clearTimeout(timer)
  }, [success])

  const filteredStatusOptions = useMemo(() => statuses, [statuses])

  function handleNew() {
    setEditing(null)
    setFormOpen(true)
  }

  async function handleEdit(row: QuotationDTO) {
    setError(null)
    try {
      const full = await getQuotation(row.idQuotation)
      if (!full) {
        setError('Failed to load quotation.')
        return
      }
      setEditing(full)
      setFormOpen(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load quotation.')
    }
  }

  function handleView(id: number) {
    navigate(`/quotation/view/${id}`)
  }

  function handlePrint(id: number) {
    navigate(`/quotation/print/${id}`)
  }

  async function handleDelete(row: QuotationDTO) {
    if (!window.confirm(`Delete quotation ${row.qtnNo} v${row.version}? History is preserved.`)) return
    setError(null)
    try {
      await deleteQuotation(row.idQuotation)
      setSuccess('Quotation deleted.')
      loadQuotations()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to delete quotation.')
    }
  }

  function handleSaved(message: string) {
    setSuccess(message)
    loadQuotations()
  }

  return (
    <div className="space-y-3">
      <AibPageHeader title="Quotations" description="Prepare quotations and keep their full history.">
        <div className="flex items-center gap-2">
          {/* Button for Settings */}
          <Button type="button" variant="outline" size="sm" onClick={() => setSettingsOpen(true)}>
            <Settings size={14} className="mr-1" /> Settings
          </Button>
          {/* Button for New Quotation */}
          <Button type="button" size="sm" onClick={handleNew}>
            <Plus size={14} className="mr-1" /> New Quotation
          </Button>
        </div>
      </AibPageHeader>

      {error && (
        /* AibCard for Error */
        <AibCardError error={error} />
      )}
      {success && (
        /* AibCard for Success */
        <AibCardSuccess message={success} />
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 items-end rounded-lg border border-white/10 p-3">
        <div>
          {/* AibLabel for From Date */}
          <AibLabel>From</AibLabel>
          {/* Input for From Date */}
          <Input
            type="date"
            value={filters.from}
            onChange={(e) => setFilters((prev) => ({ ...prev, from: e.target.value }))}
          />
        </div>
        <div>
          {/* AibLabel for To Date */}
          <AibLabel>To</AibLabel>
          {/* Input for To Date */}
          <Input
            type="date"
            value={filters.to}
            onChange={(e) => setFilters((prev) => ({ ...prev, to: e.target.value }))}
          />
        </div>
        <div>
          {/* AibLabel for Status */}
          <AibLabel>Status</AibLabel>
          {/* Select for Status */}
          <select
            className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
            value={filters.idStatus}
            onChange={(e) => setFilters((prev) => ({ ...prev, idStatus: e.target.value }))}
          >
            <option value="">All statuses</option>
            {filteredStatusOptions.map((status) => (
              <option key={status.idStatus} value={status.idStatus}>
                {status.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          {/* AibLabel for Search */}
          <AibLabel>Search</AibLabel>
          {/* Input for Search */}
          <Input
            placeholder="Quotation no / customer"
            value={filters.search}
            onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
          />
        </div>
        <div className="flex gap-2">
          {/* Button for Reset Filters */}
          <Button type="button" variant="outline" onClick={() => setFilters(EMPTY_FILTERS)}>
            Reset
          </Button>
          {/* Button for Refresh */}
          <AibButtonRefresh onClick={loadQuotations} />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-white/10">
        <table className="w-full text-sm">
          <thead className="bg-white/5 text-left">
            <tr>
              {/* Table Header for Quotation No */}
              <th className="px-3 py-2 font-medium">Quotation No</th>
              {/* Table Header for Version */}
              <th className="px-3 py-2 font-medium">Ver</th>
              {/* Table Header for Date */}
              <th className="px-3 py-2 font-medium">Date</th>
              {/* Table Header for Valid Until */}
              <th className="px-3 py-2 font-medium">Valid Until</th>
              {/* Table Header for Customer */}
              <th className="px-3 py-2 font-medium">Customer</th>
              {/* Table Header for Prepared By */}
              <th className="px-3 py-2 font-medium">Prepared By</th>
              {/* Table Header for Sub-Total */}
              <th className="px-3 py-2 font-medium text-right">Sub-Total</th>
              {/* Table Header for VAT */}
              <th className="px-3 py-2 font-medium text-right">VAT</th>
              {/* Table Header for Total */}
              <th className="px-3 py-2 font-medium text-right">Total</th>
              {/* Table Header for Status */}
              <th className="px-3 py-2 font-medium">Status</th>
              {/* Table Header for Actions */}
              <th className="px-3 py-2 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={11} className="px-3 py-6 text-center text-muted-foreground">
                  {/* Icon for Loading */}
                  <Loader2 size={16} className="inline animate-spin mr-1" /> Loading…
                </td>
              </tr>
            ) : quotations.length === 0 ? (
              <tr>
                <td colSpan={11} className="px-3 py-6 text-center text-muted-foreground">
                  No quotations yet.
                </td>
              </tr>
            ) : (
              quotations.map((row) => (
                <tr key={row.idQuotation} className="border-t border-white/10 hover:bg-white/5">
                  <td className="px-3 py-2 font-medium">{row.qtnNo}</td>
                  <td className="px-3 py-2">v{row.version}</td>
                  <td className="px-3 py-2">{formatIDDDateShort(row.idd)}</td>
                  <td className="px-3 py-2">{row.validUntil ? formatIDDDateShort(row.validUntil) : '—'}</td>
                  <td className="px-3 py-2">{row.customerName ?? '—'}</td>
                  <td className="px-3 py-2">{row.salesmanName ?? '—'}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatDecimal(row.subTotal)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatDecimal(row.vatAmount)}</td>
                  <td className="px-3 py-2 text-right tabular-nums font-semibold">{formatDecimal(row.totalAmount)}</td>
                  <td className="px-3 py-2">
                    {/* Badge for Status */}
                    <Badge className={statusBadgeClass(row.statusLabel)}>{row.statusLabel ?? '—'}</Badge>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center justify-end gap-1">
                      {/* Button for Edit */}
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        onClick={() => handleEdit(row)}
                        aria-label="Edit quotation"
                      >
                        <Pencil size={14} />
                      </Button>
                      {/* Button for View */}
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        onClick={() => handleView(row.idQuotation)}
                        aria-label="View quotation"
                      >
                        <Eye size={14} />
                      </Button>
                      {/* Button for Print */}
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        onClick={() => handlePrint(row.idQuotation)}
                        aria-label="Print quotation"
                      >
                        <Printer size={14} />
                      </Button>
                      {/* Button for History */}
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        onClick={() => {
                          setHistoryId(row.idQuotation)
                          setHistoryOpen(true)
                        }}
                        aria-label="Quotation history"
                      >
                        <History size={14} />
                      </Button>
                      {/* Button for Delete */}
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-rose-300"
                        onClick={() => handleDelete(row)}
                        aria-label="Delete quotation"
                      >
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Form Sheet */}
      <QuotationFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        customers={customers}
        salesmen={salesmen}
        statuses={statuses}
        defaultVat={defaultVat}
        idLogin={idLogin}
        onSaved={handleSaved}
      />

      {/* History Sheet */}
      <QuotationHistorySheet
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        quotationId={historyId}
        onPrint={handlePrint}
      />

      {/* Settings Sheet */}
      <QuotationSettingsSheet
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        onSaved={(message) => {
          setSuccess(message)
          loadLookups()
          loadQuotations()
        }}
      />
    </div>
  )
}

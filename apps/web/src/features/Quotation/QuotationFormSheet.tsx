//#region apps/web/src/features/Quotation/QuotationFormSheet.tsx
/**
 * Create / edit a quotation in a right-side sheet.
 * - Header: customer, prepared by, dates, status, currency, VAT
 * - Line items: free-text description + qty + price + computed total
 * - Live sub-total / VAT / total
 * - Editing a non-Draft quotation creates a new revision (server-side)
 */
//#endregion

import { useEffect, useMemo, useState } from 'react'
import { Plus, Trash2, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from '@/components/ui/sheet'
import { AibLabel } from '@/core/AibComponents/Aiblabel'
import { AibCombobox, AibComboCustomer } from '@/core/AibComponents/AibCombobox'
import type { AibComboCustomerOption } from '@/core/AibComponents/AibCombobox'
import { AibCardError } from '@/core/AibComponents/AibCard'
import { formatDecimal } from '@/core/lib/Aib.utils'
import {
  computeTotals,
  dateInputToIDD,
  iddToDateInput,
  lineTotal,
  newItemRow,
  rowsToItemInputs,
  round2,
  todayIDD,
} from './Quotation.utils'
import type {
  QuotationDTO,
  QuotationItemRow,
  QuotationStatusDTO,
  CreateQuotationInput,
  UpdateQuotationInput,
} from './Quotation.types'
import { createQuotation, updateQuotation } from './Quotation.api'

interface SalesmanOption {
  value: number
  label: string
}

interface QuotationFormSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing: QuotationDTO | null
  customers: AibComboCustomerOption[]
  salesmen: SalesmanOption[]
  statuses: QuotationStatusDTO[]
  defaultVat: number
  idLogin: number
  onSaved: (message: string) => void
}

interface FormState {
  idd: string
  validUntil: string
  idCustomer: number
  customerAddress: string
  customerTrn: string
  idSalesman: number | null
  idStatus: number
  currency: string
  vatPercent: string
  notes: string
  terms: string
  items: QuotationItemRow[]
}

function buildInitialState(editing: QuotationDTO | null, defaultVat: number): FormState {
  if (editing) {
    return {
      idd: iddToDateInput(editing.idd),
      validUntil: iddToDateInput(editing.validUntil),
      idCustomer: editing.idCustomer,
      customerAddress: editing.customerAddress ?? '',
      customerTrn: editing.customerTrn ?? '',
      idSalesman: editing.idSalesman,
      idStatus: editing.idStatus,
      currency: editing.currency || 'AED',
      vatPercent: String(editing.vatPercent ?? defaultVat),
      notes: editing.notes ?? '',
      terms: editing.terms ?? '',
      items: editing.items?.length
        ? editing.items
            .slice()
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((it) => newItemRow(it.description, String(it.qty ?? 0), String(it.price ?? 0)))
        : [newItemRow()],
    }
  }
  return {
    idd: iddToDateInput(todayIDD()),
    validUntil: iddToDateInput(todayIDD() + 0),
    idCustomer: 0,
    customerAddress: '',
    customerTrn: '',
    idSalesman: null,
    idStatus: 1,
    currency: 'AED',
    vatPercent: String(defaultVat),
    notes: '',
    terms: '',
    items: [newItemRow()],
  }
}

export function QuotationFormSheet({
  open,
  onOpenChange,
  editing,
  customers,
  salesmen,
  statuses,
  defaultVat,
  idLogin,
  onSaved,
}: QuotationFormSheetProps) {
  const [form, setForm] = useState<FormState>(() => buildInitialState(editing, defaultVat))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setForm(buildInitialState(editing, defaultVat))
      setError(null)
    }
  }, [open, editing, defaultVat])

  const totals = useMemo(
    () => computeTotals(rowsToItemInputs(form.items), Number(form.vatPercent) || 0),
    [form.items, form.vatPercent],
  )

  function updateItem(key: string, patch: Partial<QuotationItemRow>) {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    }))
  }

  function addRow() {
    setForm((prev) => ({ ...prev, items: [...prev.items, newItemRow()] }))
  }

  function removeRow(key: string) {
    setForm((prev) => {
      const next = prev.items.filter((row) => row.key !== key)
      return { ...prev, items: next.length ? next : [newItemRow()] }
    })
  }

  async function handleSave() {
    setError(null)
    const idd = dateInputToIDD(form.idd)
    if (!idd) {
      setError('Quotation date is required.')
      return
    }
    if (!form.idCustomer) {
      setError('Please select a customer.')
      return
    }

    const items = rowsToItemInputs(form.items)
    const payload: CreateQuotationInput = {
      idd,
      validUntil: dateInputToIDD(form.validUntil),
      idCustomer: form.idCustomer,
      customerAddress: form.customerAddress.trim() ? form.customerAddress.trim() : null,
      customerTrn: form.customerTrn.trim() ? form.customerTrn.trim() : null,
      idSalesman: form.idSalesman ?? null,
      idLogin,
      idStatus: form.idStatus,
      currency: form.currency || 'AED',
      vatPercent: Number(form.vatPercent) || 0,
      notes: form.notes.trim() ? form.notes.trim() : null,
      terms: form.terms.trim() ? form.terms.trim() : null,
      items,
    }

    setSaving(true)
    try {
      if (editing) {
        const { idLogin: _omit, ...updatePayload } = payload
        await updateQuotation(editing.idQuotation, updatePayload as UpdateQuotationInput)
        onSaved('Quotation saved successfully!')
      } else {
        await createQuotation(payload)
        onSaved('Quotation created successfully!')
      }
      onOpenChange(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save quotation.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {/* Sheet for Quotation Form */}
      <SheetContent side="right" className="w-full sm:max-w-3xl overflow-y-auto">
        <SheetHeader>
          {/* Sheet Title for Quotation Form */}
          <SheetTitle>{editing ? `Edit ${editing.qtnNo}` : 'New Quotation'}</SheetTitle>
        </SheetHeader>

        <div className="mt-4 space-y-4">
          {error && (
            /* AibCard for Error */
            <AibCardError error={error} />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              {/* AibLabel for Customer */}
              <AibLabel>Customer</AibLabel>
              {/* AibComboCustomer for Customer */}
              <AibComboCustomer
                value={form.idCustomer || undefined}
                onChange={(value) => setForm((prev) => ({ ...prev, idCustomer: value }))}
                options={customers}
                placeholder="Select customer"
              />
            </div>

            <div className="sm:col-span-2">
              {/* AibLabel for Customer Address */}
              <AibLabel>Customer Address</AibLabel>
              {/* Input for Customer Address */}
              <Input
                value={form.customerAddress}
                placeholder="Address shown on the quotation"
                onChange={(e) => setForm((prev) => ({ ...prev, customerAddress: e.target.value }))}
              />
            </div>

            <div>
              {/* AibLabel for Customer TRN */}
              <AibLabel>Customer TRN</AibLabel>
              {/* Input for Customer TRN */}
              <Input
                value={form.customerTrn}
                placeholder="Tax registration number"
                onChange={(e) => setForm((prev) => ({ ...prev, customerTrn: e.target.value }))}
              />
            </div>

            <div>
              {/* AibLabel for Prepared By */}
              <AibLabel>Prepared By</AibLabel>
              {/* AibCombobox for Prepared By */}
              <AibCombobox<number>
                value={form.idSalesman ?? null}
                onChange={(value) =>
                  setForm((prev) => ({ ...prev, idSalesman: typeof value === 'number' ? value : null }))
                }
                options={salesmen}
                placeholder="Select resource"
                allowClear
              />
            </div>

            <div>
              {/* AibLabel for Quotation Date */}
              <AibLabel>Quotation Date</AibLabel>
              {/* Input for Quotation Date */}
              <Input
                type="date"
                value={form.idd}
                onChange={(e) => setForm((prev) => ({ ...prev, idd: e.target.value }))}
              />
            </div>

            <div>
              {/* AibLabel for Valid Until */}
              <AibLabel>Valid Until</AibLabel>
              {/* Input for Valid Until */}
              <Input
                type="date"
                value={form.validUntil}
                onChange={(e) => setForm((prev) => ({ ...prev, validUntil: e.target.value }))}
              />
            </div>

            <div>
              {/* AibLabel for Status */}
              <AibLabel>Status</AibLabel>
              {/* Select for Status */}
              <select
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                value={form.idStatus}
                onChange={(e) => setForm((prev) => ({ ...prev, idStatus: Number(e.target.value) }))}
              >
                {statuses.map((status) => (
                  <option key={status.idStatus} value={status.idStatus}>
                    {status.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                {/* AibLabel for Currency */}
                <AibLabel>Currency</AibLabel>
                {/* Input for Currency */}
                <Input
                  value={form.currency}
                  onChange={(e) => setForm((prev) => ({ ...prev, currency: e.target.value }))}
                />
              </div>
              <div>
                {/* AibLabel for VAT Percent */}
                <AibLabel>VAT %</AibLabel>
                {/* Input for VAT Percent */}
                <Input
                  value={form.vatPercent}
                  onChange={(e) => setForm((prev) => ({ ...prev, vatPercent: e.target.value }))}
                />
              </div>
            </div>
          </div>

          {/* Items section */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              {/* AibLabel for Items */}
              <AibLabel>Items</AibLabel>
              {/* Button for Add Item */}
              <Button type="button" size="sm" variant="outline" onClick={addRow}>
                <Plus size={14} className="mr-1" /> Add Item
              </Button>
            </div>

            <div className="overflow-x-auto rounded-md border border-white/10">
              <table className="w-full text-sm">
                <thead className="bg-white/5 text-left">
                  <tr>
                    {/* Table Header for Description */}
                    <th className="px-2 py-2 font-medium">Description</th>
                    {/* Table Header for Qty */}
                    <th className="w-20 px-2 py-2 font-medium">Qty</th>
                    {/* Table Header for Price */}
                    <th className="w-24 px-2 py-2 font-medium">Price</th>
                    {/* Table Header for Total */}
                    <th className="w-24 px-2 py-2 font-medium">Total</th>
                    {/* Table Header for Actions */}
                    <th className="w-12 px-2 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {form.items.map((row) => (
                    <tr key={row.key} className="border-t border-white/10">
                      <td className="px-2 py-1.5">
                        {/* Input for Line Description */}
                        <Input
                          value={row.description}
                          placeholder="Description"
                          onChange={(e) => updateItem(row.key, { description: e.target.value })}
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        {/* Input for Line Qty */}
                        <Input
                          inputMode="decimal"
                          value={row.qty}
                          onChange={(e) => updateItem(row.key, { qty: e.target.value })}
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        {/* Input for Line Price */}
                        <Input
                          inputMode="decimal"
                          value={row.price}
                          onChange={(e) => updateItem(row.key, { price: e.target.value })}
                        />
                      </td>
                      <td className="px-2 py-1.5 text-right tabular-nums">
                        {formatDecimal(lineTotal(row))}
                      </td>
                      <td className="px-2 py-1.5">
                        {/* Button for Remove Line */}
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8"
                          onClick={() => removeRow(row.key)}
                          aria-label="Remove line"
                        >
                          <Trash2 size={14} />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals */}
          <div className="ml-auto w-full max-w-xs space-y-1 rounded-md bg-white/5 p-3 text-sm">
            <div className="flex justify-between">
              {/* Label for Sub-Total */}
              <span>Sub-Total</span>
              <span className="tabular-nums">{formatDecimal(totals.subTotal)}</span>
            </div>
            <div className="flex justify-between">
              {/* Label for VAT Amount */}
              <span>VAT @ {round2(Number(form.vatPercent) || 0)}%</span>
              <span className="tabular-nums">{formatDecimal(totals.vatAmount)}</span>
            </div>
            <div className="flex justify-between border-t border-white/10 pt-1 font-semibold">
              {/* Label for Total Amount */}
              <span>Total Amount</span>
              <span className="tabular-nums">{formatDecimal(totals.totalAmount)}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3">
            <div>
              {/* AibLabel for Notes */}
              <AibLabel>Notes</AibLabel>
              {/* Textarea for Notes */}
              <Textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
              />
            </div>
            <div>
              {/* AibLabel for Terms */}
              <AibLabel>Terms</AibLabel>
              {/* Textarea for Terms */}
              <Textarea
                rows={2}
                value={form.terms}
                onChange={(e) => setForm((prev) => ({ ...prev, terms: e.target.value }))}
              />
            </div>
          </div>
        </div>

        <SheetFooter className="mt-4 flex-row justify-end gap-2">
          {/* Button for Cancel */}
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          {/* Button for Save Quotation */}
          <Button type="button" onClick={handleSave} disabled={saving}>
            {saving && <Loader2 size={14} className="mr-1 animate-spin" />} Save
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

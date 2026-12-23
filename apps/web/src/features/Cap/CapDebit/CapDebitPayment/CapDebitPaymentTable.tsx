//#region apps/web/src/features/Cap/CapDebit/CapDebitPayment/CapDebitPaymentTable.tsx
/**
 * CapDebitPaymentTable — Inline-editable Debit Payment table for Cap_Debit
 * (mirrors CapCreditPaymentTable).
 *
 * Single AibTable: add via the "+ Add Payment" row and edit any row in place
 * (Payment Type / Schedule Date / Schedule Amount / Cashier / Date Paid / Description / Paid)
 * saved via createCapDebitPayment / updateCapDebitPayment, plus inline delete
 * confirmation. No separate add-row form.
 *
 * Paid auto-fills from Schedule Amount while it is 0 (add + edit).
 * Disabled entirely until the master Cap_Debit record is saved (savedDebitId != null).
 */
//#endregion

import { useState } from 'react'
import { toast } from 'sonner'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { AibTable, type AibTableColumn } from '@/core/AibComponents/AibTable'
import { AibInputNoSpin } from '@/core/AibComponents/AibInput'
import type { ComResourceDTO } from '@/features/Com/Resources/Resources.types'
import type { AibDate } from '@/core/AibFunction/AibDates'
import { formatDecimal, formatIDDDateShort } from '@/core/lib/Aib.utils'
import { useAuthStore } from '@/features/Auth'
import {
  createCapDebitPayment,
  deleteCapDebitPayment,
  updateCapDebitPayment,
} from '@/features/Cap/Cap.api'
import type {
  CapDebitPaymentDetailDTO,
  UpdateCapDebitPaymentInput,
} from '@/features/Cap/Cap.types'

// -- Helpers --------

function parseNum(v: unknown): number {
  return Number(String(v ?? '').replace(/,/g, '')) || 0
}

// -- Props --------

interface CapDebitPaymentTableProps {
  savedDebitId: number | null
  payments: CapDebitPaymentDetailDTO[]
  workingIdd: number
  idPaid: number
  idCashier: number
  cashierResources: ComResourceDTO[]
  idMainData: AibDate[]
  scheduleDates: AibDate[]
  /** Reload expense/payment lines for the saved master. */
  onReload: (idDebit: number) => Promise<void>
  /** Notify parent that day totals changed (after add/edit/delete). */
  onChanged: () => void
  /** Surface an error message in the parent form. */
  onError: (message: string) => void
}

// -- Component --------

export function CapDebitPaymentTable({
  savedDebitId,
  payments,
  workingIdd,
  idPaid,
  idCashier,
  cashierResources,
  idMainData,
  scheduleDates,
  onReload,
  onChanged,
  onError,
}: CapDebitPaymentTableProps) {
  const user = useAuthStore((s) => s.user)
  const disabledLines = savedDebitId === null

  // Inline edit/add state
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editData, setEditData] = useState<any>({})
  const [isAdding, setIsAdding] = useState(false)
  const [addData, setAddData] = useState<any>({})
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null)

  // -- Add row: start (fresh template) --------
  const handleStartAdd = () => {
    if (disabledLines) {
      onError('Save the master record first')
      return
    }
    setEditingId(null)
    setDeleteConfirmId(null)
    setAddData({
      paymentType: 'Cash',
      dateSchedule: idPaid || workingIdd,
      amoutSchedule: 0,
      idCashier: idCashier || user?.idCashier || 0,
      idPaid: idPaid || workingIdd,
      description: '',
      paid: 0,
    })
    setIsAdding(true)
  }

  // -- Add row: save (POST the payment line) --------
  const handleSaveNew = async () => {
    if (savedDebitId === null) return
    const d = addData
    // Paid auto-fills from Schedule Amount while it is 0
    const paidValue = parseNum(d.paid) !== 0 ? parseNum(d.paid) : parseNum(d.amoutSchedule)
    if (paidValue === 0) {
      onError('Enter a non-zero payment amount')
      return
    }
    try {
      setSaving(true)
      onError('')
      await createCapDebitPayment({
        idDebit: savedDebitId,
        idd: workingIdd,
        idPaid: Number(d.idPaid) || idPaid,
        idLogin: user?.idLogin ?? user?.id ?? 1,
        idCashier: Number(d.idCashier) || idCashier,
        paymentType: d.paymentType || 'Cash',
        dateSchedule: Number(d.dateSchedule) || Number(d.idPaid) || idPaid,
        amoutSchedule: parseNum(d.amoutSchedule),
        description: d.description || '—',
        paid: paidValue,
      })
      setIsAdding(false)
      setAddData({})
      await onReload(savedDebitId)
      onChanged()
      toast.success('Saved successfully')
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to create payment line')
      console.error('Error creating payment:', err)
    } finally {
      setSaving(false)
    }
  }

  const handleCancelAdd = () => {
    setIsAdding(false)
    setAddData({})
  }

  // -- Inline edit: start (copies row into working state) --------
  const handleStartEdit = (row: CapDebitPaymentDetailDTO) => {
    setEditingId(row.idDebitPayment)
    setEditData({
      paymentType: row.paymentType || 'Cash',
      dateSchedule: row.dateSchedule,
      amoutSchedule: row.amoutSchedule,
      idCashier: row.idCashier,
      idPaid: row.idPaid,
      description: row.description,
      paid: row.paid,
    })
    setDeleteConfirmId(null)
  }

  // -- Inline edit: save (PATCH the payment line) --------
  const handleSaveEdit = async () => {
    if (editingId === null || savedDebitId === null) return
    const d = editData
    // Paid auto-fills from Schedule Amount while it is 0
    const paidValue = parseNum(d.paid) !== 0 ? parseNum(d.paid) : parseNum(d.amoutSchedule)
    if (paidValue === 0) {
      onError('Enter a non-zero payment amount')
      return
    }
    try {
      setSaving(true)
      onError('')
      const patch: UpdateCapDebitPaymentInput = {
        idPaid: Number(d.idPaid) || idPaid,
        idCashier: Number(d.idCashier) || idCashier,
        paymentType: d.paymentType || 'Cash',
        dateSchedule: Number(d.dateSchedule) || idPaid,
        amoutSchedule: parseNum(d.amoutSchedule),
        description: d.description || '—',
        paid: paidValue,
      }
      await updateCapDebitPayment(editingId, patch)
      setEditingId(null)
      setEditData({})
      await onReload(savedDebitId)
      onChanged()
      toast.success('Saved successfully')
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update payment line')
      console.error('Error updating payment:', err)
    } finally {
      setSaving(false)
    }
  }

  const handleCancelEdit = () => {
    setEditingId(null)
    setEditData({})
  }

  // -- Delete (with inline confirmation) --------
  const handleConfirmDelete = async () => {
    if (deleteConfirmId === null || savedDebitId === null) return
    const id = deleteConfirmId
    setDeleteConfirmId(null)
    try {
      setSaving(true)
      await deleteCapDebitPayment(id)
      await onReload(savedDebitId)
      onChanged()
      toast.success('Deleted')
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to delete payment')
    } finally {
      setSaving(false)
    }
  }

  // -- Editable columns (mirror CapCreditPaymentTable) --------
  const paymentColumns: AibTableColumn<CapDebitPaymentDetailDTO>[] = [
    {
      key: 'paymentType',
      header: 'Payment Type',
      renderView: (row) => row.paymentType || 'Cash',
      renderEdit: (data, onChange) => (
        /* Select for  Payment Type (inline edit) */
        <Select
          value={data.paymentType || 'Cash'}
          onValueChange={(v) => onChange((prev) => ({ ...prev, paymentType: v }))}
        >
          <SelectTrigger className="w-full h-7 text-xs">
            <SelectValue placeholder="Payment Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Cash">Cash</SelectItem>
            <SelectItem value="Check">Check</SelectItem>
            <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
            <SelectItem value="Other">Other</SelectItem>
          </SelectContent>
        </Select>
      ),
    },
    {
      key: 'dateSchedule',
      header: 'Schedule Date',
      headerClassName: 'text-left w-[110px]',
      renderView: (row) => (row.dateSchedule ? formatIDDDateShort(row.dateSchedule) : '—'),
      renderEdit: (data, onChange) => (
        /* Select for  Schedule Date (inline edit) */
        <Select
          value={String(data.dateSchedule ?? 0)}
          onValueChange={(v) => onChange((prev) => ({ ...prev, dateSchedule: Number(v) }))}
        >
          <SelectTrigger className="w-full h-7 text-xs">
            <SelectValue placeholder="Schedule Date" />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            {scheduleDates.map((item) => (
              <SelectItem key={item.IDDate} value={item.IDDate.toString()}>
                {item.SDate}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ),
    },
    {
      key: 'amoutSchedule',
      header: 'Schedule Amount',
      headerClassName: 'text-right w-[120px]',
      cellClassName: 'text-right tabular-nums',
      renderView: (row) => formatDecimal(row.amoutSchedule),
      renderEdit: (data, onChange) => (
        /* AibInputNoSpin for  Schedule Amount (inline edit) */
        <AibInputNoSpin
          className="w-full h-7 text-xs text-right"
          value={data.amoutSchedule ?? 0}
          onChange={(val) => onChange((prev) => ({ ...prev, amoutSchedule: val }))}
        />
      ),
    },
    {
      key: 'idCashier',
      header: 'Cashier',
      headerClassName: 'text-left w-[110px]',
      renderView: (row) => row.cashierName || row.idCashier,
      renderEdit: (data, onChange) => (
        /* Select for  Cashier (inline edit) */
        <Select
          value={String(data.idCashier ?? '')}
          onValueChange={(v) => onChange((prev) => ({ ...prev, idCashier: Number(v) }))}
        >
          <SelectTrigger className="w-full h-7 text-xs">
            <SelectValue placeholder="Cashier" />
          </SelectTrigger>
          <SelectContent>
            {cashierResources.map((r) => (
              <SelectItem key={r.idResources} value={r.idResources.toString()}>
                {r.resourceName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ),
    },
    {
      key: 'idPaid',
      header: 'Date Paid',
      headerClassName: 'text-left w-[110px]',
      renderView: (row) => (row.idPaid ? formatIDDDateShort(row.idPaid) : '—'),
      renderEdit: (data, onChange) => (
        /* Select for  Date Paid (inline edit) */
        <Select
          value={String(data.idPaid ?? '')}
          onValueChange={(v) => onChange((prev) => ({ ...prev, idPaid: Number(v) }))}
        >
          <SelectTrigger className="w-full h-7 text-xs">
            <SelectValue placeholder="Date Paid" />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            {idMainData.map((item) => (
              <SelectItem key={item.IDDate} value={item.IDDate.toString()}>
                {item.SDate}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ),
    },
    {
      key: 'description',
      header: 'Description',
      renderView: (row) => row.description,
      renderEdit: (data, onChange) => (
        /* Input for  Description (inline edit) */
        <Input
          className="w-full h-7 text-xs"
          value={data.description ?? ''}
          onChange={(e) => onChange((prev) => ({ ...prev, description: e.target.value }))}
        />
      ),
    },
    {
      key: 'paid',
      header: 'Paid',
      headerClassName: 'text-right w-[110px]',
      cellClassName: 'text-right tabular-nums',
      renderView: (row) => formatDecimal(row.paid),
      renderEdit: (data, onChange) => (
        /* AibInputNoSpin for  Paid (inline edit) */
        <AibInputNoSpin
          className="w-full h-7 text-xs text-right"
          value={data.paid ?? 0}
          onChange={(val) => onChange((prev) => ({ ...prev, paid: val }))}
        />
      ),
    },
  ]

  return (
    <>
      {/* AibTable for  Debit Payments (inline edit + add) */}
      <AibTable<CapDebitPaymentDetailDTO>
        columns={paymentColumns}
        data={payments}
        getRowKey={(row) => row.idDebitPayment}
        editingKey={editingId}
        editData={editData}
        onEditDataChange={setEditData}
        onStartEdit={handleStartEdit}
        onSaveEdit={handleSaveEdit}
        onCancelEdit={handleCancelEdit}
        isAdding={isAdding}
        addData={addData}
        onAddDataChange={setAddData}
        onStartAdd={handleStartAdd}
        onSaveNew={handleSaveNew}
        onCancelAdd={handleCancelAdd}
        onDeleteRow={(row) => setDeleteConfirmId(row.idDebitPayment)}
        deleteConfirmKey={deleteConfirmId}
        onConfirmDelete={handleConfirmDelete}
        onCancelDelete={() => setDeleteConfirmId(null)}
        emptyMessage="No payments"
        addButtonText="+ Add Payment"
      />
    </>
  )
}

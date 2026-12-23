//#region apps/web/src/features/Cap/CapCredit/CapCreditIncome/CapCreditIncomeTable.tsx
/**
 * CapCreditIncomeTable — Inline-editable Credit Income table for Cap_Credit.
 *
 * Single AibTable: add via the "+ Add Income" row and edit any row in place
 * (IDD / Cashier / Date Paid / Description / Amount) saved via
 * createCapCreditIncome / updateCapCreditIncome, plus inline delete
 * confirmation. No separate add-row form.
 *
 * Disabled entirely until the master Cap_Credit record is saved (savedCreditId != null).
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
  createCapCreditIncome,
  deleteCapCreditIncome,
  updateCapCreditIncome,
} from '@/features/Cap/Cap.api'
import type {
  CapCreditIncomeDetailDTO,
  UpdateCapCreditIncomeInput,
} from '@/features/Cap/Cap.types'

// -- Helpers --------

function parseNum(v: unknown): number {
  return Number(String(v ?? '').replace(/,/g, '')) || 0
}

// -- Props --------

interface CapCreditIncomeTableProps {
  savedCreditId: number | null
  incomes: CapCreditIncomeDetailDTO[]
  workingIdd: number
  idPaid: number
  idCashier: number
  cashierResources: ComResourceDTO[]
  idMainData: AibDate[]
  /** Reload payment/income lines for the saved master. */
  onReload: (idCredit: number) => Promise<void>
  /** Notify parent that day totals changed (after add/edit/delete). */
  onChanged: () => void
  /** Surface an error message in the parent form. */
  onError: (message: string) => void
}

// -- Component --------

export function CapCreditIncomeTable({
  savedCreditId,
  incomes,
  workingIdd,
  idPaid,
  idCashier,
  cashierResources,
  idMainData,
  onReload,
  onChanged,
  onError,
}: CapCreditIncomeTableProps) {
  const user = useAuthStore((s) => s.user)
  const disabledLines = savedCreditId === null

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
      idd: workingIdd,
      idCashier: idCashier || user?.idCashier || 0,
      idPaid: idPaid || workingIdd,
      description: '',
      creditIncome: 0,
    })
    setIsAdding(true)
  }

  // -- Add row: save (POST the income line) --------
  const handleSaveNew = async () => {
    if (savedCreditId === null) return
    const d = addData
    if (parseNum(d.creditIncome) === 0) {
      onError('Enter a non-zero income amount')
      return
    }
    try {
      setSaving(true)
      onError('')
      await createCapCreditIncome({
        idCredit: savedCreditId,
        idd: Number(d.idd) || workingIdd,
        idPaid: Number(d.idPaid) || idPaid,
        idLogin: user?.idLogin ?? user?.id ?? 1,
        idCashier: Number(d.idCashier) || idCashier,
        description: d.description || '—',
        creditIncome: parseNum(d.creditIncome),
      })
      setIsAdding(false)
      setAddData({})
      await onReload(savedCreditId)
      onChanged()
      toast.success('Saved successfully')
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to create income line')
      console.error('Error creating income:', err)
    } finally {
      setSaving(false)
    }
  }

  const handleCancelAdd = () => {
    setIsAdding(false)
    setAddData({})
  }

  // -- Inline edit: start (copies row into working state) --------
  const handleStartEdit = (row: CapCreditIncomeDetailDTO) => {
    setEditingId(row.idCreditIncome)
    setEditData({
      idd: row.idd,
      idCashier: row.idCashier,
      idPaid: row.idPaid,
      description: row.description,
      creditIncome: row.creditIncome,
    })
    setDeleteConfirmId(null)
  }

  // -- Inline edit: save (PATCH the income line) --------
  const handleSaveEdit = async () => {
    if (editingId === null || savedCreditId === null) return
    const d = editData
    if (parseNum(d.creditIncome) === 0) {
      onError('Enter a non-zero income amount')
      return
    }
    try {
      setSaving(true)
      onError('')
      const patch: UpdateCapCreditIncomeInput = {
        idd: Number(d.idd) || workingIdd,
        idPaid: Number(d.idPaid) || idPaid,
        idCashier: Number(d.idCashier) || idCashier,
        description: d.description || '—',
        creditIncome: parseNum(d.creditIncome),
      }
      await updateCapCreditIncome(editingId, patch)
      setEditingId(null)
      setEditData({})
      await onReload(savedCreditId)
      onChanged()
      toast.success('Saved successfully')
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update income line')
      console.error('Error updating income:', err)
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
    if (deleteConfirmId === null || savedCreditId === null) return
    const id = deleteConfirmId
    setDeleteConfirmId(null)
    try {
      setSaving(true)
      await deleteCapCreditIncome(id)
      await onReload(savedCreditId)
      onChanged()
      toast.success('Deleted')
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to delete income')
    } finally {
      setSaving(false)
    }
  }

  // -- Editable columns --------
  const incomeColumns: AibTableColumn<CapCreditIncomeDetailDTO>[] = [
    {
      key: 'idd',
      header: 'IDD',
      headerClassName: 'text-left w-[110px]',
      renderView: (row) => row.iddFormatted || (row.idd ? formatIDDDateShort(row.idd) : '—'),
      renderEdit: (data) => (
        /* IDD (read-only in edit mode) */
        <span className="text-xs whitespace-nowrap">
          {data.idd ? formatIDDDateShort(Number(data.idd)) : '—'}
        </span>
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
      key: 'creditIncome',
      header: 'Amount',
      headerClassName: 'text-right w-[110px]',
      cellClassName: 'text-right tabular-nums',
      renderView: (row) => formatDecimal(row.creditIncome),
      renderEdit: (data, onChange) => (
        /* AibInputNoSpin for  Amount (inline edit) */
        <AibInputNoSpin
          className="w-full h-7 text-xs text-right"
          value={data.creditIncome ?? 0}
          onChange={(val) => onChange((prev) => ({ ...prev, creditIncome: val }))}
        />
      ),
    },
  ]

  return (
    <>
      <h4 className="text-xs font-semibold mb-2">Income From Credit{disabledLines && <span className="text-muted-foreground font-normal">(save master first)</span>}</h4>
      {/* AibTable for  Income From Credit (inline edit + add) */}
      <AibTable<CapCreditIncomeDetailDTO>
        columns={incomeColumns}
        data={incomes}
        getRowKey={(row) => row.idCreditIncome}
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
        onDeleteRow={(row) => setDeleteConfirmId(row.idCreditIncome)}
        deleteConfirmKey={deleteConfirmId}
        onConfirmDelete={handleConfirmDelete}
        onCancelDelete={() => setDeleteConfirmId(null)}
        emptyMessage="No income"
        addButtonText="+ Add Income"
      />
    </>
  )
}

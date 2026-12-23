//#region apps/web/src/features/Cap/CapDebit/CapDebitExpense/CapDebitExpenseTable.tsx
/**
 * CapDebitExpenseTable — Inline-editable Debit Expense table for Cap_Debit.
 *
 * Single AibTable: add via the "+ Add Expense" row and edit any row in place
 * (IDD / Cashier / Date Paid / Description / DebitExpense) saved via
 * createCapDebitExpense / updateCapDebitExpense, plus inline delete
 * confirmation. No separate add-row form.
 *
 * IDD is read-only in edit mode (defaults from the master's IDD on add).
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
  createCapDebitExpense,
  deleteCapDebitExpense,
  updateCapDebitExpense,
} from '@/features/Cap/Cap.api'
import type {
  CapDebitExpenseDetailDTO,
  UpdateCapDebitExpenseInput,
} from '@/features/Cap/Cap.types'

// -- Helpers --------

function parseNum(v: unknown): number {
  return Number(String(v ?? '').replace(/,/g, '')) || 0
}

// -- Props --------

interface CapDebitExpenseTableProps {
  savedDebitId: number | null
  expenses: CapDebitExpenseDetailDTO[]
  workingIdd: number
  idPaid: number
  idCashier: number
  cashierResources: ComResourceDTO[]
  idMainData: AibDate[]
  /** Reload expense/payment lines for the saved master. */
  onReload: (idDebit: number) => Promise<void>
  /** Notify parent that day totals changed (after add/edit/delete). */
  onChanged: () => void
  /** Surface an error message in the parent form. */
  onError: (message: string) => void
}

// -- Component --------

export function CapDebitExpenseTable({
  savedDebitId,
  expenses,
  workingIdd,
  idPaid,
  idCashier,
  cashierResources,
  idMainData,
  onReload,
  onChanged,
  onError,
}: CapDebitExpenseTableProps) {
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
      idd: workingIdd,
      idCashier: idCashier || user?.idCashier || 0,
      idPaid: idPaid || workingIdd,
      description: '',
      debitExpense: 0,
    })
    setIsAdding(true)
  }

  // -- Add row: save (POST the expense line) --------
  const handleSaveNew = async () => {
    if (savedDebitId === null) return
    const d = addData
    if (parseNum(d.debitExpense) === 0) {
      onError('Enter a non-zero expense amount')
      return
    }
    try {
      setSaving(true)
      onError('')
      await createCapDebitExpense({
        idDebit: savedDebitId,
        idd: Number(d.idd) || workingIdd,
        idPaid: Number(d.idPaid) || idPaid,
        idLogin: user?.idLogin ?? user?.id ?? 1,
        idCashier: Number(d.idCashier) || idCashier,
        description: d.description || '—',
        debitExpense: parseNum(d.debitExpense),
      })
      setIsAdding(false)
      setAddData({})
      await onReload(savedDebitId)
      onChanged()
      toast.success('Saved successfully')
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to create expense line')
      console.error('Error creating expense:', err)
    } finally {
      setSaving(false)
    }
  }

  const handleCancelAdd = () => {
    setIsAdding(false)
    setAddData({})
  }

  // -- Inline edit: start (copies row into working state) --------
  const handleStartEdit = (row: CapDebitExpenseDetailDTO) => {
    setEditingId(row.idDebitExpense)
    setEditData({
      idd: row.idd,
      idCashier: row.idCashier,
      idPaid: row.idPaid,
      description: row.description,
      debitExpense: row.debitExpense,
    })
    setDeleteConfirmId(null)
  }

  // -- Inline edit: save (PATCH the expense line) --------
  const handleSaveEdit = async () => {
    if (editingId === null || savedDebitId === null) return
    const d = editData
    if (parseNum(d.debitExpense) === 0) {
      onError('Enter a non-zero expense amount')
      return
    }
    try {
      setSaving(true)
      onError('')
      const patch: UpdateCapDebitExpenseInput = {
        idPaid: Number(d.idPaid) || idPaid,
        idCashier: Number(d.idCashier) || idCashier,
        description: d.description || '—',
        debitExpense: parseNum(d.debitExpense),
      }
      await updateCapDebitExpense(editingId, patch)
      setEditingId(null)
      setEditData({})
      await onReload(savedDebitId)
      onChanged()
      toast.success('Saved successfully')
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update expense line')
      console.error('Error updating expense:', err)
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
      await deleteCapDebitExpense(id)
      await onReload(savedDebitId)
      onChanged()
      toast.success('Deleted')
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to delete expense')
    } finally {
      setSaving(false)
    }
  }

  // -- Editable columns --------
  const expenseColumns: AibTableColumn<CapDebitExpenseDetailDTO>[] = [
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
      key: 'debitExpense',
      header: 'DebitExpense',
      headerClassName: 'text-right w-[110px]',
      cellClassName: 'text-right tabular-nums',
      renderView: (row) => formatDecimal(row.debitExpense),
      renderEdit: (data, onChange) => (
        /* AibInputNoSpin for  DebitExpense (inline edit) */
        <AibInputNoSpin
          className="w-full h-7 text-xs text-right"
          value={data.debitExpense ?? 0}
          onChange={(val) => onChange((prev) => ({ ...prev, debitExpense: val }))}
        />
      ),
    },
  ]

  return (
    <>
      {/* AibTable for  Debit Expenses (inline edit + add) */}
      <AibTable<CapDebitExpenseDetailDTO>
        columns={expenseColumns}
        data={expenses}
        getRowKey={(row) => row.idDebitExpense}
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
        onDeleteRow={(row) => setDeleteConfirmId(row.idDebitExpense)}
        deleteConfirmKey={deleteConfirmId}
        onConfirmDelete={handleConfirmDelete}
        onCancelDelete={() => setDeleteConfirmId(null)}
        emptyMessage="No expenses"
        addButtonText="+ Add Expense"
      />
    </>
  )
}

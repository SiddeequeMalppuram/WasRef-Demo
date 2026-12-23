//#region web/src/features/Work/WorkOrder/Lap/LapWorkOrderExpand/LapWorkOrderExpandSub/LapWorkOrderExpandSubExpense.tsx
/**
 * LapWorkOrderExpandSubExpense — Inline expenses editor for one work sub item.
 * Renders the AibTable (Supplier | Description | Expense | Paid) with inline edit / add rows
 * and delete confirmation; all persistence is delegated to the parent via callbacks.
 *
 * Hierarchy:
 *   Work Sub Expenses table (AibTable)
 *     ├─ Column Supplier    → view text | edit AibComboSupplier
 *     ├─ Column Description → view text | edit AibInputProper
 *     ├─ Column Expense     → view amount | edit AibInputNoSpin
 *     └─ Column Paid        → view amount | edit AibInputNoSpin
 *   + built-in add row (same four columns) and delete confirmation
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useState } from 'react'
import { AibInputNoSpin, AibInputProper } from '@/core/AibComponents/AibInput'
import { AibComboSupplier, type AibComboSupplierOption } from '@/core/AibComponents/AibCombobox'
import { AibTable, type AibTableColumn } from '@/core/AibComponents/AibTable'
import type { WorkWorkSubExpenseDTO } from '../../../../Work.types'
import type { ComSupplierDTO } from '../../../../../Com/Supplier/Supplier.types'
import { formatDecimal } from '@/core/lib/Aib.utils'

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface LapWorkOrderExpandSubExpenseProps {
  idWork: number
  idd: number
  idPaid: number
  subExpenses: WorkWorkSubExpenseDTO[]
  suppliers: ComSupplierDTO[]
  onUpdateWorkWorkSubExpense: (id: number, data: any) => void
  onCreateWorkWorkSubExpense: (data: any) => void
  onDeleteWorkWorkSubExpense: (id: number) => void
}

// -------------------------------------------------------------------------------
// -- LapWorkOrderExpandSubExpense -----------------------------------------------
// -------------------------------------------------------------------------------

export function LapWorkOrderExpandSubExpense({
  idWork,
  idd,
  idPaid,
  subExpenses,
  suppliers,
  onUpdateWorkWorkSubExpense,
  onCreateWorkWorkSubExpense,
  onDeleteWorkWorkSubExpense,
}: LapWorkOrderExpandSubExpenseProps) {
  // -----------------------------------------------------------------------------
  // -- Local state: edit / add expense ------------------------------------------
  // -----------------------------------------------------------------------------

  const [expenseEditingId, setExpenseEditingId] = useState<number | null>(null)
  const [expenseEditData, setExpenseEditData] = useState<any>({})
  const [isAddingExpense, setIsAddingExpense] = useState(false)
  const [newExpenseData, setNewExpenseData] = useState<any>({})

  // -----------------------------------------------------------------------------
  // -- Options: suppliers -------------------------------------------------------
  // -----------------------------------------------------------------------------

  // Supplier options for the combobox
  const supplierOptions: AibComboSupplierOption[] = suppliers.map((s) => ({
    value: s.idSupplier,
    label: s.supplierName || `${s.firstName ?? ''} ${s.lastName ?? ''}`.trim() || `#${s.idSupplier}`,
    data: {
      idSupplier: s.idSupplier,
      supplierName: s.supplierName,
      firstName: s.firstName,
      lastName: s.lastName,
      phone1: s.phone1,
      phone2: s.phone2,
      city: s.city,
      address: s.address,
      trn: s.trn,
    },
  }))

  // -----------------------------------------------------------------------------
  // -- Columns ------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const columns: AibTableColumn<WorkWorkSubExpenseDTO>[] = [
    {
      key: 'supplier',
      header: 'Supplier',
      renderView: (expense) => {
        const opt = supplierOptions.find((o) => o.value === expense.idSupplier)
        return opt?.label || `#${expense.idSupplier}`
      },
      renderEdit: (editData, onChange) => (
        // AibComboSupplier for  Supplier Edit row
        <AibComboSupplier
          className="w-full min-w-[150px]"
          value={editData.idSupplier}
          options={supplierOptions}
          onChange={(val) => onChange((prev: any) => ({ ...prev, idSupplier: val }))}
        />
      ),
    },
    {
      key: 'description',
      header: 'Description',
      renderView: (expense) => expense.expDescription || '-',
      renderEdit: (editData, onChange) => (
        // AibInputProper for  Description
        <AibInputProper
          className="w-full h-6 text-xs"
          placeholder="Expense Description..."
          value={editData.expDescription ?? ''}
          onChange={(e) => onChange((prev: any) => ({ ...prev, expDescription: e.target.value }))}
        />
      ),
    },
    {
      key: 'expense',
      header: 'Expense',
      headerClassName: 'text-right w-24',
      cellClassName: 'text-right',
      renderView: (expense) => formatDecimal(expense.work_Exp),
      renderEdit: (editData, onChange) => (
        // AibInputNoSpin for  Expense
        <AibInputNoSpin
          className="w-20 h-6 text-xs text-right"
          value={editData.work_Exp ?? 0}
          onChange={(val) => onChange((prev: any) => ({ ...prev, work_Exp: val }))}
        />
      ),
    },
    {
      key: 'paid',
      header: 'Paid',
      headerClassName: 'text-right w-24',
      cellClassName: 'text-right',
      renderView: (expense) => formatDecimal(expense.work_ExpPaid),
      renderEdit: (editData, onChange) => (
        // AibInputNoSpin for  Paid
        <AibInputNoSpin
          className="w-20 h-6 text-xs text-right"
          value={editData.work_ExpPaid ?? 0}
          onChange={(val) => onChange((prev: any) => ({ ...prev, work_ExpPaid: val }))}
        />
      ),
    },
  ]

  // -----------------------------------------------------------------------------
  // -- Handlers: edit / add -----------------------------------------------------
  // -----------------------------------------------------------------------------

  const handleExpenseStartEdit = (expense: WorkWorkSubExpenseDTO) => {
    setExpenseEditingId(expense.idWorkExpense)
    setExpenseEditData({ ...expense })
  }

  const handleExpenseCancelEdit = () => {
    setExpenseEditingId(null)
    setExpenseEditData({})
  }

  const handleExpenseSave = () => {
    if (expenseEditingId !== null) {
      onUpdateWorkWorkSubExpense(expenseEditingId, {
        idSupplier: expenseEditData.idSupplier,
        expDescription: expenseEditData.expDescription,
        work_Exp: expenseEditData.work_Exp,
        work_ExpPaid: expenseEditData.work_ExpPaid,
      })
    }
    setExpenseEditingId(null)
    setExpenseEditData({})
  }

  const handleExpenseCreate = () => {
    setIsAddingExpense(true)
    setNewExpenseData({
      idSupplier: 0,
      expDescription: '',
      work_Exp: 0,
      work_ExpPaid: 0,
    })
  }

  const handleExpenseSaveNew = () => {
    if (!newExpenseData.idSupplier) return
    onCreateWorkWorkSubExpense({
      idWork,
      idd,
      idPaid,
      idLogin: 0,
      idCashier: 10,
      idSupplier: newExpenseData.idSupplier,
      expDescription: newExpenseData.expDescription || '',
      work_Exp: newExpenseData.work_Exp ?? 0,
      work_ExpPaid: newExpenseData.work_ExpPaid ?? 0,
    })
    setIsAddingExpense(false)
    setNewExpenseData({})
  }

  const handleExpenseCancelAdd = () => {
    setIsAddingExpense(false)
    setNewExpenseData({})
  }

  // -----------------------------------------------------------------------------
  // -- Render -------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  return (
    /* ======================================================================== */
    /* Table — Work Sub Expenses (inline add / edit / delete)                    */
    /* ======================================================================== */
    /* AibTable for  Work Sub Expenses */
    <AibTable<WorkWorkSubExpenseDTO>
      columns={columns}
      data={subExpenses}
      getRowKey={(expense) => expense.idWorkExpense}
      editingKey={expenseEditingId}
      editData={expenseEditData}
      onEditDataChange={setExpenseEditData}
      onStartEdit={handleExpenseStartEdit}
      onSaveEdit={handleExpenseSave}
      onCancelEdit={handleExpenseCancelEdit}
      isAdding={isAddingExpense}
      addData={newExpenseData}
      onAddDataChange={setNewExpenseData}
      onStartAdd={handleExpenseCreate}
      onSaveNew={handleExpenseSaveNew}
      onCancelAdd={handleExpenseCancelAdd}
      onDeleteRow={(expense) => onDeleteWorkWorkSubExpense(expense.idWorkExpense)}
      emptyMessage="No Expenses"
      addButtonText="+ Add Expense"
    />
  )
}

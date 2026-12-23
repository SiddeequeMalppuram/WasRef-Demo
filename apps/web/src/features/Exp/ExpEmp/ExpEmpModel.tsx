//#region apps/web/src/features/Exp/ExpEmp/ExpEmpModel.tsx
/**
 * ExpEmpModel — Previous-records viewer for Exp_Employee with Add New / Edit options.
 *
 * Shows the ExpEmpTable (per-day aggregates) for the working IDD.
 * The master Employee panel and Salary / OverTime / Paid sub-panels are
 * toggled by buttons next to the IDD table (order Paid, OverTime, Salary,
 * Employee, all default collapsed).
 * (ExpEmployeeTable / ExpEmpSalaryModel / ExpEmpOverTimeModel)
 * for the selected day (selectedIdd).
 */
//#endregion

import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AibCardError } from '@/core/AibComponents/AibCard'
import { getExpEmployeesByDay, getExpEmployeeIDDs } from '../Exp.api'
import type { ExpEmployeeDetailDTO, ExpEmployeeIDDDTO } from '../Exp.types'
import { ExpEmployeeTable } from './ExpEmployee/ExpEmployeeTable'
import { ExpEmpTable } from './ExpEmpTable'
import { ExpEmployeeForm } from './ExpEmployee/ExpEmployeeForm'
import { ExpEmpSalaryModel } from './ExpEmpSalary/ExpEmpSalaryModel'
import { ExpEmpOverTimeModel } from './ExpEmpOverTime/ExpEmpOverTimeModel'
import { ExpEmpPaidModel } from './ExpEmpPaid/ExpEmpPaidModel'
import {
  TabExpEmpIddCardList,
  TabExpEmployeeCardList,
  TabExpEmployeeFormSheet,
} from '../TabExp'

// -- Props --------

interface ExpEmployeeModelProps {
  idd: number
  onSaved: () => void
  onClose: () => void
  /** Tab render path (ExpPage passes useIsTab()). */
  isTab?: boolean
}

// -- Component --------

export function ExpEmpModel({ idd, onSaved, onClose, isTab }: ExpEmployeeModelProps) {
  // Selected day — drives which day's Exp_Employee records are shown in ExpEmployeeTable
  // and which day ExpEmployeeForm operates on. Initialized from the panel's idd prop.
  const [selectedIdd, setSelectedIdd] = useState<number>(idd)

  // Keep selectedIdd in sync when the panel's idd prop changes (e.g. user idd swap while mounted)
  useEffect(() => {
    setSelectedIdd(idd)
  }, [idd])

  // Previous records for the selected day
  const [existing, setExisting] = useState<ExpEmployeeDetailDTO[]>([])

  // Per-day aggregate record for the current IDDate (single day from Com_Main.IDDate)
  const [iddRecords, setIddRecords] = useState<ExpEmployeeIDDDTO[]>([])
  const [activeIddId, setActiveIddId] = useState<number | null>(null)

  // UI state
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Form state — controls whether ExpEmployeeForm is shown and in which mode
  const [formOpen, setFormOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)

  // Paid / OverTime / Salary / Employee sub-panels — toggled by buttons next to the IDD table (all default collapsed)
  const [paidOpen, setPaidOpen] = useState(false)
  const [overTimeOpen, setOverTimeOpen] = useState(false)
  const [salaryOpen, setSalaryOpen] = useState(false)
  const [employeeOpen, setEmployeeOpen] = useState(false)

  // -- Load previous records on mount — single day (Com_Main.IDDate) --------
  const refreshExisting = useCallback(async () => {
    try {
      const [data, iddData] = await Promise.all([
        getExpEmployeesByDay(selectedIdd),
        getExpEmployeeIDDs(selectedIdd),
      ])
      setExisting(data)
      setIddRecords(iddData)
    } catch (err) {
      console.error('Failed to load previous employee records:', err)
      setError(err instanceof Error ? err.message : 'Failed to load previous employee records')
    }
  }, [selectedIdd])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    refreshExisting().finally(() => {
      if (!cancelled) setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [refreshExisting])

  // -- Add New: open form in new-entry mode (also opens the Employee panel if collapsed) --------
  const handleAddNew = () => {
    setEmployeeOpen(true)
    setEditId(null)
    setFormOpen(true)
  }

  // -- Select IDD aggregate row: highlight it and swap the detail table to that day --------
  const handleSelectIdd = (record: ExpEmployeeIDDDTO) => {
    setActiveIddId(record.idd)
    setSelectedIdd(record.idd)
  }

  // -- Edit: open form pre-loaded with the selected record --------
  const handleEdit = (record: ExpEmployeeDetailDTO) => {
    setEditId(record.idEmployee)
    setFormOpen(true)
  }

  // -- After a save from the form: refresh the table + notify parent --------
  const handleSaved = useCallback(() => {
    onSaved()
    refreshExisting()
  }, [onSaved, refreshExisting])

  // -- Close the form --------
  const handleClose = () => {
    setFormOpen(false)
    setEditId(null)
  }

  return (
    <div className="mt-1 mb-1 space-y-0 border-t pt-0">
      {/* AibCard for  Error */}
      {error && <AibCardError error={error} />}

      {isTab ? (
        /* Header for  Employee Expense (mobile: title row + full-width toggle row — no overlap) */
        <div className="bg-violet-50 border-b border-violet-100 px-1 py-1 space-y-1">
          {/* Title for  Employee Expense */}
          <div className="text-center text-base font-semibold text-slate-900">Employee Expense</div>
          {/* Toggle row: Paid | OverTime | Salary | Employee (solid = panel open) */}
          <div className="flex items-center gap-1">
            {/* Button for  Paid */}
            <button
              type="button"
              onClick={() => setPaidOpen((v) => !v)}
              aria-pressed={paidOpen}
              title="Toggle Paid panel for selected day"
              className={`flex-1 inline-flex h-9 items-center justify-center rounded-md border text-sm font-semibold transition-colors ${
                paidOpen
                  ? 'border-violet-600 bg-violet-600 text-white shadow-sm active:bg-violet-700'
                  : 'border-violet-300 bg-white text-violet-700 shadow-sm active:bg-violet-50'
              }`}
            >
              Paid
            </button>
            {/* Button for  OverTime */}
            <button
              type="button"
              onClick={() => setOverTimeOpen((v) => !v)}
              aria-pressed={overTimeOpen}
              title="Toggle OverTime panel for selected day"
              className={`flex-1 inline-flex h-9 items-center justify-center rounded-md border text-sm font-semibold transition-colors ${
                overTimeOpen
                  ? 'border-violet-600 bg-violet-600 text-white shadow-sm active:bg-violet-700'
                  : 'border-violet-300 bg-white text-violet-700 shadow-sm active:bg-violet-50'
              }`}
            >
              OverTime
            </button>
            {/* Button for  Salary */}
            <button
              type="button"
              onClick={() => setSalaryOpen((v) => !v)}
              aria-pressed={salaryOpen}
              title="Toggle Salary panel for selected day"
              className={`flex-1 inline-flex h-9 items-center justify-center rounded-md border text-sm font-semibold transition-colors ${
                salaryOpen
                  ? 'border-violet-600 bg-violet-600 text-white shadow-sm active:bg-violet-700'
                  : 'border-violet-300 bg-white text-violet-700 shadow-sm active:bg-violet-50'
              }`}
            >
              Salary
            </button>
            {/* Button for  Employee */}
            <button
              type="button"
              onClick={() => setEmployeeOpen((v) => !v)}
              aria-pressed={employeeOpen}
              title="Toggle Employee master panel for selected day"
              className={`flex-1 inline-flex h-9 items-center justify-center rounded-md border text-sm font-semibold transition-colors ${
                employeeOpen
                  ? 'border-violet-600 bg-violet-600 text-white shadow-sm active:bg-violet-700'
                  : 'border-violet-300 bg-white text-violet-700 shadow-sm active:bg-violet-50'
              }`}
            >
              Employee
            </button>
          </div>
        </div>
      ) : (
        /* Header: Employee Expense (centered) + Paid/OverTime/Salary/Employee toggles (left) */
        <div className="relative flex items-center h-8 rounded-md bg-violet-500/15 px-2">
          <div className="absolute left-0 flex items-center gap-1">
            {/* Button for  Paid */}
            <Button
              variant={paidOpen ? 'default' : 'outline'}
              size="sm"
              onClick={() => setPaidOpen((v) => !v)}
              title="Toggle Paid panel for selected day"
            >
              Paid
            </Button>
            {/* Button for  OverTime */}
            <Button
              variant={overTimeOpen ? 'default' : 'outline'}
              size="sm"
              onClick={() => setOverTimeOpen((v) => !v)}
              title="Toggle OverTime panel for selected day"
            >
              OverTime
            </Button>
            {/* Button for  Salary */}
            <Button
              variant={salaryOpen ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSalaryOpen((v) => !v)}
              title="Toggle Salary panel for selected day"
            >
              Salary
            </Button>
            {/* Button for  Employee */}
            <Button
              variant={employeeOpen ? 'default' : 'outline'}
              size="sm"
              onClick={() => setEmployeeOpen((v) => !v)}
              title="Toggle Employee master panel for selected day"
            >
              Employee
            </Button>
          </div>
          <span className="absolute left-1/2 -translate-x-1/2 text-sm font-semibold">
            Employee Expense
          </span>
        </div>
      )}
      {loading ? (
        <div className="flex items-center justify-center py-6">
          <div className="w-6 h-6 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : (
        <>
          {/* ExpEmpTable for  IDD Aggregates */}
          {isTab ? (
            /* TabExpEmpIddCardList for  IDD Aggregates */
            <TabExpEmpIddCardList
              records={iddRecords}
              activeId={activeIddId}
              onSelect={handleSelectIdd}
            />
          ) : (
            <ExpEmpTable
              records={iddRecords}
              activeId={activeIddId}
              onSelect={handleSelectIdd}
            />
          )}
          {/* Paid sub-panel (toggled next to IDD table) */}
          {paidOpen && (
            <ExpEmpPaidModel idd={selectedIdd} isTab={isTab} onSaved={handleSaved} />
          )}
          {/* OverTime sub-panel (toggled next to IDD table) */}
          {overTimeOpen && (
            <ExpEmpOverTimeModel idd={selectedIdd} isTab={isTab} onSaved={handleSaved} />
          )}
          {/* Salary sub-panel (toggled next to IDD table) */}
          {salaryOpen && (
            <ExpEmpSalaryModel idd={selectedIdd} isTab={isTab} onSaved={handleSaved} />
          )}
          {/* Employee sub-panel (toggled next to IDD table, default collapsed) */}
          {employeeOpen && (
            <div className="mt-1 mb-1 space-y-0 border border-violet-200 rounded-md p-2 bg-violet-50">
              {/* Header: Add New (left) + Employee (centered) */}
              <div className="relative flex items-center gap-2 px-1 py-1">
                {/* Button for  Add New */}
                <button
                  type="button"
                  onClick={handleAddNew}
                  title="Add a new employee expense"
                  className="inline-flex h-9 items-center gap-1 rounded-md border border-violet-300 bg-white px-2.5 text-sm font-semibold text-violet-700 shadow-sm active:bg-violet-50 transition-colors"
                >
                  <Plus className="w-4 h-4" /> Add New
                </button>
                {/* Title for  Employee */}
                <span className="absolute left-1/2 -translate-x-1/2 text-base font-semibold text-slate-900">
                  Employee
                </span>
              </div>
              {/* ExpEmployeeTable for  Previous Records */}
              {isTab ? (
                /* TabExpEmployeeCardList for  Previous Records */
                <TabExpEmployeeCardList
                  records={existing}
                  activeId={editId}
                  onSelect={handleEdit}
                />
              ) : (
                <ExpEmployeeTable
                  records={existing}
                  activeId={editId}
                  onSelect={handleEdit}
                />
              )}
            </div>
          )}
        </>
      )}

      {employeeOpen && formOpen && (
        isTab ? (
          /* TabExpEmployeeFormSheet for  Add New / Edit */
          <TabExpEmployeeFormSheet
            key={editId ?? 'new'}
            isOpen={formOpen}
            onClose={handleClose}
            idd={selectedIdd}
            initialId={editId}
            onSaved={handleSaved}
          />
        ) : (
          /* ExpEmployeeForm for  Add New / Edit */
          <ExpEmployeeForm
            key={editId ?? 'new'}
            idd={selectedIdd}
            initialEmployeeId={editId}
            onSaved={handleSaved}
            onClose={handleClose}
          />
        )
      )}
    </div>
  )
}

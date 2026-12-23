//#region apps/web/src/features/Exp/ExpEmp/ExpEmpSalary/ExpEmpSalaryModel.tsx
/**
 * ExpEmpSalaryModel — Previous-records viewer for Exp_EmpSalary with Add New / Edit options.
 *
 * Shows the ExpEmpSalaryTable of salary records for the working IDD.
 * "Add New" opens ExpEmpSalaryForm for a fresh entry.
 * Clicking a row opens ExpEmpSalaryForm pre-loaded with that record (edit mode).
 */
//#endregion

import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { AibCardError } from '@/core/AibComponents/AibCard'
import { getExpEmpSalariesByDay } from '../../Exp.api'
import type { ExpEmpSalaryDetailDTO } from '../../Exp.types'
import { ExpEmpSalaryTable } from './ExpEmpSalaryTable'
import { ExpEmpSalaryForm } from './ExpEmpSalaryForm'
import { TabExpSalaryCardList, TabExpSalaryFormSheet } from '../../TabExp'

// -- Props --------

interface ExpEmpSalaryModelProps {
  idd: number
  onSaved: () => void
  /** Tab render path (ExpPage passes useIsTab()). */
  isTab?: boolean
}

// -- Component --------

export function ExpEmpSalaryModel({ idd, onSaved, isTab }: ExpEmpSalaryModelProps) {
  // Previous records for the selected day
  const [existing, setExisting] = useState<ExpEmpSalaryDetailDTO[]>([])

  // UI state
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Form state — controls whether ExpEmpSalaryForm is shown and in which mode
  const [formOpen, setFormOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)

  // -- Load previous records on mount --------
  const refreshExisting = useCallback(async () => {
    try {
      const data = await getExpEmpSalariesByDay(idd)
      setExisting(data)
    } catch (err) {
      console.error('Failed to load previous salary records:', err)
      setError(err instanceof Error ? err.message : 'Failed to load previous salary records')
    }
  }, [idd])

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

  // -- Add New: open form in new-entry mode --------
  const handleAddNew = () => {
    setEditId(null)
    setFormOpen(true)
  }

  // -- Edit: open form pre-loaded with the selected record --------
  const handleEdit = (record: ExpEmpSalaryDetailDTO) => {
    setEditId(record.idEmpSalary)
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
    <div className="mt-1 mb-1 space-y-0 border rounded-md p-2 bg-muted/20">
      {/* AibCard for  Error */}
      {error && <AibCardError error={error} />}

      {/* Header: Add New (left) + Salary (centered) */}
      <div className="relative flex items-center gap-2 px-1 py-1">
        {/* Button for  Add New */}
        <button
          type="button"
          onClick={handleAddNew}
          title="Add a new salary record"
          className="inline-flex h-9 items-center gap-1 rounded-md border border-violet-300 bg-white px-2.5 text-sm font-semibold text-violet-700 shadow-sm active:bg-violet-50 transition-colors"
        >
          <Plus className="w-4 h-4" /> Add New
        </button>
        {/* Title for  Salary */}
        <span className="absolute left-1/2 -translate-x-1/2 text-base font-semibold text-slate-900">
          Salary
        </span>
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-6">
          <div className="w-6 h-6 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : (
        <>
          {/* ExpEmpSalaryTable for  Previous Records */}
          {isTab ? (
            /* TabExpSalaryCardList for  Previous Records */
            <TabExpSalaryCardList
              records={existing}
              activeId={editId}
              onSelect={handleEdit}
            />
          ) : (
            <ExpEmpSalaryTable
              records={existing}
              activeId={editId}
              onSelect={handleEdit}
            />
          )}
        </>
      )}

      {formOpen && (
        isTab ? (
          /* TabExpSalaryFormSheet for  Add New / Edit */
          <TabExpSalaryFormSheet
            key={editId ?? 'new'}
            isOpen={formOpen}
            onClose={handleClose}
            idd={idd}
            initialId={editId}
            onSaved={handleSaved}
          />
        ) : (
          /* ExpEmpSalaryForm for  Add New / Edit */
          <ExpEmpSalaryForm
            key={editId ?? 'new'}
            idd={idd}
            initialEmployeeId={editId}
            onSaved={handleSaved}
            onClose={handleClose}
          />
        )
      )}
    </div>
  )
}

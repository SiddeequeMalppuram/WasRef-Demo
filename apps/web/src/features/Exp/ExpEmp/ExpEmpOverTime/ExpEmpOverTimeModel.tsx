//#region apps/web/src/features/Exp/ExpEmp/ExpEmpOverTime/ExpEmpOverTimeModel.tsx
/**
 * ExpEmpOverTimeModel — Previous-records viewer for Exp_EmpOverTime with Add New / Edit options.
 *
 * Shows the ExpEmpOverTimeTable of overtime records for the working IDD.
 * "Add New" opens ExpEmpOverTimeForm for a fresh entry.
 * Clicking a row opens ExpEmpOverTimeForm pre-loaded with that record (edit mode).
 */
//#endregion

import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { AibCardError } from '@/core/AibComponents/AibCard'
import { getExpEmpOverTimesByDay } from '../../Exp.api'
import type { ExpEmpOverTimeDetailDTO } from '../../Exp.types'
import { ExpEmpOverTimeTable } from './ExpEmpOverTimeTable'
import { ExpEmpOverTimeForm } from './ExpEmpOverTimeForm'
import { TabExpOverTimeCardList, TabExpOverTimeFormSheet } from '../../TabExp'

// -- Props --------

interface ExpEmpOverTimeModelProps {
  idd: number
  onSaved: () => void
  /** Tab render path (ExpPage passes useIsTab()). */
  isTab?: boolean
}

// -- Component --------

export function ExpEmpOverTimeModel({ idd, onSaved, isTab }: ExpEmpOverTimeModelProps) {
  // Previous records for the selected day
  const [existing, setExisting] = useState<ExpEmpOverTimeDetailDTO[]>([])

  // UI state
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Form state — controls whether ExpEmpOverTimeForm is shown and in which mode
  const [formOpen, setFormOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)

  // -- Load previous records on mount --------
  const refreshExisting = useCallback(async () => {
    try {
      const data = await getExpEmpOverTimesByDay(idd)
      setExisting(data)
    } catch (err) {
      console.error('Failed to load previous overtime records:', err)
      setError(err instanceof Error ? err.message : 'Failed to load previous overtime records')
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
  const handleEdit = (record: ExpEmpOverTimeDetailDTO) => {
    setEditId(record.idEmpOverTime)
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

      {/* Header: Add New (left) + OverTime (centered) */}
      <div className="relative flex items-center gap-2 px-1 py-1">
        {/* Button for  Add New */}
        <button
          type="button"
          onClick={handleAddNew}
          title="Add a new overtime record"
          className="inline-flex h-9 items-center gap-1 rounded-md border border-violet-300 bg-white px-2.5 text-sm font-semibold text-violet-700 shadow-sm active:bg-violet-50 transition-colors"
        >
          <Plus className="w-4 h-4" /> Add New
        </button>
        {/* Title for  OverTime */}
        <span className="absolute left-1/2 -translate-x-1/2 text-base font-semibold text-slate-900">
          OverTime
        </span>
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-6">
          <div className="w-6 h-6 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : (
        <>
          {/* ExpEmpOverTimeTable for  Previous Records */}
          {isTab ? (
            /* TabExpOverTimeCardList for  Previous Records */
            <TabExpOverTimeCardList
              records={existing}
              activeId={editId}
              onSelect={handleEdit}
            />
          ) : (
            <ExpEmpOverTimeTable
              records={existing}
              activeId={editId}
              onSelect={handleEdit}
            />
          )}
        </>
      )}

      {formOpen && (
        isTab ? (
          /* TabExpOverTimeFormSheet for  Add New / Edit */
          <TabExpOverTimeFormSheet
            key={editId ?? 'new'}
            isOpen={formOpen}
            onClose={handleClose}
            idd={idd}
            initialId={editId}
            onSaved={handleSaved}
          />
        ) : (
          /* ExpEmpOverTimeForm for  Add New / Edit */
          <ExpEmpOverTimeForm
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

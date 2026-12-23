//#region apps/web/src/features/Exp/ExpEmp/ExpEmpPaid/ExpEmpPaidModel.tsx
/**
 * ExpEmpPaidModel — Previous-records viewer for Exp_EmpPaid with Add New / Edit options.
 *
 * Shows the ExpEmpPaidTable of paid records for the working IDD.
 * "Add New" opens ExpEmpPaidForm for a fresh entry.
 * Clicking a row opens ExpEmpPaidForm pre-loaded with that record (edit mode).
 */
//#endregion

import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { AibCardError } from '@/core/AibComponents/AibCard'
import { getExpEmpPaidsByDay } from '../../Exp.api'
import type { ExpEmpPaidDetailDTO } from '../../Exp.types'
import { ExpEmpPaidTable } from './ExpEmpPaidTable'
import { ExpEmpPaidForm } from './ExpEmpPaidForm'
import { TabExpPaidCardList, TabExpPaidFormSheet } from '../../TabExp'

// -- Props --------

interface ExpEmpPaidModelProps {
  idd: number
  onSaved: () => void
  /** Tab render path (ExpPage passes useIsTab()). */
  isTab?: boolean
}

// -- Component --------

export function ExpEmpPaidModel({ idd, onSaved, isTab }: ExpEmpPaidModelProps) {
  // Previous records for the selected day
  const [existing, setExisting] = useState<ExpEmpPaidDetailDTO[]>([])

  // UI state
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Form state — controls whether ExpEmpPaidForm is shown and in which mode
  const [formOpen, setFormOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)

  // -- Load previous records on mount --------
  const refreshExisting = useCallback(async () => {
    try {
      const data = await getExpEmpPaidsByDay(idd)
      setExisting(data)
    } catch (err) {
      console.error('Failed to load previous paid records:', err)
      setError(err instanceof Error ? err.message : 'Failed to load previous paid records')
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
  const handleEdit = (record: ExpEmpPaidDetailDTO) => {
    setEditId(record.idEmpPaid)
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

      {/* Header: Add New (left) + Paid (centered) */}
      <div className="relative flex items-center gap-2 px-1 py-1">
        {/* Button for  Add New */}
        <button
          type="button"
          onClick={handleAddNew}
          title="Add a new paid record"
          className="inline-flex h-9 items-center gap-1 rounded-md border border-violet-300 bg-white px-2.5 text-sm font-semibold text-violet-700 shadow-sm active:bg-violet-50 transition-colors"
        >
          <Plus className="w-4 h-4" /> Add New
        </button>
        {/* Title for  Paid */}
        <span className="absolute left-1/2 -translate-x-1/2 text-base font-semibold text-slate-900">
          Paid
        </span>
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-6">
          <div className="w-6 h-6 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : (
        /* ExpEmpPaidTable for  Previous Records */
        <div className="mt-0 p-0">
          {isTab ? (
            /* TabExpPaidCardList for  Previous Records */
            <TabExpPaidCardList
              records={existing}
              activeId={editId}
              onSelect={handleEdit}
            />
          ) : (
            <ExpEmpPaidTable
              records={existing}
              activeId={editId}
              onSelect={handleEdit}
            />
          )}
        </div>
      )}

      {formOpen && (
        isTab ? (
          /* TabExpPaidFormSheet for  Add New / Edit */
          <TabExpPaidFormSheet
            key={editId ?? 'new'}
            isOpen={formOpen}
            onClose={handleClose}
            idd={idd}
            initialId={editId}
            onSaved={handleSaved}
          />
        ) : (
          /* ExpEmpPaidForm for  Add New / Edit */
          <ExpEmpPaidForm
            key={editId ?? 'new'}
            idd={idd}
            initialEmployeePaidId={editId}
            onSaved={handleSaved}
            onClose={handleClose}
          />
        )
      )}
    </div>
  )
}

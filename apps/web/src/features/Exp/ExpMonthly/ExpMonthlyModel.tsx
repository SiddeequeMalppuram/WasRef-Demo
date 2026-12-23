//#region apps/web/src/features/Exp/ExpMonthly/ExpMonthlyModel.tsx
/**
 * ExpMonthlyModel — Month-based previous-records viewer for Exp_Monthly.
 *
 * Shows the ExpMonthlyTable of monthly masters for the working month
 * (derived from the selected IDDate's YYYYMM). "Add New" opens ExpMonthlyForm
 * for a fresh master; clicking a row opens the form pre-loaded (edit mode).
 */
//#endregion

import { useCallback, useEffect, useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AibCardError } from '@/core/AibComponents/AibCard'
import { getExpMonthlyByDay } from '../Exp.api'
import type { ExpMonthlyDetailDTO } from '../Exp.types'
import { ExpMonthlyCategory } from './ExpMonthlyCategory'
import { ExpMonthlyForm } from './ExpMonthlyForm'
import type { ExpMonthlyFormHandle } from './ExpMonthlyForm'
import { TabExpMonthlyFormSheet } from '../TabExp'

// -- Props --------

interface ExpMonthlyModelProps {
  idd: number
  onSaved: () => void
  onClose: () => void
  /** Tab render path (ExpPage passes useIsTab()). */
  isTab?: boolean
}

// -- Component --------

export function ExpMonthlyModel({ idd, onSaved, onClose, isTab }: ExpMonthlyModelProps) {
  // Previous master records for the working month
  const [existing, setExisting] = useState<ExpMonthlyDetailDTO[]>([])

  // UI state
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Category drill-down — selected category for the whole-month summary
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null)

  // Form state — controls whether ExpMonthlyForm is shown and in which mode
  const [formOpen, setFormOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const formRef = useRef<ExpMonthlyFormHandle>(null)

  // -- Load previous records on mount --------
  const refreshExisting = useCallback(async () => {
    try {
      const data = await getExpMonthlyByDay(idd)
      setExisting(data)
    } catch (err) {
      console.error('Failed to load previous monthly records:', err)
      setError(err instanceof Error ? err.message : 'Failed to load previous monthly records')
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

  // -- Add New: discard filter + open form in new-entry mode → focus Category (New) / change mode to new (if Edit) --------
  const handleAddNew = () => {
    const wasFiltered = selectedCategoryId !== null
    // Discard category drill-down first (show All Categories) as requested
    if (wasFiltered) setSelectedCategoryId(null)

    // Already in New mode
    if (formOpen && editId === null) {
      if (wasFiltered) {
        // Filter cleared → key new-Current → new-all remounts to blank Category, just focus after remount
        setTimeout(() => formRef.current?.focusCategory(), 250)
      } else {
        // Already on All → reset current new form (clear Rent etc.) and focus
        formRef.current?.newEntry()
        setTimeout(() => formRef.current?.focusCategory(), 100)
      }
      return
    }
    // If in Edit mode → change mode to new (remount via key: new-all) and focus Category (New)
    if (formOpen && editId !== null) {
      setEditId(null)
      setTimeout(() => formRef.current?.focusCategory(), 250)
      return
    }
    setEditId(null)
    setFormOpen(true)
  }

  // Auto-focus Category (New) when form switches to New mode (mount/remount)
  useEffect(() => {
    if (formOpen && editId === null) {
      const t = setTimeout(() => formRef.current?.focusCategory(), 200)
      return () => clearTimeout(t)
    }
  }, [formOpen, editId])

  // -- Edit: open form pre-loaded with the selected record --------
  const handleEdit = (record: ExpMonthlyDetailDTO) => {
    setEditId(record.idMonthly)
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

      {/* Header: Add New (left) + Monthly Expense (centered) */}
      <div className="relative flex items-center h-8 bg-emerald-500/15 px-0">
        {/* Button for  Add New */}
        <Button variant="outline" size="sm" onClick={handleAddNew} title="Add a new monthly expense">
          <Plus className="w-3 h-3 mr-1" /> Add New
        </Button>
        <span className="absolute left-1/2 -translate-x-1/2 text-sm font-semibold">
          Monthly Expense
        </span>
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-6">
          <div className="w-6 h-6 animate-spin border-4 border-emerald-600 border-t-transparent" />
        </div>
      ) : (
        /* ExpMonthlyCategory for  Whole-Month by Category + Drill into ExpMonthlyTable */
        <div className="mt-0 p-0">
          <ExpMonthlyCategory
            records={existing}
            activeId={editId}
            onSelect={handleEdit}
            selectedCategoryId={selectedCategoryId}
            onCategoryChange={setSelectedCategoryId}
            isTab={isTab}
          />
        </div>
      )}

      {formOpen && (
        isTab ? (
          /* TabExpMonthlyFormSheet for  Add New / Edit */
          <TabExpMonthlyFormSheet
            key={`${editId ?? 'new'}-${selectedCategoryId ?? 'all'}`}
            isOpen={formOpen}
            onClose={handleClose}
            idd={idd}
            initialId={editId}
            initialCategoryId={editId === null ? selectedCategoryId : null}
            onSaved={handleSaved}
          />
        ) : (
          /* ExpMonthlyForm for  Add New / Edit */
          <ExpMonthlyForm
            ref={formRef}
            key={`${editId ?? 'new'}-${selectedCategoryId ?? 'all'}`}
            idd={idd}
            initialMonthlyId={editId}
            initialCategoryId={editId === null ? selectedCategoryId : null}
            onSaved={handleSaved}
            onClose={handleClose}
          />
        )
      )}
    </div>
  )
}
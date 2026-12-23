//#region apps/web/src/features/Exp/ExpYearly/ExpYearlyModel.tsx
/**
 * ExpYearlyModel — Month-based previous-records viewer for Exp_Yearly.
 *
 * Shows the ExpYearlyTable of yearly masters for the working month
 * (derived from the selected IDDate's YYYYMM). "Add New" opens ExpYearlyForm
 * for a fresh master; clicking a row opens the form pre-loaded (edit mode).
 */
//#endregion

import { useCallback, useEffect, useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AibCardError } from '@/core/AibComponents/AibCard'
import { getExpYearlyByDay } from '../Exp.api'
import type { ExpYearlyDetailDTO } from '../Exp.types'
import { ExpYearlyCategory } from './ExpYearlyCategory'
import { ExpYearlyForm } from './ExpYearlyForm'
import type { ExpYearlyFormHandle } from './ExpYearlyForm'
import { TabExpYearlyFormSheet } from '../TabExp'

// -- Props --------

interface ExpYearlyModelProps {
  idd: number
  onSaved: () => void
  onClose: () => void
  /** Tab render path (ExpPage passes useIsTab()). */
  isTab?: boolean
}

// -- Component --------

export function ExpYearlyModel({ idd, onSaved, onClose, isTab }: ExpYearlyModelProps) {
  // Previous master records for the working month
  const [existing, setExisting] = useState<ExpYearlyDetailDTO[]>([])

  // UI state
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Category drill-down — selected category for the whole-month summary
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null)

  // Form state — controls whether ExpYearlyForm is shown and in which mode
  const [formOpen, setFormOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const formRef = useRef<ExpYearlyFormHandle>(null)

  // -- Load previous records on mount --------
  const refreshExisting = useCallback(async () => {
    try {
      const data = await getExpYearlyByDay(idd)
      setExisting(data)
    } catch (err) {
      console.error('Failed to load previous yearly records:', err)
      setError(err instanceof Error ? err.message : 'Failed to load previous yearly records')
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
  const handleEdit = (record: ExpYearlyDetailDTO) => {
    setEditId(record.idYearly)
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

      {/* Header: Add New (left) + Yearly Expense (centered) */}
      <div className="relative flex items-center h-8 bg-amber-500/15 px-0">
        {/* Button for  Add New */}
        <Button variant="outline" size="sm" onClick={handleAddNew} title="Add a new yearly expense">
          <Plus className="w-3 h-3 mr-1" /> Add New
        </Button>
        <span className="absolute left-1/2 -translate-x-1/2 text-sm font-semibold">
          Yearly Expense
        </span>
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-6">
          <div className="w-6 h-6 animate-spin border-4 border-amber-600 border-t-transparent" />
        </div>
      ) : (
        /* ExpYearlyCategory for  Whole-Month by Category + Drill into ExpYearlyTable */
        <div className="mt-0 p-0">
          <ExpYearlyCategory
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
          /* TabExpYearlyFormSheet for  Add New / Edit */
          <TabExpYearlyFormSheet
            key={`${editId ?? 'new'}-${selectedCategoryId ?? 'all'}`}
            isOpen={formOpen}
            onClose={handleClose}
            idd={idd}
            initialId={editId}
            initialCategoryId={editId === null ? selectedCategoryId : null}
            onSaved={handleSaved}
          />
        ) : (
          /* ExpYearlyForm for  Add New / Edit */
          <ExpYearlyForm
            ref={formRef}
            key={`${editId ?? 'new'}-${selectedCategoryId ?? 'all'}`}
            idd={idd}
            initialYearlyId={editId}
            initialCategoryId={editId === null ? selectedCategoryId : null}
            onSaved={handleSaved}
            onClose={handleClose}
          />
        )
      )}
    </div>
  )
}
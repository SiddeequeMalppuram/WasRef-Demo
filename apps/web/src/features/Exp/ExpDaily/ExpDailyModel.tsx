//#region apps/web/src/features/Exp/ExpDaily/ExpDailyModel.tsx
/**
 * ExpDailyModel — Previous-records viewer for Exp_Daily with Add New / Edit options.
 *
 * Shows the ExpDailyTable of daily expenses for the working IDD.
 * "Add New" opens ExpDailyForm for a fresh entry.
 * Clicking a row opens ExpDailyForm pre-loaded with that record (edit mode).
 */
//#endregion

import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AibCardError } from '@/core/AibComponents/AibCard'
import { getExpDailyByDay } from '../Exp.api'
import type { ExpDailyDetailDTO } from '../Exp.types'
import { ExpDailyTable } from './ExpDailyTable'
import { ExpDailyForm } from './ExpDailyForm'
import { TabExpDailyCardList, TabExpDailyFormSheet } from '../TabExp'

// -- Props --------

interface ExpDailyModelProps {
  idd: number
  onSaved: () => void
  onClose: () => void
  /** Tab render path (ExpPage passes useIsTab()). */
  isTab?: boolean
}

// -- Component --------

export function ExpDailyModel({ idd, onSaved, onClose, isTab }: ExpDailyModelProps) {
  // Previous records for the current idd
  const [existing, setExisting] = useState<ExpDailyDetailDTO[]>([])

  // UI state
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Form state — controls whether ExpDailyForm is shown and in which mode
  const [formOpen, setFormOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)

  // -- Load previous records on mount --------
  const refreshExisting = useCallback(async () => {
    try {
      const data = await getExpDailyByDay(idd)
      setExisting(data)
    } catch (err) {
      console.error('Failed to load previous daily records:', err)
      setError(err instanceof Error ? err.message : 'Failed to load previous daily records')
    }
  }, [idd])
  
  // 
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
  const handleEdit = (record: ExpDailyDetailDTO) => {
    setEditId(record.idDaily)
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

      {/* Header: Add New (left) + Daily Expense (centered) */}
      <div className="relative flex items-center h-8  bg-sky-500/15 px-0">
        {/* Button for  Add New */}
        <Button variant="outline" size="sm" onClick={handleAddNew} title="Add a new daily expense">
          <Plus className="w-3 h-3 mr-1" /> Add New
        </Button>
        <span className="absolute left-1/2 -translate-x-1/2 text-sm font-semibold">
          Daily Expense
        </span>
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-6">
          <div className="w-6 h-6 animate-spin border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : (
        /* ExpDailyTable for  Previous Records */
        <div className="mt-0 p-0">
          {isTab ? (
            /* TabExpDailyCardList for  Previous Records */
            <TabExpDailyCardList
              records={existing}
              activeId={editId}
              onSelect={handleEdit}
            />
          ) : (
            <ExpDailyTable
              records={existing}
              activeId={editId}
              onSelect={handleEdit}
            />
          )}
        </div>
      )}

      {formOpen && (
        isTab ? (
          /* TabExpDailyFormSheet for  Add New / Edit */
          <TabExpDailyFormSheet
            key={editId ?? 'new'}
            isOpen={formOpen}
            onClose={handleClose}
            idd={idd}
            initialDailyId={editId}
            onSaved={handleSaved}
          />
        ) : (
          /* ExpDailyForm for  Add New / Edit */
          <ExpDailyForm
            key={editId ?? 'new'}
            idd={idd}
            initialDailyId={editId}
            onSaved={handleSaved}
            onClose={handleClose}
          />
        )
      )}
    </div>
  )
}


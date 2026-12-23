//#region apps/web/src/features/Cap/CapExpense/CapExpenseModel.tsx
/**
 * CapExpenseModel — Previous-records viewer for Cap_Expense with Add New / Edit options.
 *
 * Shows the CapExpenseTable of expense expenses for the working IDD.
 * "Add New" opens CapExpenseForm for a fresh entry.
 * Clicking a row opens CapExpenseForm pre-loaded with that record (edit mode).
 */
//#endregion

import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AibCardError } from '@/core/AibComponents/AibCard'
import { getCapExpenseByDay } from '@/features/Cap/Cap.api'
import type { CapExpenseDetailDTO } from '@/features/Cap/Cap.types'
import { CapExpenseTable } from './CapExpenseTable'
import { CapExpenseForm } from './CapExpenseForm'

// -- Props --------

interface CapExpenseModelProps {
  idd: number
  onSaved: () => void
  onClose: () => void
}

// -- Component --------

export function CapExpenseModel({ idd, onSaved, onClose }: CapExpenseModelProps) {
  // Previous records for the current idd
  const [existing, setExisting] = useState<CapExpenseDetailDTO[]>([])

  // UI state
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Form state — controls whether CapExpenseForm is shown and in which mode
  const [formOpen, setFormOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)

  // -- Load previous records on mount --------
  const refreshExisting = useCallback(async () => {
    try {
      const data = await getCapExpenseByDay(idd)
      setExisting(data)
    } catch (err) {
      console.error('Failed to load previous expense records:', err)
      setError(err instanceof Error ? err.message : 'Failed to load previous expense records')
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
  const handleEdit = (record: CapExpenseDetailDTO) => {
    setEditId(record.idExpense)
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

      {/* Header: Add New (left) + Capital Expense (centered) */}
      <div className="relative flex items-center h-8 bg-sky-500/15 px-0">
        {/* Button for  Add New */}
        <Button variant="outline" size="sm" onClick={handleAddNew} title="Add a new capital expense">
          <Plus className="w-3 h-3 mr-1" /> Add New
        </Button>
        <span className="absolute left-1/2 -translate-x-1/2 text-sm font-semibold">Capital Expense</span>
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-6">
          <div className="w-6 h-6 animate-spin border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : (
        /* CapExpenseTable for  Previous Records */
        <div className="mt-0 p-0">
          <CapExpenseTable records={existing} activeId={editId} onSelect={handleEdit} />
        </div>
      )}

      {formOpen && (
        /* CapExpenseForm for  Add New / Edit */
        <CapExpenseForm
          key={editId ?? 'new'}
          idd={idd}
          initialExpenseId={editId}
          onSaved={handleSaved}
          onClose={handleClose}
        />
      )}
    </div>
  )
}

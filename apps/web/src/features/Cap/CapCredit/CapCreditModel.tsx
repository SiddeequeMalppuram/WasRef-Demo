//#region apps/web/src/features/Cap/CapCredit/CapCreditModel.tsx
/**
 * CapCreditModel — Previous-records viewer for Cap_Credit with Add New / Edit options.
 *
 * Shows the CapCreditTable of credit masters for the working IDD.
 * "Add New" opens CapCreditForm for a fresh entry.
 * Clicking a row opens CapCreditForm pre-loaded with that record (edit mode).
 */
//#endregion

import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AibCardError } from '@/core/AibComponents/AibCard'
import { getCapCreditByDay } from '@/features/Cap/Cap.api'
import type { CapCreditDetailDTO } from '@/features/Cap/Cap.types'
import { CapCreditTable } from './CapCreditTable'
import { CapCreditForm } from './CapCreditForm'

// -- Props --------

interface CapCreditModelProps {
  idd: number
  onSaved: () => void
  onClose: () => void
}

// -- Component --------

export function CapCreditModel({ idd, onSaved, onClose }: CapCreditModelProps) {
  // Previous records for the current idd
  const [existing, setExisting] = useState<CapCreditDetailDTO[]>([])

  // UI state
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Form state — controls whether CapCreditForm is shown and in which mode
  const [formOpen, setFormOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)

  // -- Load previous records on mount --------
  const refreshExisting = useCallback(async () => {
    try {
      const data = await getCapCreditByDay(idd)
      setExisting(data)
    } catch (err) {
      console.error('Failed to load previous credit records:', err)
      setError(err instanceof Error ? err.message : 'Failed to load previous credit records')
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
  const handleEdit = (record: CapCreditDetailDTO) => {
    setEditId(record.idCredit)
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

      {/* Header: Add New (left) + Capital Credit (centered) */}
      <div className="relative flex items-center h-8 bg-teal-500/15 px-0">
        {/* Button for  Add New */}
        <Button variant="outline" size="sm" onClick={handleAddNew} title="Add a new capital credit">
          <Plus className="w-3 h-3 mr-1" /> Add New
        </Button>
        <span className="absolute left-1/2 -translate-x-1/2 text-sm font-semibold">Capital Credit</span>
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-6">
          <div className="w-6 h-6 animate-spin border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : (
        /* CapCreditTable for  Previous Records */
        <div className="mt-0 p-0">
          <CapCreditTable records={existing} activeId={editId} onSelect={handleEdit} />
        </div>
      )}

      {formOpen && (
        /* CapCreditForm for  Add New / Edit */
        <CapCreditForm
          key={editId ?? 'new'}
          idd={idd}
          initialCreditId={editId}
          onSaved={handleSaved}
          onClose={handleClose}
        />
      )}
    </div>
  )
}

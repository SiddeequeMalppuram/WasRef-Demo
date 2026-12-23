//#region apps/web/src/features/Cap/CapDeposit/CapDepositModel.tsx
/**
 * CapDepositModel — Previous-records viewer for Cap_Deposit with Add New / Edit options.
 *
 * Shows the CapDepositTable of deposits for the working IDD.
 * "Add New" opens CapDepositForm for a fresh entry (focus lands on the form's Resources).
 * Clicking a row opens CapDepositForm pre-loaded with that record (edit mode).
 */
//#endregion

import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AibCardError } from '@/core/AibComponents/AibCard'
import { getCapDepositByDay } from '@/features/Cap/Cap.api'
import type { CapDepositDetailDTO } from '@/features/Cap/Cap.types'
import { CapDepositTable } from './CapDepositTable'
import { CapDepositForm } from './CapDepositForm'

// -- Props --------

interface CapDepositModelProps {
  idd: number
  onSaved: () => void
  onClose: () => void
}

// -- Component --------

export function CapDepositModel({ idd, onSaved, onClose }: CapDepositModelProps) {
  // Previous records for the current idd
  const [existing, setExisting] = useState<CapDepositDetailDTO[]>([])

  // UI state
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Form state — controls whether CapDepositForm is shown and in which mode
  const [formOpen, setFormOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)

  // -- Load previous records on mount --------
  const refreshExisting = useCallback(async () => {
    try {
      const data = await getCapDepositByDay(idd)
      setExisting(data)
    } catch (err) {
      console.error('Failed to load previous deposit records:', err)
      setError(err instanceof Error ? err.message : 'Failed to load previous deposit records')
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
  const handleEdit = (record: CapDepositDetailDTO) => {
    setEditId(record.idDeposit)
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

      {/* Header: Add New (left) + Capital Deposit (centered) */}
      <div className="relative flex items-center h-8 bg-emerald-500/15 px-0">
        {/* Button for  Add New */}
        <Button variant="outline" size="sm" onClick={handleAddNew} title="Add a new capital deposit">
          <Plus className="w-3 h-3 mr-1" /> Add New
        </Button>
        <span className="absolute left-1/2 -translate-x-1/2 text-sm font-semibold">Capital Deposit</span>
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-6">
          <div className="w-6 h-6 animate-spin border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : (
        /* CapDepositTable for  Previous Records */
        <div className="mt-0 p-0">
          <CapDepositTable records={existing} activeId={editId} onSelect={handleEdit} />
        </div>
      )}

      {formOpen && (
        /* CapDepositForm for  Add New / Edit */
        <CapDepositForm
          key={editId ?? 'new'}
          idd={idd}
          initialDepositId={editId}
          onSaved={handleSaved}
          onClose={handleClose}
        />
      )}
    </div>
  )
}

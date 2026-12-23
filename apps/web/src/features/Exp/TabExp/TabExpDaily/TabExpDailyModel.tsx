//#region apps/web/src/features/Exp/TabExp/TabExpDaily/TabExpDailyModel.tsx
/**
 * TabExpDailyModel — self-contained mobile (Tab) daily-expense panel.
 *
 * Independent of ExpDailyModel / TabExpDailyCardList / TabExpDailyFormSheet:
 * owns its own state and hosts the two split regions —
 * TabExpDailyList (previous-record cards) and TabExpDailyForm (add/edit bottom sheet).
 *
 * Hierarchy:
 *   Daily Expense
 *     ├─ Header       → Add New (left) + Daily Expense (centered) + optional Close (right)
 *     ├─ List         → TabExpDailyList (one card per Exp_Daily master — see TabExpDailyList.tsx)
 *     └─ Form         → TabExpDailyForm (add/edit bottom sheet — see TabExpDailyForm.tsx)
 *
 * Numbers: Gross = Amount + VatAmt; Net = Gross - Disc (= Total); Balance = Net - Paid (client-computed).
 * No delete actions (desktop-only).
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, Plus, X } from 'lucide-react'
import { getExpDailyByDay } from '../../Exp.api'
import type { ExpDailyDetailDTO } from '../../Exp.types'
import { TabExpDailyForm } from './TabExpDailyForm'
import { TabExpDailyList } from './TabExpDailyList'

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface TabExpDailyModelProps {
  /** Working IDDate (YYYYMMDD) whose daily expenses are shown. */
  idd: number
  /** Fired after a master or sub-item save so the parent refreshes its totals. */
  onSaved: () => void
  /** Optional close action rendered in the header. */
  onClose?: () => void
}

// -------------------------------------------------------------------------------
// -- TabExpDailyModel ------------------------------------------------------------
// -------------------------------------------------------------------------------

export function TabExpDailyModel({ idd, onSaved, onClose }: TabExpDailyModelProps) {
  // -----------------------------------------------------------------------------
  // -- State ---------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  // Previous records for the working IDD
  const [existing, setExisting] = useState<ExpDailyDetailDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Form state — whether the add/edit sheet is open and which record is being edited
  const [formOpen, setFormOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)

  // -----------------------------------------------------------------------------
  // -- Effects: load previous records for the working IDD ------------------------
  // -----------------------------------------------------------------------------

  const refreshExisting = useCallback(async () => {
    const data = await getExpDailyByDay(idd)
    setExisting(data)
  }, [idd])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    refreshExisting()
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load previous daily records')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [refreshExisting])

  // -----------------------------------------------------------------------------
  // -- Handlers: open / close form + post-save refresh ---------------------------
  // -----------------------------------------------------------------------------

  const handleAddNew = () => {
    setEditId(null)
    setFormOpen(true)
  }

  const handleEdit = (record: ExpDailyDetailDTO) => {
    setEditId(record.idDaily)
    setFormOpen(true)
  }

  const handleCloseForm = () => {
    setFormOpen(false)
    setEditId(null)
  }

  // After a master/sub-item save: notify the parent and reload the day's cards + totals
  const handleSaved = () => {
    onSaved()
    void refreshExisting()
  }

  // -----------------------------------------------------------------------------
  // -- Render --------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  return (
    <div className="mt-1 mb-1 space-y-0 border-t pt-0">
      {/* ======================================================================== */}
      {/* Error banner — previous-records load failure                             */}
      {/* ======================================================================== */}
      {/* AibCard for  Error */}
      {error && (
        <div
          className="flex items-center gap-2 rounded-md border border-destructive-bg bg-destructive-bg px-3 py-2 text-sm text-destructive"
        >
          {/* Icon for  Error */}
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* ======================================================================== */}
      {/* Header — Add New (left) + Daily Expense (centered) + optional Close      */}
      {/* ======================================================================== */}
      <div className="relative flex items-center gap-2 bg-sky-50 border-b border-sky-100 px-1 py-1">
        {/* Button for  Add New */}
        <button
          type="button"
          onClick={handleAddNew}
          className="inline-flex h-9 items-center gap-1 rounded-md border border-sky-300 bg-white px-2.5 text-sm font-semibold text-sky-700 shadow-sm active:bg-sky-50 transition-colors"
        >
          <Plus className="w-4 h-4" /> Add New
        </button>
        {/* Title for  Daily Expense */}
        <span className="absolute left-1/2 -translate-x-1/2 text-base font-semibold text-slate-900">
          Daily Expense
        </span>
        {onClose ? (
          /* Button for  Close */
          <button
            type="button"
            onClick={onClose}
            aria-label="Close daily expenses"
            className="ml-auto inline-flex h-9 items-center gap-1 rounded-md border border-gray-300 bg-white px-2.5 text-sm font-semibold text-gray-600 shadow-sm active:bg-gray-50 transition-colors"
          >
            <X className="w-4 h-4" /> Close
          </button>
        ) : null}
      </div>

      {/* ======================================================================== */}
      {/* List — previous-record cards (TabExpDailyList)                           */}
      {/* ======================================================================== */}
      <TabExpDailyList
        records={existing}
        loading={loading}
        editId={editId}
        onEdit={handleEdit}
      />

      {/* ======================================================================== */}
      {/* Form — add / edit bottom sheet (TabExpDailyForm)                         */}
      {/* ======================================================================== */}
      <TabExpDailyForm
        isOpen={formOpen}
        editId={editId}
        idd={idd}
        onClose={handleCloseForm}
        onSaved={handleSaved}
      />
    </div>
  )
}

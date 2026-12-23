//#region web/src/features/Work/WorkOrder/Tab/TabWorkOrderStageSheet.tsx
/**
 * TabWorkOrderStageSheet — Bottom sheet lookup editor for Work stages (add + rename).
 * Opened by double-tapping the Pencil in TabWorkOrderCard's Stage picker header; the
 * picker itself stays the single-tap value picker.
 * - Lists Work_Stage rows sorted by SortOrder then label.
 * - "Add" prepends a blank editable row (Enter saves, Escape cancels).
 * - Pencil turns an existing row into an inline Input with Check / Cancel.
 * - No delete here — destructive edits stay in the desktop WorkLookups editor.
 * - After every successful create/rename the sheet reloads the list and calls
 *   onChanged(stages) so the parent can refresh lookupData for the picker.
 *
 * Hierarchy:
 *   Sheet (bottom, max 92vh, scrollable, violet tint)
 *     ├─ Header   → Add button + "Work Stages" + count
 *     ├─ Feedback → AibCardError / AibCardSuccess
 *     ├─ List     → stage rows (label + Pencil, or Input + Check / Cancel)
 *     └─ Actions  → Close
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useEffect, useMemo, useRef, useState } from 'react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Input } from '@/components/ui/input'
import { AibCardError, AibCardSuccess } from '@/core/AibComponents/AibCard'
import { AibButtonPlusSM, AibButtonEditSM, AibButtonCheckSM, AibButtonXSM } from '@/core/AibComponents/AibButton'
import { createWorkStage, getWorkStages, updateWorkStage } from '../../Work.api'
import type { WorkStageDTO } from '../../Work.types'

// -------------------------------------------------------------------------------
// -- Constants ------------------------------------------------------------------
// -------------------------------------------------------------------------------

// `ionic-input-compact` (index.css) zeroes the inner vertical padding and the Ionic 44px
// min-height so the rename field matches the dense mobile rows.
const compactInputClass = 'ionic-input-compact h-8 min-h-0 w-full text-sm'

// -------------------------------------------------------------------------------
// -- Types ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface StageRow extends WorkStageDTO {
  editing?: boolean
  isNew?: boolean
  draft?: string
}

interface TabWorkOrderStageSheetProps {
  isOpen: boolean
  onClose: () => void
  /** Stage of the card whose picker opened the editor (highlighted + scrolled into view). */
  currentStageId?: number | null
  /** Fired after any create/rename with the refreshed stage list. */
  onChanged?: (stages: WorkStageDTO[]) => void
}

// -------------------------------------------------------------------------------
// -- TabWorkOrderStageSheet ------------------------------------------------------
// -------------------------------------------------------------------------------

export function TabWorkOrderStageSheet({
  isOpen,
  onClose,
  currentStageId = null,
  onChanged,
}: TabWorkOrderStageSheetProps) {
  // -----------------------------------------------------------------------------
  // -- Local state ---------------------------------------------------------------
  // -----------------------------------------------------------------------------

  // Rows loaded from the API (plus any inline new row while unsaved)
  const [rows, setRows] = useState<StageRow[]>([])

  // UI state
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  // Active-row element refs (for scroll-into-view of the picker's stage)
  const rowRefs = useRef<Record<number, HTMLDivElement | null>>({})
  // Success banner timer (cleared on unmount)
  const successTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // -----------------------------------------------------------------------------
  // -- Load stages on open -------------------------------------------------------
  // -----------------------------------------------------------------------------

  useEffect(() => {
    if (!isOpen) return
    let cancelled = false
    setLoading(true)
    setError(null)
    setSuccess(false)
    getWorkStages()
      .then((data) => {
        if (cancelled) return
        setRows(data)
      })
      .catch((err) => {
        if (cancelled) return
        console.error('Failed to load work stages:', err)
        setError(err instanceof Error ? err.message : 'Failed to load work stages')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [isOpen])

  // -----------------------------------------------------------------------------
  // -- Scroll the picker's stage into view once rows are loaded -------------------
  // -----------------------------------------------------------------------------

  useEffect(() => {
    if (!isOpen || currentStageId == null || loading) return
    const t = setTimeout(() => {
      rowRefs.current[currentStageId]?.scrollIntoView({ block: 'nearest' })
    }, 100)
    return () => clearTimeout(t)
  }, [isOpen, currentStageId, loading, rows])

  // -----------------------------------------------------------------------------
  // -- Clear the success timer on unmount ----------------------------------------
  // -----------------------------------------------------------------------------

  useEffect(() => () => {
    if (successTimer.current) clearTimeout(successTimer.current)
  }, [])

  // -----------------------------------------------------------------------------
  // -- Sorted rows: unsaved new rows first, then SortOrder / label ---------------
  // -----------------------------------------------------------------------------

  const sortedRows = useMemo(() => {
    const fresh = rows.filter((row) => row.isNew)
    const existing = rows
      .filter((row) => !row.isNew)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.label.localeCompare(b.label))
    return [...fresh, ...existing]
  }, [rows])

  // -----------------------------------------------------------------------------
  // -- Helpers -------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const flashSuccess = () => {
    setSuccess(true)
    if (successTimer.current) clearTimeout(successTimer.current)
    successTimer.current = setTimeout(() => setSuccess(false), 3000)
  }

  // Exit edit mode on every other row (single active editor at a time)
  const clearOtherEditors = (exceptId?: number) => {
    setRows((prev) =>
      prev.map((r) =>
        r.idStage !== exceptId && r.editing ? { ...r, editing: false, draft: undefined } : r
      )
    )
  }

  // -----------------------------------------------------------------------------
  // -- Handler: add a blank editable row at the top ------------------------------
  // -----------------------------------------------------------------------------

  const handleAdd = () => {
    setError(null)
    setSuccess(false)
    setRows((prev) => {
      const fresh: StageRow = {
        // Negative pseudo-id keeps the unsaved row from colliding with real Work_Stage ids
        idStage: -Date.now(),
        label: '',
        description: null,
        sortOrder: Math.max(0, ...prev.map((r) => r.sortOrder ?? 0)) + 1,
        editing: true,
        isNew: true,
        draft: '',
      }
      return [
        fresh,
        ...prev.map((r) => (r.editing ? { ...r, editing: false, draft: undefined } : r)),
      ]
    })
  }

  // -----------------------------------------------------------------------------
  // -- Handler: start renaming a row (Pencil) ------------------------------------
  // -----------------------------------------------------------------------------

  const handleStartEdit = (row: StageRow) => {
    if (row.isNew || row.editing) return
    setError(null)
    setSuccess(false)
    clearOtherEditors(row.idStage)
    setRows((prev) =>
      prev.map((r) =>
        r.idStage === row.idStage ? { ...r, editing: true, draft: r.label } : r
      )
    )
  }

  // -----------------------------------------------------------------------------
  // -- Handler: cancel editing (drops an unsaved new row) ------------------------
  // -----------------------------------------------------------------------------

  const handleCancelEdit = (row: StageRow) => {
    setError(null)
    if (row.isNew) {
      setRows((prev) => prev.filter((r) => r.idStage !== row.idStage))
      return
    }
    setRows((prev) =>
      prev.map((r) =>
        r.idStage === row.idStage ? { ...r, editing: false, draft: undefined } : r
      )
    )
  }

  // -----------------------------------------------------------------------------
  // -- Handler: save a row (create new or rename existing) -----------------------
  // -----------------------------------------------------------------------------

  const handleSave = async (row: StageRow) => {
    // Labels keep the operator's casing (acronyms must survive)
    const label = (row.draft ?? '').trim()
    if (!label) {
      setError('Stage label is required')
      return
    }
    try {
      setSaving(true)
      setError(null)
      if (row.isNew) {
        await createWorkStage({ label, description: null, sortOrder: row.sortOrder })
      } else {
        await updateWorkStage(row.idStage, { label })
      }
      // Reload the list so ordering matches the API
      const data = await getWorkStages()
      setRows(data)
      onChanged?.(data)
      flashSuccess()
    } catch (err) {
      console.error('Failed to save work stage:', err)
      setError(err instanceof Error ? err.message : 'Failed to save work stage')
    } finally {
      setSaving(false)
    }
  }

  // -----------------------------------------------------------------------------
  // -- Render --------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  return (
    /* Sheet for  Work Stages (add / rename) */
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent side="bottom" className="rounded-t-lg max-h-[92vh] overflow-y-auto bg-violet-50 px-3 pb-6 pt-2">
        {/* ======================================================================== */}
        {/* Header — add stage + title + count                                      */}
        {/* ======================================================================== */}
        {/* Card for  Sheet header */}
        <SheetHeader className="w-full">
          <div className="flex items-center gap-2 pr-6">
            {/* Button for  Add Stage */}
            <AibButtonPlusSM onClick={handleAdd} text="Add" size="sm" />
            {/* Label for  Work Stages title */}
            <SheetTitle className="text-base">Work Stages</SheetTitle>
            {/* Badge for  Stage count */}
            <span className="rounded-full bg-violet-600 px-2 py-0.5 text-xs font-bold tabular-nums text-white">
              {rows.filter((r) => !r.isNew).length}
            </span>
          </div>
          {/* Label for  Sheet hint */}
          <p className="text-left text-xs text-slate-500">
            Pencil renames a stage. New stages show up in the picker right away.
          </p>
        </SheetHeader>

        {/* ======================================================================== */}
        {/* Feedback — error / success cards                                        */}
        {/* ======================================================================== */}
        {/* AibCard for  Error */}
        {error && <AibCardError error={error} />}
        {/* AibCard for  Success */}
        {success && <AibCardSuccess message="Saved successfully" />}

        {/* ======================================================================== */}
        {/* List — stage rows (view | rename | new)                                 */}
        {/* ======================================================================== */}
        {/* Card for  Stage list */}
        <div className="mt-3 space-y-1.5">
          {loading ? (
            /* Card for  Loading state */
            <div className="flex items-center justify-center rounded-lg border border-violet-200 bg-white py-10">
              <div className="h-6 w-6 animate-spin rounded-full border-4 border-violet-600 border-t-transparent" />
            </div>
          ) : sortedRows.length === 0 ? (
            /* Card for  Empty state (no stages configured) */
            <div className="rounded-lg border border-violet-200 bg-white px-3 py-6 text-center text-sm text-slate-500">
              No stages yet. Tap Add to create the first one.
            </div>
          ) : (
            sortedRows.map((row) => {
              const isCurrent = !row.isNew && row.idStage === currentStageId
              return (
                /* Card for  Stage row */
                <div
                  key={row.idStage}
                  ref={(el) => { rowRefs.current[row.idStage] = el }}
                  className={`flex min-h-11 items-center gap-1 rounded-lg border px-2 py-1 ${
                    isCurrent ? 'border-violet-400 bg-violet-100' : 'border-violet-200 bg-white'
                  }`}
                >
                  {row.editing ? (
                    <>
                      {/* Input for  Stage label */}
                      <Input
                        autoFocus
                        value={row.draft ?? ''}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((r) =>
                              r.idStage === row.idStage ? { ...r, draft: e.target.value } : r
                            )
                          )
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            handleSave(row)
                          } else if (e.key === 'Escape') {
                            e.preventDefault()
                            handleCancelEdit(row)
                          }
                        }}
                        disabled={saving}
                        className={compactInputClass}
                      />
                      {/* Button for  Save Stage */}
                      <AibButtonCheckSM
                        onClick={() => handleSave(row)}
                        disabled={saving}
                        title="Save"
                      />
                      {/* Button for  Cancel Stage */}
                      <AibButtonXSM
                        onClick={() => handleCancelEdit(row)}
                        disabled={saving}
                        title="Cancel"
                      />
                    </>
                  ) : (
                    <>
                      {/* Label for  Stage name */}
                      <span className="min-w-0 flex-1 truncate text-base font-semibold text-slate-800">
                        {row.label}
                      </span>
                      {/* Button for  Rename Stage */}
                      <AibButtonEditSM
                        onClick={() => handleStartEdit(row)}
                        disabled={saving}
                        title="Rename"
                      />
                    </>
                  )}
                </div>
              )
            })
          )}
        </div>

        {/* ======================================================================== */}
        {/* Actions — close                                                         */}
        {/* ======================================================================== */}
        {/* Button for  Close */}
        <button
          onClick={onClose}
          className="mt-3 h-12 w-full rounded-md border border-slate-300 bg-white text-base text-slate-700 transition-colors active:bg-slate-100"
        >
          Close
        </button>
      </SheetContent>
    </Sheet>
  )
}

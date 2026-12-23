//#region web/src/features/Com/Customer/Tab/TabCustomerDialer/TabCustomerGroupSheet.tsx
/**
 * TabCustomerGroupSheet — bottom-sheet lookup editor for customer groups.
 * Adds new groups and renames existing groups; changes are immediately reflected
 * in the Dialer's per-customer Group picker.
 *
 * Hierarchy:
 *   Customer Groups sheet
 *     ├─ Header       → Add button, title, count and edit hint
 *     ├─ Feedback     → error and success cards
 *     ├─ Group list   → loading, empty state or editable group rows
 *     │   └─ Row      → name and rename, or input with save and cancel
 *     └─ Close button
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useEffect, useMemo, useRef, useState } from 'react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Input } from '@/components/ui/input'
import { AibCardError, AibCardSuccess } from '@/core/AibComponents/AibCard'
import {
  AibButtonCheckSM,
  AibButtonEditSM,
  AibButtonPlusSM,
  AibButtonXSM,
} from '@/core/AibComponents/AibButton'
import {
  createComCustomerGroup,
  getComCustomerGroups,
  updateComCustomerGroup,
} from '../../Customer.api'
import type { ComCustomerGroupDTO } from '../../Customer.types'

// -------------------------------------------------------------------------------
// -- Constants ------------------------------------------------------------------
// -------------------------------------------------------------------------------

const compactInputClass = 'ionic-input-compact h-8 min-h-0 w-full text-sm'

// -------------------------------------------------------------------------------
// -- Types and props ------------------------------------------------------------
// -------------------------------------------------------------------------------

interface CustomerGroupRow extends ComCustomerGroupDTO {
  editing?: boolean
  isNew?: boolean
  draft?: string
}

interface TabCustomerGroupSheetProps {
  isOpen: boolean
  onClose: () => void
  currentGroupId?: number | null
  onChanged?: (groups: ComCustomerGroupDTO[]) => void
}

// -------------------------------------------------------------------------------
// -- TabCustomerGroupSheet ------------------------------------------------------
// -------------------------------------------------------------------------------

export function TabCustomerGroupSheet({
  isOpen,
  onClose,
  currentGroupId = null,
  onChanged,
}: TabCustomerGroupSheetProps) {
  // -----------------------------------------------------------------------------
  // -- State and refs -----------------------------------------------------------
  // -----------------------------------------------------------------------------

  const [rows, setRows] = useState<CustomerGroupRow[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const rowRefs = useRef<Record<number, HTMLDivElement | null>>({})
  const successTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // -----------------------------------------------------------------------------
  // -- Effects: loading, current row and timer cleanup --------------------------
  // -----------------------------------------------------------------------------

  useEffect(() => {
    if (!isOpen) return
    let cancelled = false
    setLoading(true)
    setError(null)
    setSuccess(false)
    getComCustomerGroups()
      .then((groups) => {
        if (!cancelled) setRows(groups)
      })
      .catch((err) => {
        if (cancelled) return
        console.error('Failed to load customer groups:', err)
        setError(err instanceof Error ? err.message : 'Failed to load customer groups')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen || currentGroupId == null || loading) return
    const timer = setTimeout(() => {
      rowRefs.current[currentGroupId]?.scrollIntoView({ block: 'nearest' })
    }, 100)
    return () => clearTimeout(timer)
  }, [isOpen, currentGroupId, loading, rows])

  useEffect(() => () => {
    if (successTimer.current) clearTimeout(successTimer.current)
  }, [])

  // -----------------------------------------------------------------------------
  // -- Derived rows -------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const sortedRows = useMemo(() => {
    const fresh = rows.filter((row) => row.isNew)
    const existing = rows
      .filter((row) => !row.isNew)
      .sort((a, b) => a.idGroup - b.idGroup || a.groupName.localeCompare(b.groupName))
    return [...fresh, ...existing]
  }, [rows])

  // -----------------------------------------------------------------------------
  // -- Handlers: feedback and group editing -------------------------------------
  // -----------------------------------------------------------------------------

  const flashSuccess = () => {
    setSuccess(true)
    if (successTimer.current) clearTimeout(successTimer.current)
    successTimer.current = setTimeout(() => setSuccess(false), 3000)
  }

  const clearOtherEditors = (exceptId?: number) => {
    setRows((previous) =>
      previous.map((row) =>
        row.idGroup !== exceptId && row.editing
          ? { ...row, editing: false, draft: undefined }
          : row
      )
    )
  }

  const handleAdd = () => {
    if (loading || saving) return
    setError(null)
    setSuccess(false)
    setRows((previous) => {
      const fresh: CustomerGroupRow = {
        idGroup: -Date.now(),
        groupName: '',
        editing: true,
        isNew: true,
        draft: '',
      }
      return [
        fresh,
        ...previous.map((row) => row.editing ? { ...row, editing: false, draft: undefined } : row),
      ]
    })
  }

  const handleStartEdit = (row: CustomerGroupRow) => {
    if (row.isNew || row.editing) return
    setError(null)
    setSuccess(false)
    clearOtherEditors(row.idGroup)
    setRows((previous) =>
      previous.map((item) =>
        item.idGroup === row.idGroup ? { ...item, editing: true, draft: item.groupName } : item
      )
    )
  }

  const handleCancelEdit = (row: CustomerGroupRow) => {
    setError(null)
    if (row.isNew) {
      setRows((previous) => previous.filter((item) => item.idGroup !== row.idGroup))
      return
    }
    setRows((previous) =>
      previous.map((item) =>
        item.idGroup === row.idGroup ? { ...item, editing: false, draft: undefined } : item
      )
    )
  }

  const handleSave = async (row: CustomerGroupRow) => {
    const groupName = (row.draft ?? '').trim()
    if (!groupName) {
      setError('Group name is required')
      return
    }

    try {
      setSaving(true)
      setError(null)
      const saved = row.isNew
        ? await createComCustomerGroup({ groupName })
        : await updateComCustomerGroup(row.idGroup, { groupName })
      const nextRows: CustomerGroupRow[] = rows.map((item) =>
        item.idGroup === row.idGroup ? saved : item
      )
      setRows(nextRows)
      onChanged?.(nextRows.filter((item) => !item.isNew))
      flashSuccess()
    } catch (err) {
      console.error('Failed to save customer group:', err)
      setError(err instanceof Error ? err.message : 'Failed to save customer group')
    } finally {
      setSaving(false)
    }
  }

  // -----------------------------------------------------------------------------
  // -- Render -------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  return (
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      {/* Sheet for  Customer Groups */}
      <SheetContent side="bottom" className="max-h-[92vh] overflow-y-auto rounded-t-lg bg-sky-50 px-3 pb-6 pt-2">
        {/* ====================================================================== */}
        {/* Header — add, title, count and hint                                    */}
        {/* ====================================================================== */}
        {/* Header for  Customer Groups */}
        <SheetHeader className="w-full">
          {/* Card for  Customer Group header controls */}
          <div className="flex items-center gap-2 pr-6">
            {/* Button for Add Customer Group */}
            <AibButtonPlusSM onClick={handleAdd} text="Add" size="sm" />
            {/* Label for  Customer Groups */}
            <SheetTitle className="text-base">Customer Groups</SheetTitle>
            {/* Label for  Customer Group count */}
            <span className="rounded-full bg-sky-600 px-2 py-0.5 text-xs font-bold tabular-nums text-white">
              {rows.filter((row) => !row.isNew).length}
            </span>
          </div>
          {/* Label for  Customer Group edit hint */}
          <p className="text-left text-xs text-slate-500">
            Pencil renames a group. New groups are available in the customer picker right away.
          </p>
        </SheetHeader>

        {/* ====================================================================== */}
        {/* Feedback — error and success                                           */}
        {/* ====================================================================== */}
        {/* AibCard for  Error */}
        {error && <AibCardError error={error} />}
        {/* AibCard for  Success */}
        {success && <AibCardSuccess message="Saved successfully" />}

        {/* ====================================================================== */}
        {/* Group list — loading, empty state or editable rows                     */}
        {/* ====================================================================== */}
        {/* Card for  Customer Group list */}
        <div className="mt-3 space-y-1.5">
          {loading ? (
            /* Card for  Customer Group loading state */
            <div className="flex items-center justify-center rounded-lg border border-slate-200 bg-white py-10">
              {/* Card for  Customer Group loading indicator */}
              <div className="h-6 w-6 animate-spin rounded-full border-4 border-sky-600 border-t-transparent" />
            </div>
          ) : sortedRows.length === 0 ? (
            /* Card for  Empty Customer Group list */
            <div className="rounded-lg border border-slate-200 bg-white px-3 py-6 text-center text-sm text-slate-500">
              No groups yet. Tap Add to create the first one.
            </div>
          ) : (
            sortedRows.map((row) => {
              const isCurrent = !row.isNew && row.idGroup === currentGroupId
              return (
                /* Card for  Customer Group row */
                <div
                  key={row.idGroup}
                  ref={(element) => { rowRefs.current[row.idGroup] = element }}
                  className={`flex min-h-11 items-center gap-1 rounded-lg border px-2 py-1 ${
                    isCurrent ? 'border-sky-400 bg-sky-100' : 'border-slate-200 bg-white'
                  }`}
                >
                  {row.editing ? (
                    <>
                      {/* Input for  Customer Group name */}
                      <Input
                        autoFocus
                        value={row.draft ?? ''}
                        onChange={(event) =>
                          setRows((previous) =>
                            previous.map((item) =>
                              item.idGroup === row.idGroup
                                ? { ...item, draft: event.target.value }
                                : item
                            )
                          )
                        }
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') {
                            event.preventDefault()
                            void handleSave(row)
                          } else if (event.key === 'Escape') {
                            event.preventDefault()
                            handleCancelEdit(row)
                          }
                        }}
                        disabled={saving}
                        className={compactInputClass}
                        aria-label="Customer group name"
                      />
                      {/* Button for Save Customer Group */}
                      <AibButtonCheckSM
                        onClick={() => void handleSave(row)}
                        disabled={saving}
                        title="Save"
                      />
                      {/* Button for Cancel Customer Group edit */}
                      <AibButtonXSM
                        onClick={() => handleCancelEdit(row)}
                        disabled={saving}
                        title="Cancel"
                      />
                    </>
                  ) : (
                    <>
                      {/* Label for  Customer Group name */}
                      <span className="min-w-0 flex-1 truncate text-base font-semibold text-slate-800">
                        {row.groupName}
                      </span>
                      {/* Button for Rename Customer Group */}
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

        {/* ====================================================================== */}
        {/* Footer — close                                                         */}
        {/* ====================================================================== */}
        {/* Button for Close Customer Groups */}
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

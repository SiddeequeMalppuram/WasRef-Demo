//#region apps/web/src/features/Exp/ExpDaily/ExpDailySub/ExpDailySubDescriptionSheet.tsx
/**
 * ExpDailySubDescriptionSheet — Side panel for managing Exp_DailyDescriptionSub
 * lookups (add + rename inline).
 *
 * Opened from ExpDailySubTable via double-click on a Description combobox or Alt+F.
 * - Lists sub descriptions with the Description column rendered in proper case (toTitleCase).
 * - Per-row quick edit: Pencil toggles the cell into an Input with inline Check/Cancel.
 * - "Add" appends a blank editable row; creating/renaming normalizes to proper case.
 * - The row matching `currentDescriptionSubId` is highlighted and scrolled into view.
 */
//#endregion

import { useEffect, useMemo, useRef, useState } from 'react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { AibCardError, AibCardSuccess } from '@/core/AibComponents/AibCard'
import { AibButtonPlusSM, AibButtonEditSM, AibButtonCheckSM, AibButtonXSM } from '@/core/AibComponents/AibButton'
import { toTitleCase } from '@/core/lib/Aib.utils'
import { createExpDailyDescriptionSub, getExpDailyDescriptionSubs, updateExpDailyDescriptionSub } from '../../Exp.api'
import type { ExpLookup } from '../../Exp.types'

// -- Row (local editing state) --------

interface DescriptionSubRow extends ExpLookup {
  editing?: boolean
  isNew?: boolean
  draft?: string
}

// -- Props --------

interface ExpDailySubDescriptionSheetProps {
  isOpen: boolean
  onClose: () => void
  /** The currently selected sub description (highlighted + scrolled into view). */
  currentDescriptionSubId?: number | null
  /** Fired after any create/rename with the refreshed lookup list. */
  onChanged?: (descriptions: ExpLookup[]) => void
}

// -- Component --------

export function ExpDailySubDescriptionSheet({
  isOpen,
  onClose,
  currentDescriptionSubId = null,
  onChanged,
}: ExpDailySubDescriptionSheetProps) {
  // Rows loaded from the API (plus any inline new row while unsaved)
  const [rows, setRows] = useState<DescriptionSubRow[]>([])

  // UI state
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  // Sort state
  const [sortKey, setSortKey] = useState<'id' | 'description'>('id')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  // Active-row element refs (for scroll-into-view of the current description)
  const rowRefs = useRef<Record<number, HTMLTableRowElement | null>>({})

  // -- Load sub descriptions on open --------
  useEffect(() => {
    if (!isOpen) return
    let cancelled = false
    setLoading(true)
    setError(null)
    setSuccess(false)
    getExpDailyDescriptionSubs()
      .then((data) => {
        if (cancelled) return
        setRows(data)
      })
      .catch((err) => {
        if (cancelled) return
        console.error('Failed to load daily description subs:', err)
        setError(err instanceof Error ? err.message : 'Failed to load daily description subs')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [isOpen])

  // -- Scroll the current description into view once rows are loaded --------
  useEffect(() => {
    if (!isOpen || currentDescriptionSubId == null || loading) return
    const t = setTimeout(() => {
      rowRefs.current[currentDescriptionSubId]?.scrollIntoView({ block: 'nearest' })
    }, 100)
    return () => clearTimeout(t)
  }, [isOpen, currentDescriptionSubId, loading, rows])

  // -- Helpers --------
  const flashSuccess = () => {
    setSuccess(true)
    setTimeout(() => setSuccess(false), 3000)
  }

  // -- Sorted rows --------
  const sortedRows = useMemo(() => {
    const copy = [...rows]
    copy.sort((a, b) => {
      if (sortKey === 'id') {
        const cmp = (a.idDescriptionSub ?? 0) - (b.idDescriptionSub ?? 0)
        return sortDir === 'asc' ? cmp : -cmp
      }
      const cmp = (a.descriptionSub ?? '').localeCompare(b.descriptionSub ?? '')
      return sortDir === 'asc' ? cmp : -cmp
    })
    return copy
  }, [rows, sortKey, sortDir])

  const toggleSort = (key: 'id' | 'description') => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  const sortIcon = (key: 'id' | 'description') => {
    if (sortKey !== key) return ''
    return sortDir === 'asc' ? ' ▲' : ' ▼'
  }

  // Exit edit mode on every other row (single active editor at a time)
  const clearOtherEditors = (exceptId?: number) => {
    setRows((prev) =>
      prev.map((r) =>
        r.idDescriptionSub !== exceptId && r.editing ? { ...r, editing: false, draft: undefined } : r
      )
    )
  }

  // -- Add a blank editable row at the top --------
  const handleAdd = () => {
    setError(null)
    setSuccess(false)
    setRows((prev) => {
      const fresh: DescriptionSubRow = {
        idDescriptionSub: Date.now(),
        descriptionSub: '',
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

  // -- Start editing a row (double-click / Pencil) --------
  const handleStartEdit = (row: DescriptionSubRow) => {
    if (row.isNew || row.editing) return
    setError(null)
    setSuccess(false)
    clearOtherEditors(row.idDescriptionSub)
    setRows((prev) =>
      prev.map((r) =>
        r.idDescriptionSub === row.idDescriptionSub ? { ...r, editing: true, draft: r.descriptionSub ?? '' } : r
      )
    )
  }

  // -- Cancel editing (drops an unsaved new row) --------
  const handleCancelEdit = (row: DescriptionSubRow) => {
    setError(null)
    if (row.isNew) {
      setRows((prev) => prev.filter((r) => r.idDescriptionSub !== row.idDescriptionSub))
      return
    }
    setRows((prev) =>
      prev.map((r) =>
        r.idDescriptionSub === row.idDescriptionSub ? { ...r, editing: false, draft: undefined } : r
      )
    )
  }

  // -- Save a row (create new or rename existing) in proper case --------
  const handleSave = async (row: DescriptionSubRow) => {
    const descriptionSub = toTitleCase((row.draft ?? '').trim())
    if (!descriptionSub) {
      setError('Description is required')
      return
    }
    try {
      setSaving(true)
      setError(null)
      if (row.isNew) {
        await createExpDailyDescriptionSub({ descriptionSub })
      } else {
        await updateExpDailyDescriptionSub(row.idDescriptionSub!, { descriptionSub })
      }
      // Reload the list so ordering + proper-case values match the API
      const data = await getExpDailyDescriptionSubs()
      setRows(data)
      onChanged?.(data)
      flashSuccess()
    } catch (err) {
      console.error('Failed to save daily description sub:', err)
      setError(err instanceof Error ? err.message : 'Failed to save daily description sub')
    } finally {
      setSaving(false)
    }
  }

  return (
    // Sheet for  Sub Descriptions
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      {/* Sheet for  Sub Descriptions */}
      <SheetContent
        side="right"
        className="sm:max-w-lg overflow-y-auto pt-0 pb-0"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <SheetHeader>
          <div className="flex pt-2 items-center justify-between gap-4 pr-8">
            <SheetTitle>Sub Descriptions</SheetTitle>
            {/* Button for  Add Description */}
            <AibButtonPlusSM onClick={handleAdd} text="Add" size="sm" />
          </div>
        </SheetHeader>

        {/* AibCard for  Error */}
        {error && <AibCardError error={error} />}
        {/* AibCard for  Success */}
        {success && <AibCardSuccess message="Saved successfully" />}

        {/* Card for  Descriptions */}
        <Card className="mt-3 pb-0 bg-white shadow-sm border border-gray-200">
          <CardContent className="pt-1 pb-2">
            {loading ? (
              <div className="flex items-center justify-center py-10">
                <div className="w-6 h-6 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
              </div>
            ) : (
              <div className="overflow-y-auto max-h-[70vh]">
                <table className="w-full border border-gray-200 border-collapse">
                  <thead>
                    <tr className="bg-muted border-b border-gray-200">
                      {/* Table Headers */}
                      <th className="text-left p-2 font-medium border-r border-gray-200 w-16 cursor-pointer select-none hover:bg-muted/50" onClick={() => toggleSort('id')}>
                        #{sortIcon('id')}
                      </th>
                      <th className="text-left p-2 font-medium border-r border-gray-200 cursor-pointer select-none hover:bg-muted/50" onClick={() => toggleSort('description')}>
                        Description{sortIcon('description')}
                      </th>
                      <th className="text-left p-2 font-medium w-16">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedRows.map((row) => (
                      <tr
                        key={row.idDescriptionSub}
                        ref={(el) => { rowRefs.current[row.idDescriptionSub ?? -1] = el }}
                        className={`border-b border-gray-200 hover:bg-muted/30 ${
                          !row.isNew && row.idDescriptionSub === currentDescriptionSubId ? 'bg-blue-50' : ''
                        }`}
                      >
                        <td className="p-2 border-r border-gray-200 text-xs text-gray-500">
                          {row.isNew ? 'new' : row.idDescriptionSub}
                        </td>
                        <td className="p-2 border-r border-gray-200">
                          {row.editing ? (
                            /* Input for  Description */
                            <Input
                              autoFocus
                              value={row.draft ?? ''}
                              onChange={(e) =>
                                setRows((prev) =>
                                  prev.map((r) =>
                                    r.idDescriptionSub === row.idDescriptionSub ? { ...r, draft: e.target.value } : r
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
                              className="h-7 text-xs"
                            />
                          ) : (
                            <span className="text-xs">{toTitleCase(row.descriptionSub ?? '')}</span>
                          )}
                        </td>
                        <td className="p-2">
                          {row.editing ? (
                            <div className="flex items-center gap-1">
                              {/* Button for  Save Description */}
                              <AibButtonCheckSM
                                onClick={() => handleSave(row)}
                                disabled={saving}
                                title="Save"
                              />
                              {/* Button for  Cancel Description */}
                              <AibButtonXSM
                                onClick={() => handleCancelEdit(row)}
                                disabled={saving}
                                title="Cancel"
                              />
                            </div>
                          ) : (
                            /* Button for  Edit Description */
                            <AibButtonEditSM
                              onClick={() => handleStartEdit(row)}
                              disabled={saving}
                              title="Rename"
                            />
                          )}
                        </td>
                      </tr>
                    ))}
                    {rows.length === 0 && (
                      <tr>
                        <td colSpan={3} className="p-8 text-center text-muted-foreground text-xs">
                          No sub descriptions found. Click &quot;Add&quot; to create one.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </SheetContent>
    </Sheet>
  )
}

//#region apps/web/src/features/Exp/ExpMonthly/ExpMonthlyLookups/ExpMonthlyCategorySheet.tsx
/**
 * ExpMonthlyCategorySheet — Side panel for managing Exp_Monthly categories (add + rename inline).
 *
 * Opened from ExpMonthlyForm via double-click on the Category combobox or Alt+C.
 * - Lists categories with the Category column rendered in proper case (toTitleCase).
 * - Per-row quick edit: Pencil toggles the cell into an Input with inline Check/Cancel.
 * - "Add" appends a blank editable row; creating/renaming normalizes to proper case.
 * - The row matching `currentCategoryId` is highlighted and scrolled into view.
 */
//#endregion

import { useEffect, useMemo, useRef, useState } from 'react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { AibCardError, AibCardSuccess } from '@/core/AibComponents/AibCard'
import { AibButtonPlusSM, AibButtonEditSM, AibButtonCheckSM, AibButtonXSM } from '@/core/AibComponents/AibButton'
import { toTitleCase } from '@/core/lib/Aib.utils'
import { createExpMonthlyCategory, getExpMonthlyCategories, updateExpMonthlyCategory } from '../../Exp.api'
import type { ExpLookup } from '../../Exp.types'

// -- Row (local editing state) --------

interface CategoryRow extends ExpLookup {
  editing?: boolean
  isNew?: boolean
  draft?: string
}

// -- Props --------

interface ExpMonthlyCategorySheetProps {
  isOpen: boolean
  onClose: () => void
  /** The form's currently selected category (highlighted + scrolled into view). */
  currentCategoryId?: number | null
  /** Fired after any create/rename with the refreshed lookup list. */
  onChanged?: (categories: ExpLookup[]) => void
}

// -- Component --------

export function ExpMonthlyCategorySheet({
  isOpen,
  onClose,
  currentCategoryId = null,
  onChanged,
}: ExpMonthlyCategorySheetProps) {
  const [rows, setRows] = useState<CategoryRow[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [sortKey, setSortKey] = useState<'id' | 'category'>('id')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const rowRefs = useRef<Record<number, HTMLTableRowElement | null>>({})

  useEffect(() => {
    if (!isOpen) return
    let cancelled = false
    setLoading(true)
    setError(null)
    setSuccess(false)
    getExpMonthlyCategories()
      .then((data) => {
        if (cancelled) return
        setRows(data)
      })
      .catch((err) => {
        if (cancelled) return
        console.error('Failed to load monthly categories:', err)
        setError(err instanceof Error ? err.message : 'Failed to load monthly categories')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen || currentCategoryId == null || loading) return
    const t = setTimeout(() => {
      rowRefs.current[currentCategoryId]?.scrollIntoView({ block: 'nearest' })
    }, 100)
    return () => clearTimeout(t)
  }, [isOpen, currentCategoryId, loading, rows])

  const flashSuccess = () => {
    setSuccess(true)
    setTimeout(() => setSuccess(false), 3000)
  }

  const sortedRows = useMemo(() => {
    const copy = [...rows]
    copy.sort((a, b) => {
      if (sortKey === 'id') {
        const cmp = (a.idCategory ?? 0) - (b.idCategory ?? 0)
        return sortDir === 'asc' ? cmp : -cmp
      }
      const cmp = (a.category ?? '').localeCompare(b.category ?? '')
      return sortDir === 'asc' ? cmp : -cmp
    })
    return copy
  }, [rows, sortKey, sortDir])

  const toggleSort = (key: 'id' | 'category') => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  const sortIcon = (key: 'id' | 'category') => {
    if (sortKey !== key) return ''
    return sortDir === 'asc' ? ' ▲' : ' ▼'
  }

  const clearOtherEditors = (exceptId?: number) => {
    setRows((prev) =>
      prev.map((r) =>
        r.idCategory !== exceptId && r.editing ? { ...r, editing: false, draft: undefined } : r
      )
    )
  }

  const handleAdd = () => {
    setError(null)
    setSuccess(false)
    setRows((prev) => {
      const fresh: CategoryRow = {
        idCategory: Date.now(),
        category: '',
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

  const handleStartEdit = (row: CategoryRow) => {
    if (row.isNew || row.editing) return
    setError(null)
    setSuccess(false)
    clearOtherEditors(row.idCategory)
    setRows((prev) =>
      prev.map((r) =>
        r.idCategory === row.idCategory ? { ...r, editing: true, draft: r.category ?? '' } : r
      )
    )
  }

  const handleCancelEdit = (row: CategoryRow) => {
    setError(null)
    if (row.isNew) {
      setRows((prev) => prev.filter((r) => r.idCategory !== row.idCategory))
      return
    }
    setRows((prev) =>
      prev.map((r) =>
        r.idCategory === row.idCategory ? { ...r, editing: false, draft: undefined } : r
      )
    )
  }

  const handleSave = async (row: CategoryRow) => {
    const category = toTitleCase((row.draft ?? '').trim())
    if (!category) {
      setError('Category is required')
      return
    }
    try {
      setSaving(true)
      setError(null)
      if (row.isNew) {
        await createExpMonthlyCategory({ category })
      } else {
        await updateExpMonthlyCategory(row.idCategory!, { category })
      }
      const data = await getExpMonthlyCategories()
      setRows(data)
      onChanged?.(data)
      flashSuccess()
    } catch (err) {
      console.error('Failed to save monthly category:', err)
      setError(err instanceof Error ? err.message : 'Failed to save monthly category')
    } finally {
      setSaving(false)
    }
  }

  return (
    // Sheet for  Monthly Categories
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      {/* Sheet for  Monthly Categories */}
      <SheetContent
        side="right"
        className="sm:max-w-lg overflow-y-auto pt-0 pb-0"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <SheetHeader>
          <div className="flex pt-2 items-center justify-between gap-4 pr-8">
            <SheetTitle>Monthly Categories</SheetTitle>
            {/* Button for  Add Category */}
            <AibButtonPlusSM onClick={handleAdd} text="Add" size="sm" />
          </div>
        </SheetHeader>

        {/* AibCard for  Error */}
        {error && <AibCardError error={error} />}
        {/* AibCard for  Success */}
        {success && <AibCardSuccess message="Saved successfully" />}

        {/* Card for  Categories */}
        <Card className="mt-3 pb-0 bg-white shadow-sm border border-gray-200">
          <CardContent className="pt-1 pb-2">
            {loading ? (
              <div className="flex items-center justify-center py-10">
                <div className="w-6 h-6 animate-spin rounded-full border-4 border-emerald-600 border-t-transparent" />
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
                      <th className="text-left p-2 font-medium border-r border-gray-200 cursor-pointer select-none hover:bg-muted/50" onClick={() => toggleSort('category')}>
                        Category{sortIcon('category')}
                      </th>
                      <th className="text-left p-2 font-medium w-16">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedRows.map((row) => (
                      <tr
                        key={row.idCategory}
                        ref={(el) => { rowRefs.current[row.idCategory ?? -1] = el }}
                        className={`border-b border-gray-200 hover:bg-muted/30 ${
                          !row.isNew && row.idCategory === currentCategoryId ? 'bg-emerald-50' : ''
                        }`}
                      >
                        <td className="p-2 border-r border-gray-200 text-xs text-gray-500">
                          {row.isNew ? 'new' : row.idCategory}
                        </td>
                        <td className="p-2 border-r border-gray-200">
                          {row.editing ? (
                            /* Input for  Category */
                            <Input
                              autoFocus
                              value={row.draft ?? ''}
                              onChange={(e) =>
                                setRows((prev) =>
                                  prev.map((r) =>
                                    r.idCategory === row.idCategory ? { ...r, draft: e.target.value } : r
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
                            <span className="text-xs">{toTitleCase(row.category ?? '')}</span>
                          )}
                        </td>
                        <td className="p-2">
                          {row.editing ? (
                            <div className="flex items-center gap-1">
                              {/* Button for  Save Category */}
                              <AibButtonCheckSM
                                onClick={() => handleSave(row)}
                                disabled={saving}
                                title="Save"
                              />
                              {/* Button for  Cancel Category */}
                              <AibButtonXSM
                                onClick={() => handleCancelEdit(row)}
                                disabled={saving}
                                title="Cancel"
                              />
                            </div>
                          ) : (
                            /* Button for  Edit Category */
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
                          No categories found. Click &quot;Add&quot; to create one.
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
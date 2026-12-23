//#region apps/web/src/features/Exp/ExpDaily/ExpDailySub/ExpDailySubTable.tsx
/**
 * ExpDailySubTable — Inline-editable table for Exp_DailySub items inside the
 * ExpDailyForm continuous-entry panel.
 *
 * Pattern: mirrors LapWorkOrderBatchSubTable (keyboard-first inline grid).
 * - Add-row lives INSIDE the table (blue highlight). After saving, the row
 *   resets and stays open so the operator can chain entries without a mouse.
 * - Existing rows support inline edit (Pencil -> Check/X) and delete (Trash2).
 * - Enter chains: Description -> Qty -> Amount (if Amount <> 0 Then Save else Master.Discount) -> Save (= add & stay on Description for next row)
 *   Master Discount -> Paid handled via parent onFocusMasterDiscount/onFocusMasterPaid callbacks.
 *
 * Linked fields (per business rule):
 *   amountSub  = qty * rate        (or rate = amountSub / qty when amount typed)
 *   vAmountSub = amountSub * vatSub / 100  (auto-computed)
 *   total      = amountSub + vAmountSub
 *
 * Exposed handle: focusAddRow() / focusDesc() for Alt+W and post-save focus.
 */
//#endregion

import { Fragment, forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { Plus, Check, X, Trash2, Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { AibCombobox } from '@/core/AibComponents/AibCombobox'
import type { ComboboxOption } from '@/core/AibComponents/AibCombobox'
import { AibInputNoSpin } from '@/core/AibComponents/AibInput'
import { formatDecimal, generateLookupCode, toTitleCase } from '@/core/lib/Aib.utils'
import { createExpDailyDescriptionSub } from '../../Exp.api'
import type {
  ExpDailySubDetailDTO,
  ExpLookup,
  CreateExpDailySubInput,
  UpdateExpDailySubInput,
} from '../../Exp.types'
import { ExpDailySubDescriptionSheet } from './ExpDailySubDescriptionSheet'

// -- Exposed handle (parent: Alt+W focus, post-save focus) --------

export interface ExpDailySubTableHandle {
  focusAddRow: () => void
  focusDesc: () => void
  openDescSheet: () => void
}

// -- Props --------

interface ExpDailySubTableProps {
  subs: ExpDailySubDetailDTO[]
  descriptions: ExpLookup[]
  /** Saved master record id (valid when !disabled). */
  idDaily: number
  disabled: boolean
  saving: boolean
  /** Parent (master) VAT% — used as the default for new sub rows. */
  masterVat: number
  onCreateSub: (input: CreateExpDailySubInput) => void
  onUpdateSub: (id: number, patch: UpdateExpDailySubInput) => void
  onDeleteSub: (id: number) => void
  /** Focus the parent (master) form's Paid field (used when Qty is entered without a description). */
  onFocusMasterPaid?: () => void
  /** Focus the parent (master) form's Discount field — Enter chain fallback. */
  onFocusMasterDiscount?: () => void
}

// -- Form state (numeric — matches AibInputNoSpin's number contract) --------

interface SubForm {
  idDescriptionSub: number
  qty: number
  rate: number
  amountSub: number
  vatSub: number
  vAmountSub: number
}

function blankSub(defaultVat = 0): SubForm {
  return { idDescriptionSub: 0, qty: 1, rate: 0, amountSub: 0, vatSub: defaultVat, vAmountSub: 0 }
}

// -- Linked-field recalcs --------
// amountSub = qty x rate ; vAmountSub = amountSub x vatSub%

function applyQty(prev: SubForm, qty: number): SubForm {
  const amount = qty * prev.rate
  return { ...prev, qty, amountSub: amount, vAmountSub: (amount * prev.vatSub) / 100 }
}

function applyRate(prev: SubForm, rate: number): SubForm {
  const amount = prev.qty * rate
  return { ...prev, rate, amountSub: amount, vAmountSub: (amount * prev.vatSub) / 100 }
}

function applyAmount(prev: SubForm, amount: number): SubForm {
  const rate = prev.qty > 0 ? amount / prev.qty : 0
  return { ...prev, amountSub: amount, rate, vAmountSub: (amount * prev.vatSub) / 100 }
}

function applyVat(prev: SubForm, vat: number): SubForm {
  return { ...prev, vatSub: vat, vAmountSub: (prev.amountSub * vat) / 100 }
}

function totalOf(f: SubForm): number {
  return f.amountSub + f.vAmountSub
}

// -- Component --------

export const ExpDailySubTable = forwardRef<ExpDailySubTableHandle, ExpDailySubTableProps>(
  function ExpDailySubTable(
    { subs, descriptions, idDaily, disabled, saving, masterVat, onCreateSub, onUpdateSub, onDeleteSub, onFocusMasterPaid, onFocusMasterDiscount },
    ref,
  ) {
    // -- Add state (continuous entry) --------
    const [isAdding, setIsAdding] = useState(false)
    const [newSub, setNewSub] = useState<SubForm>(() => blankSub(masterVat))
    const newSubRef = useRef(newSub)
    useEffect(() => { newSubRef.current = newSub }, [newSub])


    // -- Reset add/edit state when the master changes (New Entry / different IDDaily) --------
    // Prevents a previously selected Description (e.g. Fish) from persisting as a default in the add-row
    useEffect(() => {
      setIsAdding(false)
      setNewSub(blankSub(masterVat))
      setEditingId(null)
      setEditSub(blankSub())
    }, [idDaily])

    // -- Locally-created descriptions (added via "Create" in combobox) --------
    const [extraDescs, setExtraDescs] = useState<ExpLookup[]>([])

    // -- Sub-description lookup sheet (double-click / Alt+F) --------
    const [descSheetOpen, setDescSheetOpen] = useState(false)
    // Local override of the `descriptions` prop after the lookup sheet edits lookups
    const [lookupDescs, setLookupDescs] = useState<ExpLookup[] | null>(null)

    // -- Edit state (inline) --------
    const [editingId, setEditingId] = useState<number | null>(null)
    const [editSub, setEditSub] = useState<SubForm>(blankSub)
    const editSubRef2 = useRef(editSub)
    useEffect(() => { editSubRef2.current = editSub }, [editSub])

    // -- Keyboard nav refs (add-row) --------
    const descRef = useRef<HTMLDivElement>(null)
    const qtyRef = useRef<HTMLInputElement>(null)
    const rateRef = useRef<HTMLInputElement>(null)
    const amountRef = useRef<HTMLInputElement>(null)
    const vatRef = useRef<HTMLInputElement>(null)
    const saveRef = useRef<HTMLButtonElement>(null)

    // -- Keyboard nav refs (edit-row) --------
    const editDescRef = useRef<HTMLDivElement>(null)
    const eqtyRef = useRef<HTMLInputElement>(null)
    const erateRef = useRef<HTMLInputElement>(null)
    const eamountRef = useRef<HTMLInputElement>(null)
    const evatRef = useRef<HTMLInputElement>(null)
    const esaveRef = useRef<HTMLButtonElement>(null)

    // -- Description options (merged with locally-created) --------
    const allDescriptions = [...extraDescs, ...(lookupDescs ?? descriptions)].filter(
      (d, i, arr) => d.idDescriptionSub && arr.findIndex((x) => x.idDescriptionSub === d.idDescriptionSub) === i
    )
    const descOptions: ComboboxOption<number>[] = allDescriptions.map((d) => ({
      value: d.idDescriptionSub!,
      label: d.descriptionSub!,
      data: { descriptionSub: d.descriptionSub!, code: generateLookupCode(d.descriptionSub!) },
    }))
    const descCustomFilter = (option: ComboboxOption<number>, searchTerm: string) => {
      const search = searchTerm.toLowerCase()
      return (
        option.label.toLowerCase().includes(search) ||
        String(option.data?.code ?? '').toLowerCase().includes(search) ||
        String(option.data?.descriptionSub ?? '').toLowerCase().includes(search)
      )
    }

    // -- Create description on the fly --------
    const handleCreateDesc = async (term: string): Promise<number> => {
      const created = await createExpDailyDescriptionSub({ descriptionSub: toTitleCase(term) })
      setExtraDescs((prev) => [...prev, created])
      return created.idDescriptionSub ?? 0
    }

    // -- Focus the add-row Description combobox input --------
    const focusDescInput = () => {
      const input = descRef.current?.querySelector('input')
      if (input) {
        input.focus()
        input.select()
      }
    }

    // -- Currently selected sub description (add-row or edit-row context) --------
    const currentDescSubId = isAdding
      ? newSub.idDescriptionSub
      : editingId !== null
        ? editSub.idDescriptionSub
        : 0

    // -- Imperative handle: Alt+W / post-save focus / Alt+F lookup sheet --------
    useImperativeHandle(ref, () => ({
      focusAddRow: () => handleStartAdd(),
      focusDesc: () => {
        // If the add-row isn't open yet, open it first, then focus the description input
        if (!isAdding) {
          handleStartAdd()
        } else {
          setTimeout(() => focusDescInput(), 100)
        }
      },
      openDescSheet: () => setDescSheetOpen(true),
    }))

    // -- Esc key: cancel add or edit --------
    useEffect(() => {
      const handleEsc = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          if (isAdding) handleCancelAdd()
          else if (editingId !== null) handleCancelEdit()
        }
      }
      if (isAdding || editingId !== null) {
        window.addEventListener('keydown', handleEsc)
        return () => window.removeEventListener('keydown', handleEsc)
      }
    }, [isAdding, editingId])

    // -- Enter-chain helper --------
    const enterNext = (
      e: React.KeyboardEvent<HTMLInputElement>,
      nextRef: React.RefObject<HTMLElement | null>,
    ) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        nextRef.current?.focus()
        // Only inputs expose select(); buttons (Save/Cancel) just get focus
        if (nextRef.current && 'select' in nextRef.current) {
          ;(nextRef.current as HTMLInputElement).select()
        }
      }
    }

    // -- Add --------
    const handleStartAdd = () => {
      if (disabled) return
      setIsAdding(true)
      setNewSub(blankSub(masterVat))
      setTimeout(() => focusDescInput(), 100)
    }

    const handleCancelAdd = () => {
      setIsAdding(false)
      setNewSub(blankSub(masterVat))
    }

    const handleSaveNew = () => {
      if (newSub.idDescriptionSub === 0) return
      onCreateSub({
        idDaily,
        idDescriptionSub: newSub.idDescriptionSub,
        qty: newSub.qty,
        rate: newSub.rate,
        amountSub: newSub.amountSub,
        vatSub: newSub.vatSub,
        vAmountSub: newSub.vAmountSub,
      })
      // Continuous entry: keep add-row open with a fresh template
      setNewSub(blankSub(masterVat))
      setTimeout(() => focusDescInput(), 100)
    }

    // -- Edit --------
    const handleStartEdit = (sub: ExpDailySubDetailDTO) => {
      setEditingId(sub.idDailySub)
      setEditSub({
        idDescriptionSub: sub.idDescriptionSub,
        qty: sub.qty,
        rate: sub.rate,
        amountSub: sub.amountSub,
        vatSub: sub.vatSub,
        vAmountSub: sub.vAmountSub,
      })
      setTimeout(() => {
        const input = editDescRef.current?.querySelector('input')
        if (input) {
          input.focus()
          input.select()
        }
      }, 100)
    }

    const handleCancelEdit = () => {
      setEditingId(null)
      setEditSub(blankSub())
    }

    const handleSaveEdit = () => {
      if (editingId === null) return
      const currentEditingId = editingId
      onUpdateSub(currentEditingId, {
        idDescriptionSub: editSub.idDescriptionSub,
        qty: editSub.qty,
        rate: editSub.rate,
        amountSub: editSub.amountSub,
        vatSub: editSub.vatSub,
        vAmountSub: editSub.vAmountSub,
      })
      setEditingId(null)
      setEditSub(blankSub())
      // Move to next sub's Description if exists, else focus parent Paid
      const currentIdx = subs.findIndex((s) => s.idDailySub === currentEditingId)
      if (currentIdx >= 0 && currentIdx < subs.length - 1) {
        const nextSub = subs[currentIdx + 1]
        setTimeout(() => {
          setEditingId(nextSub.idDailySub)
          setEditSub({
            idDescriptionSub: nextSub.idDescriptionSub,
            qty: nextSub.qty,
            rate: nextSub.rate,
            amountSub: nextSub.amountSub,
            vatSub: nextSub.vatSub,
            vAmountSub: nextSub.vAmountSub,
          })
          setTimeout(() => {
            const input = editDescRef.current?.querySelector('input')
            if (input) {
              input.focus()
              input.select()
            }
          }, 100)
        }, 100)
      } else {
        onFocusMasterPaid?.()
      }
    }

    // -- Delete --------
    const handleDelete = (sub: ExpDailySubDetailDTO) => {
      if (!confirm(`Delete sub #${sub.idDailySub}?`)) return
      onDeleteSub(sub.idDailySub)
    }

    // -- Disabled (master not saved yet) --------
    if (disabled) {
      return (
        <Card>
          <CardContent className="pt-4">
            <div className="relative flex items-center justify-center h-7">
              <h3 className="text-sm font-semibold">Daily Subs</h3>
            </div>
            <span className="text-xs text-muted-foreground">
              Save the daily expense first to add sub items.
            </span>
          </CardContent>
        </Card>
      )
    }

    return (
      <>
        <Card>
          <CardContent className="pt-1 pb-2">
          <div className="relative flex items-center h-7">
            {/* Button for  Add New */}
            {!isAdding && !editingId && (
              <Button variant="outline" size="sm" onClick={handleStartAdd} title="Alt+W - add sub" className="h-7 text-xs">
                <Plus className="w-3 h-3 mr-1" /> Add New
              </Button>
            )}
            <span className="absolute left-1/2 -translate-x-1/2 text-sm font-semibold">
              Daily Subs <span className="text-muted-foreground">({subs.length})</span>
            </span>
          </div>

          {(isAdding || subs.length > 0) && (
            <div className="mt-1 overflow-auto rounded-md border">
              <table className="w-full border-collapse text-xs">
                <thead className="sticky top-0 z-10 bg-muted/60">
                  <tr>
                    {/* Table Headers */}
                    <th className="border-b border-r p-2 font-medium text-right w-16 min-w-[60px]">ID</th>
                    <th className="border-b border-r p-2 font-medium text-right w-16 min-w-[60px]">SubID</th>
                    <th className="border-b border-r p-2 font-medium text-left w-64 min-w-[220px]">Description </th>
                    <th className="border-b border-r p-2 font-medium text-right">Qty</th>
                    <th className="border-b border-r p-2 font-medium text-right">Rate</th>
                    <th className="border-b border-r p-2 font-medium text-right">Amount</th>
                    <th className="border-b border-r p-2 font-medium text-right">VAT%</th>
                    <th className="border-b border-r p-2 font-medium text-right">VAT Amt</th>
                    <th className="border-b border-r p-2 font-medium text-right">Sub Total</th>
                    <th className="border-b border-r p-2 font-medium text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {/* ---------- Add row (continuous entry) ---------- */}
                  {isAdding && (
                    <tr className="border-b bg-blue-50 hover:bg-blue-100">
                      <td className="border-b border-r p-1 text-right tabular-nums w-16 min-w-[60px]">{idDaily}</td>
                      <td className="border-b border-r p-1 text-right tabular-nums w-16 min-w-[60px]">—</td>
                      <td className="border-b border-r p-1 w-64 min-w-[220px]">
                        {/* AibCombobox for  Description Add row */}
                        <div
                          ref={descRef}
                          className="relative"
                          style={{ zIndex: 100 }}
                          onDoubleClick={() => {
                            if (currentDescSubId > 0) setDescSheetOpen(true)
                          }}
                          title="Double-click to edit sub descriptions / Alt+F"
                        >
                          <AibCombobox<number>
                            value={newSub.idDescriptionSub > 0 ? newSub.idDescriptionSub : undefined}
                            onChange={(val) => {
                              const id = typeof val === 'number' ? val : 0
                              setNewSub((prev) => ({ ...prev, idDescriptionSub: id }))
                            }}
                            options={descOptions}
                            placeholder="Search description..."
                            allowClear
                            allowCreate
                            onCreate={handleCreateDesc}
                            customFilter={descCustomFilter}
                            className="w-full"
                            inputClassName="h-7 text-xs"
                            dropdownClassName="text-xs min-w-[220px] max-h-[300px] overflow-y-auto z-[100]"
                            openOnFocus={false}
                            openOnClick={false}
                            autoFocus
                            onInputKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                setTimeout(() => {
                                  qtyRef.current?.focus()
                                  qtyRef.current?.select()
                                }, 150)
                              }
                            }}
                          />
                        </div>
                      </td>
                      <td className="border-b border-r p-1 text-right">
                        {/* AibInputNoSpin for  Qty Add row */}
                        <AibInputNoSpin
                          ref={qtyRef}
                          className="h-7 text-xs"
                          value={newSub.qty}
                          onChange={(v) => setNewSub((prev) => applyQty(prev, v))}
                          onFocus={(e) => e.target.select()}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              amountRef.current?.focus()
                              amountRef.current?.select()
                            }
                          }}
                        />
                      </td>
                      <td className="border-b border-r p-1 text-right">
                        {/* AibInputNoSpin for  Rate Add row */}
                        <AibInputNoSpin
                          ref={rateRef}
                          className="h-7 text-xs"
                          value={newSub.rate}
                          onChange={(v) => setNewSub((prev) => applyRate(prev, v))}
                          onKeyDown={(e) => enterNext(e, amountRef)}
                        />
                      </td>
                      <td className="border-b border-r p-1 text-right">
                        {/* AibInputNoSpin for  Amount Add row */}
                        <AibInputNoSpin
                          ref={amountRef}
                          className="h-7 text-xs"
                          value={newSub.amountSub}
                          onChange={(v) => setNewSub((prev) => applyAmount(prev, v))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              if (newSubRef.current.amountSub !== 0) handleSaveNew()
                              else onFocusMasterDiscount?.()
                            }
                          }}
                        />
                      </td>
                      <td className="border-b border-r p-1 text-right">
                        {/* AibInputNoSpin for  VAT% Add row */}
                        <AibInputNoSpin
                          ref={vatRef}
                          className="h-7 text-xs"
                          value={newSub.vatSub}
                          onChange={(v) => setNewSub((prev) => applyVat(prev, v))}
                          onKeyDown={(e) =>
                            enterNext(e, saveRef)
                          }
                        />
                      </td>
                      <td className="border-b border-r p-1 text-right tabular-nums">
                        {formatDecimal(newSub.vAmountSub)}
                      </td>
                      <td className="border-b border-r p-1 text-right tabular-nums font-medium">
                        {formatDecimal(totalOf(newSub))}
                      </td>
                      <td className="border-b border-r p-1 text-center whitespace-nowrap">
                        {/* Button for  Save Add row */}
                        <Button
                          ref={saveRef}
                          variant="ghost"
                          size="icon"
                          className="h-5 w-5 text-green-600"
                          onClick={handleSaveNew}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              handleSaveNew()
                            }
                          }}
                          disabled={saving}
                          title="Enter - add sub"
                        >
                          <Check className="w-3 h-3" />
                        </Button>
                        {/* Button for  Cancel Add row */}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-5 w-5 text-red-600"
                          onClick={handleCancelAdd}
                          disabled={saving}
                          title="Cancel"
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </td>
                    </tr>
                  )}

                  {/* ---------- Sub rows (view / inline-edit) ---------- */}
                  {subs.map((sub) => {
                    const isEditing = editingId === sub.idDailySub
                    return (
                      <Fragment key={sub.idDailySub}>
                        {isEditing ? (
                          <tr className="border-b bg-blue-50 hover:bg-blue-100">
                            <td className="border-b border-r p-1 text-right tabular-nums w-16 min-w-[60px]">{sub.idDaily}</td>
                            <td className="border-b border-r p-1 text-right tabular-nums w-16 min-w-[60px]">{sub.idDailySub}</td>
                            <td className="border-b border-r p-1 w-64 min-w-[220px]">
                              {/* AibCombobox for  Description Edit row */}
                              <div
                                ref={editDescRef}
                                className="relative"
                                style={{ zIndex: 100 }}
                                onDoubleClick={() => {
                                  if (currentDescSubId > 0) setDescSheetOpen(true)
                                }}
                                title="Double-click to edit sub descriptions / Alt+F"
                              >
                                <AibCombobox<number>
                                  value={editSub.idDescriptionSub > 0 ? editSub.idDescriptionSub : undefined}
                                  onChange={(val) => {
                                    const id = typeof val === 'number' ? val : 0
                                    setEditSub((prev) => ({ ...prev, idDescriptionSub: id }))
                                  }}
                                  options={descOptions}
                                  placeholder="Search description..."
                                  allowClear
                                  allowCreate
                                  onCreate={handleCreateDesc}
                                  customFilter={descCustomFilter}
                                  className="w-full"
                                  inputClassName="h-7 text-xs"
                                  dropdownClassName="text-xs min-w-[220px] max-h-[300px] overflow-y-auto z-[100]"
                                  openOnFocus={false}
                                  openOnClick={false}
                                  onInputKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      setTimeout(() => {
                                        eqtyRef.current?.focus()
                                        eqtyRef.current?.select()
                                      }, 150)
                                    }
                                  }}
                                />
                              </div>
                            </td>
                            <td className="border-b border-r p-1 text-right">
                              {/* AibInputNoSpin for  Qty Edit row */}
                              <AibInputNoSpin
                                ref={eqtyRef}
                                className="h-7 text-xs"
                                value={editSub.qty}
                                onChange={(v) => setEditSub((prev) => applyQty(prev, v))}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault()
                                    eamountRef.current?.focus()
                                    eamountRef.current?.select()
                                  }
                                }}
                              />
                            </td>
                            <td className="border-b border-r p-1 text-right">
                              {/* AibInputNoSpin for  Rate Edit row */}
                              <AibInputNoSpin
                                ref={erateRef}
                                className="h-7 text-xs"
                                value={editSub.rate}
                                onChange={(v) => setEditSub((prev) => applyRate(prev, v))}
                                onKeyDown={(e) => enterNext(e, eamountRef)}
                              />
                            </td>
                            <td className="border-b border-r p-1 text-right">
                              {/* AibInputNoSpin for  Amount Edit row */}
                              <AibInputNoSpin
                                ref={eamountRef}
                                className="h-7 text-xs"
                                value={editSub.amountSub}
                                onChange={(v) => setEditSub((prev) => applyAmount(prev, v))}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault()
                                    if (editSubRef2.current.amountSub !== 0) handleSaveEdit()
                                    else onFocusMasterDiscount?.()
                                  }
                                }}
                              />
                          </td>
                          <td className="border-b border-r p-1 text-right">
                            {/* AibInputNoSpin for  VAT% Edit row */}
                              <AibInputNoSpin
                                ref={evatRef}
                                className="h-7 text-xs"
                                value={editSub.vatSub}
                                onChange={(v) => setEditSub((prev) => applyVat(prev, v))}
                                onKeyDown={(e) =>
                                  enterNext(e, esaveRef)
                                }
                              />
                            </td>
                            <td className="border-b border-r p-1 text-right tabular-nums">
                              {formatDecimal(editSub.vAmountSub)}
                            </td>
                            <td className="border-b border-r p-1 text-right tabular-nums font-medium">
                              {formatDecimal(totalOf(editSub))}
                            </td>
                            <td className="border-b border-r p-1 text-center whitespace-nowrap">
                              {/* Button for  Save Edit row */}
                              <Button
                                ref={esaveRef}
                                variant="ghost"
                                size="icon"
                                className="h-5 w-5 text-green-600"
                                onClick={handleSaveEdit}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault()
                                    handleSaveEdit()
                                  }
                                }}
                                disabled={saving}
                                title="Save edit"
                              >
                                <Check className="w-3 h-3" />
                              </Button>
                              {/* Button for  Cancel Edit row */}
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-5 w-5 text-red-600"
                                onClick={handleCancelEdit}
                                disabled={saving}
                                title="Cancel"
                              >
                                <X className="w-3 h-3" />
                              </Button>
                            </td>
                          </tr>
                        ) : (
                          <tr className="hover:bg-muted/20">
                            <td className="border-b border-r p-1 text-right tabular-nums w-16 min-w-[60px]">{sub.idDaily}</td>
                            <td className="border-b border-r p-1 text-right tabular-nums w-16 min-w-[60px]">{sub.idDailySub}</td>
                            <td className="border-b border-r p-1 text-left whitespace-nowrap w-64 min-w-[220px]">
                              {sub.descriptionName}
                            </td>
                            <td className="border-b border-r p-1 text-right tabular-nums">
                              {formatDecimal(sub.qty)}
                            </td>
                            <td className="border-b border-r p-1 text-right tabular-nums">
                              {formatDecimal(sub.rate)}
                            </td>
                            <td className="border-b border-r p-1 text-right tabular-nums">
                              {formatDecimal(sub.amountSub)}
                            </td>
                            <td className="border-b border-r p-1 text-right tabular-nums">
                              {formatDecimal(sub.vatSub)}
                            </td>
                            <td className="border-b border-r p-1 text-right tabular-nums">
                              {formatDecimal(sub.vAmountSub)}
                            </td>
                            <td className="border-b border-r p-1 text-right tabular-nums font-medium">
                              {formatDecimal(sub.amountSub + sub.vAmountSub)}
                            </td>
                            <td className="border-b border-r p-1 text-center whitespace-nowrap">
                              {/* Button for  Edit sub */}
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-5 w-5"
                                onClick={() => handleStartEdit(sub)}
                                title="Edit sub"
                              >
                                <Pencil className="w-3 h-3" />
                              </Button>
                              {/* Button for  Delete sub */}
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-5 w-5 text-red-600"
                                onClick={() => handleDelete(sub)}
                                title="Delete sub"
                              >
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Empty state */}
          {!isAdding && subs.length === 0 && (
            <div className="mt-3 text-center py-6 text-muted-foreground text-xs">
              No sub items yet — click Add New or press Alt+W.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Sheet for  Sub Descriptions (lookup add/rename, double-click / Alt+F) */}
      <ExpDailySubDescriptionSheet
        isOpen={descSheetOpen}
        onClose={() => setDescSheetOpen(false)}
        currentDescriptionSubId={currentDescSubId > 0 ? currentDescSubId : null}
        onChanged={(descs) => {
          setLookupDescs(descs)
          setExtraDescs((prev) => prev.filter((d) => !descs.some((x) => x.idDescriptionSub === d.idDescriptionSub)))
        }}
      />
    </>
  )
  },
)

//#region apps/web/src/features/Exp/ExpMonthly/ExpMonthlySub/ExpMonthlySubTable.tsx
/**
 * ExpMonthlySubTable — Inline-editable table for Exp_MonthlySub items inside the
 * ExpMonthlyForm continuous-entry panel.
 *
 * Pattern: mirrors ExpDailySubTable (keyboard-first inline grid) extended with
 * the monthly-sub schema columns: Supplier / Description / Bill No / VAT% /
 * Amount / VAT Amt / Disc / Total / Paid / Balance / Finalized.
 * - Add-row lives INSIDE the table (emerald highlight). After saving, the row
 *   resets and stays open so the operator can chain entries without a mouse.
 * - Existing rows support inline edit (Pencil -> Check/X) and delete (Trash2).
 * - Enter chain: Supplier → Description → Bill No (if Supplier and Description found VAT% else master New Entry → Category (New)) → VAT% → Amount → Paid (if Amount + Paid <> 0 Then Save/Update else master New Entry → Category (New)) → Save (= add & stay on Supplier for next row)
 * - Linked fields (per business rule):
 *     vAmountSub = amountSub * vat / 100  (auto-computed)
 *     totalSub   = amountSub + vAmountSub - discountSub
 *     balanceSub = totalSub - paidSub
 *
 * Exposed handle: focusAddRow() / focusDesc() for Alt+W and post-save focus.
 */
//#endregion

import { Fragment, forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { Plus, Check, X, Trash2, Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { AibCombobox, AibComboSupplier } from '@/core/AibComponents/AibCombobox'
import type { ComboboxOption, AibComboSupplierOption } from '@/core/AibComponents/AibCombobox'
import { AibInputNoSpin } from '@/core/AibComponents/AibInput'
import { Input } from '@/components/ui/input'
import { cn } from '@/core/lib/utils'
import { formatDecimal, generateLookupCode, toTitleCase } from '@/core/lib/Aib.utils'
import { createExpMonthlyDescriptionSub } from '../../Exp.api'
import type { ComSupplierDTO } from '@/features/Com/Supplier/Supplier.types'
import type {
  ExpMonthlySubDetailDTO,
  ExpLookup,
  CreateExpMonthlySubInput,
  UpdateExpMonthlySubInput,
} from '../../Exp.types'
import { ExpMonthlySubDescriptionSheet } from './ExpMonthlySubDescriptionSheet'

// -- Exposed handle (parent: Alt+W focus, post-save focus) --------

export interface ExpMonthlySubTableHandle {
  focusAddRow: () => void
  focusDesc: () => void
  focusSupplier: () => void
  openDescSheet: () => void
}


// -- Props --------

interface ExpMonthlySubTableProps {
  subs: ExpMonthlySubDetailDTO[]
  descriptions: ExpLookup[]
  suppliers: ComSupplierDTO[]
  /** Saved master record id (valid when !disabled). */
  idMonthly: number
  disabled: boolean
  saving: boolean
  onCreateSub: (input: CreateExpMonthlySubInput) => void
  onUpdateSub: (id: number, patch: UpdateExpMonthlySubInput) => void
  onDeleteSub: (id: number) => void
  /** Open the parent SupplierSheet (on-the-fly supplier create). */
  onCreateSupplier: (term: string) => void
  onFocusMasterPaid?: () => void
  onFocusMasterDiscount?: () => void
  onSaveMasterRequest?: () => void
  hasMasterCategory?: boolean
  onMasterNewEntry?: () => void
}

// -- Form state (numeric — matches AibInputNoSpin's number contract) --------

interface SubForm {
  idSupplier: number
  billNo: string
  idDescription: number
  vat: number
  amountSub: number
  vAmountSub: number
  discountSub: number
  totalSub: number
  paidSub: number
  balanceSub: number
  finalized: boolean
}

function blankSub(vat = 0): SubForm {
  return {
    idSupplier: 0,
    billNo: '',
    idDescription: 0,
    vat,
    amountSub: 0,
    vAmountSub: 0,
    discountSub: 0,
    totalSub: 0,
    paidSub: 0,
    balanceSub: 0,
    finalized: false,
  }
}

// -- Linked-field recalcs --------
// vAmountSub = amountSub x vat% ; totalSub = amountSub + vAmountSub - discountSub ; balanceSub = totalSub - paidSub

function recalc(prev: SubForm): SubForm {
  const vAmountSub = (prev.amountSub * prev.vat) / 100
  const totalSub = prev.amountSub + vAmountSub - prev.discountSub
  const balanceSub = totalSub - prev.paidSub
  return { ...prev, vAmountSub, totalSub, balanceSub }
}

// -- Component --------

export const ExpMonthlySubTable = forwardRef<ExpMonthlySubTableHandle, ExpMonthlySubTableProps>(
  function ExpMonthlySubTable(
    { subs, descriptions, suppliers, idMonthly, disabled, saving, onCreateSub, onUpdateSub, onDeleteSub, onCreateSupplier, onFocusMasterPaid, onSaveMasterRequest, hasMasterCategory, onMasterNewEntry },
    ref,
  ) {
    const [isAdding, setIsAdding] = useState(false)
    const [newSub, setNewSub] = useState<SubForm>(() => blankSub())
    const newSubRef = useRef(newSub)
    useEffect(() => { newSubRef.current = newSub }, [newSub])

    useEffect(() => {
      setIsAdding(false)
      setNewSub(blankSub())
      setEditingId(null)
      setEditSub(blankSub())
      setNewSubAttempted(false)
      setEditSubAttempted(false)
    }, [idMonthly])

    const [extraDescs, setExtraDescs] = useState<ExpLookup[]>([])
    const [descSheetOpen, setDescSheetOpen] = useState(false)
    const [lookupDescs, setLookupDescs] = useState<ExpLookup[] | null>(null)

    const [editingId, setEditingId] = useState<number | null>(null)
    const [editSub, setEditSub] = useState<SubForm>(blankSub)
    const editSubRef = useRef(editSub)
    useEffect(() => { editSubRef.current = editSub }, [editSub])
    const [newSubAttempted, setNewSubAttempted] = useState(false)
    const [editSubAttempted, setEditSubAttempted] = useState(false)
    const isNewSupplierValid = newSub.idSupplier > 0
    const isNewDescValid = newSub.idDescription > 0
    const isNewValid = isNewSupplierValid && isNewDescValid
    const isEditSupplierValid = editSub.idSupplier > 0
    const isEditDescValid = editSub.idDescription > 0
    const isEditValid = isEditSupplierValid && isEditDescValid

    // Keyboard nav refs (add-row)
    const supplierRef = useRef<HTMLDivElement>(null)
    const billRef = useRef<HTMLInputElement>(null)
    const descRef = useRef<HTMLDivElement>(null)
    const amountRef = useRef<HTMLInputElement>(null)
    const vatRef = useRef<HTMLInputElement>(null)
    const discRef = useRef<HTMLInputElement>(null)
    const paidRef = useRef<HTMLInputElement>(null)
    const saveRef = useRef<HTMLButtonElement>(null)

    // Keyboard nav refs (edit-row)
    const editSupplierRef = useRef<HTMLDivElement>(null)
    const editBillRef = useRef<HTMLInputElement>(null)
    const editDescRef = useRef<HTMLDivElement>(null)
    const eamountRef = useRef<HTMLInputElement>(null)
    const evatRef = useRef<HTMLInputElement>(null)
    const ediscRef = useRef<HTMLInputElement>(null)
    const epaidRef = useRef<HTMLInputElement>(null)
    const esaveRef = useRef<HTMLButtonElement>(null)

    const supplierOptions = useMemo<AibComboSupplierOption[]>(
      () =>
        suppliers.map((s) => ({
          value: s.idSupplier,
          label: s.supplierName || `${s.firstName} ${s.lastName ?? ''}`.trim(),
          data: {
            idSupplier: s.idSupplier,
            supplierName: s.supplierName,
            firstName: s.firstName,
            lastName: s.lastName,
          },
        })),
      [suppliers]
    )

    const allDescriptions = [...extraDescs, ...(lookupDescs ?? descriptions)].filter(
      (d, i, arr) => d.idDescription && arr.findIndex((x) => x.idDescription === d.idDescription) === i
    )
    const descOptions: ComboboxOption<number>[] = allDescriptions.map((d) => ({
      value: d.idDescription!,
      label: d.description!,
      data: { description: d.description!, code: generateLookupCode(d.description!) },
    }))
    const descCustomFilter = (option: ComboboxOption<number>, searchTerm: string) => {
      const search = searchTerm.toLowerCase()
      return (
        option.label.toLowerCase().includes(search) ||
        String(option.data?.code ?? '').toLowerCase().includes(search) ||
        String(option.data?.description ?? '').toLowerCase().includes(search)
      )
    }

    const handleCreateDesc = async (term: string): Promise<number> => {
      const created = await createExpMonthlyDescriptionSub({ descriptionSub: toTitleCase(term) })
      setExtraDescs((prev) => [...prev, created])
      return created.idDescription ?? 0
    }

    const focusSupplierInput = () => {
      const input = supplierRef.current?.querySelector('input')
      if (input) {
        input.focus()
        input.select()
      }
    }
    const focusDescInput = () => {
      const input = descRef.current?.querySelector('input')
      if (input) {
        input.focus()
        input.select()
      }
    }

    const currentDescId = isAdding ? newSub.idDescription : editingId !== null ? editSub.idDescription : 0

    useImperativeHandle(ref, () => ({
      focusAddRow: () => handleStartAdd(),
      focusDesc: () => {
        if (!isAdding) {
          handleStartAdd()
        } else {
          setTimeout(() => focusDescInput(), 100)
        }
      },
      focusSupplier: () => {
        if (!isAdding) handleStartAdd()
        else setTimeout(() => focusSupplierInput(), 100)
      },
      openDescSheet: () => setDescSheetOpen(true),
    }))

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

    const enterNext = (
      e: React.KeyboardEvent<HTMLInputElement>,
      nextRef: React.RefObject<HTMLElement | null>,
    ) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        nextRef.current?.focus()
        if (nextRef.current && 'select' in nextRef.current) {
          ;(nextRef.current as HTMLInputElement).select()
        }
      }
    }

    const handleStartAdd = () => {
      if (disabled) return
      setIsAdding(true)
      setNewSub(blankSub())
      setNewSubAttempted(false)
      setTimeout(() => supplierRef.current?.querySelector('input')?.focus(), 100)
    }

    const handleCancelAdd = () => {
      setIsAdding(false)
      setNewSub(blankSub())
      setNewSubAttempted(false)
    }

    const handleSaveNew = () => {
      if (newSub.idSupplier === 0 || newSub.idDescription === 0) {
        setNewSubAttempted(true)
        if (newSub.idSupplier === 0) focusSupplierInput()
        else focusDescInput()
        return
      }
      setNewSubAttempted(false)
      onCreateSub({
        idMonthly,
        idd: 0, // filled from the form's workingIdd by the parent
        idPaid: 0,
        idSupplier: newSub.idSupplier,
        billNo: newSub.billNo || null,
        idDescription: newSub.idDescription,
        vat: newSub.vat,
        amountSub: newSub.amountSub,
        vAmountSub: recalc(newSub).vAmountSub,
        discountSub: newSub.discountSub,
        totalSub: recalc(newSub).totalSub,
        paidSub: newSub.paidSub,
        balanceSub: recalc(newSub).balanceSub,
        finalized: newSub.finalized ? 1 : 0,
      })
      setNewSub(blankSub())
      // Stay on Supplier for next row (continuous entry)
      setTimeout(() => focusSupplierInput(), 100)
    }

    const handleStartEdit = (sub: ExpMonthlySubDetailDTO) => {
      setEditingId(sub.idMonthlySub)
      setEditSubAttempted(false)
      setEditSub({
        idSupplier: sub.idSupplier,
        billNo: sub.billNo ?? '',
        idDescription: sub.idDescription,
        vat: sub.vat,
        amountSub: sub.amountSub,
        vAmountSub: sub.vAmountSub,
        discountSub: sub.discountSub,
        totalSub: sub.totalSub,
        paidSub: sub.paidSub,
        balanceSub: sub.balanceSub,
        finalized: sub.finalized !== 0,
      })
      setTimeout(() => {
        const input = editSupplierRef.current?.querySelector('input')
        if (input) {
          input.focus()
          input.select()
        }
      }, 100)
    }

    const handleCancelEdit = () => {
      setEditingId(null)
      setEditSub(blankSub())
      setEditSubAttempted(false)
    }

    const handleSaveEdit = () => {
      if (editingId === null) return
      if (editSub.idSupplier === 0 || editSub.idDescription === 0) {
        setEditSubAttempted(true)
        return
      }
      setEditSubAttempted(false)
      const currentEditingId = editingId
      onUpdateSub(currentEditingId, {
        idSupplier: editSub.idSupplier,
        billNo: editSub.billNo || null,
        idDescription: editSub.idDescription,
        vat: editSub.vat,
        amountSub: editSub.amountSub,
        vAmountSub: recalc(editSub).vAmountSub,
        discountSub: editSub.discountSub,
        totalSub: recalc(editSub).totalSub,
        paidSub: editSub.paidSub,
        balanceSub: recalc(editSub).balanceSub,
        finalized: editSub.finalized ? 1 : 0,
      })
      setEditingId(null)
      setEditSub(blankSub())
      const currentIdx = subs.findIndex((s) => s.idMonthlySub === currentEditingId)
      if (currentIdx >= 0 && currentIdx < subs.length - 1) {
        const nextSub = subs[currentIdx + 1]
        setTimeout(() => {
          handleStartEdit(nextSub)
        }, 100)
      } else {
        onFocusMasterPaid?.()
      }
    }

    const handleDelete = (sub: ExpMonthlySubDetailDTO) => {
      if (!confirm(`Delete sub #${sub.idMonthlySub}?`)) return
      onDeleteSub(sub.idMonthlySub)
    }

    if (disabled) {
      return (
        <Card>
          <CardContent className="pt-4">
            <div className="relative flex items-center justify-center h-7">
              <h3 className="text-sm font-semibold">Monthly Subs</h3>
            </div>
            <span className="text-xs text-muted-foreground">
              Save the monthly expense first to add sub items.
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
                Monthly Subs <span className="text-muted-foreground">({subs.length})</span>
              </span>
            </div>

            {(isAdding || subs.length > 0) && (
              <div className="mt-1 overflow-x-auto overflow-y-hidden rounded-md border">
                <table className="w-full border-collapse text-xs" style={{ minWidth: 0 }}>
                  <thead className="sticky top-0 z-10 bg-muted/60">
                    <tr>
                      {/* Table Headers */}
                      <th className="border-b border-r p-2 font-medium text-right w-12 min-w-[45px]">ID</th>
                      <th className="border-b border-r p-2 font-medium text-right w-12 min-w-[45px]">SubID</th>
                      <th className="border-b border-r p-2 font-medium text-left min-w-[110px]">Supplier<span className="text-destructive ml-0.5">*</span></th>
                      <th className="border-b border-r p-2 font-medium text-left min-w-[110px]">Description<span className="text-destructive ml-0.5">*</span></th>
                      <th className="border-b border-r p-2 font-medium text-left min-w-[60px]">Bill No</th>
                      <th className="border-b border-r p-2 font-medium text-right min-w-[45px]">VAT%</th>
                      <th className="border-b border-r p-2 font-medium text-right min-w-[60px]">Amount</th>
                      <th className="border-b border-r p-2 font-medium text-right min-w-[60px]">VAT Amt</th>
                      <th className="border-b border-r p-2 font-medium text-right min-w-[55px]">Disc</th>
                      <th className="border-b border-r p-2 font-medium text-right min-w-[60px]">Total</th>
                      <th className="border-b border-r p-2 font-medium text-right min-w-[60px]">Paid</th>
                      <th className="border-b border-r p-2 font-medium text-right min-w-[55px]">Bal</th>
                      <th className="border-b border-r p-2 font-medium text-center min-w-[35px]">Fin</th>
                      <th className="border-b border-r p-2 font-medium text-center min-w-[60px]">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* ---------- Add row (continuous entry) ---------- */}
                    {isAdding && (
                      <tr className="border-b bg-emerald-50 hover:bg-emerald-100">
                        <td className="border-b border-r p-1 text-right tabular-nums w-12 min-w-[45px]">{idMonthly}</td>
                        <td className="border-b border-r p-1 text-right tabular-nums w-12 min-w-[45px]">—</td>
                        <td className="border-b border-r p-1 min-w-[110px]">
                          {/* AibComboSupplier for  Sub Supplier Add row */}
                          <div ref={supplierRef} className={cn("relative", newSubAttempted && !isNewSupplierValid && "ring-1 ring-destructive rounded-md")} style={{ zIndex: 100 }}>
                            <AibComboSupplier
                              value={newSub.idSupplier > 0 ? newSub.idSupplier : undefined}
                              onChange={(val) => {
                                const v = typeof val === 'number' ? val : 0
                                setNewSub((prev) => ({ ...prev, idSupplier: v }))
                                if (v > 0 && newSubAttempted) setNewSubAttempted(false)
                              }}
                              options={supplierOptions}
                              placeholder="Supplier *"
                              openOnFocus={false}
                              openOnClick
                              onCreateSupplier={onCreateSupplier}
                              onSelect={() => setTimeout(() => focusDescInput(), 100)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault()
                                  setTimeout(() => focusDescInput(), 100)
                                }
                              }}
                              className="w-full"
                            />
                          </div>
                        </td>
                        <td className="border-b border-r p-1 min-w-[110px]">
                          {/* AibCombobox for  Description Add row */}
                          <div
                            ref={descRef}
                            className={cn("relative", newSubAttempted && !isNewDescValid && "ring-1 ring-destructive rounded-md")}
                            style={{ zIndex: 100 }}
                            onDoubleClick={() => {
                              if (currentDescId > 0) setDescSheetOpen(true)
                            }}
                            title="Double-click to edit sub descriptions / Alt+F"
                          >
                            <AibCombobox<number>
                              value={newSub.idDescription > 0 ? newSub.idDescription : undefined}
                              onChange={(val) => {
                                const id = typeof val === 'number' ? val : 0
                                setNewSub((prev) => ({ ...prev, idDescription: id }))
                                if (id > 0 && newSubAttempted) setNewSubAttempted(false)
                              }}
                              options={descOptions}
                              placeholder="Description *"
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
                                    billRef.current?.focus()
                                    billRef.current?.select()
                                  }, 150)
                                }
                              }}
                            />
                          </div>
                        </td>
                        <td className="border-b border-r p-1 min-w-[60px]">
                          {/* Input for  Bill No Add row */}
                          <Input
                            ref={billRef}
                            className="h-7 text-xs"
                            value={newSub.billNo}
                            onChange={(e) => setNewSub((prev) => ({ ...prev, billNo: e.target.value.toUpperCase() }))}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault()
                                if (newSubRef.current.idSupplier && newSubRef.current.idDescription) {
                                  vatRef.current?.focus()
                                  vatRef.current?.select()
                                } else {
                                  onMasterNewEntry?.()
                                }
                              }
                            }}
                            placeholder="#"
                          />
                        </td>
                        <td className="border-b border-r p-1 text-right min-w-[45px]">
                          {/* AibInputNoSpin for  VAT% Add row */}
                          <AibInputNoSpin
                            ref={vatRef}
                            className="h-7 text-xs"
                            value={newSub.vat}
                            onChange={(v) => setNewSub((prev) => recalc({ ...prev, vat: v }))}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault()
                                amountRef.current?.focus()
                                amountRef.current?.select()
                              }
                            }}
                          />
                        </td>
                        <td className="border-b border-r p-1 text-right min-w-[60px]">
                          {/* AibInputNoSpin for  Amount Add row */}
                          <AibInputNoSpin
                            ref={amountRef}
                            className="h-7 text-xs"
                            value={newSub.amountSub}
                            onChange={(v) => setNewSub((prev) => recalc({ ...prev, amountSub: v }))}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault()
                                paidRef.current?.focus()
                                paidRef.current?.select()
                              }
                            }}
                          />
                        </td>
                        <td className="border-b border-r p-1 text-right tabular-nums min-w-[60px]">
                          {formatDecimal(recalc(newSub).vAmountSub)}
                        </td>
                        <td className="border-b border-r p-1 text-right min-w-[55px]">
                          {/* AibInputNoSpin for  Disc Add row */}
                          <AibInputNoSpin
                            ref={discRef}
                            className="h-7 text-xs"
                            value={newSub.discountSub}
                            onChange={(v) => setNewSub((prev) => recalc({ ...prev, discountSub: v }))}
                            onKeyDown={(e) => enterNext(e, paidRef)}
                          />
                        </td>
                        <td className="border-b border-r p-1 text-right tabular-nums font-medium min-w-[60px]">
                          {formatDecimal(recalc(newSub).totalSub)}
                        </td>
                        <td className="border-b border-r p-1 text-right min-w-[60px]">
                          {/* AibInputNoSpin for  Paid Add row */}
                          <AibInputNoSpin
                            ref={paidRef}
                            className="h-7 text-xs"
                            value={newSub.paidSub}
                            onChange={(v) => setNewSub((prev) => recalc({ ...prev, paidSub: v }))}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault()
                                if (newSubRef.current.amountSub + newSubRef.current.paidSub !== 0) handleSaveNew()
                                else onMasterNewEntry?.()
                              }
                            }}
                          />
                        </td>
                        <td className="border-b border-r p-1 text-right tabular-nums min-w-[55px]">
                          {formatDecimal(recalc(newSub).balanceSub)}
                        </td>
                        <td className="border-b border-r p-1 text-center min-w-[35px]">
                          {/* Checkbox for  Finalized Add row */}
                          <input
                            type="checkbox"
                            className="accent-emerald-600 cursor-pointer"
                            checked={newSub.finalized}
                            onChange={(e) => setNewSub((prev) => ({ ...prev, finalized: e.target.checked }))}
                          />
                        </td>
                        <td className="border-b border-r p-1 text-center whitespace-nowrap min-w-[60px]">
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
                            disabled={saving || !isNewValid}
                            title={!isNewValid ? "Supplier and Description are required" : "Enter - add sub"}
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
                      const isEditing = editingId === sub.idMonthlySub
                      return (
                        <Fragment key={sub.idMonthlySub}>
                          {isEditing ? (
                            <tr className="border-b bg-emerald-50 hover:bg-emerald-100">
                              <td className="border-b border-r p-1 text-right tabular-nums w-12 min-w-[45px]">{sub.idMonthly}</td>
                              <td className="border-b border-r p-1 text-right tabular-nums w-12 min-w-[45px]">{sub.idMonthlySub}</td>
                              <td className="border-b border-r p-1 min-w-[110px]">
                                {/* AibComboSupplier for  Sub Supplier Edit row */}
                                <div ref={editSupplierRef} className={cn("relative", editSubAttempted && !isEditSupplierValid && "ring-1 ring-destructive rounded-md")} style={{ zIndex: 100 }}>
                                  <AibComboSupplier
                                    value={editSub.idSupplier > 0 ? editSub.idSupplier : undefined}
                                    onChange={(val) => {
                                      const v = typeof val === 'number' ? val : 0
                                      setEditSub((prev) => ({ ...prev, idSupplier: v }))
                                      if (v > 0 && editSubAttempted) setEditSubAttempted(false)
                                    }}
                                    options={supplierOptions}
                                    placeholder="Supplier *"
                                    openOnFocus={false}
                                    openOnClick
                                    onCreateSupplier={onCreateSupplier}
                                    onSelect={() => setTimeout(() => editDescRef.current?.querySelector('input')?.focus(), 100)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault()
                                        setTimeout(() => editDescRef.current?.querySelector('input')?.focus(), 100)
                                      }
                                    }}
                                    className="w-full"
                                  />
                                </div>
                              </td>
                              <td className="border-b border-r p-1 min-w-[110px]">
                                {/* AibCombobox for  Description Edit row */}
                                <div
                                  ref={editDescRef}
                                  className={cn("relative", editSubAttempted && !isEditDescValid && "ring-1 ring-destructive rounded-md")}
                                  style={{ zIndex: 100 }}
                                  onDoubleClick={() => {
                                    if (currentDescId > 0) setDescSheetOpen(true)
                                  }}
                                  title="Double-click to edit sub descriptions / Alt+F"
                                >
                                  <AibCombobox<number>
                                    value={editSub.idDescription > 0 ? editSub.idDescription : undefined}
                                    onChange={(val) => {
                                      const id = typeof val === 'number' ? val : 0
                                      setEditSub((prev) => ({ ...prev, idDescription: id }))
                                      if (id > 0 && editSubAttempted) setEditSubAttempted(false)
                                    }}
                                    options={descOptions}
                                    placeholder="Description *"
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
                                          editBillRef.current?.focus()
                                          editBillRef.current?.select()
                                        }, 150)
                                      }
                                    }}
                                  />
                                </div>
                              </td>
                              <td className="border-b border-r p-1 min-w-[60px]">
                                {/* Input for  Bill No Edit row */}
                                <Input
                                  ref={editBillRef}
                                  className="h-7 text-xs"
                                  value={editSub.billNo}
                                  onChange={(e) => setEditSub((prev) => ({ ...prev, billNo: e.target.value.toUpperCase() }))}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault()
                                      if (editSubRef.current.idSupplier && editSubRef.current.idDescription) {
                                        evatRef.current?.focus()
                                        evatRef.current?.select()
                                      } else {
                                        onMasterNewEntry?.()
                                      }
                                    }
                                  }}
                                  placeholder="#"
                                />
                              </td>
                              <td className="border-b border-r p-1 text-right min-w-[45px]">
                                {/* AibInputNoSpin for  VAT% Edit row */}
                                <AibInputNoSpin
                                  ref={evatRef}
                                  className="h-7 text-xs"
                                  value={editSub.vat}
                                  onChange={(v) => setEditSub((prev) => recalc({ ...prev, vat: v }))}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault()
                                      eamountRef.current?.focus()
                                      eamountRef.current?.select()
                                    }
                                  }}
                                />
                              </td>
                              <td className="border-b border-r p-1 text-right min-w-[60px]">
                                {/* AibInputNoSpin for  Amount Edit row */}
                                <AibInputNoSpin
                                  ref={eamountRef}
                                  className="h-7 text-xs"
                                  value={editSub.amountSub}
                                  onChange={(v) => setEditSub((prev) => recalc({ ...prev, amountSub: v }))}
                                  onKeyDown={(e) => {
                                   if (e.key === 'Enter') {
                                     e.preventDefault()
                                     epaidRef.current?.focus()
                                     epaidRef.current?.select()
                                   }
                                  }}
                                />
                              </td>
                              <td className="border-b border-r p-1 text-right tabular-nums min-w-[60px]">
                                {formatDecimal(recalc(editSub).vAmountSub)}
                              </td>
                              <td className="border-b border-r p-1 text-right min-w-[55px]">
                                {/* AibInputNoSpin for  Disc Edit row */}
                                <AibInputNoSpin
                                  ref={ediscRef}
                                  className="h-7 text-xs"
                                  value={editSub.discountSub}
                                  onChange={(v) => setEditSub((prev) => recalc({ ...prev, discountSub: v }))}
                                  onKeyDown={(e) => enterNext(e, epaidRef)}
                                />
                              </td>
                              <td className="border-b border-r p-1 text-right tabular-nums font-medium min-w-[60px]">
                                {formatDecimal(recalc(editSub).totalSub)}
                              </td>
                              <td className="border-b border-r p-1 text-right min-w-[60px]">
                                {/* AibInputNoSpin for  Paid Edit row */}
                                <AibInputNoSpin
                                  ref={epaidRef}
                                  className="h-7 text-xs"
                                  value={editSub.paidSub}
                                  onChange={(v) => setEditSub((prev) => recalc({ ...prev, paidSub: v }))}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault()
                                      if (editSubRef.current.amountSub + editSubRef.current.paidSub !== 0) handleSaveEdit()
                                      else onMasterNewEntry?.()
                                    }
                                  }}
                                />
                              </td>
                              <td className="border-b border-r p-1 text-right tabular-nums min-w-[55px]">
                                {formatDecimal(recalc(editSub).balanceSub)}
                              </td>
                              <td className="border-b border-r p-1 text-center min-w-[35px]">
                                {/* Checkbox for  Finalized Edit row */}
                                <input
                                  type="checkbox"
                                  className="accent-emerald-600 cursor-pointer"
                                  checked={editSub.finalized}
                                  onChange={(e) => setEditSub((prev) => ({ ...prev, finalized: e.target.checked }))}
                                />
                              </td>
                              <td className="border-b border-r p-1 text-center whitespace-nowrap min-w-[60px]">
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
                                  disabled={saving || !isEditValid}
                                  title={!isEditValid ? "Supplier and Description are required" : "Save edit"}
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
                              <td className="border-b border-r p-1 text-right tabular-nums w-12 min-w-[45px]">{sub.idMonthly}</td>
                              <td className="border-b border-r p-1 text-right tabular-nums w-12 min-w-[45px]">{sub.idMonthlySub}</td>
                              <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[110px]">{sub.supplierName}</td>
                              <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[110px]">{sub.descriptionName}</td>
                              <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[60px]">{sub.billNo ? sub.billNo.toUpperCase() : '—'}</td>
                              <td className="border-b border-r p-1 text-right tabular-nums min-w-[45px]">{formatDecimal(sub.vat)}</td>
                              <td className="border-b border-r p-1 text-right tabular-nums min-w-[60px]">{formatDecimal(sub.amountSub)}</td>
                              <td className="border-b border-r p-1 text-right tabular-nums min-w-[60px]">{formatDecimal(sub.vAmountSub)}</td>
                              <td className="border-b border-r p-1 text-right tabular-nums min-w-[55px]">{formatDecimal(sub.discountSub)}</td>
                              <td className="border-b border-r p-1 text-right tabular-nums font-medium min-w-[60px]">{formatDecimal(sub.totalSub)}</td>
                              <td className="border-b border-r p-1 text-right tabular-nums min-w-[60px]">{formatDecimal(sub.paidSub)}</td>
                              <td className="border-b border-r p-1 text-right tabular-nums font-medium min-w-[55px]">{formatDecimal(sub.balanceSub)}</td>
                              <td className="border-b border-r p-1 text-center min-w-[35px]">{sub.finalized !== 0 ? '✓' : ''}</td>
                              <td className="border-b border-r p-1 text-center whitespace-nowrap min-w-[60px]">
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

            {!isAdding && subs.length === 0 && (
              <div className="mt-3 text-center py-6 text-muted-foreground text-xs">
                No sub items yet — click Add New or press Alt+W.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Sheet for  Monthly Sub Descriptions (lookup add/rename, double-click / Alt+F) */}
        <ExpMonthlySubDescriptionSheet
          isOpen={descSheetOpen}
          onClose={() => setDescSheetOpen(false)}
          currentDescriptionId={currentDescId > 0 ? currentDescId : null}
          onChanged={(descs) => {
            setLookupDescs(descs)
            setExtraDescs((prev) => prev.filter((d) => !descs.some((x) => x.idDescription === d.idDescription)))
          }}
        />
      </>
    )
  },
)

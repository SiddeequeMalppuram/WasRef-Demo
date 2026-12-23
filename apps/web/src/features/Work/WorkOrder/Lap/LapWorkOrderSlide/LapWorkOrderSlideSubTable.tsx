//#region web/src/features/Work/WorkOrder/Lap/LapWorkOrderSlide/LapWorkOrderSlideSubTable.tsx
/**
 * LapWorkOrderSlideSubTable — Standalone editable table for work sub-items.
 * Used inside LapWorkOrderSlideSheet (F8) as well as inline expand views.
 *
 * Features:
 * - Add row: Plus icon → Category → Description → Qty → Amount → VAT → Save/Cancel
 * - Edit row: Pencil icon → inline edit → Check/Cancel
 * - Delete row: Trash2 icon with confirm
 * - Expandable rows: nested expenses + products
 * - Auto-focus Category combobox via forwarded ref
 *
 * Hierarchy:
 *   Table wrapper (space-y-3 p-4)
 *     ├─ Header     → "Work Sub Items (n)" + Add button
 *     ├─ Table      → headers (Category … Total + Actions)
 *     │   ├─ Add row      → Category | Description | Qty | Rate | Amount | Discount | VAT | VAmount | Total | Save / Cancel
 *     │   ├─ View row     → Category badge | Description | Qty | Rate | Amount | Discount | VAT | VAmount | Total | Edit / Delete
 *     │   ├─ Edit row     → Category | Description | Qty | Rate | Amount | Discount | VAT | VAmount | Total | Save / Cancel
 *     │   └─ Expanded row → LapWorkOrderSlideSubExpense + LapWorkOrderSlideSubProduct (colSpan 12)
 *     └─ Empty state → "No work sub-items found" + Add Work Sub
 *
 * Enter chain:
 *   Category → Description → Qty → Amount → VAT → Save Sub Item
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { Fragment, useState, useRef, useEffect, useImperativeHandle, forwardRef } from 'react'
import { ChevronDown, ChevronUp, Plus, Check, X, Trash2, Pencil } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { AibCombobox } from '@/core/AibComponents/AibCombobox'
import { AibInputNoSpin, AibInputSpin } from '@/core/AibComponents/AibInput'
import type { WorkWorkSubDTO, WorkWorkSubExpenseDTO, WorkProductDTO, WorkCategoryDTO, WorkDescriptionDTO, LookupData } from '../../../Work.types'
import { createWorkCategory, createWorkDescription } from '../../../Work.api'
import { generateLookupCode, toTitleCase } from '@/core/lib/Aib.utils'
import { formatDecimal } from '@/core/lib/Aib.utils'
import { LapWorkOrderSlideSubProduct } from './LapWorkOrderSlideSub/LapWorkOrderSlideSubProduct'
import { LapWorkOrderSlideSubExpense } from './LapWorkOrderSlideSub/LapWorkOrderSlideSubExpense'

// -------------------------------------------------------------------------------
// -- Handle: LapWorkOrderSlideSubTableHandle ------------------------------------
// -------------------------------------------------------------------------------

// Exposed handle so the parent sheet can trigger focus on the Category combobox.
export interface LapWorkOrderSlideSubTableHandle {
  focusCategory: () => void
}

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface LapWorkOrderSlideSubTableProps {
  workOrderId: number
  idd: number
  idPaid: number
  workSubs: WorkWorkSubDTO[]
  products: WorkProductDTO[]
  expenses: WorkWorkSubExpenseDTO[]
  onUpdateWorkSub: (id: number, data: any) => void
  onCreateWorkSub: (data: any) => void
  onDeleteWorkSub: (id: number) => void
  onUpdateWorkWorkSubExpense: (id: number, data: any) => void
  onCreateWorkWorkSubExpense: (data: any) => void
  onDeleteWorkWorkSubExpense: (id: number) => void
  onUpdateWorkProduct: (id: number, data: any) => void
  onCreateWorkProduct: (data: any) => void
  onDeleteWorkProduct: (id: number) => void
  lookupData: LookupData
  /** Auto-start add mode and focus Category combobox (from parent sheet) */
  autoFocusAdd?: boolean
  /** Called after auto-focus has been applied */
  onAutoFocusConsumed?: () => void
  /** Fired after a new category is created via the combobox "Create" row. */
  onCategoryCreated?: (category: WorkCategoryDTO) => void
  /** Fired after a new description is created via the combobox "Create" row. */
  onDescriptionCreated?: (description: WorkDescriptionDTO) => void
}

// -------------------------------------------------------------------------------
// -- LapWorkOrderSlideSubTable --------------------------------------------------
// -------------------------------------------------------------------------------

export const LapWorkOrderSlideSubTable = forwardRef<LapWorkOrderSlideSubTableHandle, LapWorkOrderSlideSubTableProps>(
  function LapWorkOrderSlideSubTable(
    {
      workOrderId,
      idd,
      idPaid,
      workSubs,
      products,
      expenses,
      onUpdateWorkSub,
      onCreateWorkSub,
      onDeleteWorkSub,
      onUpdateWorkWorkSubExpense,
      onCreateWorkWorkSubExpense,
      onDeleteWorkWorkSubExpense,
      onUpdateWorkProduct,
      onCreateWorkProduct,
      onDeleteWorkProduct,
      lookupData,
      autoFocusAdd,
      onAutoFocusConsumed,
      onCategoryCreated,
      onDescriptionCreated,
    },
    ref,
  ) {
    // ---------------------------------------------------------------------------
    // -- Local state: edit row --------------------------------------------------
    // ---------------------------------------------------------------------------

    const [editingId, setEditingId] = useState<number | null>(null)
    const [editData, setEditData] = useState<Partial<WorkWorkSubDTO>>({})
    const [editSelectedDescIds, setEditSelectedDescIds] = useState<number[]>([])

    // ---------------------------------------------------------------------------
    // -- Local state: expand + add row ------------------------------------------
    // ---------------------------------------------------------------------------

    const [expandedSubId, setExpandedSubId] = useState<number | null>(null)

    const [isAdding, setIsAdding] = useState(false)
    const [newSubData, setNewSubData] = useState<Partial<WorkWorkSubDTO>>({})
    const [selectedDescIds, setSelectedDescIds] = useState<number[]>([])
    const [selectedCatId, setSelectedCatId] = useState<number | null>(null)

    // ---------------------------------------------------------------------------
    // -- Local state: locally-created lookups -----------------------------------
    // ---------------------------------------------------------------------------

    // Locally-created categories (added via "Create" in combobox)
    const [extraCats, setExtraCats] = useState<WorkCategoryDTO[]>([])
    // Locally-created descriptions (added via "Create" in combobox)
    const [extraDescs, setExtraDescs] = useState<WorkDescriptionDTO[]>([])

    // ---------------------------------------------------------------------------
    // -- Local state: combobox open ---------------------------------------------
    // ---------------------------------------------------------------------------

    const [catOpen, setCatOpen] = useState(false)
    const [descOpen, setDescOpen] = useState(false)

    // ---------------------------------------------------------------------------
    // -- Refs: keyboard navigation ----------------------------------------------
    // ---------------------------------------------------------------------------

    const addCatInputRef = useRef<HTMLDivElement>(null)
    const addDescInputRef = useRef<HTMLDivElement>(null)
    const addQtyRef = useRef<HTMLInputElement>(null)
    const addAmountRef = useRef<HTMLInputElement>(null)
    const addVATRef = useRef<HTMLInputElement>(null)
    const addSaveRef = useRef<HTMLButtonElement>(null)

    // ---------------------------------------------------------------------------
    // -- Handle: focusCategory --------------------------------------------------
    // ---------------------------------------------------------------------------

    // Expose focusCategory to the parent.
    useImperativeHandle(ref, () => ({
      focusCategory: () => {
        setIsAdding(true)
        setSelectedDescIds([])
        setSelectedCatId(null)
        setNewSubData({
          idWork: workOrderId,
          idCategory: null,
          qty: 1,
          rate: 0,
          amount: 0,
          discount: 0,
          vat: 0,
          vAmountSub: 0,
        })
        setCatOpen(true)
        setTimeout(() => {
          const input = addCatInputRef.current?.querySelector('input')
            if (input) {
              input.focus()
              input.select()
            }
        }, 200)
      },
    }))

    // ---------------------------------------------------------------------------
    // -- Effect: auto-focus Category on mount -----------------------------------
    // ---------------------------------------------------------------------------

    useEffect(() => {
      if (autoFocusAdd && !isAdding) {
        setIsAdding(true)
        setSelectedDescIds([])
        setSelectedCatId(null)
        setNewSubData({
          idWork: workOrderId,
          idCategory: null,
          qty: 1,
          rate: 0,
          amount: 0,
          discount: 0,
          vat: 0,
          vAmountSub: 0,
        })
        setCatOpen(true)
        setTimeout(() => {
          const input = addCatInputRef.current?.querySelector('input')
          if (input) {
            input.focus()
            input.select()
          }
          onAutoFocusConsumed?.()
        }, 200)
      }
    }, [autoFocusAdd, isAdding])

    // ---------------------------------------------------------------------------
    // -- Helpers: focus + select ------------------------------------------------
    // ---------------------------------------------------------------------------

    const focusAndSelectCat = () => {
      setCatOpen(true)
      setTimeout(() => {
        const input = addCatInputRef.current?.querySelector('input')
        if (input) {
          input.focus()
          input.select()
        }
      }, 200)
    }

    const focusAndSelectDesc = () => {
      setCatOpen(false)
      setDescOpen(true)
      setTimeout(() => {
        const input = addDescInputRef.current?.querySelector('input')
        if (input) {
          input.focus()
          input.select()
        }
      }, 200)
    }

    // ---------------------------------------------------------------------------
    // -- Enter chain: Category → Description → Qty → Amount → VAT → Save --------
    // ---------------------------------------------------------------------------

    const handleCatKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        // Let AibCombobox handle selection first, then navigate to Description
        // Don't call e.preventDefault() here - AibCombobox will handle it
        setTimeout(() => {
          focusAndSelectDesc()
        }, 100)
      }
    }

    const handleDescKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        // Let AibCombobox handle selection first, then move to Qty
        setTimeout(() => {
          setDescOpen(false)
          addQtyRef.current?.focus()
          addQtyRef.current?.select()
        }, 100)
      }
    }

    const handleQtyKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        addAmountRef.current?.focus()
        addAmountRef.current?.select()
      }
    }

    const handleAmountKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        addVATRef.current?.focus()
        addVATRef.current?.select()
      }
    }

    const handleVATKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        addSaveRef.current?.focus()
      }
    }

    // ---------------------------------------------------------------------------
    // -- Handlers: edit row -----------------------------------------------------
    // ---------------------------------------------------------------------------

    // Populate the edit form from the existing sub item
    const handleStartEdit = (sub: WorkWorkSubDTO) => {
      setEditingId(sub.idWorkSub)
      setEditData({ ...sub })
      const descText = sub.description || ''
      const matchedIds = descText.split(',').map((d) => d.trim()).flatMap((text) => {
        const match = allDescriptions.find((d) => d.description.toLowerCase() === text.toLowerCase())
        return match ? [match.idDescription] : []
      })
      setEditSelectedDescIds(matchedIds)
    }

    const handleCancelEdit = () => {
      setEditingId(null)
      setEditData({})
      setEditSelectedDescIds([])
    }

    const handleSave = () => {
      if (editingId) {
        const descriptionText = editSelectedDescIds.length > 0
          ? editSelectedDescIds
              .map((id) => allDescriptions.find((d) => d.idDescription === id)?.description)
              .filter(Boolean)
              .join(', ')
          : editData.description
        const amount = editData.amount ?? 0
        const discount = editData.discount ?? 0
        const vat = editData.vat ?? 0
        const vAmountSub = editData.vAmountSub ?? ((amount - discount) * (vat / 100))
        onUpdateWorkSub(editingId, { ...editData, description: descriptionText, vAmountSub })
        handleCancelEdit()
      }
    }

    // ---------------------------------------------------------------------------
    // -- Handlers: add row ------------------------------------------------------
    // ---------------------------------------------------------------------------

    // Reset the add form and focus the Category combobox
    const handleStartAdd = () => {
      setIsAdding(true)
      setSelectedDescIds([])
      setSelectedCatId(null)
      setNewSubData({
        idWork: workOrderId,
        idCategory: null,
        qty: 1,
        rate: 0,
        amount: 0,
        discount: 0,
        vat: 0,
        vAmountSub: 0,
      })
      focusAndSelectCat()
    }

    const handleCancelAdd = () => {
      setIsAdding(false)
      setNewSubData({})
      setSelectedDescIds([])
      setSelectedCatId(null)
      setCatOpen(false)
      setDescOpen(false)
    }

    const handleSaveNew = () => {
      if (selectedCatId && selectedDescIds.length > 0) {
        const descriptionText = selectedDescIds
          .map((id) => allDescriptions.find((d) => d.idDescription === id)?.description)
          .filter(Boolean)
          .join(', ')
        const amount = newSubData.amount ?? 0
        const discount = newSubData.discount ?? 0
        const vat = newSubData.vat ?? 0
        const vAmountSub = newSubData.vAmountSub ?? ((amount - discount) * (vat / 100))
        onCreateWorkSub({ ...newSubData, idCategory: selectedCatId, description: descriptionText, vAmountSub })
        handleCancelAdd()
      }
    }

    const handleSaveNewKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        handleSaveNew()
      }
    }

    // ---------------------------------------------------------------------------
    // -- Handlers: delete + discount double-click -------------------------------
    // ---------------------------------------------------------------------------

    // Confirm, then call the parent delete handler
    const handleDeleteWorkSub = (id: number) => {
      if (!confirm('Are you sure you want to delete this work sub item?')) return
      onDeleteWorkSub(id)
    }

    // Double-click on Discount folds VAmount into the discount
    const handleDiscountDoubleClick = (sub: WorkWorkSubDTO) => {
      const newDiscount = sub.discount + sub.vAmountSub
      onUpdateWorkSub(sub.idWorkSub, { discount: newDiscount })
    }

    // ---------------------------------------------------------------------------
    // -- Derived: description options -------------------------------------------
    // ---------------------------------------------------------------------------

    // Merged description list includes locally-created ones so text resolution works immediately.
    const allDescriptions = [...extraDescs, ...lookupData.descriptions].filter(
      (d, i, arr) => arr.findIndex((x) => x.idDescription === d.idDescription) === i
    )
    const descOptions = allDescriptions.map((d) => ({
      value: d.idDescription,
      label: d.description,
      data: { description: d.description, code: generateLookupCode(d.description) },
    }))

    // ---------------------------------------------------------------------------
    // -- Derived: category options ----------------------------------------------
    // ---------------------------------------------------------------------------

    const catOptions = [...extraCats, ...lookupData.categories]
      .filter((c, i, arr) => arr.findIndex((x) => x.idCategory === c.idCategory) === i)
      .map((c) => ({
        value: c.idCategory,
        label: c.category,
        data: { category: c.category, code: generateLookupCode(c.category) },
      }))

    // ---------------------------------------------------------------------------
    // -- Handlers: create lookup on the fly -------------------------------------
    // ---------------------------------------------------------------------------

    // Create the category when it is not found
    const handleCreateCategory = async (term: string): Promise<number> => {
      const created = await createWorkCategory({ category: toTitleCase(term) })
      setExtraCats((prev) => [...prev, created])
      onCategoryCreated?.(created)
      return created.idCategory
    }

    // Create the description when it is not found
    const handleCreateDescription = async (term: string): Promise<number> => {
      const created = await createWorkDescription({ description: toTitleCase(term) })
      setExtraDescs((prev) => [...prev, created])
      onDescriptionCreated?.(created)
      return created.idDescription
    }

    // ---------------------------------------------------------------------------
    // -- Helpers: combobox filters + column count -------------------------------
    // ---------------------------------------------------------------------------

    const descCustomFilter = (option: (typeof descOptions)[0], searchTerm: string) => {
      const search = searchTerm.toLowerCase()
      return (
        option.label.toLowerCase().includes(search) ||
        option.data?.code?.includes(search) ||
        (option.data?.description as string)?.toLowerCase().includes(search)
      )
    }

    const catCustomFilter = (option: (typeof catOptions)[0], searchTerm: string) => {
      const search = searchTerm.toLowerCase()
      return (
        option.label.toLowerCase().includes(search) ||
        option.data?.code?.includes(search) ||
        (option.data?.category as string)?.toLowerCase().includes(search)
      )
    }

    const COL_COUNT = 12

    // ---------------------------------------------------------------------------
    // -- Render: empty state ----------------------------------------------------
    // ---------------------------------------------------------------------------

    if (workSubs.length === 0 && !isAdding) {
      return (
        /* Card for  Empty state */
        <div className="text-center py-8 text-gray-500">
          {/* Label for  Empty state message */}
          <p>No work sub-items found</p>
          {/* Button for Add Work Sub */}
          <button
            onClick={handleStartAdd}
            className="mt-2 inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" /> Add Work Sub
          </button>
        </div>
      )
    }

    // ---------------------------------------------------------------------------
    // -- Render -----------------------------------------------------------------
    // ---------------------------------------------------------------------------

    return (
      /* Card for  Work Sub Items table */
      <div className="space-y-3 p-4">
        {/* ======================================================================== */}
        {/* Header — title + count + Add button                                      */}
        {/* ======================================================================== */}
        {/* Header: title + Add icon button */}
        <div className="flex justify-between items-center">
          {/* Label for  Work Sub Items title */}
          <h4 className="text-sm font-semibold text-gray-700">Work Sub Items ({workSubs.length})</h4>
          <div className="flex items-center gap-2">
            {/* Button for Add (starts a new sub item row) */}
            {!isAdding && (
              <button
                onClick={handleStartAdd}
                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 border border-blue-200 rounded transition-colors"
                title="Add Work Sub"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            )}
          </div>
        </div>

        {/* ======================================================================== */}
        {/* Table — headers + add row + sub rows                                     */}
        {/* ======================================================================== */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-100 border-b">
                {/* Table Headers */}
                {/* Table Header for  Expand */}
                <th className="px-1 py-2 text-left text-xs font-semibold w-6"></th>
                {/* Table Header for  Category */}
                <th className="px-2 py-2 text-left text-xs font-semibold w-28">Category</th>
                {/* Table Header for  Description */}
                <th className="px-2 py-2 text-left text-xs font-semibold w-80">Description</th>
                {/* Table Header for  Qty */}
                <th className="px-2 py-2 text-right text-xs font-semibold">Qty</th>
                {/* Table Header for  Rate */}
                <th className="px-2 py-2 text-right text-xs font-semibold">Rate</th>
                {/* Table Header for  Amount */}
                <th className="px-2 py-2 text-right text-xs font-semibold">Amount</th>
                {/* Table Header for  Discount */}
                <th className="px-2 py-2 text-right text-xs font-semibold">Discount</th>
                {/* Table Header for  VAT */}
                <th className="px-2 py-2 text-right text-xs font-semibold">VAT</th>
                {/* Table Header for  VAmount */}
                <th className="px-2 py-2 text-right text-xs font-semibold">VAmount</th>
                {/* Table Header for  Total */}
                <th className="px-2 py-2 text-right text-xs font-semibold">Total</th>
                {/* Table Header for  Actions */}
                <th className="px-2 py-2 text-left text-xs font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {/* ======================================================================== */}
              {/* Add row — Category → Description → Qty → Rate → Amount → Disc → VAT      */}
              {/* ======================================================================== */}
              {/* ---------- Add row ---------- */}
              {isAdding && (
                <tr className="border-b bg-blue-50 hover:bg-blue-100">
                  <td className="px-1 py-1">
                    <ChevronDown className="w-3 h-3 text-gray-400" />
                  </td>
                  <td className="px-2 py-1 relative" style={{ overflow: 'visible' }}>
                    <div ref={addCatInputRef} className="relative" style={{ zIndex: 100 }}>
                      {/* AibCombobox for  Category Add row */}
                      <AibCombobox<number>
                        value={selectedCatId}
                        onChange={(val) => setSelectedCatId(typeof val === 'number' ? val : null)}
                        options={catOptions}
                        placeholder="Search category..."
                        allowClear={false}
                        allowCreate
                        onCreate={handleCreateCategory}
                        className="w-full min-w-[110px]"
                        inputClassName="h-8 text-sm py-1 px-2"
                        dropdownClassName="text-sm min-w-[250px] max-h-[300px] overflow-y-auto z-[100]"
                        customFilter={catCustomFilter}
                        open={catOpen}
                        onOpenChange={setCatOpen}
                        onInputKeyDown={handleCatKeyDown}
                        openOnFocus={false}
                      />
                    </div>
                  </td>
                  <td className="px-2 py-1 relative" style={{ overflow: 'visible' }}>
                    <div ref={addDescInputRef} className="relative" style={{ zIndex: 100 }}>
                      {/* AibCombobox for  Description Add row */}
                      <AibCombobox<number>
                        value={selectedDescIds}
                        onChange={(val) => setSelectedDescIds(Array.isArray(val) ? val : val ? [val] : [])}
                        options={descOptions}
                        multiple
                        placeholder="Search description..."
                        allowClear={false}
                        allowCreate
                        onCreate={handleCreateDescription}
                        className="w-full min-w-[300px]"
                        inputClassName="h-8 text-sm py-1 px-2"
                        dropdownClassName="text-sm min-w-[300px] max-h-[300px] overflow-y-auto z-[100]"
                        customFilter={descCustomFilter}
                        open={descOpen}
                        onOpenChange={setDescOpen}
                        onInputKeyDown={handleDescKeyDown}
                        openOnFocus={false}
                      />
                    </div>
                  </td>
                  <td className="px-2 py-1 text-right">
                    {/* AibInputSpin for  Qty */}
                    <AibInputSpin
                      ref={addQtyRef}
                      value={newSubData.qty ?? 1}
                      onChange={(val) => {
                        const currentAmount = newSubData.amount ?? 0
                        const newRate = val !== 0 ? currentAmount / val : 0
                        const discount = newSubData.discount ?? 0
                        const vat = newSubData.vat ?? 0
                        const vAmountSub = (currentAmount - discount) * (vat / 100)
                        setNewSubData({ ...newSubData, qty: val, rate: newRate, vAmountSub })
                      }}
                      onKeyDown={handleQtyKeyDown}
                    />
                  </td>
                  <td className="px-2 py-1 text-right">
                    {/* AibInputNoSpin for  Rate */}
                    <AibInputNoSpin
                      value={newSubData.rate ?? 0}
                      onChange={(val) => {
                        const qty = newSubData.qty ?? 1
                        const amount = qty * val
                        const discount = newSubData.discount ?? 0
                        const vat = newSubData.vat ?? 0
                        const vAmountSub = (amount - discount) * (vat / 100)
                        setNewSubData({ ...newSubData, rate: val, amount, vAmountSub })
                      }}
                    />
                  </td>
                  <td className="px-2 py-1 text-right">
                    {/* AibInputNoSpin for  Amount */}
                    <AibInputNoSpin
                      ref={addAmountRef}
                      value={newSubData.amount ?? 0}
                      onChange={(val) => {
                        const currentQty = newSubData.qty ?? 1
                        const newRate = currentQty !== 0 ? val / currentQty : 0
                        const discount = newSubData.discount ?? 0
                        const vat = newSubData.vat ?? 0
                        const vAmountSub = (val - discount) * (vat / 100)
                        setNewSubData({ ...newSubData, amount: val, rate: newRate, vAmountSub })
                      }}
                      onKeyDown={handleAmountKeyDown}
                    />
                  </td>
                  <td className="px-2 py-1 text-right">
                    {/* AibInputNoSpin for  Discount */}
                    <AibInputNoSpin
                      value={newSubData.discount ?? 0}
                      onDoubleClick={() => {
                        const currentVAmount = newSubData.vAmountSub ?? 0
                        const currentDiscount = newSubData.discount ?? 0
                        const newDiscount = currentDiscount + currentVAmount
                        setNewSubData({ ...newSubData, discount: newDiscount })
                      }}
                      onChange={(val) => {
                        const amount = newSubData.amount ?? 0
                        const vat = newSubData.vat ?? 0
                        const vAmountSub = (amount - val) * (vat / 100)
                        setNewSubData({ ...newSubData, discount: val, vAmountSub })
                      }}
                    />
                  </td>
                  <td className="px-2 py-1 text-right">
                    <div className="relative inline-block">
                      {/* AibInputNoSpin for  VAT */}
                      <AibInputNoSpin
                        ref={addVATRef}
                        value={newSubData.vat ?? 0}
                        onChange={(val) => {
                          const amount = newSubData.amount ?? 0
                          const discount = newSubData.discount ?? 0
                          const vAmountSub = (amount - discount) * (val / 100)
                          setNewSubData({ ...newSubData, vat: val, vAmountSub })
                        }}
                        onKeyDown={handleVATKeyDown}
                      />
                      <span className="absolute right-6 top-1/2 -translate-y-1/2 text-xs text-gray-500 pointer-events-none">%</span>
                    </div>
                  </td>
                  <td className="px-2 py-1 text-right">
                    {formatDecimal(
                      newSubData.vAmountSub ??
                        ((newSubData.amount ?? 0) - (newSubData.discount ?? 0)) * ((newSubData.vat ?? 0) / 100),
                    )}
                  </td>
                  <td className="px-2 py-1 text-right font-semibold">
                    {formatDecimal(
                      ((newSubData.amount ?? 0) - (newSubData.discount ?? 0)) +
                        (newSubData.vAmountSub ?? 0),
                    )}
                  </td>
                  <td className="px-2 py-1">
                    <div className="flex gap-1">
                      {/* Button for  Save Sub Item */}
                      <button
                        ref={addSaveRef}
                        onClick={handleSaveNew}
                        onKeyDown={handleSaveNewKeyDown}
                        className="p-1 text-green-600 hover:bg-green-50 rounded transition-colors"
                        title="Save"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      {/* Button for  Cancel Sub Item */}
                      <button onClick={handleCancelAdd} className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors" title="Cancel">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              )}

              {/* ======================================================================== */}
              {/* Sub rows — view / edit / expand                                          */}
              {/* ======================================================================== */}
              {/* ---------- Sub rows ---------- */}
              {workSubs.map((sub) => {
                const isExpanded = expandedSubId === sub.idWorkSub

                return (
                  <Fragment key={sub.idWorkSub}>
                    <tr className="border-b hover:bg-gray-50">
                      {editingId === sub.idWorkSub ? (
                        <>
                          {/* Expand chevron */}
                          <td className="px-1 py-1">
                            {/* Button for  Toggle expanded sub row */}
                            <button
                              onClick={() => setExpandedSubId(isExpanded ? null : sub.idWorkSub)}
                              className="p-0.5 text-gray-500 hover:text-gray-900"
                            >
                              {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                            </button>
                          </td>
                          {/* Edit: Category */}
                          <td className="px-2 py-1 relative" style={{ overflow: 'visible' }}>
                            <div className="relative" style={{ zIndex: 100 }}>
                              {/* AibCombobox for  Category Edit row */}
                              <AibCombobox<number>
                                onChange={(val) =>
                                  setEditData({ ...editData, idCategory: typeof val === 'number' ? val : undefined })
                                }
                                options={catOptions}
                                placeholder="Search category..."
                                allowClear={false}
                                allowCreate
                                onCreate={handleCreateCategory}
                                className="w-full min-w-[110px]"
                                inputClassName="h-8 text-sm py-1 px-2"
                                dropdownClassName="text-sm min-w-[250px] max-h-[300px] overflow-y-auto z-[100]"
                                customFilter={catCustomFilter}
                                openOnFocus={false}
                              />
                            </div>
                          </td>
                          {/* Edit: Description */}
                          <td className="px-2 py-1 relative" style={{ overflow: 'visible' }}>
                            <div className="relative" style={{ zIndex: 100 }}>
                              {/* AibCombobox for  Description Edit row */}
                              <AibCombobox<number>
                                value={editSelectedDescIds}
                                onChange={(val) =>
                                  setEditSelectedDescIds(Array.isArray(val) ? val : val ? [val] : [])
                                }
                                options={descOptions}
                                multiple
                                placeholder="Search description..."
                                allowClear={false}
                                allowCreate
                                onCreate={handleCreateDescription}
                                className="w-full min-w-[300px]"
                                inputClassName="h-8 text-sm py-1 px-2"
                                dropdownClassName="text-sm min-w-[300px] max-h-[300px] overflow-y-auto z-[100]"
                                customFilter={descCustomFilter}
                                openOnFocus={false}
                              />
                            </div>
                          </td>
                          {/* Edit: Qty */}
                          <td className="px-2 py-1 text-right">
                            {/* AibInput for  Edit: Qty */}
                            <AibInputSpin
                              className="w-16 h-7 text-xs text-right"
                              value={editData.qty ?? sub.qty}
                              onChange={(val) => {
                                const currentAmount = editData.amount ?? sub.amount ?? 0
                                const newRate = val !== 0 ? currentAmount / val : (editData.rate ?? sub.rate)
                                const discount = editData.discount ?? sub.discount ?? 0
                                const vat = editData.vat ?? sub.vat ?? 0
                                const vAmountSub = (currentAmount - discount) * (vat / 100)
                                setEditData({ ...editData, qty: val, rate: newRate, vAmountSub })
                              }}
                            />
                          </td>
                          {/* Edit: Rate */}
                          <td className="px-2 py-1 text-right">
                            {/* AibInput for  Edit: Rate */}
                            <AibInputNoSpin
                              value={editData.rate ?? sub.rate}
                              onChange={(val) => {
                                const qty = editData.qty ?? sub.qty
                                const amount = qty * val
                                const discount = editData.discount ?? sub.discount ?? 0
                                const vat = editData.vat ?? sub.vat ?? 0
                                const vAmountSub = (amount - discount) * (vat / 100)
                                setEditData({ ...editData, rate: val, amount, vAmountSub })
                              }}
                            />
                          </td>
                          {/* Edit: Amount */}
                          <td className="px-2 py-1 text-right">
                            {/* AibInput for  Edit: Amount */}
                            <AibInputNoSpin
                              value={editData.amount ?? sub.amount}
                              onChange={(val) => {
                                const currentQty = editData.qty ?? sub.qty ?? 1
                                const newRate = currentQty !== 0 ? val / currentQty : (editData.rate ?? sub.rate)
                                const discount = editData.discount ?? sub.discount ?? 0
                                const vat = editData.vat ?? sub.vat ?? 0
                                const vAmountSub = (val - discount) * (vat / 100)
                                setEditData({ ...editData, amount: val, rate: newRate, vAmountSub })
                              }}
                            />
                          </td>
                          {/* Edit: Discount */}
                          <td className="px-2 py-1 text-right">
                            {/* AibInput for  Edit: Discount */}
                            <AibInputNoSpin
                              value={editData.discount ?? sub.discount}
                              onDoubleClick={() => {
                                const currentVAmount = editData.vAmountSub ?? sub.vAmountSub ?? 0
                                const currentDiscount = editData.discount ?? sub.discount ?? 0
                                const newDiscount = currentDiscount + currentVAmount
                                setEditData({ ...editData, discount: newDiscount })
                              }}
                              onChange={(val) => {
                                const amount = editData.amount ?? sub.amount ?? 0
                                const vat = editData.vat ?? sub.vat ?? 0
                                const vAmountSub = (amount - val) * (vat / 100)
                                setEditData({ ...editData, discount: val, vAmountSub })
                              }}
                            />
                          </td>
                          {/* Edit: VAT */}
                          <td className="px-2 py-1 text-right">
                            <div className="relative inline-block">
                              {/* AibInput for  Edit: VAT */}
                              <AibInputNoSpin
                                value={editData.vat ?? sub.vat}
                                onChange={(val) => {
                                  const amount = editData.amount ?? sub.amount ?? 0
                                  const discount = editData.discount ?? sub.discount ?? 0
                                  const vAmountSub = (amount - discount) * (val / 100)
                                  setEditData({ ...editData, vat: val, vAmountSub })
                                }}
                              />
                              <span className="absolute right-6 top-1/2 -translate-y-1/2 text-xs text-gray-500 pointer-events-none">%</span>
                            </div>
                          </td>
                          {/* Edit: VAmount */}
                          <td className="px-2 py-1 text-right">
                            {formatDecimal(editData.vAmountSub ?? sub.vAmountSub)}
                          </td>
                          {/* Edit: Total */}
                          <td className="px-2 py-1 text-right font-semibold">
                            {formatDecimal(
                              ((editData.amount ?? sub.amount ?? 0) - (editData.discount ?? sub.discount ?? 0)) +
                                (editData.vAmountSub ?? sub.vAmountSub ?? 0),
                            )}
                          </td>
                          {/* Edit: Actions — Check / X */}
                          <td className="px-2 py-1">
                            <div className="flex gap-1">
                              {/* Button for  Save Sub Item */}
                              <button onClick={handleSave} className="p-1 text-green-600 hover:bg-green-50 rounded transition-colors" title="Save">
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              {/* Button for  Cancel Sub Item */}
                              <button onClick={handleCancelEdit} className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors" title="Cancel">
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </>
                      ) : (
                        <>
                          {/* View: Expand chevron */}
                          <td className="px-1 py-1">
                            {/* Button for  Toggle expanded sub row */}
                            <button
                              onClick={() => setExpandedSubId(isExpanded ? null : sub.idWorkSub)}
                              className="p-0.5 text-gray-500 hover:text-gray-900"
                            >
                              {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                            </button>
                          </td>
                          {/* View: Category */}
                          <td className="px-2 py-1">
                            {/* Badge for  Category */}
                            <Badge variant="secondary" className="text-xs">
                              {lookupData.categories.find((c) => c.idCategory === sub.idCategory)?.category || '-'}
                            </Badge>
                          </td>
                          {/* View: Description */}
                          <td className="px-1 py-1">{sub.description || '-'}</td>
                          {/* View: Qty */}
                          <td className="px-2 py-1 text-right">{sub.qty}</td>
                          {/* View: Rate */}
                          <td className="px-2 py-1 text-right">{formatDecimal(sub.rate)}</td>
                          {/* View: Amount */}
                          <td className="px-2 py-1 text-right font-semibold">{formatDecimal(sub.amount)}</td>
                          {/* View: Discount */}
                          {/* Label for  Discount (double-click adds VAmount to it) */}
                          <td
                            className="px-2 py-1 text-right cursor-pointer"
                            onDoubleClick={() => handleDiscountDoubleClick(sub)}
                            title="Double-click to add VAmount to Discount"
                          >
                            {formatDecimal(sub.discount)}
                          </td>
                          {/* View: VAT */}
                          <td className="px-2 py-1 text-right">{sub.vat}%</td>
                          {/* View: VAmount */}
                          <td className="px-2 py-1 text-right">{formatDecimal(sub.vAmountSub)}</td>
                          {/* View: Total */}
                          <td className="px-2 py-1 text-right font-semibold">{formatDecimal(sub.amount - sub.discount + sub.vAmountSub)}</td>
                          {/* View: Actions — Pencil / Trash2 */}
                          <td className="px-2 py-1">
                            <div className="flex gap-1">
                              {/* Button for  Edit Sub Item */}
                              <button
                                onClick={() => handleStartEdit(sub)}
                                className="p-1 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                                title="Edit"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              {/* Button for  Delete Sub Item */}
                              <button
                                onClick={() => handleDeleteWorkSub(sub.idWorkSub)}
                                className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors"
                                title="Delete"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </>
                      )}
                    </tr>

                    {/* ======================================================================== */}
                    {/* Expanded row — expenses + products                                       */}
                    {/* ======================================================================== */}
                    {/* ── Expanded: Expenses + Products ──────── */}
                    {isExpanded && (
                      <tr key={`expanded-${sub.idWorkSub}`} className="bg-gray-50">
                        <td colSpan={COL_COUNT} className="px-6 py-2">
                          <div className="space-y-3">
                            {/* Card for  Sub expenses table */}
                            <LapWorkOrderSlideSubExpense
                              idWork={workOrderId}
                              idd={idd}
                              idPaid={idPaid}
                              subExpenses={expenses}
                              suppliers={lookupData.suppliers}
                              onUpdateWorkWorkSubExpense={onUpdateWorkWorkSubExpense}
                              onCreateWorkWorkSubExpense={onCreateWorkWorkSubExpense}
                              onDeleteWorkWorkSubExpense={onDeleteWorkWorkSubExpense}
                            />
                            {/* Card for  Sub products table */}
                            <LapWorkOrderSlideSubProduct
                              idWork={workOrderId}
                              subProducts={products}
                              onUpdateWorkProduct={onUpdateWorkProduct}
                              onCreateWorkProduct={onCreateWorkProduct}
                              onDeleteWorkProduct={onDeleteWorkProduct}
                            />
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    )
  },
)
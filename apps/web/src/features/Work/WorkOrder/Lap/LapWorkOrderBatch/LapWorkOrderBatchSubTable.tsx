//#region web/src/features/Work/WorkOrder/Lap/LapWorkOrderBatch/LapWorkOrderBatchSubTable.tsx
/**
 * LapWorkOrderBatchSubTable - keyboard-first inline table for Work_WorkSub,
 * used inside LapWorkOrderBatchSheet. Twin of WorkBatchSubTable but wired to
 * the `/api/work-*` endpoint types and API.
 *
 * Columns: Category, Description, Qty, Rate, Amount, Discount, VAT, Total,
 * Actions. Only direct Work_WorkSub fields (no expenses/products).
 *
 * Enter chain: Category -> Description -> Qty -> Amount -> VAT -> Save.
 * After saving a row the add-row stays open for continuous entry.
 * Category and Description use AibCombobox with searchable code field.
 * Alt+W focuses add row, F8 focuses Description combobox.
 *
 * Hierarchy:
 *   Table (inline, overflow-visible)
 *     ├─ Guard       → "Save the work order first…" while the master is unsaved
 *     ├─ Empty state → "No work sub-items found" + Add Work Sub
 *     └─ Table       → Add New toolbar
 *                      ├─ Header   → expand | Category | Description F8 | Qty | Rate | Amount | Discount | VAT | Total | Actions
 *                      ├─ Add row  → Category | Description | Qty | Rate | Amount | Discount | VAT | Total | Save / Cancel
 *                      ├─ Sub rows → view row | edit row
 *                      └─ Expanded → LapWorkOrderExpandSubExpense + LapWorkOrderExpandSubProduct
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { forwardRef, Fragment, useImperativeHandle, useState, useRef } from 'react'
import { ChevronDown, ChevronUp, Plus, Check, X, Trash2, Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { AibCombobox } from '@/core/AibComponents/AibCombobox'
import { AibInputNoSpin, AibInputSpin } from '@/core/AibComponents/AibInput'

import type { WorkWorkSubDTO, WorkWorkSubExpenseDTO, WorkProductDTO, WorkCategoryDTO, WorkDescriptionDTO, LookupData } from '../../../Work.types'
import { createWorkCategory, createWorkDescription } from '../../../Work.api'
import { createWorkWorkDefaultSub } from '../../../Work.utils'
import { generateLookupCode, toTitleCase } from '@/core/lib/Aib.utils'
import { formatDecimal } from '@/core/lib/Aib.utils'
import { LapWorkOrderExpandSubExpense } from '../LapWorkOrderExpand/LapWorkOrderExpandSub/LapWorkOrderExpandSubExpense'
import { LapWorkOrderExpandSubProduct } from '../LapWorkOrderExpand/LapWorkOrderExpandSub/LapWorkOrderExpandSubProduct'

// -------------------------------------------------------------------------------
// -- Types: imperative handle ---------------------------------------------------
// -------------------------------------------------------------------------------

export interface LapWorkOrderBatchSubTableHandle {
  focusAddRow: () => void
  focusDesc: () => void
}

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface LapWorkOrderBatchSubTableProps {
  workOrderId: number
  idd: number
  idPaid: number
  workSubs: WorkWorkSubDTO[]
  lookupData: LookupData
  disabled: boolean
  onUpdateWorkSub: (id: number, data: any) => void
  onCreateWorkSub: (data: any) => void
  onDeleteWorkSub: (id: number) => void
  /** Fired when Enter is pressed in Description while Category is empty. */
  onDescEnterNoCategory?: () => void
  /** Fired after a new category is created via the combobox "Create" row. */
  onCategoryCreated?: (category: WorkCategoryDTO) => void
  /** Fired after a new description is created via the combobox "Create" row. */
  onDescriptionCreated?: (description: WorkDescriptionDTO) => void
  /** Sub-expense rows (all subs) + CRUD handlers. */
  expenses: WorkWorkSubExpenseDTO[]
  onUpdateWorkSubExpense: (id: number, data: any) => void
  onCreateWorkSubExpense: (data: any) => void
  onDeleteWorkSubExpense: (id: number) => void
  /** Product rows (all subs) + CRUD handlers. */
  products: WorkProductDTO[]
  onUpdateWorkProduct: (id: number, data: any) => void
  onCreateWorkProduct: (data: any) => void
  onDeleteWorkProduct: (id: number) => void
}

// -------------------------------------------------------------------------------
// -- LapWorkOrderBatchSubTable --------------------------------------------------
// -------------------------------------------------------------------------------

export const LapWorkOrderBatchSubTable = forwardRef<LapWorkOrderBatchSubTableHandle, LapWorkOrderBatchSubTableProps>(
  function LapWorkOrderBatchSubTable(
    {
      workOrderId,
      idd,
      idPaid,
      workSubs,
      lookupData,
      disabled,
      onUpdateWorkSub,
      onCreateWorkSub,
      onDeleteWorkSub,
      onDescEnterNoCategory,
      onCategoryCreated,
      onDescriptionCreated,
      expenses,
      onUpdateWorkSubExpense,
      onCreateWorkSubExpense,
      onDeleteWorkSubExpense,
      products,
      onUpdateWorkProduct,
      onCreateWorkProduct,
      onDeleteWorkProduct,
    },
    ref
  ) {
    // ---------------------------------------------------------------------------
    // -- Local state: edit / expand / add rows ----------------------------------
    // ---------------------------------------------------------------------------

    // Edit state
    const [editingId, setEditingId] = useState<number | null>(null)
    const [editData, setEditData] = useState<Partial<WorkWorkSubDTO>>({})
    const [editSelectedDescIds, setEditSelectedDescIds] = useState<number[]>([])
    // Expand state
    const [expandedSubId, setExpandedSubId] = useState<number | null>(null)
    // Add state
    const [isAdding, setIsAdding] = useState(false)
    const [newSubData, setNewSubData] = useState<ReturnType<typeof createWorkWorkDefaultSub>>(
      createWorkWorkDefaultSub(0)
    )
    const [selectedDescIds, setSelectedDescIds] = useState<number[]>([])
    const [selectedCatId, setSelectedCatId] = useState<number | null>(null)
    const [isDescDropdownOpen, setIsDescDropdownOpen] = useState(false)
    // Locally-created categories (added via "Create" in combobox)
    const [extraCats, setExtraCats] = useState<WorkCategoryDTO[]>([])
    // Locally-created descriptions (added via "Create" in combobox)
    const [extraDescs, setExtraDescs] = useState<WorkDescriptionDTO[]>([])

    // ---------------------------------------------------------------------------
    // -- Refs: keyboard navigation ----------------------------------------------
    // ---------------------------------------------------------------------------

    const addQtyRef = useRef<HTMLInputElement>(null)
    const addRateRef = useRef<HTMLInputElement>(null)
    const addAmountRef = useRef<HTMLInputElement>(null)
    const addDiscountRef = useRef<HTMLInputElement>(null)
    const addVATRef = useRef<HTMLInputElement>(null)
    const addSaveRef = useRef<HTMLButtonElement>(null)

    // ---------------------------------------------------------------------------
    // -- Handlers: imperative handle --------------------------------------------
    // ---------------------------------------------------------------------------

    // Alt+W focuses a fresh add row, F8 focuses Description
    useImperativeHandle(ref, () => ({
      focusAddRow: () => handleStartAdd(),
      focusDesc: () => {
        setTimeout(() => {
          const descTd = document.querySelector('[data-desc-add]')
          if (descTd) {
            const input = descTd.querySelector('input')
            if (input) input.focus()
          }
        }, 100)
      },
    }))

    // ---------------------------------------------------------------------------
    // -- Enter chain: add-row inputs --------------------------------------------
    // ---------------------------------------------------------------------------

    const handleQtyKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        addAmountRef.current?.focus()
        addAmountRef.current?.select()
      }
    }
    const handleRateKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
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
    const handleDiscountKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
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
    // -- Derived: category / description options --------------------------------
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
    const catOptions = [...extraCats, ...lookupData.categories]
      .filter((c, i, arr) => arr.findIndex((x) => x.idCategory === c.idCategory) === i)
      .map((c) => ({
        value: c.idCategory,
        label: c.category,
        data: { category: c.category, code: generateLookupCode(c.category) },
      }))

    // Create category if not found
    const handleCreateCategory = async (term: string): Promise<number> => {
      const created = await createWorkCategory({ category: toTitleCase(term) })
      setExtraCats((prev) => [...prev, created])
      onCategoryCreated?.(created)
      return created.idCategory
    }
    // Create description if not found
    const handleCreateDescription = async (term: string): Promise<number> => {
      const created = await createWorkDescription({ description: toTitleCase(term) })
      setExtraDescs((prev) => [...prev, created])
      onDescriptionCreated?.(created)
      return created.idDescription
    }

    // ---------------------------------------------------------------------------
    // -- Derived: combobox filters ----------------------------------------------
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

    // ---------------------------------------------------------------------------
    // -- Handlers: edit ---------------------------------------------------------
    // ---------------------------------------------------------------------------

    const handleStartEdit = (sub: WorkWorkSubDTO) => {
      setEditingId(sub.idWorkSub)
      setEditData({ ...sub })
      const descText = sub.description || ''
      const matchedIds = descText
        .split(',')
        .map((d) => d.trim())
        .flatMap((text) => {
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
        const descriptionText =
          editSelectedDescIds.length > 0
            ? editSelectedDescIds
                .map((id) => allDescriptions.find((d) => d.idDescription === id)?.description)
                .filter(Boolean)
                .join(', ')
            : editData.description
        const amount = editData.amount ?? 0
        const discount = editData.discount ?? 0
        const vat = editData.vat ?? 0
        const vAmountSub = editData.vAmountSub ?? ((amount - discount) * vat) / 100
        onUpdateWorkSub(editingId, { ...editData, description: descriptionText, vAmountSub })
        handleCancelEdit()
      }
    }

    // ---------------------------------------------------------------------------
    // -- Handlers: add ----------------------------------------------------------
    // ---------------------------------------------------------------------------

    const focusCatCombobox = () => {
      setTimeout(() => {
        const catTd = document.querySelector('[data-cat-add]')
        if (catTd) {
          const input = catTd.querySelector('input')
          if (input) input.focus()
        }
      }, 100)
    }

    const handleStartAdd = () => {
      if (disabled) return
      setIsAdding(true)
      setSelectedDescIds([])
      setSelectedCatId(null)
      setNewSubData(createWorkWorkDefaultSub(workOrderId))
      focusCatCombobox()
    }
    const handleCancelAdd = () => {
      setIsAdding(false)
      setNewSubData(createWorkWorkDefaultSub(0))
      setSelectedDescIds([])
      setSelectedCatId(null)
    }
    const handleSaveNew = () => {
      if (selectedCatId && selectedDescIds.length > 0) {
        const descriptionText =
          selectedDescIds
            .map((id) => allDescriptions.find((d) => d.idDescription === id)?.description)
            .filter(Boolean)
            .join(', ')
        const amount = newSubData.amount ?? 0
        const discount = newSubData.discount ?? 0
        const vat = newSubData.vat ?? 0
        const vAmountSub = ((amount - discount) * vat) / 100
        onCreateWorkSub({ ...newSubData, idCategory: selectedCatId, description: descriptionText, vAmountSub })
        // Keep add-row open for continuous entry (reset to a fresh row)
        setSelectedDescIds([])
        setSelectedCatId(null)
        setNewSubData(createWorkWorkDefaultSub(workOrderId))
        focusCatCombobox()
      }
    }

    // ---------------------------------------------------------------------------
    // -- Handlers: delete -------------------------------------------------------
    // ---------------------------------------------------------------------------

    const handleDeleteWorkSub = (id: number) => {
      if (!confirm('Are you sure you want to delete this work sub item?')) {
        return
      }
      onDeleteWorkSub(id)
    }

    // ---------------------------------------------------------------------------
    // -- Constants: table columns -----------------------------------------------
    // ---------------------------------------------------------------------------

    const COL_COUNT = 10

    // ---------------------------------------------------------------------------
    // -- Render: guards ---------------------------------------------------------
    // ---------------------------------------------------------------------------

    // Guard: master not saved yet
    if (disabled) {
      return (
        <div className="text-center py-6 text-gray-500 text-sm">
          Save the work order first to add sub items.
        </div>
      )
    }

    // Empty state — no sub rows yet and not adding
    if (workSubs.length === 0 && !isAdding) {
      return (
        <div className="text-center py-8 text-gray-500">
          <p>No work sub-items found</p>
          {/* Button for Add Work Sub */}
          <Button variant="outline" size="sm" onClick={handleStartAdd} className="mt-2">
            <Plus className="w-4 h-4 mr-1" /> Add Work Sub
          </Button>
        </div>
      )
    }

    // ---------------------------------------------------------------------------
    // -- Render -----------------------------------------------------------------
    // ---------------------------------------------------------------------------

    return (
      <div className="space-y-0 p-0">
        {/* ======================================================================== */}
        {/* Toolbar — Add New                                                        */}
        {/* ======================================================================== */}
        <div className="flex justify-end items-center">
          {/* Button for Add New */}
          {!isAdding && (
            <Button variant="outline" size="sm" onClick={handleStartAdd} title="Alt+W - add sub">
              <Plus className="w-3 h-3 mr-1" /> Add New
            </Button>
          )}
        </div>
        {/* ======================================================================== */}
        {/* Table — sub item headers                                                 */}
        {/* ======================================================================== */}
        <div className="overflow-visible">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-100 border-b">
                {/* Table Headers */}
                {/* Table Header for  Expand */}
                <th className="px-1 py-2 text-left text-xs font-semibold w-6"></th>
                {/* Table Header for  Category */}
                <th className="px-4 py-2 text-left text-xs font-semibold w-32">Category</th>
                {/* Table Header for  Description F8 */}
                <th className="px-4 py-2 text-left text-xs font-semibold w-80">Description F8</th>
                {/* Table Header for  Qty */}
                <th className="px-2 py-2 text-right text-xs font-semibold w-12">Qty</th>
                {/* Table Header for  Rate */}
                <th className="px-5 py-2 text-right text-xs font-semibold w-18">Rate</th>
                {/* Table Header for  Amount */}
                <th className="px-3 py-2 text-right text-xs font-semibold w-18">Amount</th>
                {/* Table Header for  Discount */}
                <th className="px-3 py-2 text-right text-xs font-semibold w-14">Discount</th>
                {/* Table Header for  VAT */}
                <th className="px-5 py-2 text-right text-xs font-semibold w-12">VAT</th>
                {/* Table Header for  Total */}
                <th className="px-1 py-2 text-right text-xs font-semibold w-18">Total</th>
                {/* Table Header for  Actions */}
                <th className="px-1 py-2 text-left text-xs font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {/* ======================================================================== */}
              {/* Add row — Category | Description | Qty | Rate | Amount | Discount | VAT  */}
              {/* ======================================================================== */}
              {isAdding && (
                <tr className="border-b bg-blue-50 hover:bg-blue-100">
                  <td className="px-1 py-1">{/* Icon for Expand */}<ChevronDown className="w-3 h-3 text-gray-400" /></td>
                  <td className="px-1 py-1 relative" style={{ overflow: 'visible' }} data-cat-add>
                    <div className="relative" style={{ zIndex: 100 }}>
                      {/* AibCombobox for  Category (add row) */}
                      <AibCombobox<number>
                        value={selectedCatId}
                        onChange={(val) => setSelectedCatId(typeof val === 'number' ? val : null)}
                        options={catOptions}
                        placeholder="Search category..."
                        allowClear={false}
                        allowCreate
                        onCreate={handleCreateCategory}
                        className="w-full min-w-[110px]"
                        inputClassName="h-8 text-sm py-1 px-1"
                        dropdownClassName="text-sm min-w-[250px] max-h-[300px] overflow-y-auto z-[100]"
                        customFilter={catCustomFilter}
                        openOnFocus={false}
                        openOnClick={false}
                        autoFocus
                        onInputKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            // Let AibCombobox handle selection first (if option highlighted or single match)
                            // Then move focus to Description combobox
                            setTimeout(() => {
                              const descTd = document.querySelector('[data-desc-add]')
                              if (descTd) {
                                const input = descTd.querySelector('input')
                                if (input) input.focus()
                              }
                            }, 100)
                          }
                        }}
                      />
                    </div>
                  </td>
                  <td className="px-1 py-1 relative" style={{ overflow: 'visible' }} data-desc-add>
                    <div className="relative" style={{ zIndex: 100 }}>
                      {/* AibCombobox for  Description (add row) */}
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
                        inputClassName="h-8 text-sm py-1 px-1"
                        dropdownClassName="text-sm min-w-[300px] max-h-[300px] overflow-y-auto z-[100]"
                        customFilter={descCustomFilter}
                        openOnFocus={false}
                        openOnClick={false}
                        open={isDescDropdownOpen}
                        onOpenChange={setIsDescDropdownOpen}
                        onInputKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            // If no category selected, warn user
                            if (!selectedCatId) {
                              e.preventDefault()
                              onDescEnterNoCategory?.()
                              return
                            }
                            // Otherwise let AibCombobox handle selection, then move to Qty
                            setTimeout(() => {
                              setIsDescDropdownOpen(false)
                              addQtyRef.current?.focus()
                              addQtyRef.current?.select()
                            }, 100)
                          }
                        }}
                      />
                    </div>
                  </td>
                  <td className="px-1 py-1 text-right">
                    {/* AibInputNoSpin for  Qty (add row) */}
                    <AibInputNoSpin
                      ref={addQtyRef}
                      className="w-14 h-7 text-xs text-right"
                      value={newSubData.qty ?? 1}
                      onChange={(val) => {
                        const currentAmount = newSubData.amount ?? 0
                        const rate = val !== 0 ? currentAmount / val : 0
                        const discount = newSubData.discount ?? 0
                        const vat = newSubData.vat ?? 0
                        const vAmountSub = ((currentAmount - discount) * vat) / 100
                        setNewSubData({ ...newSubData, qty: val, rate, vAmountSub })
                      }}
                      onKeyDown={handleQtyKeyDown}
                    />
                  </td>
                  <td className="px-1 py-1 text-right">
                    {/* AibInputNoSpin for  Rate (add row) */}
                    <AibInputNoSpin
                      ref={addRateRef}
                      className="w-18 h-7 text-xs text-right"
                      value={newSubData.rate ?? 0}
                      onChange={(val) => {
                        const qty = newSubData.qty ?? 1
                        const amount = qty * val
                        const discount = newSubData.discount ?? 0
                        const vat = newSubData.vat ?? 0
                        const vAmountSub = ((amount - discount) * vat) / 100
                        setNewSubData({ ...newSubData, rate: val, amount, vAmountSub })
                      }}
                      onKeyDown={handleRateKeyDown}
                    />
                  </td>
                  <td className="px-1 py-1 text-right">
                    {/* AibInputNoSpin for  Amount (add row) */}
                    <AibInputNoSpin
                      ref={addAmountRef}
                      className="w-18 h-7 text-xs text-right"
                      value={newSubData.amount ?? 0}
                      onChange={(val) => {
                        const currentQty = newSubData.qty ?? 1
                        const rate = currentQty !== 0 ? val / currentQty : 0
                        const discount = newSubData.discount ?? 0
                        const vat = newSubData.vat ?? 0
                        const vAmountSub = ((val - discount) * vat) / 100
                        setNewSubData({ ...newSubData, amount: val, rate, vAmountSub })
                      }}
                      onKeyDown={handleAmountKeyDown}
                    />
                  </td>
                  <td className="px-1 py-1 text-right">
                    {/* AibInputNoSpin for  Discount (add row) */}
                    <AibInputNoSpin
                      ref={addDiscountRef}
                      className="w-14 h-7 text-xs text-right"
                      value={newSubData.discount ?? 0}
                      onChange={(val) => {
                        const amount = newSubData.amount ?? 0
                        const vat = newSubData.vat ?? 0
                        const vAmountSub = ((amount - val) * vat) / 100
                        setNewSubData({ ...newSubData, discount: val, vAmountSub })
                      }}
                      onKeyDown={handleDiscountKeyDown}
                    />
                  </td>
                  <td className="px-1 py-1 text-right">
                    <div className="relative inline-block">
                      {/* AibInputNoSpin for  VAT (add row) */}
                      <AibInputNoSpin
                        ref={addVATRef}
                        className="w-12 h-7 text-xs text-right"
                        value={newSubData.vat ?? 0}
                        onChange={(val) => {
                          const amount = newSubData.amount ?? 0
                          const discount = newSubData.discount ?? 0
                          const vAmountSub = ((amount - discount) * val) / 100
                          setNewSubData({ ...newSubData, vat: val, vAmountSub })
                        }}
                        onKeyDown={handleVATKeyDown}
                      />
                      {/* Label for  VAT percent suffix (add row) */}
                      <span className="absolute right-6 top-1/2 -translate-y-1/2 text-xs text-gray-500 pointer-events-none">%</span>
                    </div>
                  </td>
                  <td className="px-1 py-1 text-right font-semibold">
                    {/* Label for  Total (add row) */}
                    {formatDecimal((newSubData.amount ?? 0) - (newSubData.discount ?? 0) + (newSubData.vAmountSub ?? 0))}
                  </td>
                  <td className="px-1 py-1">
                    {/* Card for  Actions (add row) */}
                    <div className="flex gap-1">
                      {/* Button for Save */}
                      <Button
                        ref={addSaveRef}
                        size="sm"
                        variant="ghost"
                        className="h-6 w-6 p-0 text-green-600"
                        onClick={handleSaveNew}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            handleSaveNew()
                          }
                        }}
                      >
                        <Check className="w-3 h-3" />
                      </Button>
                      {/* Button for Cancel */}
                      <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-red-600" onClick={handleCancelAdd}>
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  </td>
                </tr>
              )}
              {/* ======================================================================== */}
              {/* Sub rows — view / edit                                                   */}
              {/* ======================================================================== */}
              {workSubs.map((sub) => {
                const isExpanded = expandedSubId === sub.idWorkSub
                const isEditing = editingId === sub.idWorkSub
                return (
                  <Fragment key={sub.idWorkSub}>
                  <tr className="border-b hover:bg-gray-50">
                    {isEditing ? (
                      <>
                        <td className="px-1 py-1">
                          {/* Button for Expand/Collapse */}
                          <button
                            onClick={() => setExpandedSubId(isExpanded ? null : sub.idWorkSub)}
                            className="p-0.5 text-gray-500 hover:text-gray-900"
                          >
                            {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                          </button>
                        </td>
                        <td className="px-1 py-1 relative" style={{ overflow: 'visible' }}>
                          <div className="relative" style={{ zIndex: 100 }}>
                            {/* AibCombobox for  Category Edit row */}
                            <AibCombobox<number>
                              value={editData.idCategory ?? sub.idCategory}
                              onChange={(val) => setEditData({ ...editData, idCategory: typeof val === 'number' ? val : undefined })}
                              options={catOptions}
                              placeholder="Search category..."
                              allowClear={false}
                              allowCreate
                              onCreate={handleCreateCategory}
                              className="w-full min-w-[110px]"
                              inputClassName="h-8 text-sm py-1 px-1"
                              dropdownClassName="text-sm min-w-[250px] max-h-[300px] overflow-y-auto z-[100]"
                              customFilter={catCustomFilter}
                              openOnFocus={false}
                            />
                          </div>
                        </td>
                        <td className="px-1 py-1 relative" style={{ overflow: 'visible' }}>
                          <div className="relative" style={{ zIndex: 100 }}>
                            {/* AibCombobox for  Description Edit row */}
                            <AibCombobox<number>
                              value={editSelectedDescIds}
                              onChange={(val) => setEditSelectedDescIds(Array.isArray(val) ? val : val ? [val] : [])}
                              options={descOptions}
                              multiple
                              placeholder="Search description..."
                              allowClear={false}
                              allowCreate
                              onCreate={handleCreateDescription}
                              className="w-full min-w-[300px]"
                              inputClassName="h-8 text-sm py-1 px-1"
                              dropdownClassName="text-sm min-w-[300px] max-h-[300px] overflow-y-auto z-[100]"
                              customFilter={descCustomFilter}
                              openOnFocus={false}
                            />
                          </div>
                        </td>
                        <td className="px-1 py-1 text-right">
                          {/* AibInputSpin for  Qty (edit row) */}
                          <AibInputSpin
                            className="w-12 h-7 text-xs text-right"
                            value={editData.qty ?? sub.qty}
                            onChange={(val) => {
                              const currentAmount = editData.amount ?? sub.amount ?? 0
                              const rate = val !== 0 ? currentAmount / val : editData.rate ?? sub.rate
                              const discount = editData.discount ?? sub.discount ?? 0
                              const vat = editData.vat ?? sub.vat ?? 0
                              const vAmountSub = ((currentAmount - discount) * vat) / 100
                              setEditData({ ...editData, qty: val, rate, vAmountSub })
                            }}
                          />
                        </td>
                        <td className="px-1 py-1 text-right">
                          {/* AibInputNoSpin for  Rate (edit row) */}
                          <AibInputNoSpin
                            className="w-18 h-7 text-xs text-right"
                            value={editData.rate ?? sub.rate}
                            onChange={(val) => {
                              const qty = editData.qty ?? sub.qty
                              const amount = qty * val
                              const discount = editData.discount ?? sub.discount ?? 0
                              const vat = editData.vat ?? sub.vat ?? 0
                              const vAmountSub = ((amount - discount) * vat) / 100
                              setEditData({ ...editData, rate: val, amount, vAmountSub })
                            }}
                          />
                        </td>
                        <td className="px-1 py-1 text-right">
                          {/* AibInputNoSpin for  Amount (edit row) */}
                          <AibInputNoSpin
                            className="w-18 h-7 text-xs text-right"
                            value={editData.amount ?? sub.amount}
                            onChange={(val) => {
                              const currentQty = editData.qty ?? sub.qty ?? 1
                              const rate = currentQty !== 0 ? val / currentQty : editData.rate ?? sub.rate
                              const discount = editData.discount ?? sub.discount ?? 0
                              const vat = editData.vat ?? sub.vat ?? 0
                              const vAmountSub = ((val - discount) * vat) / 100
                              setEditData({ ...editData, amount: val, rate, vAmountSub })
                            }}
                          />
                        </td>
                        <td className="px-1 py-1 text-right">
                          {/* AibInputNoSpin for  Discount (edit row) */}
                          <AibInputNoSpin
                            className="w-14 h-7 text-xs text-right"
                            value={editData.discount ?? sub.discount}
                            onChange={(val) => {
                              const amount = editData.amount ?? sub.amount ?? 0
                              const vat = editData.vat ?? sub.vat ?? 0
                              const vAmountSub = ((amount - val) * vat) / 100
                              setEditData({ ...editData, discount: val, vAmountSub })
                            }}
                          />
                        </td>
                        <td className="px-1 py-1 text-right">
                          <div className="relative inline-block">
                            {/* AibInputNoSpin for  VAT (edit row) */}
                            <AibInputNoSpin
                              className="w-14 h-7 text-xs text-right"
                              value={editData.vat ?? sub.vat}
                              onChange={(val) => {
                                const amount = editData.amount ?? sub.amount ?? 0
                                const discount = editData.discount ?? sub.discount ?? 0
                                const vAmountSub = ((amount - discount) * val) / 100
                                setEditData({ ...editData, vat: val, vAmountSub })
                              }}
                            />
                            {/* Label for  VAT percent suffix (edit row) */}
                            <span className="absolute right-6 top-1/2 -translate-y-1/2 text-xs text-gray-500 pointer-events-none">%</span>
                          </div>
                        </td>
                        <td className="px-1 py-1 text-right font-semibold">
                          {formatDecimal(
                            (editData.amount ?? sub.amount ?? 0) - (editData.discount ?? sub.discount ?? 0) + (editData.vAmountSub ?? sub.vAmountSub ?? 0)
                          )}
                        </td>
                        <td className="px-1 py-1">
                          <div className="flex gap-1">
                            {/* Button for Save */}
                            <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-green-600" onClick={handleSave}>
                              <Check className="w-3 h-3" />
                            </Button>
                            {/* Button for Cancel */}
                            <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-red-600" onClick={handleCancelEdit}>
                              <X className="w-3 h-3" />
                            </Button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        {/* View row — read-only cells + Edit / Delete actions */}
                        <td className="px-1 py-1">
                          {/* Button for Expand/Collapse */}
                          <button
                            onClick={() => setExpandedSubId(isExpanded ? null : sub.idWorkSub)}
                            className="p-0.5 text-gray-500 hover:text-gray-900"
                          >
                            {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                          </button>
                        </td>
                        <td className="px-1 py-1">
                          {/* Label for  Category chip (view row) */}
                          <Badge variant="secondary" className="text-xs">
                            {lookupData.categories.find((c) => c.idCategory === sub.idCategory)?.category || '-'}
                          </Badge>
                        </td>
                        {/* Label for  Description (view row) */}
                        <td className="px-1 py-1">{sub.description || '-'}</td>
                        {/* Label for  Qty (view row) */}
                        <td className="px-1 py-1 text-right">{sub.qty}</td>
                        {/* Label for  Rate (view row) */}
                        <td className="px-1 py-1 text-right">{sub.rate}</td>
                        {/* Label for  Amount (view row) */}
                        <td className="px-1 py-1 text-right font-semibold">{formatDecimal(sub.amount)}</td>
                        {/* Label for  Discount (view row) */}
                        <td className="px-1 py-1 text-right w-14">{formatDecimal(sub.discount)}</td>
                        {/* Label for  VAT (view row) */}
                        <td className="px-1 py-1 text-right">{sub.vat}%</td>
                        {/* Label for  Total (view row) */}
                        <td className="px-1 py-1 text-right font-semibold">{formatDecimal(sub.amount - sub.discount + sub.vAmountSub)}</td>
                        {/* Card for  Actions (view row) */}
                        <td className="px-1 py-1">
                          <div className="flex gap-1">
                            {/* Button for Edit */}
                            <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => handleStartEdit(sub)}>
                              <Pencil className="w-3 h-3" />
                            </Button>
                            {/* Button for Delete */}
                            <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-red-600" onClick={() => handleDeleteWorkSub(sub.idWorkSub)}>
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                  {/* ======================================================================== */}
                  {/* Expanded — expenses + products                                           */}
                  {/* ======================================================================== */}
                  {isExpanded && (
                    <tr className="bg-gray-50">
                      <td colSpan={COL_COUNT} className="px-6 py-2">
                        {/* Card for  Expanded sub details */}
                        <div className="space-y-3">
                          {/* Card for  Sub expenses (LapWorkOrderExpandSubExpense) */}
                          <LapWorkOrderExpandSubExpense
                            idWork={workOrderId}
                            idd={idd}
                            idPaid={idPaid}
                            subExpenses={expenses}
                            suppliers={lookupData.suppliers}
                            onUpdateWorkWorkSubExpense={onUpdateWorkSubExpense}
                            onCreateWorkWorkSubExpense={onCreateWorkSubExpense}
                            onDeleteWorkWorkSubExpense={onDeleteWorkSubExpense}
                          />
                          {/* Card for  Sub products (LapWorkOrderExpandSubProduct) */}
                          <LapWorkOrderExpandSubProduct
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
  }
)
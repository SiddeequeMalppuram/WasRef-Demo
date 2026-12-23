//#region web/src/features/Work/WorkOrder/Lap/LapWorkOrderExpand/LapWorkOrderExpandModel.tsx

/**
 * LapWorkOrderExpandListView component - Editable table for work sub-items with nested products.
 *
 * Features:
 * - Edit mode: Inline editing with save/cancel buttons per row
 * - Add mode: Inline add row with save/cancel buttons
 * - Delete: Delete button per row
 * - Category selector combobox
 * - Description multi-select combobox
 * - Expandable rows showing expense description and products
 *
 * Hierarchy:
 *   Expansion panel (inline, under the work-order row)
 *     ├─ Header        → title (Work Sub Items (n)) + Add New
 *     ├─ Table         → column headers + add row + one row per sub item (view | edit)
 *     └─ Expanded row  → Work Sub Expenses table + Work Sub Products table
 *   Empty state (no sub items and not adding) → message + Add Work Sub
 *
 * Enter chain (add row):
 *   Category → Description → Qty → Amount → VAT → Save
 *   (= saved only when a Category and at least one Description are set)
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { Fragment, useState, useRef } from 'react'
import { ChevronDown, ChevronUp, Plus, Check, X, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { AibCombobox } from '@/core/AibComponents/AibCombobox'
import { AibInputNoSpin, AibInputSpin } from '@/core/AibComponents/AibInput'
import type { WorkWorkSubDTO, WorkWorkSubExpenseDTO, WorkProductDTO, LookupData } from '../../../Work.types'
import { generateLookupCode } from '@/core/lib/Aib.utils'
import { formatDecimal } from '@/core/lib/Aib.utils'
import { LapWorkOrderExpandSubProduct } from './LapWorkOrderExpandSub/LapWorkOrderExpandSubProduct'
import { LapWorkOrderExpandSubExpense } from './LapWorkOrderExpandSub/LapWorkOrderExpandSubExpense'

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface LapWorkOrderExpandListViewProps {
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
}

// -------------------------------------------------------------------------------
// -- LapWorkOrderExpandListView -------------------------------------------------
// -------------------------------------------------------------------------------

export function LapWorkOrderExpandListView({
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
}: LapWorkOrderExpandListViewProps) {
  // -----------------------------------------------------------------------------
  // -- Local state: edit --------------------------------------------------------
  // -----------------------------------------------------------------------------

  const [editingId, setEditingId] = useState<number | null>(null)
  const [editData, setEditData] = useState<Partial<WorkWorkSubDTO>>({})
  const [editSelectedDescIds, setEditSelectedDescIds] = useState<number[]>([])

  // -----------------------------------------------------------------------------
  // -- Local state: expand ------------------------------------------------------
  // -----------------------------------------------------------------------------

  const [expandedSubId, setExpandedSubId] = useState<number | null>(null)

  // -----------------------------------------------------------------------------
  // -- Local state: add ---------------------------------------------------------
  // -----------------------------------------------------------------------------

  const [isAdding, setIsAdding] = useState(false)
  const [newSubData, setNewSubData] = useState<Partial<WorkWorkSubDTO>>({})
  const [selectedDescIds, setSelectedDescIds] = useState<number[]>([])
  const [selectedCatId, setSelectedCatId] = useState<number | null>(null)

  // -----------------------------------------------------------------------------
  // -- Local state: combobox open -----------------------------------------------
  // -----------------------------------------------------------------------------

  const [catOpen, setCatOpen] = useState(false)
  const [descOpen, setDescOpen] = useState(false)

  // -----------------------------------------------------------------------------
  // -- Focus refs + helpers for Enter chain -------------------------------------
  // -----------------------------------------------------------------------------

  const addCatInputRef = useRef<HTMLDivElement>(null)
  const addDescInputRef = useRef<HTMLDivElement>(null)
  const addQtyRef = useRef<HTMLInputElement>(null)
  const addAmountRef = useRef<HTMLInputElement>(null)
  const addVATRef = useRef<HTMLInputElement>(null)
  const addSaveRef = useRef<HTMLButtonElement>(null)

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
  // -----------------------------------------------------------------------------
  // -- Enter chain: Category -> Description -> Qty -> Amount -> VAT -> Save -----
  // -----------------------------------------------------------------------------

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
  // -----------------------------------------------------------------------------
  // -- Handlers: edit row -------------------------------------------------------
  // -----------------------------------------------------------------------------

  const handleStartEdit = (sub: WorkWorkSubDTO) => {
    setEditingId(sub.idWorkSub)
    setEditData({ ...sub })
    const descText = sub.description || ''
    const matchedIds = descText.split(',').map((d) => d.trim()).flatMap((text) => {
      const match = lookupData.descriptions.find((d) => d.description.toLowerCase() === text.toLowerCase())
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
            .map((id) => lookupData.descriptions.find((d) => d.idDescription === id)?.description)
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
  // -----------------------------------------------------------------------------
  // -- Handlers: add row --------------------------------------------------------
  // -----------------------------------------------------------------------------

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
        .map((id) => lookupData.descriptions.find((d) => d.idDescription === id)?.description)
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
  // -----------------------------------------------------------------------------
  // -- Handlers: delete / discount quick-fill -----------------------------------
  // -----------------------------------------------------------------------------

  const handleDeleteWorkSub = (id: number) => {
    if (!confirm('Are you sure you want to delete this work sub item?')) {
      return
    }
    onDeleteWorkSub(id)
  }

  // Double-click on the Discount cell adds the row's VAmount into Discount.
  const handleDiscountDoubleClick = (sub: WorkWorkSubDTO) => {
    const newDiscount = sub.discount + sub.vAmountSub
    onUpdateWorkSub(sub.idWorkSub, { discount: newDiscount })
  }
  // -----------------------------------------------------------------------------
  // -- Options: description -----------------------------------------------------
  // -----------------------------------------------------------------------------

  const descOptions = lookupData.descriptions.map((d) => ({
    value: d.idDescription,
    label: d.description,
    data: { description: d.description, code: generateLookupCode(d.description) }
  }))
  // -----------------------------------------------------------------------------
  // -- Options: category --------------------------------------------------------
  // -----------------------------------------------------------------------------

  const catOptions = lookupData.categories.map((c) => ({
    value: c.idCategory,
    label: c.category,
    data: { category: c.category, code: generateLookupCode(c.category) }
  }))

  const descCustomFilter = (option: typeof descOptions[0], searchTerm: string) => {
    const search = searchTerm.toLowerCase()
    return option.label.toLowerCase().includes(search) ||
           option.data?.code?.includes(search) ||
           (option.data?.description as string)?.toLowerCase().includes(search)
  }

  const catCustomFilter = (option: typeof catOptions[0], searchTerm: string) => {
    const search = searchTerm.toLowerCase()
    return option.label.toLowerCase().includes(search) ||
           option.data?.code?.includes(search) ||
           (option.data?.category as string)?.toLowerCase().includes(search)
  }
  // -----------------------------------------------------------------------------
  // -- Derived: column count ----------------------------------------------------
  // -----------------------------------------------------------------------------

  const COL_COUNT = 12

  // -----------------------------------------------------------------------------
  // -- Empty state (early return) -----------------------------------------------
  // -----------------------------------------------------------------------------

  if (workSubs.length === 0 && !isAdding) {
    return (
      <div className="text-center py-8 text-gray-500">
        <p>No work sub-items found</p>
        {/* Button for Add Work Sub */}
        <Button variant="outline" size="sm" onClick={handleStartAdd} className="mt-2">
          {/* Icon for Add */}
          <Plus className="w-4 h-4 mr-1" /> Add Work Sub
        </Button>
      </div>
    )
  }
  // -----------------------------------------------------------------------------
  // -- Render -------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  return (
    <div className="space-y-3 p-4">
      {/* ======================================================================== */}
      {/* Header - title + Add New                                                 */}
      {/* ======================================================================== */}
      {/* Card for  Work Sub Items header */}
      <div className="flex justify-between items-center">
        {/* Label for  Work Sub Items title (count) */}
        <h4 className="text-sm font-semibold text-gray-700">Work Sub Items ({workSubs.length})</h4>
        <div className="flex items-center gap-2">

          {!isAdding && (
            // Button for Add New
            <Button variant="outline" size="sm" onClick={handleStartAdd}>
              {/* Icon for Add */}
              <Plus className="w-3 h-3 mr-1" /> Add New
            </Button>
          )}
        </div>
      </div>
      {/* ======================================================================== */}
      {/* Table - headers + add row + sub rows                                     */}
      {/* ======================================================================== */}
      <div className="overflow-visible">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-100 border-b">
              {/* Table Headers */}
              {/* Table Header for  Expand toggle */}
              <th className="px-1 py-2 text-left text-xs font-semibold w-6"></th>
              {/* Table Header for  Category */}
              <th className="px-2 py-2 text-left text-xs font-semibold">Category</th>
              {/* Table Header for  Description */}
              <th className="px-2 py-2 text-left text-xs font-semibold">Description</th>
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
            {/* Add row - Category | Description | Qty | Rate | Amount | Discount | VAT  */}
            {/* ======================================================================== */}
            {isAdding && (
              <tr className="border-b bg-blue-50 hover:bg-blue-100">
                {/* Icon for Expand */}
                <td className="px-1 py-1"><ChevronDown className="w-3 h-3 text-gray-400" /></td>
                <td className="px-2 py-1 relative" style={{ overflow: 'visible' }}>
                  <div ref={addCatInputRef} className="relative" style={{ zIndex: 100 }}>
                    {/* AibCombobox for  Category Add row */}
                    <AibCombobox<number>
                      value={selectedCatId}
                      onChange={(val) => setSelectedCatId(typeof val === 'number' ? val : null)}
                      options={catOptions}
                      placeholder="Search category..."
                      allowClear={false}
                      className="w-full min-w-[150px]"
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
                      className="w-full min-w-[200px]"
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
                  <AibInputSpin ref={addQtyRef} value={newSubData.qty ?? 1} onChange={(val) => {
                    const currentAmount = newSubData.amount ?? 0
                    const newRate = val !== 0 ? currentAmount / val : 0
                    const discount = newSubData.discount ?? 0
                    const vat = newSubData.vat ?? 0
                    const vAmountSub = (currentAmount - discount) * (vat / 100)
                    setNewSubData({ ...newSubData, qty: val, rate: newRate, vAmountSub })
                  }} onKeyDown={handleQtyKeyDown} />
                </td>
                <td className="px-2 py-1 text-right">
                  {/* AibInputNoSpin for  Rate */}
                  <AibInputNoSpin value={newSubData.rate ?? 0} onChange={(val) => {
                    const qty = newSubData.qty ?? 1
                    const amount = qty * val
                    const discount = newSubData.discount ?? 0
                    const vat = newSubData.vat ?? 0
                    const vAmountSub = (amount - discount) * (vat / 100)
                    setNewSubData({ ...newSubData, rate: val, amount, vAmountSub })
                  }} />
                </td>
                <td className="px-2 py-1 text-right">
                  {/* AibInputNoSpin for  Amount */}
                  <AibInputNoSpin ref={addAmountRef} value={newSubData.amount ?? 0} onChange={(val) => {
                    const currentQty = newSubData.qty ?? 1
                    const newRate = currentQty !== 0 ? val / currentQty : 0
                    const discount = newSubData.discount ?? 0
                    const vat = newSubData.vat ?? 0
                    const vAmountSub = (val - discount) * (vat / 100)
                    setNewSubData({ ...newSubData, amount: val, rate: newRate, vAmountSub })
                  }} onKeyDown={handleAmountKeyDown} />
                </td>
                <td className="px-2 py-1 text-right">
                  {/* AibInputNoSpin for  Discount (double-click adds VAmount) */}
                  <AibInputNoSpin value={newSubData.discount ?? 0} onDoubleClick={() => {
                    const currentVAmount = newSubData.vAmountSub ?? 0
                    const currentDiscount = newSubData.discount ?? 0
                    const newDiscount = currentDiscount + currentVAmount
                    setNewSubData({ ...newSubData, discount: newDiscount })
                  }} onChange={(val) => {
                    const amount = newSubData.amount ?? 0
                    const vat = newSubData.vat ?? 0
                    const vAmountSub = (amount - val) * (vat / 100)
                    setNewSubData({ ...newSubData, discount: val, vAmountSub })
                  }} />
                </td>
                <td className="px-2 py-1 text-right">
                  <div className="relative inline-block">
                    {/* AibInputNoSpin for  VAT */}
                    <AibInputNoSpin ref={addVATRef}  value={newSubData.vat ?? 0} onChange={(val) => {
                      const amount = newSubData.amount ?? 0
                      const discount = newSubData.discount ?? 0
                      const vAmountSub = (amount - discount) * (val / 100)
                      setNewSubData({ ...newSubData, vat: val, vAmountSub })
                    }} onKeyDown={handleVATKeyDown} />
                    {/* Label for  VAT % suffix */}
                    <span className="absolute right-6 top-1/2 -translate-y-1/2 text-xs text-gray-500 pointer-events-none">%</span>
                  </div>
                </td>
                <td className="px-2 py-1 text-right">{formatDecimal(newSubData.vAmountSub ?? (((newSubData.amount ?? 0) - (newSubData.discount ?? 0)) * ((newSubData.vat ?? 0) / 100)))}</td>
                <td className="px-2 py-1 text-right font-semibold">{formatDecimal(((newSubData.amount ?? 0) - (newSubData.discount ?? 0)) + (newSubData.vAmountSub ?? 0))}</td>
                <td className="px-2 py-1">
                  <div className="flex gap-1">
                    {/* Button for Save */}
                    <Button ref={addSaveRef} size="sm" variant="ghost" className="h-6 w-6 p-0 text-green-600" onClick={handleSaveNew} onKeyDown={handleSaveNewKeyDown}><Check className="w-3 h-3" /></Button>
                    {/* Button for Cancel */}
                    <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-red-600" onClick={handleCancelAdd}><X className="w-3 h-3" /></Button>
                  </div>
                </td>
              </tr>
            )}
            {/* ======================================================================== */}
            {/* Sub rows - view | edit per sub item                                      */}
            {/* ======================================================================== */}
            {workSubs.map((sub) => {
              const isExpanded = expandedSubId === sub.idWorkSub

              return (
                <Fragment key={sub.idWorkSub}>
                  <tr className="border-b hover:bg-gray-50">
                    {editingId === sub.idWorkSub ? (
                      <>
                        <td className="px-1 py-1">
                          {/* Button for Expand Sub Item (edit row) */}
                          <button onClick={() => setExpandedSubId(isExpanded ? null : sub.idWorkSub)} className="p-0.5 text-gray-500 hover:text-gray-900">
                            {/* Icon for Expand */}
                            {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                          </button>
                        </td>
                        <td className="px-2 py-1 relative" style={{ overflow: 'visible' }}>
                          <div className="relative" style={{ zIndex: 100 }}>
                            {/* AibCombobox for  Category Edit row */}
                            <AibCombobox<number>
                              onChange={(val) => setEditData({ ...editData, idCategory: typeof val === 'number' ? val : undefined })}
                              options={catOptions}
                              placeholder="Search category..."
                              allowClear={false}
                              className="w-full min-w-[150px]"
                              inputClassName="h-8 text-sm py-1 px-2"
                              dropdownClassName="text-sm min-w-[250px] max-h-[300px] overflow-y-auto z-[100]"
                              customFilter={catCustomFilter}
                              openOnFocus={false}
                            />
                          </div>
                        </td>
                        <td className="px-2 py-1 relative" style={{ overflow: 'visible' }}>
                          <div className="relative" style={{ zIndex: 100 }}>
                            {/* AibCombobox for  Description Edit row */}
                            <AibCombobox<number>
                              value={editSelectedDescIds}
                              onChange={(val) => setEditSelectedDescIds(Array.isArray(val) ? val : val ? [val] : [])}
                              options={descOptions}
                              multiple
                              placeholder="Search description..."
                              allowClear={false}
                              className="w-full min-w-[200px]"
                              inputClassName="h-8 text-sm py-1 px-2"
                              dropdownClassName="text-sm min-w-[300px] max-h-[300px] overflow-y-auto z-[100]"
                              customFilter={descCustomFilter}
                              openOnFocus={false}
                            />
                          </div>
                        </td>
                        <td className="px-2 py-1 text-right">
                          {/* AibInputSpin for  Qty (edit row) */}
                          <AibInputSpin className="w-16 h-7 text-xs text-right" value={editData.qty ?? sub.qty} onChange={(val) => {
                            const currentAmount = editData.amount ?? sub.amount ?? 0
                            const newRate = val !== 0 ? currentAmount / val : (editData.rate ?? sub.rate)
                            const discount = editData.discount ?? sub.discount ?? 0
                            const vat = editData.vat ?? sub.vat ?? 0
                            const vAmountSub = (currentAmount - discount) * (vat / 100)
                            setEditData({ ...editData, qty: val, rate: newRate, vAmountSub })
                          }} />
                        </td>
                        <td className="px-2 py-1 text-right">
                          {/* AibInputNoSpin for  Rate (edit row) */}
                          <AibInputNoSpin value={editData.rate ?? sub.rate} onChange={(val) => {
                            const qty = editData.qty ?? sub.qty
                            const amount = qty * val
                            const discount = editData.discount ?? sub.discount ?? 0
                            const vat = editData.vat ?? sub.vat ?? 0
                            const vAmountSub = (amount - discount) * (vat / 100)
                            setEditData({ ...editData, rate: val, amount, vAmountSub })
                          }} />
                        </td>
                        <td className="px-2 py-1 text-right">
                          {/* AibInputNoSpin for  Amount (edit row) */}
                          <AibInputNoSpin value={editData.amount ?? sub.amount} onChange={(val) => {
                            const currentQty = editData.qty ?? sub.qty ?? 1
                            const newRate = currentQty !== 0 ? val / currentQty : (editData.rate ?? sub.rate)
                            const discount = editData.discount ?? sub.discount ?? 0
                            const vat = editData.vat ?? sub.vat ?? 0
                            const vAmountSub = (val - discount) * (vat / 100)
                            setEditData({ ...editData, amount: val, rate: newRate, vAmountSub })
                          }} />
                        </td>
                        <td className="px-2 py-1 text-right">
                          {/* AibInputNoSpin for  Discount (edit row; double-click adds VAmount) */}
                          <AibInputNoSpin value={editData.discount ?? sub.discount} onDoubleClick={() => {
                            const currentVAmount = editData.vAmountSub ?? sub.vAmountSub ?? 0
                            const currentDiscount = editData.discount ?? sub.discount ?? 0
                            const newDiscount = currentDiscount + currentVAmount
                            setEditData({ ...editData, discount: newDiscount })
                          }} onChange={(val) => {
                            const amount = editData.amount ?? sub.amount ?? 0
                            const vat = editData.vat ?? sub.vat ?? 0
                            const vAmountSub = (amount - val) * (vat / 100)
                            setEditData({ ...editData, discount: val, vAmountSub })
                          }} />
                        </td>
                        <td className="px-2 py-1 text-right">
                          <div className="relative inline-block">
                            {/* AibInputNoSpin for  VAT (edit row) */}
                            <AibInputNoSpin value={editData.vat ?? sub.vat} onChange={(val) => {
                              const amount = editData.amount ?? sub.amount ?? 0
                              const discount = editData.discount ?? sub.discount ?? 0
                              const vAmountSub = (amount - discount) * (val / 100)
                              setEditData({ ...editData, vat: val, vAmountSub })
                            }} />
                            {/* Label for  VAT % suffix */}
                            <span className="absolute right-6 top-1/2 -translate-y-1/2 text-xs text-gray-500 pointer-events-none">%</span>
                          </div>
                        </td>
                        <td className="px-2 py-1 text-right">{formatDecimal(editData.vAmountSub ?? sub.vAmountSub)}</td>
                        <td className="px-2 py-1 text-right font-semibold">{formatDecimal(((editData.amount ?? sub.amount ?? 0) - (editData.discount ?? sub.discount ?? 0)) + (editData.vAmountSub ?? sub.vAmountSub ?? 0))}</td>
                        <td className="px-2 py-1">
                          <div className="flex gap-1">
                            {/* Button for Save */}
                            <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-green-600" onClick={handleSave}><Check className="w-3 h-3" /></Button>
                            {/* Button for Cancel */}
                            <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-red-600" onClick={handleCancelEdit}><X className="w-3 h-3" /></Button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-1 py-1">
                          {/* Button for Expand Sub Item (view row) */}
                          <button onClick={() => setExpandedSubId(isExpanded ? null : sub.idWorkSub)} className="p-0.5 text-gray-500 hover:text-gray-900">
                            {/* Icon for Expand */}
                            {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                          </button>
                        </td>
                        <td className="px-2 py-1">
                          {/* Label for  Category chip */}
                          <Badge variant="secondary" className="text-xs">{lookupData.categories.find(c => c.idCategory === sub.idCategory)?.category || '-'}</Badge>
                        </td>
                        <td className="px-2 py-1">{sub.description || '-'}</td>
                        <td className="px-2 py-1 text-right">{sub.qty}</td>
                        <td className="px-2 py-1 text-right">{formatDecimal(sub.rate)}</td>
                        <td className="px-2 py-1 text-right font-semibold">{formatDecimal(sub.amount)}</td>
                        <td className="px-2 py-1 text-right cursor-pointer" onDoubleClick={() => handleDiscountDoubleClick(sub)} title="Double-click to add VAmount to Discount">{formatDecimal(sub.discount)}</td>
                        <td className="px-2 py-1 text-right">{sub.vat}%</td>
                        <td className="px-2 py-1 text-right">{formatDecimal(sub.vAmountSub)}</td>
                        <td className="px-2 py-1 text-right font-semibold">{formatDecimal(sub.amount - sub.discount + sub.vAmountSub)}</td>
                        <td className="px-2 py-1">
                          <div className="flex gap-1">
                            {/* Button for Edit */}
                            <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => handleStartEdit(sub)}><Check className="w-3 h-3" /></Button>
                            {/* Button for Delete */}
                            <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-red-600" onClick={() => handleDeleteWorkSub(sub.idWorkSub)}><Trash2 className="w-3 h-3" /></Button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                  {/* ======================================================================== */}
                  {/* Expanded row - sub expenses + sub products                               */}
                  {/* ======================================================================== */}
                  {isExpanded && (
                    <tr key={`expanded-${sub.idWorkSub}`} className="bg-gray-50">
                      <td colSpan={COL_COUNT} className="px-6 py-2">
                         <div className="space-y-3">
                          {/* Card for  Sub Expenses */}
                          <LapWorkOrderExpandSubExpense
                            idWork={workOrderId}
                            idd={idd}
                            idPaid={idPaid}
                            subExpenses={expenses}
                            suppliers={lookupData.suppliers}
                            onUpdateWorkWorkSubExpense={onUpdateWorkWorkSubExpense}
                            onCreateWorkWorkSubExpense={onCreateWorkWorkSubExpense}
                            onDeleteWorkWorkSubExpense={onDeleteWorkWorkSubExpense}
                          />
                          {/* Card for  Sub Products */}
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
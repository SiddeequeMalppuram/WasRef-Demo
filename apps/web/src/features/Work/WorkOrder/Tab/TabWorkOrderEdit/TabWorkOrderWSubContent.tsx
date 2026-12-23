//#region web/src/features/Work/WorkOrder/Tab/TabWorkOrderEdit/TabWorkOrderWSubContent.tsx
/**
 * TabWorkOrderWSubContent — Reusable work sub-item cards + add/edit form.
 * Extracted from TabWorkOrderAmountSheet so it can be embedded in the edit work order sheet.
 * Touch-optimized sub-item cards (tap card → edit form, Pencil icon → edit)
 * + stacked add form with create-on-type comboboxes (min 44px controls).
 * Routes through the parent handleCreate/handleUpdate/handleDeleteWorkSub.
 *
 * Hierarchy:
 *   Content root
 *     ├─ Sub item cards     → empty state, view card (tap → edit) | edit card
 *     └─ Add form           → Add Sub Item button | add card (fields + Cancel/Save)
 *   Standalone sheet opens with the add form already expanded (autoStartAdd).
 *   Shared form fields:
 *     ├─ IDSub              → read-only id line
 *     ├─ Row 1              → Category (create-on-type combobox)
 *     ├─ Row 2              → Description (multi-select combobox, create-on-type)
 *     ├─ Row 3              → Qty | Rate | Amount
 *     ├─ Row 4              → VAT % | VAmount (read-only) | Disc
 *     ├─ Row 5 (read-only)  → Subtotal (Amount + VAmount) | Disc | Net Total (Subtotal - Disc)
 *     └─ Actions            → Cancel | Save Sub Item
 *
 * Enter chain:
 *   Category → Description (multi-select; Enter closes list) → Qty → Rate → Amount → VAT % → Disc → Save Sub Item
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useEffect, useRef, useState } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { AibTabCombo } from '@/core/AibComponents/AibTabCombo'
import type { WorkWorkSubDTO, WorkCategoryDTO, WorkDescriptionDTO } from '../../../Work.types'
import { formatDecimal, toTitleCase } from '@/core/lib/Aib.utils'
import { createWorkCategory, createWorkDescription } from '../../../Work.api'

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface TabWorkOrderWSubContentProps {
  workOrderId: number | null
  workSubs: WorkWorkSubDTO[]
  categories: WorkCategoryDTO[]
  descriptions: WorkDescriptionDTO[]
  /** Open with the add form already expanded (standalone bottom sheet) */
  autoStartAdd?: boolean
  /** Hide the add form and button while preserving existing sub-item editing */
  hideAdd?: boolean
  /** Hide the in-form IDSub line (the host sheet shows it in the header) */
  hideIdSub?: boolean
  /** Reports the sub id being added (New = null) or edited so the host can show it */
  onActiveSubChange?: (id: number | null) => void
  onUpdateWorkSub: (id: number, data: any) => void
  onCreateWorkSub: (data: any) => void
  onDeleteWorkSub: (id: number) => void
  /** Fired after a new category is created via the combobox "Create" row. */
  onCategoryCreated?: (category: WorkCategoryDTO) => void
  /** Fired after a new description is created via the combobox "Create" row. */
  onDescriptionCreated?: (description: WorkDescriptionDTO) => void
}

// -------------------------------------------------------------------------------
// -- TabWorkOrderWSubContent -----------------------------------------------------
// -------------------------------------------------------------------------------

export function TabWorkOrderWSubContent({
  workOrderId,
  workSubs,
  categories,
  descriptions,
  autoStartAdd = false,
  hideAdd = false,
  hideIdSub = false,
  onActiveSubChange,
  onUpdateWorkSub,
  onCreateWorkSub,
  onDeleteWorkSub,
  onCategoryCreated,
  onDescriptionCreated,
}: TabWorkOrderWSubContentProps) {
  // -----------------------------------------------------------------------------
  // -- Local state: edit / add / numeric focus -----------------------------------
  // -----------------------------------------------------------------------------

  // Edit state
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editData, setEditData] = useState<Partial<WorkWorkSubDTO>>({})

  // Add state
  const [isAdding, setIsAdding] = useState(false)
  const [newSubData, setNewSubData] = useState<Partial<WorkWorkSubDTO>>({})

  // Multi-select Description state (ids joined into data.description on change)
  const [addDescIds, setAddDescIds] = useState<number[]>([])
  const [editDescIds, setEditDescIds] = useState<number[]>([])
  const [descOpen, setDescOpen] = useState(false)
  // Descriptions created from the combobox in this session (merged into the lookup list)
  const [extraDescs, setExtraDescs] = useState<WorkDescriptionDTO[]>([])
  const extraDescsRef = useRef<WorkDescriptionDTO[]>([])

  // Single-select Category combobox open state
  const [catOpen, setCatOpen] = useState(false)
  // Categories created from the combobox in this session (merged into the lookup list)
  const [extraCats, setExtraCats] = useState<WorkCategoryDTO[]>([])
  const extraCatsRef = useRef<WorkCategoryDTO[]>([])

  // Focus state (format numeric fields with 2 decimals when not editing)
  const [numFocus, setNumFocus] = useState<string | null>(null)

  // Reset form state when switching work order; auto-open the add form in the standalone sheet
  useEffect(() => {
    setEditingId(null)
    setEditData({})
    setIsAdding(false)
    setNewSubData({})
    setAddDescIds([])
    setEditDescIds([])
    setDescOpen(false)
    setCatOpen(false)
    setNumFocus(null)
    onActiveSubChange?.(null)
    if (autoStartAdd && !hideAdd && workOrderId) {
      setIsAdding(true)
      setNewSubData({
        idWork: workOrderId,
        idCategory: categories[0]?.idCategory ?? 0,
        description: '',
        qty: 1,
        rate: 0,
        amountSub: 0,
        discountSub: 0,
        vatSub: 0,
        vAmountSub: 0,
      })
    }
  }, [workOrderId, autoStartAdd, hideAdd])

  // -----------------------------------------------------------------------------
  // -- Helpers: id accessor, category name, legacy field aliases, totals ---------
  // -----------------------------------------------------------------------------

  const getSubId = (sub: WorkWorkSubDTO): number => sub.idWorkSub ?? 0

  const getCategoryName = (idCategory?: number): string =>
    mergedCategories().find((c) => c.idCategory === idCategory)?.category ?? '-'

  // Legacy aliases: read amountSub/discountSub/vatSub with fallback to amount/discount/vat
  const getAmount = (sub: WorkWorkSubDTO) => Number(sub.amountSub ?? sub.amount ?? 0)
  const getDiscount = (sub: WorkWorkSubDTO) => Number(sub.discountSub ?? sub.discount ?? 0)
  const getVat = (sub: WorkWorkSubDTO) => Number(sub.vatSub ?? sub.vat ?? 0)
  const getVAmount = (sub: WorkWorkSubDTO) => Number(sub.vAmountSub ?? 0)
  const getTotal = (sub: WorkWorkSubDTO) => getAmount(sub) - getDiscount(sub) + getVAmount(sub)

  // Merged with locally-created categories so a new lookup resolves immediately, even before the
  // parent refreshes its lookupData. No 0 row: an unset category shows the placeholder.
  const catList = [...extraCats, ...categories].filter(
    (c, i, arr) => arr.findIndex((x) => x.idCategory === c.idCategory) === i,
  )
  const catOptions = catList.map((c) => ({ value: c.idCategory, label: c.category }))
  const mergedCategories = () =>
    [...extraCatsRef.current, ...catList].filter(
      (c, i, arr) => arr.findIndex((x) => x.idCategory === c.idCategory) === i,
    )

  // Description multi-select options + id/text converters
  // Merged with locally-created descriptions so a new lookup resolves immediately, even before
  // the parent refreshes its lookupData.
  // Read from the ref as well as state: the combobox calls onChange immediately after onCreate
  // resolves, before React has re-rendered with the new description in state.
  const descList = [...extraDescs, ...descriptions].filter(
    (d, i, arr) => arr.findIndex((x) => x.idDescription === d.idDescription) === i,
  )
  const descOptions = descList.map((d) => ({
    value: d.idDescription,
    label: d.description ?? String(d.idDescription),
  }))
  // Event handlers only — the combobox calls onChange right after onCreate resolves, before
  // React has re-rendered with the new description in state.
  const mergedDescriptions = () =>
    [...extraDescsRef.current, ...descList].filter(
      (d, i, arr) => arr.findIndex((x) => x.idDescription === d.idDescription) === i,
    )
  const descriptionText = (ids: number[]) =>
    ids
      .map((id) => mergedDescriptions().find((d) => d.idDescription === id)?.description)
      .filter(Boolean)
      .join(', ')
  const parseDescIds = (text?: string): number[] =>
    (text ?? '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .flatMap((t) => {
        const match = mergedDescriptions().find((d) => (d.description ?? '').toLowerCase() === t.toLowerCase())
        return match ? [match.idDescription] : []
      })

  // Create the description when it is not found in the lookup list
  const handleCreateDescription = async (term: string): Promise<number> => {
    const created = await createWorkDescription({ description: toTitleCase(term) })
    extraDescsRef.current = [...extraDescsRef.current, created]
    setExtraDescs(extraDescsRef.current)
    onDescriptionCreated?.(created)
    return created.idDescription
  }

  // Create the category when it is not found in the lookup list
  const handleCreateCategory = async (term: string): Promise<number> => {
    const created = await createWorkCategory({ category: toTitleCase(term) })
    extraCatsRef.current = [...extraCatsRef.current, created]
    setExtraCats(extraCatsRef.current)
    onCategoryCreated?.(created)
    return created.idCategory
  }

  const numValue = (key: string, data: Partial<WorkWorkSubDTO>, field: keyof WorkWorkSubDTO) =>
    numFocus === key ? (data[field] ?? 0) : Number(data[field] ?? 0).toFixed(2)

  // -----------------------------------------------------------------------------
  // -- Handlers: add -------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const handleStartAdd = () => {
    if (hideAdd) return
    setEditingId(null)
    setEditData({})
    setIsAdding(true)
    setAddDescIds([])
    setDescOpen(false)
    setCatOpen(false)
    onActiveSubChange?.(null)
    setNewSubData({
      idWork: workOrderId ?? 0,
      idCategory: categories[0]?.idCategory ?? 0,
      description: '',
      qty: 1,
      rate: 0,
      amountSub: 0,
      discountSub: 0,
      vatSub: 0,
      vAmountSub: 0,
    })
  }

  const handleCancelAdd = () => {
    setIsAdding(false)
    setNewSubData({})
    setAddDescIds([])
    setDescOpen(false)
    setCatOpen(false)
    onActiveSubChange?.(null)
  }

  const handleSaveNew = () => {
    if (!newSubData.idCategory) return
    onCreateWorkSub({ ...newSubData })
    handleCancelAdd()
  }

  // -----------------------------------------------------------------------------
  // -- Handlers: edit ------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const handleStartEdit = (sub: WorkWorkSubDTO) => {
    setIsAdding(false)
    setNewSubData({})
    setAddDescIds([])
    setEditingId(getSubId(sub))
    setEditDescIds(parseDescIds(sub.description))
    setDescOpen(false)
    setCatOpen(false)
    onActiveSubChange?.(getSubId(sub))
    setEditData({
      ...sub,
      amountSub: getAmount(sub),
      discountSub: getDiscount(sub),
      vatSub: getVat(sub),
      vAmountSub: getVAmount(sub),
    })
  }

  const handleCancelEdit = () => {
    setEditingId(null)
    setEditData({})
    setEditDescIds([])
    setDescOpen(false)
    setCatOpen(false)
    onActiveSubChange?.(null)
  }

  const handleSave = () => {
    if (!editingId) return
    onUpdateWorkSub(editingId, {
      idCategory: editData.idCategory,
      description: editDescIds.length > 0 ? descriptionText(editDescIds) : editData.description,
      qty: editData.qty,
      rate: editData.rate,
      amountSub: editData.amountSub,
      discountSub: editData.discountSub,
      vatSub: editData.vatSub,
      vAmountSub: editData.vAmountSub,
    })
    handleCancelEdit()
  }

  // -----------------------------------------------------------------------------
  // -- Render helpers: shared input styles ---------------------------------------
  // -----------------------------------------------------------------------------

  const inputClass = 'w-full h-9 px-2 border border-emerald-200 rounded-md text-base bg-emerald-50/40 text-gray-900 text-center focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400'
  const noSpinClass = `${inputClass} [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`

  // -----------------------------------------------------------------------------
  // -- Focus helpers for Enter chain: Category → Description (multi-select;
  // -- Enter closes list) → Qty → Rate → Amount → VAT % → Disc → Save Sub Item --
  // -----------------------------------------------------------------------------

  const focusField = (id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    const field = el instanceof HTMLInputElement || el instanceof HTMLSelectElement
      ? el
      : (el.querySelector('input, select, textarea') as HTMLInputElement | HTMLSelectElement | null)
    if (!field) return
    field.focus()
    // Enter / Tab navigation selects the value so the next keystroke overtypes it.
    // A tap never reaches focusField, so no Cut/Copy toolbar is raised.
    if (field instanceof HTMLInputElement) field.select()
  }

  const handleEnter = (e: React.KeyboardEvent, nextId: string) => {
    if (e.key !== 'Enter') return
    e.preventDefault()
    focusField(nextId)
  }

  // -----------------------------------------------------------------------------
  // -- Shared sub form fields (add + edit) ---------------------------------------
  // -----------------------------------------------------------------------------

  const renderFormFields = (
    data: Partial<WorkWorkSubDTO>,
    setData: React.Dispatch<React.SetStateAction<Partial<WorkWorkSubDTO>>>,
    focusKeyPrefix: string,
    selectedDescIds: number[],
    setSelectedDescIds: React.Dispatch<React.SetStateAction<number[]>>,
  ) => (
    <div className="space-y-2">
      {/* Card for  IDSub (hidden when the host sheet shows it in the header) */}
      {!hideIdSub && (
        <div className="flex items-center justify-center">
          {/* Badge for  IDSub */}
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-700">
            {/* Label for  IDSub caption */}
            <span>IDSub :</span>
            {/* Label for  IDSub value */}
            <span className="text-emerald-900 tabular-nums">{data.idWorkSub ? `#${data.idWorkSub}` : 'New'}</span>
          </span>
        </div>
      )}

      {/* Card for  Category (full width) */}
      <div id={`${focusKeyPrefix}-category`}>
        {/* Label for  Category */}
        <label className="block text-sm font-semibold text-emerald-700 text-center">Category</label>
        {/* AibTabCombo for  Category (IDCategory, type a new name to create it) */}
        <AibTabCombo<number>
          value={data.idCategory || null}
          onChange={(val) => setData((prev) => ({ ...prev, idCategory: val == null ? 0 : Number(val) }))}
          options={catOptions}
          allowCreate
          createOnEnter
          allowClear={false}
          onCreate={handleCreateCategory}
          placeholder="Search category..."
          className="w-full"
          inputClassName="h-auto min-h-12 py-1 text-sm [&_input]:text-sm [&_input]:text-center bg-emerald-50/40 border-emerald-200"
          dropdownClassName="text-sm"
          optionClassName="px-3 py-2.5 hover:bg-emerald-100"
          openOnFocus={false}
          open={catOpen}
          onOpenChange={setCatOpen}
          onInputKeyDown={(e) => {
            if (e.key === 'Enter') {
              setTimeout(() => {
                setCatOpen(false)
                focusField(`${focusKeyPrefix}-description`)
              }, 100)
            }
          }}
        />
      </div>

      {/* Card for  Description (full width, multi-select) */}
      <div id={`${focusKeyPrefix}-description`}>
        {/* Label for  Description */}
        <label className="block text-sm font-semibold text-emerald-700 text-center">Description</label>
        {/* AibTabCombo for  Description (multi-select, type a new name to create it) */}
        <AibTabCombo<number>
          value={selectedDescIds}
          onChange={(val) => {
            const ids = Array.isArray(val) ? (val as number[]) : val != null ? [val as number] : []
            setSelectedDescIds(ids)
            setData((prev) => ({ ...prev, description: descriptionText(ids) }))
          }}
          options={descOptions}
          multiple
          allowCreate
          onCreate={handleCreateDescription}
          placeholder="Select descriptions..."
          className="w-full"
          inputClassName="h-auto min-h-12 py-1 text-xs [&_input]:text-xs bg-emerald-50/40 border-emerald-200"
          dropdownClassName="text-xs"
          openOnFocus={false}
          disableEnterSelect
          open={descOpen}
          onOpenChange={setDescOpen}
          onInputKeyDown={(e) => {
            if (e.key === 'Enter') {
              setTimeout(() => {
                setDescOpen(false)
                focusField(`${focusKeyPrefix}-qty`)
              }, 100)
            }
          }}
        />
      </div>

      {/* Card for  Qty + Rate + Amount (same line) */}
      <div className="grid grid-cols-3 gap-1.5">
        {/* Card for  Qty field */}
        <div>
          {/* Label for  Qty */}
          <label className="block text-sm font-semibold text-emerald-700 text-center">Qty</label>
          {/* Input for  Qty */}
          <input
            id={`${focusKeyPrefix}-qty`}
            type="number"
            inputMode="decimal"
            step="0.01"
            value={numValue(`${focusKeyPrefix}-qty`, data, 'qty')}
            onFocus={() => setNumFocus(`${focusKeyPrefix}-qty`)}
            onBlur={() => setNumFocus(null)}
            onKeyDown={(e) => handleEnter(e, `${focusKeyPrefix}-rate`)}
            onChange={(e) =>
              setData((prev) => {
                const qty = Number(e.target.value)
                const rate = prev.rate ?? 0
                const amountSub = qty * rate
                return { ...prev, qty, amountSub, vAmountSub: (amountSub - (prev.discountSub ?? 0)) * ((prev.vatSub ?? 0) / 100) }
              })
            }
            className={noSpinClass}
          />
        </div>
        {/* Card for  Rate field */}
        <div>
          {/* Label for  Rate */}
          <label className="block text-sm font-semibold text-emerald-700 text-center">Rate</label>
          {/* Input for  Rate */}
          <input
            id={`${focusKeyPrefix}-rate`}
            type="number"
            inputMode="decimal"
            step="0.01"
            value={numValue(`${focusKeyPrefix}-rate`, data, 'rate')}
            onFocus={() => setNumFocus(`${focusKeyPrefix}-rate`)}
            onBlur={() => setNumFocus(null)}
            onKeyDown={(e) => handleEnter(e, `${focusKeyPrefix}-amount`)}
            onChange={(e) =>
              setData((prev) => {
                const rate = Number(e.target.value)
                const qty = prev.qty ?? 1
                const amountSub = qty * rate
                return { ...prev, rate, amountSub, vAmountSub: (amountSub - (prev.discountSub ?? 0)) * ((prev.vatSub ?? 0) / 100) }
              })
            }
            className={noSpinClass}
          />
        </div>
        {/* Card for  Amount field */}
        <div>
          {/* Label for  Amount */}
          <label className="block text-sm font-semibold text-emerald-700 text-center">Amount</label>
          {/* Input for  Amount (AmountSub) */}
          <input
            id={`${focusKeyPrefix}-amount`}
            type="number"
            inputMode="decimal"
            step="0.01"
            value={numValue(`${focusKeyPrefix}-amount`, data, 'amountSub')}
            onFocus={() => setNumFocus(`${focusKeyPrefix}-amount`)}
            onBlur={() => setNumFocus(null)}
            onKeyDown={(e) => handleEnter(e, `${focusKeyPrefix}-vat`)}
            onChange={(e) =>
              setData((prev) => {
                const amountSub = Number(e.target.value)
                const qty = prev.qty ?? 1
                const rate = qty !== 0 ? amountSub / qty : (prev.rate ?? 0)
                return { ...prev, amountSub, rate, vAmountSub: (amountSub - (prev.discountSub ?? 0)) * ((prev.vatSub ?? 0) / 100) }
              })
            }
            className={noSpinClass}
          />
        </div>
      </div>

      {/* Card for  VAT % + VAmount (read-only) + Disc (same line) */}
      <div className="grid grid-cols-3 gap-1.5">
        {/* Card for  VAT field */}
        <div>
          {/* Label for  VAT */}
          <label className="block text-sm font-semibold text-emerald-700 text-center">VAT %</label>
          {/* Input for  VAT (VatSub) */}
          <input
            id={`${focusKeyPrefix}-vat`}
            type="number"
            inputMode="decimal"
            step="0.01"
            value={data.vatSub ?? 0}
            onKeyDown={(e) => handleEnter(e, `${focusKeyPrefix}-disc`)}
            onChange={(e) =>
              setData((prev) => {
                const vatSub = Number(e.target.value)
                return { ...prev, vatSub, vAmountSub: ((prev.amountSub ?? 0) - (prev.discountSub ?? 0)) * (vatSub / 100) }
              })
            }
            className={noSpinClass}
          />
        </div>
        {/* Card for  VAmount (read-only) */}
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-1 py-0.5">
          {/* Label for  VAmount read-only caption */}
          <span className="block text-[11px] font-semibold uppercase tracking-wide text-emerald-600 text-center">VAmount</span>
          {/* Label for  VAmount read-only value */}
          <span className="block text-sm font-bold text-emerald-800 tabular-nums text-center">{formatDecimal(data.vAmountSub ?? 0)}</span>
        </div>
        {/* Card for  Disc field */}
        <div>
          {/* Label for  Disc */}
          <label className="block text-sm font-semibold text-emerald-700 text-center">Disc</label>
          {/* Input for  Disc (DiscountSub) */}
          <input
            id={`${focusKeyPrefix}-disc`}
            type="number"
            inputMode="decimal"
            step="0.01"
            value={numValue(`${focusKeyPrefix}-disc`, data, 'discountSub')}
            onFocus={() => setNumFocus(`${focusKeyPrefix}-disc`)}
            onBlur={() => setNumFocus(null)}
            onKeyDown={(e) => handleEnter(e, `${focusKeyPrefix}-save`)}
            onChange={(e) =>
              setData((prev) => {
                const discountSub = Number(e.target.value)
                return { ...prev, discountSub, vAmountSub: ((prev.amountSub ?? 0) - discountSub) * ((prev.vatSub ?? 0) / 100) }
              })
            }
            className={noSpinClass}
          />
        </div>
      </div>

      {/* Card for  Subtotal + Disc + Net Total (read-only, same line) */}
      <div className="grid grid-cols-3 gap-1.5">
        {/* Card for  Subtotal (read-only) */}
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-1 py-1">
          {/* Label for  Subtotal read-only caption */}
          <span className="block text-[11px] font-semibold uppercase tracking-wide text-emerald-600 text-center">Subtotal</span>
          {/* Label for  Subtotal read-only value */}
          <span className="block text-sm font-bold text-emerald-800 tabular-nums text-center">{formatDecimal((data.amountSub ?? 0) + (data.vAmountSub ?? 0))}</span>
        </div>
        {/* Card for  Disc (read-only, double-click to add VAmount when Disc = 0) */}
        <div
          className="cursor-pointer rounded-md border border-rose-200 bg-rose-50 px-1 py-1"
          onDoubleClick={() =>
            setData((prev) =>
              (prev.discountSub ?? 0) === 0 ? { ...prev, discountSub: prev.vAmountSub ?? 0 } : prev
            )
          }
          title="Double-click to add VAmount to Disc (only when Disc = 0)"
        >
          {/* Label for  Disc read-only caption */}
          <span className="block text-[11px] font-semibold uppercase tracking-wide text-rose-500 text-center">Disc</span>
          {/* Label for  Disc read-only value */}
          <span className="block text-sm font-bold text-rose-700 tabular-nums text-center">{formatDecimal(data.discountSub ?? 0)}</span>
        </div>
        {/* Card for  Net Total (read-only) */}
        <div className="rounded-md border border-emerald-600 bg-emerald-600 px-1 py-1 shadow-sm">
          {/* Label for  Net Total read-only caption */}
          <span className="block text-[11px] font-semibold uppercase tracking-wide text-emerald-100 text-center">Net Total</span>
          {/* Label for  Net Total read-only value */}
          <span className="block text-sm font-bold text-white tabular-nums text-center">
            {formatDecimal((data.amountSub ?? 0) + (data.vAmountSub ?? 0) - (data.discountSub ?? 0))}
          </span>
        </div>
      </div>
    </div>
  )

  return (
    /* Card for  Content root (sub item cards + add form) */
    <div className="mt-1 space-y-2">
      {/* ======================================================================== */}
      {/* Sub item cards                                                           */}
      {/* ======================================================================== */}
      {workSubs.length === 0 && !isAdding && (
        /* Card for  Empty state (no sub items) */
        <div className="text-center py-8 text-gray-500">
          <p className="text-base font-medium">No sub items found</p>
        </div>
      )}

      {workSubs.map((sub) => {
        const subId = getSubId(sub)
        if (editingId === subId) {
          // Edit card (tap sub → inline form)
          return (
            /* Card for  Edit Sub Item */
            <div key={subId} className="rounded-xl border border-emerald-200 bg-white p-2.5 shadow-sm space-y-2">
              {renderFormFields(editData, setEditData, 'wsub-edit', editDescIds, setEditDescIds)}
              <div className="flex gap-1.5 pt-1">
                {/* Button for Cancel Edit */}
                <button
                  onClick={handleCancelEdit}
                  className="flex-1 h-12 px-2 border border-emerald-200 rounded-lg bg-white text-base font-medium text-emerald-700 active:bg-emerald-50 transition-colors"
                >
                  Cancel
                </button>
                {/* Button for Save Sub Item */}
                <button
                  id="wsub-edit-save"
                  onClick={handleSave}
                  className="flex-1 h-12 px-2 rounded-lg bg-emerald-600 text-white text-base font-semibold shadow-sm active:bg-emerald-700 transition-colors"
                >
                  Save Sub Item
                </button>
              </div>
            </div>
          )
        }
        // View card
        return (
          /* Card for  Sub Item (tap → edit) */
          <div key={subId} className="rounded-xl border border-emerald-200 border-l-4 border-l-emerald-500 bg-white shadow-sm overflow-hidden">
            <div className="flex items-stretch">
              {/* Button for Edit Sub Item */}
              <button
                onClick={() => handleStartEdit(sub)}
                className="flex-1 min-w-0 text-left px-2 py-2 min-h-[44px] active:bg-gray-50 transition-colors"
              >
                {/* Card for  IDSub + Category + Description (same line) */}
                <div className="flex items-center gap-2 min-w-0">
                  {/* Badge for  IDSub */}
                  <span className="text-xs font-bold text-emerald-600 shrink-0 tabular-nums">#{sub.idWorkSub}</span>
                  {/* Badge for  Category */}
                  <Badge variant="outline" className="text-xs font-bold shrink-0 truncate max-w-[40%] border-emerald-200 bg-emerald-100 text-emerald-700">{getCategoryName(sub.idCategory)}</Badge>
                  {/* Label for  Description chip */}
                  <span className="text-sm font-bold text-gray-900 truncate">{sub.description || '_'}</span>
                </div>
                {/* Card for  Qty + Rate + Amount + Total (next line) */}
                <div className="mt-1 flex items-center justify-between gap-1 text-[11px] tabular-nums">
                  {/* Card for  Qty summary */}
                  <div className="flex items-center gap-1">
                    {/* Label for  Qty caption */}
                    <span className="font-bold text-emerald-600">Qty :</span>
                    {/* Label for  Qty value */}
                    <span className="font-bold text-gray-900">{formatDecimal(sub.qty)}</span>
                  </div>
                  {/* Card for  Rate summary */}
                  <div className="flex items-center gap-1">
                    {/* Label for  Rate caption */}
                    <span className="font-bold text-emerald-600">Rate :</span>
                    {/* Label for  Rate value */}
                    <span className="font-bold text-gray-900">{formatDecimal(sub.rate)}</span>
                  </div>
                  {/* Card for  Amount summary */}
                  <div className="flex items-center gap-1">
                    {/* Label for  Amount caption */}
                    <span className="font-bold text-emerald-600">Amt :</span>
                    {/* Label for  Amount value */}
                    <span className="font-bold text-gray-900">{formatDecimal(getAmount(sub))}</span>
                  </div>
                  {/* Card for  Total summary */}
                  <div className="flex items-center gap-1">
                    {/* Label for  Total caption */}
                    <span className="font-bold text-emerald-700">Total :</span>
                    {/* Label for  Total value */}
                    <span className="font-bold text-emerald-700">{formatDecimal(getTotal(sub))}</span>
                  </div>
                </div>
              </button>

              {/* Button for Edit Sub Item (explicit) */}
              <button
                onClick={() => handleStartEdit(sub)}
                aria-label="Edit sub item"
                className="shrink-0 self-stretch px-2 min-h-[44px] flex items-center justify-center text-emerald-600 active:bg-gray-50 transition-colors border-l border-gray-100"
              >
                <Pencil className="w-5 h-5" />
              </button>
            </div>
          </div>
        )
      })}

      {/* ======================================================================== */}
      {/* Add form — Add Sub Item button | add card                              */}
      {/* ======================================================================== */}
      {!hideAdd && isAdding ? (
        /* Card for  Add Sub Item */
        <div className="rounded-xl border border-emerald-200 bg-white p-2.5 shadow-sm space-y-2">
          {renderFormFields(newSubData, setNewSubData, 'wsub-add', addDescIds, setAddDescIds)}
          <div className="flex gap-1.5 pt-1">
            {/* Button for Cancel Add */}
            <button
              onClick={handleCancelAdd}
              className="flex-1 h-12 px-2 border border-emerald-200 rounded-lg bg-white text-base font-medium text-emerald-700 active:bg-emerald-50 transition-colors"
            >
              Cancel
            </button>
            {/* Button for Save Sub Item */}
            <button
              id="wsub-add-save"
              onClick={handleSaveNew}
              className="flex-1 h-12 px-2 rounded-lg bg-emerald-600 text-white text-base font-semibold shadow-sm active:bg-emerald-700 transition-colors"
            >
              Save Sub Item
            </button>
          </div>
        </div>
      ) : !hideAdd && editingId === null ? (
        /* Button for Add Sub Item (mobile) */
        <button
          onClick={handleStartAdd}
          className="w-full h-12 inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-500 bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-base font-semibold shadow-sm active:from-emerald-600 active:to-teal-700 transition-colors"
        >
          <Plus className="w-5 h-5" /> Add Sub Item
        </button>
      ) : null}
    </div>
  )
}

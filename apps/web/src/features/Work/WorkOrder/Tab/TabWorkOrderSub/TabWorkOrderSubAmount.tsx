//#region web/src/features/Work/WorkOrder/Tab/TabWorkOrderSub/TabWorkOrderSubAmount.tsx
/**
 * TabWorkOrderSubAmount — Amount view of the mobile sub sheet.
 *
 * Self-contained: no shared sub panel. Own table, own add/edit form, own delete.
 *
 * Hierarchy:
 *   Amount view
 *     ├─ Open     → add form straight away when the work order Amount = 0 and it has no sub items
 *     ├─ Table    → # | Item | Amount | Disc | VAT | Total (one row per sub item)
 *     ├─ Footer   → column totals (Amount / Disc / VAT / Total) for every sub item
 *     ├─ Row tap  → inline edit form for that sub item
 *     └─ Form     → Category (create-on-type) | Description (multi-select, create-on-type)
 *                 → Rate | Qty | Amount | VAT % | Disc in same line
 *                 → Cancel | Save
 *
 * Numbers:
 *   Amount  = AmountSub (fallback amount)
 *   Disc    = DiscountSub (fallback discount)
 *   VAT     = VAmountSub (money); the VAT % is shown as a caption
 *   Total   = Amount - Disc + VAT
 *
 * Enter chain:
 *   Category (typed new name + Enter creates) → Description (multi-select; Enter closes list)
 *   → Qty → Amount → Save Sub Item (= form closes, back to the table)
 *   Rate → Qty → Amount → Save Sub Item
 *   VAT % → Disc → Save Sub Item
 *   Every numeric field selects its value on focus (tap, Tab or Enter) for immediate overtyping.
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { AibTabCombo } from '@/core/AibComponents/AibTabCombo'
import { formatDecimal, toTitleCase } from '@/core/lib/Aib.utils'
import { createWorkCategory, createWorkDescription } from '../../../Work.api'
import type {
  CreateWorkSubInput,
  UpdateWorkSubInput,
  WorkCategoryDTO,
  WorkDescriptionDTO,
  WorkWorkSubDTO,
} from '../../../Work.types'

declare global {
  interface Window {
    WorkNumericSelection?: {
      setToolbarSuppressed: (suppressed: boolean) => void
    }
  }
}

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface TabWorkOrderSubAmoutProps {
  workOrderId: number | null
  /** Work order Amount total (row workAmount) — 0 opens the view straight in add mode */
  amountTotal?: number
  workSubs: WorkWorkSubDTO[]
  categories: WorkCategoryDTO[]
  descriptions: WorkDescriptionDTO[]
  onUpdateWorkSub: (id: number, data: UpdateWorkSubInput) => void
  onCreateWorkSub: (data: CreateWorkSubInput) => void
  onDeleteWorkSub: (id: number) => void
  /** Fired after a new category is created via the combobox "Create" row. */
  onCategoryCreated?: (category: WorkCategoryDTO) => void
  /** Fired after a new description is created via the combobox "Create" row. */
  onDescriptionCreated?: (description: WorkDescriptionDTO) => void
}

// -------------------------------------------------------------------------------
// -- Helpers: sub id, legacy field aliases, row total, column totals -------------
// -------------------------------------------------------------------------------

const getSubId = (sub: WorkWorkSubDTO): number => sub.idWorkSub ?? 0

// Legacy aliases: read amountSub/discountSub/vatSub with fallback to amount/discount/vat
const getAmount = (sub: WorkWorkSubDTO) => Number(sub.amountSub ?? sub.amount ?? 0)
const getDiscount = (sub: WorkWorkSubDTO) => Number(sub.discountSub ?? sub.discount ?? 0)
const getVat = (sub: WorkWorkSubDTO) => Number(sub.vatSub ?? sub.vat ?? 0)
const getVatAmount = (sub: WorkWorkSubDTO) => Number(sub.vAmountSub ?? 0)
const getTotal = (sub: WorkWorkSubDTO) => getAmount(sub) - getDiscount(sub) + getVatAmount(sub)

/** Column totals for the footer row (same math as each row, summed) */
const sumSubs = (subs: WorkWorkSubDTO[]) =>
  subs.reduce(
    (acc, sub) => ({
      amount: acc.amount + getAmount(sub),
      discount: acc.discount + getDiscount(sub),
      vat: acc.vat + getVatAmount(sub),
      total: acc.total + getTotal(sub),
    }),
    { amount: 0, discount: 0, vat: 0, total: 0 },
  )

/** Fresh sub-item template (qty 1, VAT 0 %) */
const emptySub = (workOrderId: number | null, categories: WorkCategoryDTO[]): Partial<WorkWorkSubDTO> => ({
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

// -------------------------------------------------------------------------------
// -- TabWorkOrderSubAmount ------------------------------------------------------
// -------------------------------------------------------------------------------

export function TabWorkOrderSubAmount({
  workOrderId,
  amountTotal = 0,
  workSubs,
  categories,
  descriptions,
  onUpdateWorkSub,
  onCreateWorkSub,
  onDeleteWorkSub,
  onCategoryCreated,
  onDescriptionCreated,
}: TabWorkOrderSubAmoutProps) {
  // -----------------------------------------------------------------------------
  // -- Local state: edit / add / delete confirmation / numeric focus ------------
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

  // Numeric focus (format with 2 decimals while the field is not focused). The formatted → raw
  // swap on focus re-renders the input and drops any selection made during focus, so the field
  // is recorded here and selected once the swap has rendered (every focus selects the value).
  const [numFocus, setNumFocus] = useState<string | null>(null)
  const pendingSelect = useRef<string | null>(null)

  useEffect(() => () => {
    window.WorkNumericSelection?.setToolbarSuppressed(false)
  }, [])

  useLayoutEffect(() => {
    if (!numFocus || pendingSelect.current !== numFocus) return
    pendingSelect.current = null
    const el = document.getElementById(numFocus)
    if (!(el instanceof HTMLInputElement)) return
    // select() is safe here — it only runs after the formatted→raw swap has rendered
    el.select()
    // Android WebView drops the selection when the soft keyboard opens, so re-apply it once the
    // keyboard has settled (the value is already raw, so this does not fight the user's typing).
    const timer = setTimeout(() => {
      if (document.activeElement === el) el.select()
    }, 120)
    return () => clearTimeout(timer)
  })

  // Two-tap Delete confirmation (this repo confirms with taps, never window.confirm)
  const [confirmDelete, setConfirmDelete] = useState(false)

  // Reset on work-order change, and open an empty order (Amount = 0, no sub items) straight in
  // add mode. Deliberately idempotent: StrictMode double-invokes effects, so a "ran once" ref
  // would be undone by the reset half of the pair and the add form would never appear.
  useEffect(() => {
    setEditingId(null)
    setEditData({})
    setAddDescIds([])
    setEditDescIds([])
    setDescOpen(false)
    setCatOpen(false)
    setNumFocus(null)
    setConfirmDelete(false)

    const autoAdd = !!workOrderId && amountTotal <= 0 && workSubs.length === 0
    setIsAdding(autoAdd)
    setNewSubData(autoAdd && workOrderId ? emptySub(workOrderId, categories) : {})
    // Work-order change only — a later amount refresh must not close an open form
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workOrderId])

  // An armed Delete button decays on its own so the form never stays live
  useEffect(() => {
    if (!confirmDelete) return
    const timer = setTimeout(() => setConfirmDelete(false), 4000)
    return () => clearTimeout(timer)
  }, [confirmDelete])

  // -----------------------------------------------------------------------------
  // -- Derived: category name, edited sub item, column totals -------------------
  // -----------------------------------------------------------------------------

  const getCategoryName = (idCategory?: number): string =>
    mergedCategories().find((c) => c.idCategory === idCategory)?.category ?? '-'

  const editingSub = editingId === null ? null : workSubs.find((s) => getSubId(s) === editingId) ?? null
  const totals = sumSubs(workSubs)
  const isFormOpen = isAdding || editingSub !== null

  // -----------------------------------------------------------------------------
  // -- Helpers: category + description options, ids ⇄ text, numeric display ------
  // -----------------------------------------------------------------------------

  // Merged with locally-created lookups so a new row resolves immediately, even before the
  // parent refreshes its lookupData.
  // Read from the ref as well as state: the combobox calls onChange immediately after onCreate
  // resolves, before React has re-rendered with the new lookup in state.
  const catList = [...extraCats, ...categories].filter(
    (c, i, arr) => arr.findIndex((x) => x.idCategory === c.idCategory) === i,
  )
  // No 0 option: an unset category shows the placeholder
  const catOptions = catList.map((c) => ({ value: c.idCategory, label: c.category }))
  const mergedCategories = () =>
    [...extraCatsRef.current, ...catList].filter(
      (c, i, arr) => arr.findIndex((x) => x.idCategory === c.idCategory) === i,
    )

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

  // Select fields always show the formatted value, so the focus helper is not needed

  // -----------------------------------------------------------------------------
  // -- Handlers: add -------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const handleStartAdd = () => {
    setEditingId(null)
    setEditData({})
    setConfirmDelete(false)
    setIsAdding(true)
    setAddDescIds([])
    setDescOpen(false)
    setCatOpen(false)
    setNewSubData(emptySub(workOrderId, categories))
  }

  const handleCancelAdd = () => {
    setIsAdding(false)
    setNewSubData({})
    setAddDescIds([])
    setDescOpen(false)
    setCatOpen(false)
  }

  const handleSaveNew = () => {
    if (!newSubData.idCategory) return
    onCreateWorkSub({
      idWork: newSubData.idWork ?? workOrderId ?? 0,
      idCategory: newSubData.idCategory,
      description: newSubData.description ?? null,
      qty: newSubData.qty,
      rate: newSubData.rate,
      amountSub: newSubData.amountSub,
      discountSub: newSubData.discountSub,
      vatSub: newSubData.vatSub,
      vAmountSub: newSubData.vAmountSub,
    })
    handleCancelAdd()
  }

  // -----------------------------------------------------------------------------
  // -- Handlers: edit / delete ---------------------------------------------------
  // -----------------------------------------------------------------------------

  const handleStartEdit = (sub: WorkWorkSubDTO) => {
    const subId = getSubId(sub)
    setIsAdding(false)
    setNewSubData({})
    setAddDescIds([])
    setConfirmDelete(false)
    setEditingId(subId)
    setEditDescIds(parseDescIds(sub.description))
    setDescOpen(false)
    setCatOpen(false)
    setEditData({
      ...sub,
      amountSub: getAmount(sub),
      discountSub: getDiscount(sub),
      vatSub: getVat(sub),
      vAmountSub: getVatAmount(sub),
    })
  }

  const handleCancelEdit = () => {
    setEditingId(null)
    setEditData({})
    setEditDescIds([])
    setDescOpen(false)
    setCatOpen(false)
    setNumFocus(null)
    setConfirmDelete(false)
  }

  const handleSave = () => {
    if (editingId === null) return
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

  // First tap arms, second tap deletes the edited sub item
  const handleDelete = () => {
    if (editingId === null) return
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }
    onDeleteWorkSub(editingId)
    handleCancelEdit()
  }

  // -----------------------------------------------------------------------------
  // -- Render helpers: input styles ---------------------------------------------
  // -----------------------------------------------------------------------------

  // Numeric input cells (Rate | Qty | Amount | VAT % | Disc) — h-9 (36px) so they line up with
  // the Category/Description row above, keeping the same uneven column widths (Rate/Amount
  // wider); the spinner utilities hide the native number-input up/down arrows
  const numericInputClass =
    'w-full h-9 px-2 border border-emerald-200 rounded-md text-sm bg-emerald-50/40 text-gray-900 text-center focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400 [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'

  // -----------------------------------------------------------------------------
  // -- Render helpers: Enter navigation ------------------------------------------
  // -----------------------------------------------------------------------------

  const focusField = (id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    const field =
      el instanceof HTMLInputElement || el instanceof HTMLSelectElement
        ? el
        : (el.querySelector('input, select, textarea') as HTMLInputElement | HTMLSelectElement | null)
    if (!field) return
    field.focus()
    // Select the value so the next keystroke overtypes it. The focus swap (formatted → raw) is
    // applied by the layout effect once it has rendered, so it is not dropped by the re-render.
    if (field instanceof HTMLInputElement) {
      pendingSelect.current = field.id
      setNumFocus(field.id)
    }
  }

  const handleEnter = (e: React.KeyboardEvent, nextId: string) => {
    if (e.key !== 'Enter') return
    e.preventDefault()
    focusField(nextId)
  }

  // -----------------------------------------------------------------------------
  // -- Render helpers: numeric fields (Rate / Qty / Amount / VAT % / Disc) -------
  // -----------------------------------------------------------------------------
  //
  // All five number fields are typed inputs. Focusing one selects its value, so the next
  // keystroke overtypes it; Enter also moves to the next field. Editing recomputes Amount /
  // Rate / VAT Amount exactly like the desktop form does.

  /** Builds a typed numeric input (focus selects the value for overtyping) */
  const renderNumberInput = (
    field: keyof WorkWorkSubDTO,
    data: Partial<WorkWorkSubDTO>,
    setData: React.Dispatch<React.SetStateAction<Partial<WorkWorkSubDTO>>>,
    nextId: string,
    focusKeyPrefix: string,
    recompute: (prev: Partial<WorkWorkSubDTO>, num: number) => Partial<WorkWorkSubDTO>,
  ) => {
    const focusKey = `${focusKeyPrefix}-${field}`
    // Qty and VAT percentage are whole numbers — integer step, no decimals, and stored rounded
    const isInteger = field === 'qty' || field === 'vatSub'
    return (
      /* Input for  numeric field (focus selects the value so the next keystroke overtypes it) */
      <input
        id={focusKey}
        type="number"
        inputMode={isInteger ? 'numeric' : 'decimal'}
        step={isInteger ? '1' : '0.01'}
        value={numFocus === focusKey ? (data[field] ?? 0) : isInteger ? Number(data[field] ?? 0).toFixed(0) : Number(data[field] ?? 0).toFixed(2)}
        onFocus={(e) => {
          window.WorkNumericSelection?.setToolbarSuppressed(true)
          setNumFocus(focusKey)
          // Select immediately for browsers that keep the focus selection, then again in the
          // layout effect after the formatted→raw value swap has rendered.
          e.currentTarget.select()
          pendingSelect.current = focusKey
        }}
        onBlur={() => {
          window.WorkNumericSelection?.setToolbarSuppressed(false)
          setNumFocus(null)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && nextId === 'save') {
            e.preventDefault()
            if (editingSub) handleSave()
            else handleSaveNew()
          } else {
            handleEnter(e, `${focusKeyPrefix}-${nextId}`)
          }
        }}
        onChange={(e) => {
          const num = Number(e.target.value)
          setData((prev) => recompute(prev, isInteger ? Math.round(num) : num))
        }}
        className={numericInputClass}
      />
    )
  }

  // Rate drives Amount (qty × rate) and the VAT amount on it
  const recomputeRate = (prev: Partial<WorkWorkSubDTO>, rate: number) => {
    const amountSub = (prev.qty ?? 1) * rate
    return { ...prev, rate, amountSub, vAmountSub: (amountSub - (prev.discountSub ?? 0)) * ((prev.vatSub ?? 0) / 100) }
  }
  // Qty drives Amount (qty × rate) and the VAT amount on it
  const recomputeQty = (prev: Partial<WorkWorkSubDTO>, qty: number) => {
    const amountSub = qty * (prev.rate ?? 0)
    return { ...prev, qty, amountSub, vAmountSub: (amountSub - (prev.discountSub ?? 0)) * ((prev.vatSub ?? 0) / 100) }
  }
  // Amount drives Rate (amount ÷ qty) and the VAT amount on it
  const recomputeAmount = (prev: Partial<WorkWorkSubDTO>, amountSub: number) => {
    const qty = prev.qty ?? 1
    const rate = qty !== 0 ? amountSub / qty : (prev.rate ?? 0)
    return { ...prev, amountSub, rate, vAmountSub: (amountSub - (prev.discountSub ?? 0)) * ((prev.vatSub ?? 0) / 100) }
  }
  // VAT % drives only the VAT amount
  const recomputeVat = (prev: Partial<WorkWorkSubDTO>, vatSub: number) => ({
    ...prev,
    vatSub,
    vAmountSub: ((prev.amountSub ?? 0) - (prev.discountSub ?? 0)) * (vatSub / 100),
  })
  // Disc drives only the VAT amount
  const recomputeDiscount = (prev: Partial<WorkWorkSubDTO>, discountSub: number) => ({
    ...prev,
    discountSub,
    vAmountSub: ((prev.amountSub ?? 0) - discountSub) * ((prev.vatSub ?? 0) / 100),
  })


  const renderFormFields = (
    data: Partial<WorkWorkSubDTO>,
    setData: React.Dispatch<React.SetStateAction<Partial<WorkWorkSubDTO>>>,
    focusKeyPrefix: string,
    selectedDescIds: number[],
    setSelectedDescIds: React.Dispatch<React.SetStateAction<number[]>>,
  ) => (
    <div className="space-y-2">
      {/* ======================================================================== */}
      {/* Category + Description row (same line, both create-on-type)              */}
      {/* ======================================================================== */}
      {/* Card for  Category + Description (same line) */}
      <div className="grid grid-cols-2 gap-1.5">
        {/* Card for  Category field */}
        <div id={`${focusKeyPrefix}-category`}>
          {/* Label for  Category */}
          <label className="block text-[10px] font-semibold uppercase tracking-wide text-emerald-700 text-center">Category</label>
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
            inputClassName="h-auto min-h-9 py-1 text-sm [&_input]:text-sm [&_input]:text-center bg-emerald-50/40 border-emerald-200"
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
        {/* Card for  Description field */}
        <div id={`${focusKeyPrefix}-description`}>
          {/* Label for  Description */}
          <label className="block text-[10px] font-semibold uppercase tracking-wide text-emerald-700 text-center">Description</label>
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
            placeholder="Select..."
            className="w-full"
            inputClassName="h-auto min-h-9 py-1 text-sm [&_input]:text-sm bg-emerald-50/40 border-emerald-200"
            dropdownClassName="text-sm"
            optionClassName="px-3 py-2.5 hover:bg-emerald-100"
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
      </div>

      {/* ======================================================================== */}
      {/* Rate + Qty + Amount + VAT % + Disc row (uneven widths)                   */}
      {/* ======================================================================== */}
      {/* Card for  Rate + Qty + Amount + VAT % + Disc (same line; Rate and Amount wider) */}
      <div className="grid gap-1" style={{ display: 'grid', gridTemplateColumns: '1.4fr 0.9fr 1.4fr 0.8fr 1fr' }}>
        {/* Card for  Rate field */}
        <div>
          {/* Label for  Rate */}
          <label className="block text-[10px] font-semibold uppercase tracking-wide text-emerald-700 text-center">Rate</label>
          {renderNumberInput('rate', data, setData, 'qty', focusKeyPrefix, recomputeRate)}
        </div>
        {/* Card for  Qty field */}
        <div>
          {/* Label for  Qty */}
          <label className="block text-[10px] font-semibold uppercase tracking-wide text-emerald-700 text-center">Qty</label>
          {renderNumberInput('qty', data, setData, 'amountSub', focusKeyPrefix, recomputeQty)}
        </div>
        {/* Card for  Amount field */}
        <div>
          {/* Label for  Amount */}
          <label className="block text-[10px] font-semibold uppercase tracking-wide text-emerald-700 text-center">Amount</label>
          {renderNumberInput('amountSub', data, setData, 'save', focusKeyPrefix, recomputeAmount)}
        </div>
        {/* Card for  VAT field */}
        <div>
          {/* Label for  VAT */}
          <label className="block text-[10px] font-semibold uppercase tracking-wide text-emerald-700 text-center">VAT %</label>
          {renderNumberInput('vatSub', data, setData, 'discountSub', focusKeyPrefix, recomputeVat)}
        </div>
        {/* Card for  Disc field */}
        <div>
          {/* Label for  Disc */}
          <label className="block text-[10px] font-semibold uppercase tracking-wide text-emerald-700 text-center">Disc</label>
          {renderNumberInput('discountSub', data, setData, 'save', focusKeyPrefix, recomputeDiscount)}
        </div>
      </div>
    </div>
  )

  // -----------------------------------------------------------------------------
  // -- Render: form (add or edit) ------------------------------------------------
  // -----------------------------------------------------------------------------

  if (isFormOpen) {
    const isEdit = editingSub !== null
    return (
      /* Card for  Sub Item form (add or edit) */
      <div className="mt-1">
        {/* ==================================================================== */}
        {/* Form header — mode badge + two-tap Delete                            */}
        {/* ==================================================================== */}
        {/* Card for  Form header */}
        <div className="mb-1 flex items-center justify-between gap-1">
          {/* Label for  Form mode and sub id */}
          <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-700">
            {isEdit ? `Edit Sub Item #${editingId}` : 'New Sub Item'}
          </span>
          {isEdit ? (
            /* Button for Delete Sub Item (two taps) */
            <button
              type="button"
              onClick={handleDelete}
              className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-bold ${
                confirmDelete ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-600'
              }`}
            >
              <Trash2 className="h-3.5 w-3.5" />
              {confirmDelete ? 'Delete?' : 'Delete'}
            </button>
          ) : null}
        </div>

        {/* ==================================================================== */}
        {/* Form fields + Cancel / Save Sub Item actions                         */}
        {/* ==================================================================== */}
        {/* Card for  Sub Item form fields and actions */}
        <div className="rounded-xl border border-emerald-200 bg-white p-2.5 shadow-sm space-y-2">
          {isEdit
            ? renderFormFields(editData, setEditData, 'wsub-amt-edit', editDescIds, setEditDescIds)
            : renderFormFields(newSubData, setNewSubData, 'wsub-amt-add', addDescIds, setAddDescIds)}
          <div className="flex gap-1.5 pt-1">
            {/* Button for Cancel */}
            <button
              onClick={isEdit ? handleCancelEdit : handleCancelAdd}
              className="flex-1 h-11 px-2 border border-emerald-200 rounded-lg bg-white text-base font-medium text-emerald-700 active:bg-emerald-50 transition-colors"
            >
              Cancel
            </button>
            {/* Button for Save Sub Item */}
            <button
              id={isEdit ? 'wsub-amt-edit-save' : 'wsub-amt-add-save'}
              onClick={isEdit ? handleSave : handleSaveNew}
              className="flex-1 h-11 px-2 rounded-lg bg-emerald-600 text-white text-base font-semibold shadow-sm active:bg-emerald-700 transition-colors"
            >
              Save Sub Item
            </button>
          </div>
        </div>
      </div>
    )
  }

  // -----------------------------------------------------------------------------
  // -- Render: amount table (rows + footer total) + Add button -------------------
  // -----------------------------------------------------------------------------

  return (
    /* Card for  Amount view (sub item table + footer total) */
    <div className="mt-1 space-y-2">
      {/* ======================================================================== */}
      {/* Sub items — empty state, or table (rows + column-totals footer)          */}
      {/* ======================================================================== */}
      {workSubs.length === 0 ? (
        /* Card for  Empty state (no sub items) */
        <div className="rounded-xl border border-emerald-200 bg-white py-8 text-center text-gray-500 shadow-sm">
          {/* Label for  Empty state text */}
          <p className="text-base font-medium">No sub items found</p>
        </div>
      ) : (
        /* Card for  Amount table */
        <div className="overflow-hidden rounded-xl border border-emerald-200 bg-white shadow-sm">
          {/* Table for  Work Sub Amounts */}
          <table className="w-full table-fixed border-collapse text-[11px] tabular-nums">
            {/* Table Headers */}
            <thead>
              <tr className="bg-emerald-50 text-emerald-700">
                {/* Table Header for  IDSub */}
                <th className="w-7 px-0.5 py-1 text-center font-bold">#</th>
                {/* Table Header for  Category and Description */}
                <th className="px-1 py-1 text-left font-bold">Item</th>
                {/* Table Header for  Amount */}
                <th className="w-[58px] px-0.5 py-1 text-right font-bold">Amount</th>
                {/* Table Header for  Discount */}
                <th className="w-[50px] px-0.5 py-1 text-right font-bold">Disc</th>
                {/* Table Header for  VAT amount */}
                <th className="w-[50px] px-0.5 py-1 text-right font-bold">VAT</th>
                {/* Table Header for  Row total */}
                <th className="w-[58px] px-0.5 py-1 text-right font-bold">Total</th>
                {/* Table Header for  Edit affordance */}
                <th className="w-6 px-0.5 py-1" />
              </tr>
            </thead>
            <tbody>
              {workSubs.map((sub) => {
                const subId = getSubId(sub)
                return (
                  /* Row for  Sub Item (tap → edit form) */
                  <tr
                    key={subId}
                    onClick={() => handleStartEdit(sub)}
                    className="cursor-pointer border-t border-emerald-100 align-middle active:bg-emerald-50"
                  >
                    {/* Cell for  IDSub */}
                    <td className="px-0.5 py-1.5 text-center font-bold text-emerald-600">{subId}</td>
                    {/* Cell for  Category and Description */}
                    <td className="min-w-0 px-1 py-1.5">
                      {/* Label for  Category */}
                      <span className="block truncate text-[10px] font-semibold uppercase tracking-wide text-emerald-600">
                        {getCategoryName(sub.idCategory)}
                      </span>
                      {/* Label for  Description */}
                      <span className="block truncate text-[11px] font-bold leading-tight text-gray-900">
                        {sub.description || '-'}
                      </span>
                    </td>
                    {/* Cell for  Amount */}
                    <td className="px-0.5 py-1.5 text-right font-bold text-gray-900">{formatDecimal(getAmount(sub))}</td>
                    {/* Cell for  Discount */}
                    <td className="px-0.5 py-1.5 text-right font-bold text-rose-600">{formatDecimal(getDiscount(sub))}</td>
                    {/* Cell for  VAT amount with the VAT % caption */}
                    <td className="px-0.5 py-1.5 text-right">
                      {/* Label for  VAT amount */}
                      <span className="block font-bold text-emerald-700">{formatDecimal(getVatAmount(sub))}</span>
                      {/* Label for  VAT percent */}
                      <span className="block text-[9px] leading-tight text-emerald-500">{formatDecimal(getVat(sub))}%</span>
                    </td>
                    {/* Cell for  Row total */}
                    <td className="px-0.5 py-1.5 text-right font-bold text-emerald-800">{formatDecimal(getTotal(sub))}</td>
                    {/* Cell for  Edit affordance */}
                    <td className="px-0.5 text-center text-emerald-500">
                      <Pencil className="mx-auto h-3 w-3" />
                    </td>
                  </tr>
                )
              })}
            </tbody>
            {/* Table Footer for  Column totals */}
            <tfoot>
              <tr className="border-t-2 border-emerald-300 bg-emerald-600 text-white">
                {/* Cell for  Total caption and sub item count */}
                <td colSpan={2} className="px-1.5 py-1.5 text-left text-[10px] font-bold uppercase tracking-wide">
                  Total · {workSubs.length}
                </td>
                {/* Cell for  Amount total */}
                <td className="px-0.5 py-1.5 text-right font-bold">{formatDecimal(totals.amount)}</td>
                {/* Cell for  Discount total */}
                <td className="px-0.5 py-1.5 text-right font-bold">{formatDecimal(totals.discount)}</td>
                {/* Cell for  VAT total */}
                <td className="px-0.5 py-1.5 text-right font-bold">{formatDecimal(totals.vat)}</td>
                {/* Cell for  Grand total */}
                <td className="px-0.5 py-1.5 text-right font-bold">{formatDecimal(totals.total)}</td>
                {/* Cell for  Edit affordance spacer */}
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {/* ======================================================================== */}
      {/* Add Sub Item button                                                      */}
      {/* ======================================================================== */}
      {/* Button for Add Sub Item (mobile) */}
      <button
        onClick={handleStartAdd}
        className="w-full h-11 inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-500 bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-base font-semibold shadow-sm active:from-emerald-600 active:to-teal-700 transition-colors"
      >
        <Plus className="w-5 h-5" /> Add Sub Item
      </button>
    </div>
  )
}

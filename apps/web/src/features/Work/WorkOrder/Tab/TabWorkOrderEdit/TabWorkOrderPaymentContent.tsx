//#region web/src/features/Work/WorkOrder/Tab/TabWorkOrderEdit/TabWorkOrderPaymentContent.tsx
/**
 * TabWorkOrderPaymentContent — Reusable payment cards + add/edit form.
 * Extracted from TabWorkOrderPaymentSheet so it can be embedded in the edit work order sheet.
 * Touch-optimized payment cards (tap card → edit form, Pencil icon → edit)
 * + stacked add form with native selects (min 44px controls).
 * Routes through the parent handleCreate/handleUpdate/handleDeleteWorkPayment.
 *
 * Hierarchy:
 *   Content root
 *     ├─ Payment cards      → empty state, view card (tap → edit) | edit card
 *     └─ Add form           → Add Payment button | add card (fields + Cancel/Save)
 *   Standalone sheet opens with the add form already expanded (autoStartAdd).
 *   Shared form fields:
 *     ├─ Row 1              → Payment Type | Description
 *     ├─ Row 2              → Paid Date | Cashier | Paid
 *     │                       (Paid Date defaults to the current user's IDP;
 *     │                        Cashier defaults to the current user's idCashier and is
 *     │                        locked; double-click the Cashier select to unlock)
 *     └─ Actions            → Cancel | Save Payment
 *
 * Enter chain:
 *   Payment Type → Description → Paid Date → Cashier → Paid → Save Payment
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useEffect, useState } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { useAuthStore } from '../../../../Auth'
import type { WorkPaymentDTO, WorkIDMainDTO } from '../../../Work.types'
import type { ComResourceDTO } from '@/features/Com/Resources/Resources.types'
import { formatDecimal } from '@/core/lib/Aib.utils'

// -------------------------------------------------------------------------------
// -- Constants ------------------------------------------------------------------
// -------------------------------------------------------------------------------

const PAYMENT_TYPE_OPTIONS = ['Cash', 'Card', 'Transfer', 'Cheque', 'Other']

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface TabWorkOrderPaymentContentProps {
  workOrderId: number | null
  payments: WorkPaymentDTO[]
  idMain: WorkIDMainDTO[]
  allResources: ComResourceDTO[]
  /** Default date for new payments (usually the work order IDD) */
  defaultIdPaid?: number
  /** Open with the add form already expanded (standalone bottom sheet) */
  autoStartAdd?: boolean
  /** Reports the payment id being added (New = null) or edited so the host can show it */
  onActiveChange?: (id: number | null) => void
  onUpdateWorkPayment: (id: number, data: any) => void
  onCreateWorkPayment: (data: any) => void
  onDeleteWorkPayment: (id: number) => void
}

// -------------------------------------------------------------------------------
// -- TabWorkOrderPaymentContent --------------------------------------------------
// -------------------------------------------------------------------------------

export function TabWorkOrderPaymentContent({
  workOrderId,
  payments,
  idMain,
  allResources,
  defaultIdPaid,
  autoStartAdd = false,
  onActiveChange,
  onUpdateWorkPayment,
  onCreateWorkPayment,
  onDeleteWorkPayment,
}: TabWorkOrderPaymentContentProps) {
  // -----------------------------------------------------------------------------
  // -- Local state: edit / add / paid focus --------------------------------------
  // -----------------------------------------------------------------------------

  // Edit state
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editData, setEditData] = useState<Partial<WorkPaymentDTO>>({})

  // Add state
  const [isAdding, setIsAdding] = useState(false)
  const [newPaymentData, setNewPaymentData] = useState<Partial<WorkPaymentDTO>>({})

  // Focus state (format Paid with 2 decimals when not editing)
  const [paidFocus, setPaidFocus] = useState(false)

  // Cashier: defaults to the logged-in user's idCashier (set after login) and
  // stays locked until the Cashier select is double-clicked.
  const { user } = useAuthStore()
  const defaultCashier = user?.idCashier ?? 0
  const [cashierLocked, setCashierLocked] = useState(true)

  // Paid Date defaults to the logged-in user's IDP (rail user panel), falling
  // back to the work order date then the first IDMain entry.
  const defaultPaidDate = user?.idp ?? defaultIdPaid ?? (idMain.length > 0 ? idMain[0].IDDate : 0)

  // Reset form state when switching work order; auto-open the add form in the standalone sheet
  useEffect(() => {
    setEditingId(null)
    setEditData({})
    setIsAdding(false)
    setNewPaymentData({})
    setPaidFocus(false)
    setCashierLocked(true)
    onActiveChange?.(null)
    if (autoStartAdd && workOrderId) {
      const defaultDate = defaultIdPaid ?? (idMain.length > 0 ? idMain[0].IDDate : 0)
      setIsAdding(true)
      setNewPaymentData({
        idWork: workOrderId,
        idd: defaultDate,
        idPaid: defaultPaidDate,
        idCashier: defaultCashier,
        paymentType: 'Cash',
        description: '_',
        cashIN: 0,
        paid: 0,
      })
    }
  }, [workOrderId, autoStartAdd])

  // -----------------------------------------------------------------------------
  // -- Helpers: id accessor, cashier list, date label, cashier name --------------
  // -----------------------------------------------------------------------------

  const getPaymentId = (payment: WorkPaymentDTO): number => payment.idWorkPayment ?? 0

  // Cashier options: Cashier-flagged resources + the current user's own resource
  const cashierResources = allResources.filter((r) => r.Cashier === 1 || r.idResources === defaultCashier)

  const getIdPaidLabel = (idPaid: number): string => {
    const s = String(idPaid ?? '')
    if (s.length !== 8) return s
    return `${s.slice(6, 8)}/${s.slice(4, 6)}/${s.slice(2, 4)}`
  }

  const getCashierName = (idCashier?: number): string => {
    return cashierResources.find((r) => r.idResources === idCashier)?.resourceName ?? '-'
  }

  // -----------------------------------------------------------------------------
  // -- Handlers: add (Paid Date defaults to the user's IDP, type Cash) ----------
  // -----------------------------------------------------------------------------

  const handleStartAdd = () => {
    const defaultDate = defaultIdPaid ?? (idMain.length > 0 ? idMain[0].IDDate : 0)
    setEditingId(null)
    setEditData({})
    setIsAdding(true)
    setCashierLocked(true)
    onActiveChange?.(null)
    setNewPaymentData({
      idWork: workOrderId ?? 0,
      idd: defaultDate,
      idPaid: defaultPaidDate,
      idCashier: defaultCashier,
      paymentType: 'Cash',
      description: '_',
      cashIN: 0,
      paid: 0,
    })
  }

  const handleCancelAdd = () => {
    setIsAdding(false)
    setNewPaymentData({})
    onActiveChange?.(null)
  }

  const handleSaveNew = () => {
    const finalData = { ...newPaymentData }
    onCreateWorkPayment(finalData)
    handleCancelAdd()
  }

  // -----------------------------------------------------------------------------
  // -- Handlers: edit (populate form from existing payment) ----------------------
  // -----------------------------------------------------------------------------

  const handleStartEdit = (payment: WorkPaymentDTO) => {
    setIsAdding(false)
    setNewPaymentData({})
    setCashierLocked(true)
    setEditingId(getPaymentId(payment))
    onActiveChange?.(getPaymentId(payment))
    setEditData({ ...payment })
  }

  const handleCancelEdit = () => {
    setEditingId(null)
    setEditData({})
    onActiveChange?.(null)
  }

  const handleSave = () => {
    if (!editingId) return
    const finalData = { ...editData }
    onUpdateWorkPayment(editingId, finalData)
    handleCancelEdit()
  }

  // Delete: removed from mobile content

  // -----------------------------------------------------------------------------
  // -- Render helpers: shared input styles ---------------------------------------
  // -----------------------------------------------------------------------------

  const selectClass = 'w-full h-9 px-2 border border-violet-200 rounded-md text-base bg-violet-50/40 text-gray-900 text-center focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-violet-400'
  const inputClass = 'w-full h-9 px-2 border border-violet-200 rounded-md text-base bg-violet-50/40 text-gray-900 text-center focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-violet-400'
  const noSpinClass = `${inputClass} [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`

  // -----------------------------------------------------------------------------
  // -- Focus helpers for Enter chain: Payment Type → Description → Paid Date →
  // -- Cashier → Paid → Save Payment ---------------------------------------------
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

  // ArrowDown opens the native dropdown, Enter moves to the next field
  const handleSelectKeyDown = (e: React.KeyboardEvent<HTMLSelectElement>, nextId: string) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      try {
        e.currentTarget.showPicker?.()
      } catch {
        // showPicker may be unsupported/blocked — fall back to the native ArrowDown
      }
      return
    }
    handleEnter(e, nextId)
  }

  // -----------------------------------------------------------------------------
  // -- Shared payment form fields (add + edit) -----------------------------------
  // -----------------------------------------------------------------------------

  const renderFormFields = (
    data: Partial<WorkPaymentDTO>,
    setData: React.Dispatch<React.SetStateAction<Partial<WorkPaymentDTO>>>,
    focusKeyPrefix: string,
  ) => (
    <div className="space-y-2">
      {/* Card for  Payment Type + Description (same line) */}
      <div className="grid grid-cols-2 gap-1.5">
        {/* Card for  Payment Type field */}
        <div>
          {/* Label for  Payment Type */}
          <label className="block text-sm font-semibold text-violet-700 text-center">Payment Type</label>
          {/* Select for  Payment Type */}
          <select
            id={`${focusKeyPrefix}-type`}
            value={data.paymentType ?? 'Cash'}
            onChange={(e) => setData((prev) => ({ ...prev, paymentType: e.target.value }))}
            onKeyDown={(e) => handleSelectKeyDown(e, `${focusKeyPrefix}-description`)}
            className={selectClass}
          >
            {PAYMENT_TYPE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        </div>
        {/* Card for  Description field */}
        <div>
          {/* Label for  Description */}
          <label className="block text-sm font-semibold text-violet-700 text-center">Description</label>
          {/* Input for  Description */}
          <input
            id={`${focusKeyPrefix}-description`}
            type="text"
            value={data.description ?? '_'}
            onChange={(e) => setData((prev) => ({ ...prev, description: e.target.value }))}
            onKeyDown={(e) => handleEnter(e, `${focusKeyPrefix}-paidDate`)}
            className={inputClass}
          />
        </div>
      </div>

      {/* Card for  Paid Date + Cashier + Paid (same line) */}
      <div className="grid grid-cols-3 gap-1.5">
        {/* Card for  Paid Date field */}
        <div>
          {/* Label for  Paid Date */}
          <label className="block text-sm font-semibold text-violet-700 text-center">Paid Date</label>
          {/* Select for  Paid Date (IDPaid) */}
          <select
            id={`${focusKeyPrefix}-paidDate`}
            value={data.idPaid ?? ''}
            onChange={(e) => setData((prev) => ({ ...prev, idPaid: Number(e.target.value) }))}
            onKeyDown={(e) => handleSelectKeyDown(e, `${focusKeyPrefix}-cashier`)}
            className={selectClass}
          >
            {idMain.map((record) => {
              const s = String(record.IDDate)
              return <option key={record.IDDate} value={record.IDDate}>{s.slice(6, 8)}/{s.slice(4, 6)}/{s.slice(2, 4)}</option>
            })}
            {/* Option for  Current Paid Date when it is not in the IDMain list (e.g. user IDP fallback) */}
            {data.idPaid && !idMain.some((record) => record.IDDate === data.idPaid) ? (
              <option value={data.idPaid}>{getIdPaidLabel(data.idPaid)}</option>
            ) : null}
          </select>
        </div>
        {/* Card for  Cashier field */}
        <div>
          {/* Label for  Cashier */}
          <label className="block text-sm font-semibold text-violet-700 text-center">Cashier</label>
          {/* Select for  Cashier (IDCashier, locked to the current user; double-click unlocks) */}
          <select
            id={`${focusKeyPrefix}-cashier`}
            value={data.idCashier ?? ''}
            title={cashierLocked ? 'Locked to the current user — double-click to change' : 'Cashier unlocked'}
            onMouseDown={(e) => { if (cashierLocked) e.preventDefault() }}
            onDoubleClick={() => setCashierLocked(false)}
            onChange={(e) => {
              if (cashierLocked) return
              setData((prev) => ({ ...prev, idCashier: Number(e.target.value) }))
            }}
            onKeyDown={(e) => {
              if (cashierLocked && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === ' ')) {
                e.preventDefault()
                return
              }
              handleSelectKeyDown(e, `${focusKeyPrefix}-paid`)
            }}
            className={`${selectClass} ${cashierLocked ? 'bg-gray-100 text-gray-600' : ''}`}
          >
            <option value={0}>-</option>
            {cashierResources.map((r) => (
              <option key={r.idResources} value={r.idResources}>{r.resourceName}</option>
            ))}
          </select>
        </div>
        {/* Card for  Paid field */}
        <div>
          {/* Label for  Paid */}
          <label className="block text-sm font-semibold text-violet-700 text-center">Paid</label>
          {/* Input for  Paid */}
          <input
            id={`${focusKeyPrefix}-paid`}
            type="number"
            inputMode="decimal"
            step="0.01"
            value={paidFocus ? (data.paid ?? 0) : Number(data.paid ?? 0).toFixed(2)}
            onFocus={() => setPaidFocus(true)}
            onBlur={() => setPaidFocus(false)}
            onKeyDown={(e) => handleEnter(e, `${focusKeyPrefix}-save`)}
            onChange={(e) => setData((prev) => ({ ...prev, paid: Number(e.target.value) }))}
            className={noSpinClass}
          />
        </div>
      </div>
    </div>
  )

  return (
    /* Card for  Content root (payment cards + add form) */
    <div className="mt-1 space-y-2">
      {/* ======================================================================== */}
      {/* Payment cards                                                            */}
      {/* ======================================================================== */}
      {payments.length === 0 && !isAdding && (
        /* Card for  Empty state (no payments) */
        <div className="text-center py-8 text-gray-500">
          <p className="text-base font-medium">No payments found</p>
        </div>
      )}

      {payments.map((payment) => {
        const paymentId = getPaymentId(payment)
        if (editingId === paymentId) {
          // Edit card (tap payment → inline form)
          return (
            /* Card for  Edit Payment */
            <div key={paymentId} className="rounded-xl border border-violet-200 bg-white p-2.5 shadow-sm space-y-2">
              {renderFormFields(editData, setEditData, 'pay-edit')}
              <div className="flex gap-1.5 pt-1">
                {/* Button for Cancel Edit */}
                <button
                  onClick={handleCancelEdit}
                  className="flex-1 h-12 px-2 border border-violet-200 rounded-lg bg-white text-base font-medium text-violet-700 active:bg-violet-50 transition-colors"
                >
                  Cancel
                </button>
                {/* Button for Save Payment */}
                <button
                  id="pay-edit-save"
                  onClick={handleSave}
                  className="flex-1 h-12 px-2 rounded-lg bg-violet-600 text-white text-base font-semibold shadow-sm active:bg-violet-700 transition-colors"
                >
                  Save Payment
                </button>
              </div>
            </div>
          )
        }
        // View card
        return (
          /* Card for  Payment (tap → edit) */
          <div key={paymentId} className="rounded-xl border border-violet-200 border-l-4 border-l-violet-500 bg-white shadow-sm overflow-hidden">
            <div className="flex items-stretch">
              {/* Button for Edit Payment */}
              <button
                onClick={() => handleStartEdit(payment)}
                className="flex-1 min-w-0 text-left px-2 py-2 min-h-[44px] active:bg-gray-50 transition-colors"
              >
                {/* Card for  Payment Type + Description (same line) */}
                <div className="flex items-center gap-2 min-w-0">
                  {/* Badge for  Payment Type */}
                  <Badge variant="outline" className="border-violet-200 bg-violet-100 text-violet-700 text-xs font-bold shrink-0">{payment.paymentType || 'Cash'}</Badge>
                  {/* Label for  Description chip */}
                  <span className="text-sm font-bold text-gray-900 truncate">{payment.description || '_'}</span>
                </div>
                {/* Card for  Paid Date + Cashier + Paid (next line) */}
                <div className="mt-1 flex items-center justify-between gap-1 text-[11px] tabular-nums">
                  {/* Card for  Paid Date summary */}
                  <div className="flex items-center gap-1">
                    {/* Label for  Paid Date caption */}
                    <span className="font-bold text-violet-600">Paid Date :</span>
                    {/* Label for  Paid Date value */}
                    <span className="font-bold text-gray-900">{getIdPaidLabel(payment.idPaid)}</span>
                  </div>
                  {/* Card for  Cashier summary */}
                  <div className="flex items-center gap-1 min-w-0">
                    {/* Label for  Cashier caption */}
                    <span className="font-bold text-violet-600">Cashier :</span>
                    {/* Label for  Cashier value */}
                    <span className="font-bold text-gray-900 truncate">{getCashierName(payment.idCashier)}</span>
                  </div>
                  {/* Card for  Paid summary */}
                  <div className="flex items-center gap-1">
                    {/* Label for  Paid caption */}
                    <span className="font-bold text-violet-600">Paid :</span>
                    {/* Label for  Paid value */}
                    <span className="font-bold text-violet-700">{formatDecimal(payment.paid)}</span>
                  </div>
                </div>
              </button>

              {/* Button for Edit Payment (explicit) */}
              <button
                onClick={() => handleStartEdit(payment)}
                aria-label="Edit payment"
                className="shrink-0 self-stretch px-2 min-h-[44px] flex items-center justify-center text-violet-600 active:bg-gray-50 transition-colors border-l border-gray-100"
              >
                <Pencil className="w-5 h-5" />
              </button>
            </div>
          </div>
        )
      })}

      {/* ======================================================================== */}
      {/* Add form — Add Payment button | add card                                */}
      {/* ======================================================================== */}
      {isAdding ? (
        /* Card for  Add Payment */
        <div className="rounded-xl border border-violet-200 bg-white p-2.5 shadow-sm space-y-2">
          {renderFormFields(newPaymentData, setNewPaymentData, 'pay-add')}
          <div className="flex gap-1.5 pt-1">
            {/* Button for Cancel Add */}
            <button
              onClick={handleCancelAdd}
              className="flex-1 h-12 px-2 border border-violet-200 rounded-lg bg-white text-base font-medium text-violet-700 active:bg-violet-50 transition-colors"
            >
              Cancel
            </button>
            {/* Button for Save Payment */}
            <button
              id="pay-add-save"
              onClick={handleSaveNew}
              className="flex-1 h-12 px-2 rounded-lg bg-violet-600 text-white text-base font-semibold shadow-sm active:bg-violet-700 transition-colors"
            >
              Save Payment
            </button>
          </div>
        </div>
      ) : editingId === null ? (
        /* Button for Add Payment (mobile) */
        <button
          onClick={handleStartAdd}
          className="w-full h-12 inline-flex items-center justify-center gap-1 rounded-lg border border-violet-500 bg-gradient-to-r from-violet-500 to-fuchsia-600 text-white text-base font-semibold shadow-sm active:from-violet-600 active:to-fuchsia-700 transition-colors"
        >
          <Plus className="w-5 h-5" /> Add Payment
        </button>
      ) : null}
    </div>
  )
}

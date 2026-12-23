//#region web/src/features/Work/WorkOrder/Tab/TabWorkOrderSub/TabWorkOrderSubPaid.tsx
/**
 * TabWorkOrderSubPaid — Payment cards + payment form for the Paid view.
 *
 * Self-contained: no shared payment panel. Own cards, own add/edit form.
 * No delete on mobile (the payment flow keeps payments append-only).
 * Opens straight in add-payment mode when the order has no money yet
 * (Paid = 0 and no payment rows) — same rule as the Amount view.
 *
 * Hierarchy:
 *   Paid view
 *     ├─ Cards    → payment type | description, then Paid Date | Cashier | Paid
 *     │             (tap card → edit form, Pencil → edit form)
 *     ├─ Row tap  → inline edit form (Cashier locked to the current user; double-click unlocks)
 *     └─ Form     → Paid Date | Cashier in same line
 *                 → Payment Type | Description | Paid in same line
 *                 → Cancel | Save Payment
 *
 * Enter chains:
 *   Cashier → Paid → Save Payment
 *   Paid Date → Paid → Save Payment
 *   Payment Type → Description → Paid → Save Payment
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { useAuthStore } from '../../../../Auth'
import { formatDecimal } from '@/core/lib/Aib.utils'
import type {
  CreateWorkPaymentInput,
  UpdateWorkPaymentInput,
  WorkIDMainDTO,
  WorkPaymentDTO,
} from '../../../Work.types'
import type { ComResourceDTO } from '@/features/Com/Resources/Resources.types'

// -------------------------------------------------------------------------------
// -- Constants ------------------------------------------------------------------
// -------------------------------------------------------------------------------

const PAYMENT_TYPE_OPTIONS = ['Cash', 'Card', 'Transfer', 'Cheque', 'Other']

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface TabWorkOrderSubPaidProps {
  workOrderId: number | null
  payments: WorkPaymentDTO[]
  idMain: WorkIDMainDTO[]
  allResources: ComResourceDTO[]
  defaultIdPaid?: number
  /** Open straight in add-payment mode (empty order: Paid = 0 and no payments) */
  autoStartAdd?: boolean
  onUpdateWorkPayment: (id: number, data: UpdateWorkPaymentInput) => void
  onCreateWorkPayment: (data: CreateWorkPaymentInput) => void
  onDeleteWorkPayment: (id: number) => void
}

// -------------------------------------------------------------------------------
// -- Helpers --------------------------------------------------------------------
// -------------------------------------------------------------------------------

const getPaymentId = (payment: WorkPaymentDTO): number => payment.idWorkPayment ?? 0

/** YYYYMMDD → DD/MM/YY */
const getIdPaidLabel = (idPaid: number): string => {
  const s = String(idPaid ?? '')
  if (s.length !== 8) return s
  return `${s.slice(6, 8)}/${s.slice(4, 6)}/${s.slice(2, 4)}`
}

// -------------------------------------------------------------------------------
// -- TabWorkOrderSubPaid --------------------------------------------------------
// -------------------------------------------------------------------------------

export function TabWorkOrderSubPaid({
  workOrderId,
  payments,
  idMain,
  allResources,
  defaultIdPaid,
  autoStartAdd = false,
  onUpdateWorkPayment,
  onCreateWorkPayment,
  // Accepted for the sub-sheet API but unused: the mobile payment flow has no delete
  onDeleteWorkPayment: _onDeleteWorkPayment,
}: TabWorkOrderSubPaidProps) {
  // -----------------------------------------------------------------------------
  // -- Local state: edit / add / paid focus / cashier lock ---------------------
  // -----------------------------------------------------------------------------

  // Edit state
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editData, setEditData] = useState<Partial<WorkPaymentDTO>>({})

  // Add state
  const [isAdding, setIsAdding] = useState(false)
  const [newPaymentData, setNewPaymentData] = useState<Partial<WorkPaymentDTO>>({})

  // Focus state (format Paid with 2 decimals when not editing)
  const [paidFocus, setPaidFocus] = useState(false)
  const pendingPaidSelection = useRef<HTMLInputElement | null>(null)

  useEffect(() => () => {
    window.WorkNumericSelection?.setToolbarSuppressed(false)
  }, [])

  useLayoutEffect(() => {
    const input = pendingPaidSelection.current
    if (!paidFocus || !input || document.activeElement !== input) return
    pendingPaidSelection.current = null
    input.select()
    const timer = setTimeout(() => {
      if (document.activeElement === input) input.select()
    }, 120)
    return () => clearTimeout(timer)
  })

  // Cashier: defaults to the logged-in user's idCashier and stays locked until double-clicked
  const { user } = useAuthStore()
  const defaultCashier = user?.idCashier ?? 0
  const [cashierLocked, setCashierLocked] = useState(true)

  // Paid Date defaults to the logged-in user's IDP, then the work order date, then the first IDMain
  const defaultPaidDate = user?.idp ?? defaultIdPaid ?? (idMain.length > 0 ? idMain[0].IDDate : 0)

  // -----------------------------------------------------------------------------
  // -- Effects: reset on work-order change / auto-open the add form -------------
  // -----------------------------------------------------------------------------

  // Idempotent on purpose: StrictMode mounts effects twice, so a "ran once" ref would be
  // cleared by the reset half of the pair and the add form would never appear.
  useEffect(() => {
    setEditingId(null)
    setEditData({})
    setPaidFocus(false)
    setCashierLocked(true)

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
    } else {
      setIsAdding(false)
      setNewPaymentData({})
    }
    // Work-order change (and the empty-order flag) only — later amount refreshes must not reset
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workOrderId, autoStartAdd])

  // An armed form never survives a work-order switch: the reset effect above covers it.

  // -----------------------------------------------------------------------------
  // -- Derived: cashier options, cashier name -----------------------------------
  // -----------------------------------------------------------------------------

  // Cashier options: Cashier-flagged resources + the current user's own resource
  const cashierResources = allResources.filter((r) => r.Cashier === 1 || r.idResources === defaultCashier)

  const getCashierName = (idCashier?: number): string =>
    cashierResources.find((r) => r.idResources === idCashier)?.resourceName ?? '-'

  // -----------------------------------------------------------------------------
  // -- Handlers: add -------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const handleStartAdd = () => {
    const defaultDate = defaultIdPaid ?? (idMain.length > 0 ? idMain[0].IDDate : 0)
    setEditingId(null)
    setEditData({})
    setIsAdding(true)
    setCashierLocked(true)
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
  }

  const handleSaveNew = () => {
    onCreateWorkPayment({
      idWork: newPaymentData.idWork ?? workOrderId ?? 0,
      idd: newPaymentData.idd ?? defaultIdPaid ?? 0,
      idPaid: newPaymentData.idPaid ?? defaultPaidDate,
      idLogin: newPaymentData.idLogin,
      idCashier: newPaymentData.idCashier ?? defaultCashier,
      paymentType: newPaymentData.paymentType ?? 'Cash',
      description: newPaymentData.description ?? '_',
      cashIN: newPaymentData.cashIN ?? 0,
      paid: newPaymentData.paid ?? 0,
    })
    handleCancelAdd()
  }

  // -----------------------------------------------------------------------------
  // -- Handlers: edit ------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const handleStartEdit = (payment: WorkPaymentDTO) => {
    setIsAdding(false)
    setNewPaymentData({})
    setCashierLocked(true)
    setEditingId(getPaymentId(payment))
    setEditData({ ...payment })
  }

  const handleCancelEdit = () => {
    setEditingId(null)
    setEditData({})
  }

  const handleSave = () => {
    if (!editingId) return
    const finalData = { ...editData }
    onUpdateWorkPayment(editingId, finalData)
    handleCancelEdit()
  }

  // -----------------------------------------------------------------------------
  // -- Render helpers: shared input styles --------------------------------------
  // -----------------------------------------------------------------------------

  const selectClass =
    'w-full h-9 px-2 border border-violet-200 rounded-md text-base bg-violet-50/40 text-gray-900 text-center focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-violet-400'
  const inputClass =
    'w-full h-9 px-2 border border-violet-200 rounded-md text-base bg-violet-50/40 text-gray-900 text-center focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-violet-400'
  const noSpinClass = `${inputClass} [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`

  // -----------------------------------------------------------------------------
  // -- Render helpers: keyboard navigation --------------------------------------
  // -----------------------------------------------------------------------------

  const focusField = (id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    el.focus()
    if (el instanceof HTMLInputElement) el.select()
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
  // -- Render helpers: shared add/edit form fields ------------------------------
  // -----------------------------------------------------------------------------

  const renderFormFields = (
    data: Partial<WorkPaymentDTO>,
    setData: React.Dispatch<React.SetStateAction<Partial<WorkPaymentDTO>>>,
    focusKeyPrefix: string,
  ) => (
    <div className="space-y-2">
      {/* Card for  Paid Date + Cashier (same line) */}
      <div className="grid grid-cols-2 gap-1.5">
        {/* Card for  Paid Date field */}
        <div>
          {/* Label for  Paid Date */}
          <label className="block text-sm font-semibold text-violet-700 text-center">Paid Date</label>
          {/* Select for  Paid Date (IDPaid) */}
          <select
            id={`${focusKeyPrefix}-paidDate`}
            value={data.idPaid ?? ''}
            onChange={(e) => setData((prev) => ({ ...prev, idPaid: Number(e.target.value) }))}
            onKeyDown={(e) => handleSelectKeyDown(e, `${focusKeyPrefix}-paid`)}
            className={selectClass}
          >
            {idMain.map((record) => (
              <option key={record.IDDate} value={record.IDDate}>{getIdPaidLabel(record.IDDate)}</option>
            ))}
            {/* Option for  Current Paid Date when it is not in the IDMain list (user IDP fallback) */}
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
      </div>

      {/* Card for  Payment Type + Description + Paid (same line) */}
      <div className="grid grid-cols-3 gap-1.5">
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
            onKeyDown={(e) => handleEnter(e, `${focusKeyPrefix}-paid`)}
            className={inputClass}
          />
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
            onFocus={(e) => {
              window.WorkNumericSelection?.setToolbarSuppressed(true)
              pendingPaidSelection.current = e.currentTarget
              setPaidFocus(true)
              e.currentTarget.select()
            }}
            onBlur={() => {
              window.WorkNumericSelection?.setToolbarSuppressed(false)
              pendingPaidSelection.current = null
              setPaidFocus(false)
            }}
            onKeyDown={(e) => handleEnter(e, `${focusKeyPrefix}-save`)}
            onChange={(e) => setData((prev) => ({ ...prev, paid: Number(e.target.value) }))}
            className={noSpinClass}
          />
        </div>
      </div>
    </div>
  )

  // -----------------------------------------------------------------------------
  // -- Render: payment cards + add form -----------------------------------------
  // -----------------------------------------------------------------------------

  return (
    /* Card for  Paid view (payment cards + add form) */
    <div className="mt-1 space-y-2">
      {payments.length === 0 && !isAdding && (
        /* Card for  Empty state (no payments) */
        <div className="rounded-xl border border-violet-200 bg-white py-8 text-center text-gray-500 shadow-sm">
          {/* Label for  Empty state text */}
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
              {/* Card for  Form header */}
              <div className="flex items-center justify-between gap-1">
                {/* Label for  Edit Payment caption */}
                <span className="rounded-full bg-violet-100 px-3 py-0.5 text-xs font-bold text-violet-700">
                  Edit Payment #{paymentId}
                </span>
              </div>
              {renderFormFields(editData, setEditData, 'pay-edit')}
              <div className="flex gap-1.5 pt-1">
                {/* Button for Cancel Edit */}
                <button
                  onClick={handleCancelEdit}
                  className="flex-1 h-11 px-2 border border-violet-200 rounded-lg bg-white text-base font-medium text-violet-700 active:bg-violet-50 transition-colors"
                >
                  Cancel
                </button>
                {/* Button for Save Payment */}
                <button
                  id="pay-edit-save"
                  onClick={handleSave}
                  className="flex-1 h-11 px-2 rounded-lg bg-violet-600 text-white text-base font-semibold shadow-sm active:bg-violet-700 transition-colors"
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
                  <Badge variant="outline" className="border-violet-200 bg-violet-100 text-violet-700 text-xs font-bold shrink-0">
                    {payment.paymentType || 'Cash'}
                  </Badge>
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

      {isAdding ? (
        /* Card for  Add Payment */
        <div className="rounded-xl border border-violet-200 bg-white p-2.5 shadow-sm space-y-2">
          {/* Card for  Form header */}
          <div className="flex items-center justify-between gap-1">
            {/* Label for  New Payment caption */}
            <span className="rounded-full bg-violet-100 px-3 py-0.5 text-xs font-bold text-violet-700">New Payment</span>
          </div>
          {renderFormFields(newPaymentData, setNewPaymentData, 'pay-add')}
          <div className="flex gap-1.5 pt-1">
            {/* Button for Cancel Add */}
            <button
              onClick={handleCancelAdd}
              className="flex-1 h-11 px-2 border border-violet-200 rounded-lg bg-white text-base font-medium text-violet-700 active:bg-violet-50 transition-colors"
            >
              Cancel
            </button>
            {/* Button for Save Payment */}
            <button
              id="pay-add-save"
              onClick={handleSaveNew}
              className="flex-1 h-11 px-2 rounded-lg bg-violet-600 text-white text-base font-semibold shadow-sm active:bg-violet-700 transition-colors"
            >
              Save Payment
            </button>
          </div>
        </div>
      ) : editingId === null ? (
        /* Button for Add Payment (mobile) */
        <button
          onClick={handleStartAdd}
          className="w-full h-11 inline-flex items-center justify-center gap-1 rounded-lg border border-violet-500 bg-gradient-to-r from-violet-500 to-fuchsia-600 text-white text-base font-semibold shadow-sm active:from-violet-600 active:to-fuchsia-700 transition-colors"
        >
          <Plus className="w-5 h-5" /> Add Payment
        </button>
      ) : null}
    </div>
  )
}

//#region web/src/features/Work/WorkOrder/Lap/LapWorkOrderBatch/LapWorkOrderBatchPaymentTable.tsx
/**
 * LapWorkOrderBatchPaymentTable - keyboard-first inline table for Work_Payment,
 * used inside LapWorkOrderBatchSheet. Twin of WorkBatchPaymentTable but wired to
 * the `/api/work-*` endpoint types and API.
 *
 * Columns: Payment Type, Description, Paid Date, Cashier, Cash IN, Paid, Cash Out.
 * Enter chain: Payment Type -> Description -> Cashier -> Cash IN -> Paid -> Save.
 * Paid Date: ArrowDown opens dropdown, Enter -> Cashier.
 * Cashier: Enter -> Cash IN.
 * After saving a row the add-row stays open for continuous entry.
 *
 * Hierarchy:
 *   Table (inline, horizontal scroll)
 *     ├─ Guard         → "Save the work order first…" while the master is unsaved
 *     └─ Table         → Add Payment toolbar
 *                      ├─ Header       → Payment Type | Description | Paid Date | Cashier | Cash IN | Paid | Cash Out | Actions
 *                      ├─ Add row      → Type | Description | Paid Date | Cashier | Cash IN | Paid | Cash Out | Save / Cancel
 *                      ├─ Empty        → "No payments found"
 *                      └─ Payment rows → view row | edit row
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { forwardRef, useImperativeHandle, useMemo, useState, useRef } from 'react'
import { Plus, Check, X, Trash2, Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { AibSelect, AibSelectTrigger, AibSelectValue, AibSelectContent, AibSelectItem } from '@/core/AibComponents/AibSelect'
import { AibComboboxIDD } from '@/core/AibComponents/AibCombobox'
import { AibInputNoSpin, AibInputProper } from '@/core/AibComponents/AibInput'

import type { WorkPaymentDTO, WorkIDMainDTO } from '../../../Work.types'
import type { ComResourceDTO } from '@/features/Com/Resources/Resources.types'
import { createWorkWorkDefaultPayment } from '../../../Work.utils'
import { formatDecimal, parseIDD, formatIDDDateShort } from '@/core/lib/Aib.utils'

// -------------------------------------------------------------------------------
// -- Constants: payment types ---------------------------------------------------
// -------------------------------------------------------------------------------

const PAYMENT_TYPE_OPTIONS = [
  { value: 'Cash', label: 'Cash' },
  { value: 'Card', label: 'Card' },
  { value: 'Transfer', label: 'Transfer' },
  { value: 'Cheque', label: 'Cheque' },
  { value: 'Other', label: 'Other' },
]



// -------------------------------------------------------------------------------
// -- Types: imperative handle ---------------------------------------------------
// -------------------------------------------------------------------------------

export interface LapWorkOrderBatchPaymentTableHandle {
  focusAddRow: () => void
}

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface LapWorkOrderBatchPaymentTableProps {
  workOrderId: number
  payments: WorkPaymentDTO[]
  idMain: WorkIDMainDTO[]
  disabled: boolean
  /** Default Paid Date — typically user.idp (operator's current IDP date). */
  defaultIdPaid?: number
  /** Default Cashier — typically user.idCashier (operator's current cashier). */
  defaultIdCashier?: number
  /** Cashier resources filtered from allResources (Cashier === 1). */
  cashierResources: ComResourceDTO[]
  onUpdateWorkPayment: (id: number, data: any) => void
  onCreateWorkPayment: (data: any) => void
  onDeleteWorkPayment: (id: number) => void
  /** Fired after saving via the save icon Enter key to start a fresh work order. */
  onSaveNewEntry?: () => void
}

// -------------------------------------------------------------------------------
// -- LapWorkOrderBatchPaymentTable ----------------------------------------------
// -------------------------------------------------------------------------------

export const LapWorkOrderBatchPaymentTable = forwardRef<LapWorkOrderBatchPaymentTableHandle, LapWorkOrderBatchPaymentTableProps>(
  function LapWorkOrderBatchPaymentTable(
    {
      workOrderId,
      payments,
      idMain,
      disabled,
      defaultIdPaid,
      defaultIdCashier,
      cashierResources,
      onUpdateWorkPayment,
      onCreateWorkPayment,
      onDeleteWorkPayment,
      onSaveNewEntry,
    },
    ref
  ) {
    // ---------------------------------------------------------------------------
    // -- Local state: edit / add rows -------------------------------------------
    // ---------------------------------------------------------------------------

    // Edit state
    const [editingId, setEditingId] = useState<number | null>(null)
    const [editData, setEditData] = useState<Partial<WorkPaymentDTO>>({})
    // Add state
    const [isAdding, setIsAdding] = useState(false)
    const [newPaymentData, setNewPaymentData] = useState<ReturnType<typeof createWorkWorkDefaultPayment>>(
      createWorkWorkDefaultPayment(0, [], defaultIdPaid, defaultIdCashier)
    )

    // ---------------------------------------------------------------------------
    // -- Refs: keyboard navigation ----------------------------------------------
    // ---------------------------------------------------------------------------

    const addDescRef = useRef<HTMLInputElement>(null)
    const addPaidRef = useRef<HTMLInputElement>(null)
    const addCashInRef = useRef<HTMLInputElement>(null)
    const addSaveRef = useRef<HTMLButtonElement>(null)
    const editDescRef = useRef<HTMLInputElement>(null)
    const editPaidRef = useRef<HTMLInputElement>(null)
    const editCashInRef = useRef<HTMLInputElement>(null)
    const editSaveRef = useRef<HTMLButtonElement>(null)

    // ---------------------------------------------------------------------------
    // -- Handlers: imperative handle --------------------------------------------
    // ---------------------------------------------------------------------------

    // Alt+P focuses a fresh add row
    useImperativeHandle(ref, () => ({
      focusAddRow: () => handleStartAdd(),
    }))

    // ---------------------------------------------------------------------------
    // -- Handlers: description focus --------------------------------------------
    // ---------------------------------------------------------------------------

    const handleDescFocus = (ref: React.RefObject<HTMLInputElement | null>) => {
      setTimeout(() => {
        ref.current?.focus()
        ref.current?.select()
      }, 0)
    }

    // ---------------------------------------------------------------------------
    // -- Derived: date / cashier options ----------------------------------------
    // ---------------------------------------------------------------------------

    const idPaidOptions = useMemo(
      () => idMain.map((record) => ({ value: Number(record.IDDate), label: formatIDDDateShort(record.IDDate) })),
      [idMain]
    )

    const cashierOptions = useMemo(() => [
      { value: '0', label: '-' },
      ...cashierResources.map((r) => ({ value: String(r.idResources), label: r.resourceName })),
    ], [cashierResources])

    // ---------------------------------------------------------------------------
    // -- Enter chain: add / edit inputs -----------------------------------------
    // ---------------------------------------------------------------------------

    const handleDescKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, isEdit: boolean) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        if (isEdit) {
          const cashierTrigger = document.querySelector(`[data-cashier-edit-${editingId}]`) as HTMLElement | null
          cashierTrigger?.focus()
        } else {
          const cashierTrigger = document.querySelector('[data-cashier-add]') as HTMLElement | null
          cashierTrigger?.focus()
        }
      }
    }
    const handleCashINKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, isEdit: boolean) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        if (isEdit) {
          editPaidRef.current?.focus()
          editPaidRef.current?.select()
        } else {
          addPaidRef.current?.focus()
          addPaidRef.current?.select()
        }
      }
    }
    const handlePaidKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, isEdit: boolean) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        if (isEdit) {
          editSaveRef.current?.focus()
        } else {
          addSaveRef.current?.focus()
        }
      }
    }

    const getPaymentId = (payment: WorkPaymentDTO): number => payment.idWorkPayment ?? 0

    // ---------------------------------------------------------------------------
    // -- Handlers: edit ---------------------------------------------------------
    // ---------------------------------------------------------------------------

    const handleStartEdit = (payment: WorkPaymentDTO) => {
      setEditingId(getPaymentId(payment))
      setEditData({ ...payment })
      handleDescFocus(editDescRef)
    }
    const handleCancelEdit = () => {
      setEditingId(null)
      setEditData({})
    }
    const handleSave = () => {
      if (editingId) {
        const finalData = { ...editData }
        if ((finalData.paid ?? 0) === 0 && finalData.cashIN) {
          finalData.paid = finalData.cashIN
        }
        onUpdateWorkPayment(editingId, finalData)
        handleCancelEdit()
      }
    }

    // ---------------------------------------------------------------------------
    // -- Handlers: add ----------------------------------------------------------
    // ---------------------------------------------------------------------------

    const handleStartAdd = () => {
      if (disabled) return
      setIsAdding(true)
      setNewPaymentData(createWorkWorkDefaultPayment(workOrderId, idMain, defaultIdPaid, defaultIdCashier))
      handleDescFocus(addDescRef)
    }
    const handleCancelAdd = () => {
      setIsAdding(false)
      setNewPaymentData(createWorkWorkDefaultPayment(0, []))
    }
    const handleSaveNew = () => {
      const finalData = { ...newPaymentData }
      if ((finalData.paid ?? 0) === 0 && finalData.cashIN) {
        finalData.paid = finalData.cashIN
      }
      onCreateWorkPayment(finalData)
      // Keep add-row open for continuous entry
      setNewPaymentData(createWorkWorkDefaultPayment(workOrderId, idMain, defaultIdPaid, defaultIdCashier))
      handleDescFocus(addDescRef)
    }

    // ---------------------------------------------------------------------------
    // -- Handlers: delete -------------------------------------------------------
    // ---------------------------------------------------------------------------

    const handleDeletePayment = (id: number) => {
      if (id === undefined || id === null || isNaN(id)) {
        console.error('Cannot delete payment: invalid id', id)
        return
      }
      if (!confirm('Are you sure you want to delete this payment?')) {
        return
      }
      onDeleteWorkPayment(id)
    }

    // ---------------------------------------------------------------------------
    // -- Derived: labels --------------------------------------------------------
    // ---------------------------------------------------------------------------

    const getIdPaidLabel = (idPaid: number): string => {
      const rec = idMain.find((r) => r.IDDate === idPaid)
      return rec ? formatIDDDateShort(rec.IDDate) : formatIDDDateShort(idPaid)
    }

    const getCashierName = (idCashier: number): string => {
      return cashierResources.find((r) => r.idResources === idCashier)?.resourceName ?? '-'
    }

    // ---------------------------------------------------------------------------
    // -- Render: guard ----------------------------------------------------------
    // ---------------------------------------------------------------------------

    // Guard: master not saved yet
    if (disabled) {
      return (
        <div className="text-center py-6 text-gray-500 text-sm">
          Save the work order first to add payments.
        </div>
      )
    }

    // ---------------------------------------------------------------------------
    // -- Render -----------------------------------------------------------------
    // ---------------------------------------------------------------------------

    return (
      <div className="space-y-0">
        {/* ======================================================================== */}
        {/* Toolbar — Add Payment                                                    */}
        {/* ======================================================================== */}
        <div className="px-4 py-2 flex justify-end items-center">
          {!isAdding && (
            // Button for Add Payment (Alt+P)
            <Button variant="outline" size="sm" className="h-6 text-xs" onClick={handleStartAdd} title="Alt+P - add payment">
              <Plus className="w-3 h-3 mr-1" /> Add Payment
            </Button>
          )}
        </div>
        <div className="overflow-visible">
          <div className="overflow-x-auto">
            <div className="min-w-fit">
              {/* ======================================================================== */}
              {/* Table — payment headers                                                  */}
              {/* ======================================================================== */}
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-100 border-b">
                    {/* Table Headers */}
                    {/* Table Header for  Payment Type */}
                    <th className="px-2 py-2 text-left text-xs font-semibold">Payment Type</th>
                    {/* Table Header for  Description */}
                    <th className="px-2 py-2 text-left text-xs font-semibold">Description</th>
                    {/* Table Header for  Paid Date */}
                    <th className="px-2 py-2 text-left text-xs font-semibold">Paid Date</th>
                    {/* Table Header for  Cashier */}
                    <th className="px-2 py-2 text-left text-xs font-semibold">Cashier</th>
                    {/* Table Header for  Cash IN */}
                    <th className="px-2 py-2 text-right text-xs font-semibold">Cash IN</th>
                    {/* Table Header for  Paid */}
                    <th className="px-2 py-2 text-right text-xs font-semibold">Paid</th>
                    {/* Table Header for  Cash Out */}
                    <th className="px-2 py-2 text-right text-xs font-semibold">Cash Out</th>
                    {/* Table Header for  Actions */}
                    <th className="px-2 py-2 text-left text-xs font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {/* ======================================================================== */}
                  {/* Add row — Type | Description | Paid Date | Cashier | CashIN | Paid | CashOut */}
                  {/* ======================================================================== */}
                  {isAdding && (
                    <tr className="border-b bg-blue-50 hover:bg-blue-100">
                      <td className="px-2 py-1">
                        {/* AibSelect for  Payment Type */}
                        <AibSelect
                          value={newPaymentData.paymentType ?? 'Cash'}
                          onValueChange={(value) => setNewPaymentData({ ...newPaymentData, paymentType: value })}
                        >
                          {/* AibSelectTrigger for  Payment Type (add row) */}
                          <AibSelectTrigger
                            className="w-24 h-7 text-xs"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault()
                                addDescRef.current?.focus()
                              }
                            }}
                          >
                            <AibSelectValue />
                          </AibSelectTrigger>
                          <AibSelectContent>
                           {PAYMENT_TYPE_OPTIONS.map((opt) => (
                             // AibSelectItem for  Payment Type
                             <AibSelectItem key={opt.value} value={opt.value}>{opt.label}</AibSelectItem>
                            ))}
                          </AibSelectContent>
                        </AibSelect>
                      </td>
                      <td className="px-2 py-1">
                        {/* AibInputProper for  Description */}
                        <AibInputProper
                          ref={addDescRef}
                          className="w-40 h-7 text-xs"
                          value={newPaymentData.description ?? '_'}
                          onChange={(e) => setNewPaymentData({ ...newPaymentData, description: e.target.value })}
                          onKeyDown={(e) => handleDescKeyDown(e, false)}
                        />
                      </td>
                      <td className="px-2 py-1">
                        {/* AibCombobox for  Paid Date (add row) */}
                        <AibComboboxIDD
                          value={newPaymentData.idPaid}
                          onChange={(val) => setNewPaymentData({ ...newPaymentData, idPaid: val })}
                          options={idPaidOptions}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              // Focus Cashier — next ref is the AibSelect trigger
                              const cashierTrigger = document.querySelector('[data-cashier-add]') as HTMLElement | null
                              cashierTrigger?.focus()
                            }
                          }}
                        />
                      </td>
                      <td className="px-2 py-1">
                        {/* AibSelect for  Cashier (add row) */}
                        <AibSelect
                          value={String(newPaymentData.idCashier ?? 0)}
                          onValueChange={(value) => setNewPaymentData({ ...newPaymentData, idCashier: Number(value) })}
                        >
                          {/* AibSelectTrigger for  Cashier (add row) */}
                          <AibSelectTrigger
                            data-cashier-add
                            className="w-28 h-7 text-xs"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault()
                                addCashInRef.current?.focus()
                                addCashInRef.current?.select()
                              }
                            }}
                          >
                            <AibSelectValue />
                          </AibSelectTrigger>
                          <AibSelectContent>
                           {cashierOptions.map((opt) => (
                             // AibSelectItem for  Cashier
                             <AibSelectItem key={opt.value} value={opt.value}>{opt.label}</AibSelectItem>
                            ))}
                          </AibSelectContent>
                        </AibSelect>
                      </td>
                      <td className="px-2 py-1 text-right">
                        {/* AibInputNoSpin for  Cash IN (add row) */}
                        <AibInputNoSpin
                          ref={addCashInRef}
                          className="w-20 h-7 text-xs text-right"
                          value={newPaymentData.cashIN ?? 0}
                          onChange={(val) => setNewPaymentData({ ...newPaymentData, cashIN: val })}
                          onKeyDown={(e) => handleCashINKeyDown(e, false)}
                        />
                      </td>
                      <td className="px-2 py-1 text-right">
                        {/* AibInputNoSpin for  Paid (add row) */}
                        <AibInputNoSpin
                          ref={addPaidRef}
                          className="w-20 h-7 text-xs text-right"
                          value={newPaymentData.paid ?? 0}
                          onChange={(val) => setNewPaymentData({ ...newPaymentData, paid: val })}
                          onKeyDown={(e) => handlePaidKeyDown(e, false)}
                        />
                      </td>
                      <td className="px-2 py-1 text-right font-semibold">
                        {/* Label for  Cash Out (add row) */}
                        {formatDecimal((newPaymentData.cashIN ?? 0) - (newPaymentData.paid ?? 0))}
                      </td>
                      <td className="px-2 py-1">
                        {/* Card for  Actions (add row) */}
                        <div className="flex gap-1">
                          {/* Button for Save payment (Enter starts a new entry) */}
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
                                onSaveNewEntry?.()
                              }
                            }}
                          >
                            {/* Icon for Confirm */}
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
                  {/* Empty state — no payments yet and not adding                             */}
                  {/* ======================================================================== */}
                  {payments.length === 0 && !isAdding && (
                    <tr>
                      <td colSpan={8} className="text-center py-8 text-gray-500">
                        No payments found
                      </td>
                    </tr>
                  )}
                  {/* ======================================================================== */}
                  {/* Payment rows — view / edit                                               */}
                  {/* ======================================================================== */}
                  {payments.map((payment) => {
                    const paymentId = getPaymentId(payment)
                    return (
                      <tr key={paymentId} className="border-b hover:bg-gray-50">
                        {editingId === paymentId ? (
                          <>
                            <td className="px-2 py-1">
                              {/* AibSelect for  Payment Type (edit row) */}
                              <AibSelect
                                value={editData.paymentType ?? payment.paymentType ?? 'Cash'}
                                onValueChange={(value) => setEditData((prev) => ({ ...prev, paymentType: value }))}
                              >
                                {/* AibSelectTrigger for  Payment Type (edit row) */}
                                <AibSelectTrigger
                                  className="w-24 h-7 text-xs"
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault()
                                      editDescRef.current?.focus()
                                    }
                                  }}
                                >
                                  <AibSelectValue />
                                </AibSelectTrigger>
                                <AibSelectContent>
                                   {PAYMENT_TYPE_OPTIONS.map((opt) => (
                                     // AibSelectItem for  Payment Type
                                     <AibSelectItem key={opt.value} value={opt.value}>{opt.label}</AibSelectItem>
                                  ))}
                                </AibSelectContent>
                              </AibSelect>
                            </td>
                            <td className="px-2 py-1">
                              {/* AibInputProper for  Description (edit row) */}
                              <AibInputProper
                                ref={editDescRef}
                                className="w-40 h-7 text-xs"
                                value={editData.description ?? payment.description ?? '_'}
                                onChange={(e) => setEditData((prev) => ({ ...prev, description: e.target.value }))}
                                onKeyDown={(e) => handleDescKeyDown(e, true)}
                              />
                            </td>
                            <td className="px-2 py-1">
                              {/* AibCombobox for  Paid Date (edit row) */}
                              <AibComboboxIDD
                                onChange={(val) => setEditData((prev) => ({ ...prev, idPaid: val }))}
                                options={idPaidOptions}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault()
                                    const cashierTrigger = document.querySelector(`[data-cashier-edit-${paymentId}]`) as HTMLElement | null
                                    cashierTrigger?.focus()
                                  }
                                }}
                              />
                            </td>
                            <td className="px-2 py-1">
                              {/* AibSelect for  Cashier (edit row) */}
                              <AibSelect
                                value={String(editData.idCashier ?? payment.idCashier ?? 0)}
                                onValueChange={(value) => setEditData((prev) => ({ ...prev, idCashier: Number(value) }))}
                              >
                                {/* AibSelectTrigger for  Cashier (edit row) */}
                                <AibSelectTrigger
                                  data-cashier-edit={paymentId}
                                  className="w-28 h-7 text-xs"
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault()
                                      editCashInRef.current?.focus()
                                      editCashInRef.current?.select()
                                    }
                                  }}
                                >
                                  <AibSelectValue />
                                </AibSelectTrigger>
                                <AibSelectContent>
                                   {cashierOptions.map((opt) => (
                                     // AibSelectItem for  Cashier
                                     <AibSelectItem key={opt.value} value={opt.value}>{opt.label}</AibSelectItem>
                                  ))}
                                </AibSelectContent>
                              </AibSelect>
                            </td>
                            <td className="px-2 py-1 text-right">
                              {/* AibInputNoSpin for  Cash IN (edit row) */}
                              <AibInputNoSpin
                                ref={editCashInRef}
                                className="w-20 h-7 text-xs text-right"
                                value={editData.cashIN ?? payment.cashIN ?? 0}
                                onChange={(val) => setEditData((prev) => ({ ...prev, cashIN: val }))}
                                onKeyDown={(e) => handleCashINKeyDown(e, true)}
                              />
                            </td>
                            <td className="px-2 py-1 text-right">
                              {/* AibInputNoSpin for  Paid (edit row) */}
                              <AibInputNoSpin
                                ref={editPaidRef}
                                className="w-20 h-7 text-xs text-right"
                                value={editData.paid ?? payment.paid}
                                onChange={(val) => setEditData((prev) => ({ ...prev, paid: val }))}
                                onKeyDown={(e) => handlePaidKeyDown(e, true)}
                              />
                            </td>
                            <td className="px-2 py-1 text-right font-semibold">
                              {/* Label for  Cash Out (edit row) */}
                              {formatDecimal(
                                (editData.cashIN ?? payment.cashIN ?? 0) - (editData.paid ?? payment.paid ?? 0)
                              )}
                            </td>
                            <td className="px-2 py-1">
                              {/* Card for  Actions (edit row) */}
                              <div className="flex gap-1">
                                {/* Button for Save payment */}
                                <Button
                                  ref={editSaveRef}
                                  size="sm"
                                  variant="ghost"
                                  className="h-6 w-6 p-0 text-green-600"
                                  onClick={handleSave}
                                >
                                  {/* Icon for Confirm */}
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
                            <td className="px-2 py-1">
                              {/* Label for  Payment Type chip (view row) */}
                              <Badge variant="outline" className="text-xs">{payment.paymentType || 'Cash'}</Badge>
                            </td>
                            {/* Label for  Description (view row) */}
                            <td className="px-2 py-1">{payment.description || '_'}</td>
                            {/* Label for  Paid Date (view row) */}
                            <td className="px-2 py-1 text-sm">{getIdPaidLabel(payment.idPaid)}</td>
                            {/* Label for  Cashier (view row) */}
                            <td className="px-2 py-1 text-sm">{getCashierName(payment.idCashier)}</td>
                            {/* Label for  Cash IN (view row) */}
                            <td className="px-2 py-1 text-right font-semibold">{formatDecimal(payment.cashIN)}</td>
                            {/* Label for  Paid (view row) */}
                            <td className="px-2 py-1 text-right">{formatDecimal(payment.paid)}</td>
                            {/* Label for  Cash Out (view row) */}
                            <td className="px-2 py-1 text-right font-semibold">
                              {formatDecimal(payment.cashIN - payment.paid)}
                            </td>
                            <td className="px-2 py-1">
                              {/* Card for  Actions (view row) */}
                              <div className="flex gap-1">
                                {/* Button for Edit payment */}
                                <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => handleStartEdit(payment)}>
                                  <Pencil className="w-3 h-3" />
                                </Button>
                                {/* Button for Delete payment */}
                                <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-red-600" onClick={() => handleDeletePayment(paymentId)}>
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </div>
                            </td>
                          </>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    )
  }
)
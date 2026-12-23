//#region web/src/features/Work/WorkOrder/Lap/LapWorkOrderPayment/LapWorkOrderPaymentSheet.tsx
/**
 * LapWorkOrderPaymentSheet — Self-contained side panel for payments.
 * Opens on Paid column double-click from LapWorkOrderModel.
 * Contains its own inline payment table with auto-focus on Cash IN field.
 *
 * Hierarchy:
 *   Payments sheet (right side panel)
 *     ├─ Header → title (Payments — Work #id)
 *     └─ Table  → column headers + add row + one row per payment (view | edit)
 *   + add row auto-focused on open and F9 close returning focus to the parent Paid cell
 *
 * Enter chain:
 *   Add row:  Description → Cash IN → Paid → Save
 *   Edit row: Description → Paid → Save
 *   (Enter on Paid focuses the row's Save button)
 *
 * Shortcuts:
 *   F9  close the sheet (= returns focus to the parent Paid column)
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useState, useRef, useCallback, useEffect } from 'react'
import { Plus, Check, X, Trash2, Pencil } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Badge } from '@/components/ui/badge'
import { AibSelect, AibSelectTrigger, AibSelectValue, AibSelectContent, AibSelectItem } from '@/core/AibComponents/AibSelect'
import { AibComboboxIDD } from '@/core/AibComponents/AibCombobox'
import { AibInputNoSpin, AibInputProper } from '@/core/AibComponents/AibInput'
import type { WorkPaymentDTO, WorkIDMainDTO } from '../../../Work.types'
import { formatDecimal, parseIDD, formatIDDDateShort } from '@/core/lib/Aib.utils'

// -------------------------------------------------------------------------------
// -- Constants ------------------------------------------------------------------
// -------------------------------------------------------------------------------

const PAYMENT_TYPE_OPTIONS = [
  { value: 'Cash', label: 'Cash' },
  { value: 'Card', label: 'Card' },
  { value: 'Transfer', label: 'Transfer' },
  { value: 'Cheque', label: 'Cheque' },
  { value: 'Other', label: 'Other' },
]



// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface LapWorkOrderPaymentSheetProps {
  isOpen: boolean
  onClose: () => void
  workOrderId: number | null
  payments: WorkPaymentDTO[]
  idMain: WorkIDMainDTO[]
  onUpdateWorkPayment: (id: number, data: any) => void
  onCreateWorkPayment: (data: any) => void
  onDeleteWorkPayment: (id: number) => void
  /** Called after save to return focus to the parent record's Paid column */
  onSaveAndReturnFocus?: () => void
}

// -------------------------------------------------------------------------------
// -- LapWorkOrderPaymentSheet ---------------------------------------------------
// -------------------------------------------------------------------------------

export function LapWorkOrderPaymentSheet({
  isOpen,
  onClose,
  workOrderId,
  payments,
  idMain,
  onUpdateWorkPayment,
  onCreateWorkPayment,
  onDeleteWorkPayment,
  onSaveAndReturnFocus,
}: LapWorkOrderPaymentSheetProps) {
  // -----------------------------------------------------------------------------
  // -- Local state: auto-focus --------------------------------------------------
  // -----------------------------------------------------------------------------

  const [autoFocusCashIn, setAutoFocusCashIn] = useState(false)
  const [hasAutoFocused, setHasAutoFocused] = useState(false)

  // Trigger auto-focus when isOpen changes to true (programmatic or user-initiated)
  useEffect(() => {
    if (isOpen && !hasAutoFocused) {
      setAutoFocusCashIn(true)
      setHasAutoFocused(true)
    }
  }, [isOpen, hasAutoFocused])

  // -----------------------------------------------------------------------------
  // -- Handlers: close ----------------------------------------------------------
  // -----------------------------------------------------------------------------

  // Reset auto-focus state when sheet closes
  const handleClose = useCallback(() => {
    setAutoFocusCashIn(false)
    setHasAutoFocused(false)
    onClose()
  }, [onClose])

  // Only handle close via Radix (overlay click, Escape) — open is handled by useEffect above
  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (!open) handleClose()
    },
    [handleClose],
  )

  // -----------------------------------------------------------------------------
  // -- Effect: F9 close + return focus ------------------------------------------
  // -----------------------------------------------------------------------------

  useEffect(() => {
    if (!isOpen) return
    const handleF9 = (e: KeyboardEvent) => {
      if (e.key === 'F9') {
        e.preventDefault()
        if (onSaveAndReturnFocus) onSaveAndReturnFocus()
        else onClose()
      }
    }
    document.addEventListener('keydown', handleF9)
    return () => document.removeEventListener('keydown', handleF9)
  }, [isOpen, onClose, onSaveAndReturnFocus])

  // -----------------------------------------------------------------------------
  // -- Local state: edit --------------------------------------------------------
  // -----------------------------------------------------------------------------

  const [editingId, setEditingId] = useState<number | null>(null)
  const [editData, setEditData] = useState<Partial<WorkPaymentDTO>>({})

  // -----------------------------------------------------------------------------
  // -- Local state: add ---------------------------------------------------------
  // -----------------------------------------------------------------------------

  const [isAdding, setIsAdding] = useState(false)
  const [newPaymentData, setNewPaymentData] = useState<Partial<WorkPaymentDTO>>({})

  // -----------------------------------------------------------------------------
  // -- Focus refs for Enter chain -----------------------------------------------
  // -----------------------------------------------------------------------------

  const addPaidRef = useRef<HTMLInputElement>(null)
  const editPaidRef = useRef<HTMLInputElement>(null)
  const addSaveRef = useRef<HTMLButtonElement>(null)
  const editSaveRef = useRef<HTMLButtonElement>(null)
  const addDescRef = useRef<HTMLInputElement>(null)
  const editDescRef = useRef<HTMLInputElement>(null)
  const addCashInRef = useRef<HTMLInputElement>(null)

  // -----------------------------------------------------------------------------
  // -- Focus helpers ------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const handleDescFocus = (ref: React.RefObject<HTMLInputElement>) => {
    setTimeout(() => {
      ref.current?.focus()
      ref.current?.select()
    }, 0)
  }

  // -----------------------------------------------------------------------------
  // -- Effect: auto-focus add row on open ---------------------------------------
  // -----------------------------------------------------------------------------

  useEffect(() => {
    if (autoFocusCashIn && !isAdding) {
      setIsAdding(true)
      setNewPaymentData({
        idWork: workOrderId ?? 0,
        idd: idMain.length > 0 ? idMain[0].IDDate : 0,
        idPaid: idMain.length > 0 ? idMain[0].IDDate : undefined,
        paymentType: 'Cash',
        description: '_',
        cashIN: 0,
        paid: 0,
      })
      setTimeout(() => {
        addCashInRef.current?.focus()
        addCashInRef.current?.select()
        setAutoFocusCashIn(false)
      }, 100)
    }
  }, [autoFocusCashIn, isAdding, workOrderId, idMain])

  // -----------------------------------------------------------------------------
  // -- Enter chain: Description -> Cash IN -> Paid -> Save ----------------------
  // -----------------------------------------------------------------------------

  const handleDescKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, isEdit: boolean) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (isEdit) {
        editPaidRef.current?.focus()
        editPaidRef.current?.select()
      } else {
        addCashInRef.current?.focus()
        addCashInRef.current?.select()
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

  const idPaidOptions = idMain.map((record) => ({
    value: Number(record.IDDate),
    label: formatIDDDateShort(record.IDDate),
  }))

  const getPaymentId = (payment: WorkPaymentDTO): number => {
    return payment.idWorkPayment ?? 0
  }

  // -----------------------------------------------------------------------------
  // -- Handlers: edit -----------------------------------------------------------
  // -----------------------------------------------------------------------------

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
      onSaveAndReturnFocus?.()
    }
  }

  const handleCashINChange = (value: number, isEdit: boolean) => {
    const setter = isEdit ? setEditData : setNewPaymentData
    setter((prev) => ({ ...prev, cashIN: value }))
  }

  // -----------------------------------------------------------------------------
  // -- Handlers: add ------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const handleStartAdd = () => {
    setIsAdding(true)
    setNewPaymentData({
      idWork: workOrderId ?? 0,
      idd: idMain.length > 0 ? idMain[0].IDDate : 0,
      idPaid: idMain.length > 0 ? idMain[0].IDDate : undefined,
      paymentType: 'Cash',
      description: '_',
      cashIN: 0,
      paid: 0,
    })
    handleDescFocus(addDescRef)
  }

  const handleCancelAdd = () => {
    setIsAdding(false)
    setNewPaymentData({})
  }

  const handleSaveNew = () => {
    const finalData = { ...newPaymentData }
    if ((finalData.paid ?? 0) === 0 && finalData.cashIN) {
      finalData.paid = finalData.cashIN
    }
    onCreateWorkPayment(finalData)
    handleCancelAdd()
    onSaveAndReturnFocus?.()
  }

  // -----------------------------------------------------------------------------
  // -- Handlers: delete ---------------------------------------------------------
  // -----------------------------------------------------------------------------

  const handleDeleteWorkPayment = (id: number) => {
    if (id === undefined || id === null || isNaN(id)) {
      console.error('Cannot delete payment: invalid id', id)
      return
    }
    if (!confirm('Are you sure you want to delete this payment?')) return
    onDeleteWorkPayment(id)
  }

  // -----------------------------------------------------------------------------
  // -- Derived: paid date label -------------------------------------------------
  // -----------------------------------------------------------------------------

  const getIdPaidLabel = (idPaid: number): string => {
    const rec = idMain.find((r) => r.IDDate === idPaid)
    return rec ? formatIDDDateShort(rec.IDDate) : formatIDDDateShort(idPaid)
  }

  // -----------------------------------------------------------------------------
  // -- Render -------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  return (
    // Sheet for  Payments
    <Sheet open={isOpen} onOpenChange={handleOpenChange}>
      {/* Sheet for  Payments panel */}
      <SheetContent side="right" className="w-full sm:w-3/4 sm:max-w-4xl overflow-y-auto">
        {/* Sheet for  Payments header */}
        <SheetHeader>
          {/* Label for  Payments title */}
          <SheetTitle>
            Payments {workOrderId ? `— Work #${workOrderId}` : ''}
          </SheetTitle>
        </SheetHeader>

        {/* ======================================================================== */}
        {/* Payment table - header + rows                                            */}
        {/* ======================================================================== */}
        <div className="mt-4 bg-white rounded border">
          <div className="space-y-3 p-4">
            {/* ======================================================================== */}
            {/* Header - title + Add                                                     */}
            {/* ======================================================================== */}
            <div className="flex justify-between items-center">
              {/* Label for  Payments title (count) */}
              <h4 className="text-sm font-semibold text-gray-700">Payments ({payments.length})</h4>
              {!isAdding && (
                // Button for Add Payment
                <button
                  onClick={handleStartAdd}
                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 border border-blue-200 rounded transition-colors"
                  title="Add Payment"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              )}
            </div>

            {/* ======================================================================== */}
            {/* Table - headers + add row + payment rows                                 */}
            {/* ======================================================================== */}
            <div className="overflow-x-auto">
              <div className="overflow-x-auto">
                <div className="min-w-fit">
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
                      {/* Add row - Payment Type | Description | Paid Date | Cash IN | Paid        */}
                      {/* ======================================================================== */}
                      {isAdding && (
                        <tr className="border-b bg-blue-50 hover:bg-blue-100">
                           <td className="px-2 py-1">
                             {/* AibSelect for  Payment Type */}
                             <AibSelect
                               value={newPaymentData.paymentType ?? 'Cash'}
                               onValueChange={(value) => setNewPaymentData({ ...newPaymentData, paymentType: value })}
                             >
                               <AibSelectTrigger className="w-24 h-7 text-xs">
                                 <AibSelectValue />
                               </AibSelectTrigger>
                               <AibSelectContent>
                                  {PAYMENT_TYPE_OPTIONS.map((opt) => (
                                    // AibSelect for  Payment Type
                                    <AibSelectItem key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </AibSelectItem>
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
                            {/* AibCombobox for  Paid Date Add row */}
                            <AibComboboxIDD
                              value={newPaymentData.idPaid}
                              onChange={(val) => setNewPaymentData({ ...newPaymentData, idPaid: val })}
                              options={idPaidOptions}
                            />
                          </td>
                          <td className="px-2 py-1 text-right">
                            {/* AibInputNoSpin for  Cash IN */}
                            <AibInputNoSpin
                              ref={addCashInRef}
                              value={newPaymentData.cashIN ?? 0}
                              onChange={(val) => handleCashINChange(val, false)}
                              onKeyDown={(e) => handleCashINKeyDown(e, false)}
                            />
                          </td>
                          <td className="px-2 py-1 text-right">
                            {/* AibInputNoSpin for  Paid */}
                            <AibInputNoSpin
                              ref={addPaidRef}
                              value={newPaymentData.paid ?? 0}
                              onChange={(val) => setNewPaymentData({ ...newPaymentData, paid: val })}
                              onKeyDown={(e) => handlePaidKeyDown(e, false)}
                            />
                          </td>
                          <td className="px-2 py-1 text-right font-semibold">
                            {formatDecimal((newPaymentData.cashIN ?? 0) - (newPaymentData.paid ?? 0))}
                          </td>
                          <td className="px-2 py-1">
                            <div className="flex gap-1">
                              {/* Button for Save */}
                              <button
                                ref={addSaveRef}
                                onClick={handleSaveNew}
                                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSaveNew() } }}
                                className="p-1 text-green-600 hover:bg-green-50 rounded transition-colors"
                                title="Save"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              {/* Button for Cancel */}
                              <button
                                onClick={handleCancelAdd}
                                className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors"
                                title="Cancel"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )}

                      {/* ======================================================================== */}
                      {/* Empty state - no payments                                                */}
                      {/* ======================================================================== */}
                      {payments.length === 0 && !isAdding && (
                        <tr>
                          <td colSpan={7} className="text-center py-8 text-gray-500">
                            No payments found
                          </td>
                        </tr>
                      )}

                      {/* ======================================================================== */}
                      {/* Payment rows - view | edit                                               */}
                      {/* ======================================================================== */}
                      {payments.map((payment) => {
                        const paymentId = getPaymentId(payment)
                        return (
                          <tr key={paymentId} className="border-b hover:bg-gray-50">
                            {editingId === paymentId ? (
                              <>
                                 {/* Edit: Type */}
                                 <td className="px-2 py-1">
                                   {/* AibSelect for  Payment Type (edit row) */}
                                   <AibSelect
                                     value={editData.paymentType ?? payment.paymentType ?? 'Cash'}
                                     onValueChange={(value) => setEditData((prev) => ({ ...prev, paymentType: value }))}
                                   >
                                     <AibSelectTrigger className="w-24 h-7 text-xs">
                                       <AibSelectValue />
                                     </AibSelectTrigger>
                                     <AibSelectContent>
                                        {PAYMENT_TYPE_OPTIONS.map((opt) => (
                                          // AibSelect for  Payment Type
                                          <AibSelectItem key={opt.value} value={opt.value}>
                                            {opt.label}
                                          </AibSelectItem>
                                      ))}
                                    </AibSelectContent>
                                  </AibSelect>
                                </td>
                                {/* Edit: Description */}
                                <td className="px-2 py-1">
                                  {/* AibInputProper for  Description */}
                                  <AibInputProper
                                    ref={editDescRef}
                                    className="w-40 h-7 text-xs"
                                    value={editData.description ?? payment.description ?? '_'}
                                    onChange={(e) => setEditData((prev) => ({ ...prev, description: e.target.value }))}
                                    onKeyDown={(e) => handleDescKeyDown(e, true)}
                                  />
                                </td>
                                {/* Edit: Paid Date */}
                                <td className="px-2 py-1">
                                  {/* AibCombobox for  Paid Date Edit row */}
                                  <AibComboboxIDD
                                    value={editData.idPaid ?? payment.idPaid}
                                    onChange={(val) => setEditData((prev) => ({ ...prev, idPaid: val }))}
                                    options={idPaidOptions}
                                  />
                                </td>
                                {/* Edit: Cash IN */}
                                <td className="px-2 py-1 text-right">
                                  {/* AibInputNoSpin for  Cash IN */}
                                  <AibInputNoSpin
                                    value={editData.cashIN ?? payment.cashIN ?? 0}
                                    onChange={(val) => handleCashINChange(val, true)}
                                    onKeyDown={(e) => handleCashINKeyDown(e, true)}
                                  />
                                </td>
                                {/* Edit: Paid */}
                                <td className="px-2 py-1 text-right">
                                  {/* AibInputNoSpin for  Paid */}
                                  <AibInputNoSpin
                                    ref={editPaidRef}
                                    value={editData.paid ?? payment.paid}
                                    onChange={(val) => setEditData((prev) => ({ ...prev, paid: val }))}
                                    onKeyDown={(e) => handlePaidKeyDown(e, true)}
                                  />
                                </td>
                                {/* Edit: Cash Out */}
                                <td className="px-2 py-1 text-right font-semibold">
                                  {formatDecimal((editData.cashIN ?? payment.cashIN ?? 0) - (editData.paid ?? payment.paid ?? 0))}
                                </td>
                                {/* Edit: Actions — Check / X */}
                                <td className="px-2 py-1">
                                  <div className="flex gap-1">
                                    {/* Button for Save */}
                                    <button
                                      ref={editSaveRef}
                                      onClick={handleSave}
                                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSave() } }}
                                      className="p-1 text-green-600 hover:bg-green-50 rounded transition-colors"
                                      title="Save"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                    </button>
                                    {/* Button for Cancel */}
                                    <button
                                      onClick={handleCancelEdit}
                                      className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors"
                                      title="Cancel"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </>
                            ) : (
                              <>
                                {/* View: Type */}
                                <td className="px-2 py-1">
                                  {/* Badge for  Payment Type */}
                                  <Badge variant="outline" className="text-xs">
                                    {payment.paymentType || 'Cash'}
                                  </Badge>
                                </td>
                                {/* View: Description */}
                                <td className="px-2 py-1">{payment.description || '_'}</td>
                                {/* View: Paid Date */}
                                <td className="px-2 py-1 text-sm">{getIdPaidLabel(payment.idPaid)}</td>
                                {/* View: Cash IN */}
                                <td className="px-2 py-1 text-right font-semibold">{formatDecimal(payment.cashIN)}</td>
                                {/* View: Paid */}
                                <td className="px-2 py-1 text-right">{formatDecimal(payment.paid)}</td>
                                {/* View: Cash Out */}
                                <td className="px-2 py-1 text-right font-semibold">{formatDecimal(payment.cashIN - payment.paid)}</td>
                                {/* View: Actions — Pencil / Trash2 */}
                                <td className="px-2 py-1">
                                  <div className="flex gap-1">
                                    {/* Button for Edit */}
                                    <button
                                      onClick={() => handleStartEdit(payment)}
                                      className="p-1 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                                      title="Edit"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    {/* Button for Delete */}
                                    <button
                                      onClick={() => handleDeleteWorkPayment(paymentId)}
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
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
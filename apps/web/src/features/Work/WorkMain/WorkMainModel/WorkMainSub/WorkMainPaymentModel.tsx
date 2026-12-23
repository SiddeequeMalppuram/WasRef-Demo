//#region web/src/features/Work/WorkMain/WorkMainModel/WorkMainSub/WorkMainPaymentModel.tsx
/**
 * MainMainWorkPaymentListView component - Editable table for payments.
 *
 * Features:
 * - Edit mode: Inline editing with save/cancel buttons per row
 * - Add mode: Inline add row with save/cancel buttons
 * - Delete: Delete button per row
 * - Payment type, description, idPaid (from Com_IDMain), cashIN, paid fields
 */
//#endregion

import { useState, useMemo, useRef } from 'react'
import { Plus, Check, X, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { AibSelect, AibSelectTrigger, AibSelectValue, AibSelectContent, AibSelectItem } from '@/core/AibComponents/AibSelect'
import { AibComboboxIDD } from '@/core/AibComponents/AibCombobox'
import { AibInputNoSpin, AibInputProper } from '@/core/AibComponents/AibInput'
import type { WorkPaymentDTO } from '../../../Work.types'
import type { WorkIDMainDTO } from '../../../Work.types'
import { formatDecimal, parseIDD, formatIDDDateShort } from '@/core/lib/Aib.utils'

const PAYMENT_TYPE_OPTIONS = [
  { value: 'Cash', label: 'Cash' },
  { value: 'Card', label: 'Card' },
  { value: 'Transfer', label: 'Transfer' },
  { value: 'Cheque', label: 'Cheque' },
  { value: 'Other', label: 'Other' },
]



interface MainMainWorkPaymentListViewProps {
  workOrderId: number
  payments: WorkPaymentDTO[]
  idMain: WorkIDMainDTO[]
  onUpdateMainWorkPayment: (id: number, data: any) => void
  onCreateMainWorkPayment: (data: any) => void
  onDeleteMainWorkPayment: (id: number) => void
}

export function MainMainWorkPaymentListView({ workOrderId, payments, idMain, onUpdateMainWorkPayment, onCreateMainWorkPayment, onDeleteMainWorkPayment }: MainMainWorkPaymentListViewProps) {
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editData, setEditData] = useState<Partial<WorkPaymentDTO>>({})
  const [isAdding, setIsAdding] = useState(false)
  const [newPaymentData, setNewPaymentData] = useState<Partial<WorkPaymentDTO>>({})

  const addPaidRef = useRef<HTMLInputElement>(null)
  const editPaidRef = useRef<HTMLInputElement>(null)
  const addSaveRef = useRef<HTMLButtonElement>(null)
  const editSaveRef = useRef<HTMLButtonElement>(null)
  const addDescRef = useRef<HTMLInputElement>(null)
  const addCashInRef = useRef<HTMLInputElement>(null)

  const handleDescFocus = (ref: React.RefObject<HTMLInputElement>) => {
    setTimeout(() => {
      ref.current?.focus()
      ref.current?.select()
    }, 0)
  }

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

  const handleStartEdit = (payment: WorkPaymentDTO) => {
    setEditingId(getPaymentId(payment))
    setEditData({ ...payment })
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
      onUpdateMainWorkPayment(editingId, finalData)
      handleCancelEdit()
    }
  }

  const handleCashINChange = (value: number, isEdit: boolean) => {
    const setter = isEdit ? setEditData : setNewPaymentData
    setter((prev) => ({ ...prev, cashIN: value }))
  }

  const handleStartAdd = () => {
    setIsAdding(true)
    setNewPaymentData({
      idWork: workOrderId,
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
    onCreateMainWorkPayment(finalData)
    handleCancelAdd()
  }

  const handleDeleteMainWorkPayment = (id: number) => {
    if (id === undefined || id === null || isNaN(id)) {
      console.error('Cannot delete payment: invalid id', id)
      return
    }
    if (!confirm('Are you sure you want to delete this payment?')) {
      return
    }
    onDeleteMainWorkPayment(id)
  }

  const getIdPaidLabel = (idPaid: number): string => {
    const rec = idMain.find((r) => r.IDDate === idPaid)
    return rec ? formatIDDDateShort(rec.IDDate) : formatIDDDateShort(idPaid)
  }

  return (
    <div className="space-y-3">
      <div className="px-4 py-2 bg-gray-100 border-b flex justify-between items-center">
        <h4 className="text-sm font-semibold text-gray-700">Payments ({payments.length})</h4>
        {!isAdding && (
          // Button for Add 
          <Button variant="outline" size="sm" className="h-6 text-xs" onClick={handleStartAdd}>
            {/* Icon for Add */}
            <Plus className="w-3 h-3 mr-1" /> Add Payment
          </Button>
        )}
      </div>
      <div className="overflow-visible">
        <div className="overflow-x-auto">
          <div className="min-w-fit">
            <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-100 border-b">
              {/* Table Headers */}
              <th className="px-2 py-2 text-left text-xs font-semibold">Payment Type</th>
              <th className="px-2 py-2 text-left text-xs font-semibold">Description</th>
              <th className="px-2 py-2 text-left text-xs font-semibold">Paid Date</th>
              <th className="px-2 py-2 text-right text-xs font-semibold">Cash IN</th>
              <th className="px-2 py-2 text-right text-xs font-semibold">Paid</th>
              <th className="px-2 py-2 text-right text-xs font-semibold">Cash Out</th>
              <th className="px-2 py-2 text-left text-xs font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {/* ---------- Add row ---------- */}
            {isAdding && (
              <tr className="border-b bg-blue-50 hover:bg-blue-100">
                <td className="px-2 py-1">
                  {/* AibSelect for  Payment Type */}
                  <AibSelect value={newPaymentData.paymentType ?? 'Cash'} onValueChange={(value) => setNewPaymentData({ ...newPaymentData, paymentType: value })}>
                    <AibSelectTrigger className="w-24 h-7 text-xs">
                      <AibSelectValue />
                    </AibSelectTrigger>
                    <AibSelectContent>
                       {PAYMENT_TYPE_OPTIONS.map((opt) => (
                         // AibSelect for  Payment Type
                         <AibSelectItem key={opt.value} value={opt.value}>{opt.label}</AibSelectItem>
                       ))}
                     </AibSelectContent>
                   </AibSelect>
                 </td>
                <td className="px-2 py-1">
                  {/* AibInput for  Actions */}
                  <AibInputProper ref={addDescRef} className="w-40 h-7 text-xs" value={newPaymentData.description ?? '_'} onChange={(e) => setNewPaymentData({ ...newPaymentData, description: e.target.value })} onKeyDown={(e) => handleDescKeyDown(e, false)} />
                </td>
                <td className="px-2 py-1">
                  {/* AibCombobox for  Paid Date Add row */}
                  <AibComboboxIDD value={newPaymentData.idPaid} onChange={(val) => setNewPaymentData({ ...newPaymentData, idPaid: val })} options={idPaidOptions} />
                </td>
                <td className="px-2 py-1 text-right">
                  {/* AibInput for  CashIN */}
                  <AibInputNoSpin ref={addCashInRef} value={newPaymentData.cashIN ?? 0} onChange={(val) => handleCashINChange(val, false)} onKeyDown={(e) => handleCashINKeyDown(e, false)} />
                </td>
                <td className="px-2 py-1 text-right">
                  {/* AibInput for  Paid */}
                  <AibInputNoSpin ref={addPaidRef} value={newPaymentData.paid ?? 0} onChange={(val) => setNewPaymentData({ ...newPaymentData, paid: val })} onKeyDown={(e) => handlePaidKeyDown(e, false)} />
                </td>
                <td className="px-2 py-1 text-right font-semibold">{formatDecimal((newPaymentData.cashIN ?? 0) - (newPaymentData.paid ?? 0))}</td>
                <td className="px-2 py-1">
                  <div className="flex gap-1">
                    {/* Button for Save */}
                    <Button ref={addSaveRef} size="sm" variant="ghost" className="h-6 w-6 p-0 text-green-600" onClick={handleSaveNew}><Check className="w-3 h-3" /></Button>
                    {/* Button for Cancel */}
                    <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-red-600" onClick={handleCancelAdd}><X className="w-3 h-3" /></Button>
                  </div>
                </td>
              </tr>
            )}
            {payments.length === 0 && !isAdding && (
              <tr>
                <td colSpan={7} className="text-center py-8 text-gray-500">
                  No payments found
                </td>
              </tr>
            )}
            {/* ---------- Payment rows ---------- */}
            {payments.map((payment) => {
              const paymentId = getPaymentId(payment)
              return (
              <tr key={paymentId} className="border-b hover:bg-gray-50">
                {editingId === paymentId ? (
                  <>
                    <td className="px-2 py-1">
                      <AibSelect value={editData.paymentType ?? payment.paymentType ?? 'Cash'} onValueChange={(value) => setEditData((prev) => ({ ...prev, paymentType: value }))}>
                        <AibSelectTrigger className="w-24 h-7 text-xs">
                          <AibSelectValue />
                        </AibSelectTrigger>
                        <AibSelectContent>
                          {PAYMENT_TYPE_OPTIONS.map((opt) => (
                            // AibSelect for  Payment Type
                            <AibSelectItem key={opt.value} value={opt.value}>{opt.label}</AibSelectItem>
                          ))}
                        </AibSelectContent>
                      </AibSelect>
                    </td>
                    <td className="px-2 py-1">
                      {/* AibInput for  Description */}
                      <AibInputProper className="w-40 h-7 text-xs" value={editData.description ?? payment.description ?? '_'} onChange={(e) => setEditData((prev) => ({ ...prev, description: e.target.value }))} />
                    </td>
                    <td className="px-2 py-1">
                      {/* AibCombobox for  Paid Date Edit row */}
                      <AibComboboxIDD value={editData.idPaid ?? payment.idPaid} onChange={(val) => setEditData((prev) => ({ ...prev, idPaid: val }))} options={idPaidOptions} />
                    </td>
                    <td className="px-2 py-1 text-right">
                      <AibInputNoSpin value={editData.cashIN ?? payment.cashIN ?? 0} onChange={(val) => handleCashINChange(val, true)} onKeyDown={(e) => handleCashINKeyDown(e, true)} />
                    </td>
                    <td className="px-2 py-1 text-right">
                      <AibInputNoSpin ref={editPaidRef} value={editData.paid ?? payment.paid} onChange={(val) => setEditData((prev) => ({ ...prev, paid: val }))} onKeyDown={(e) => handlePaidKeyDown(e, true)} />
                    </td>
                    <td className="px-2 py-1 text-right font-semibold">{formatDecimal((editData.cashIN ?? payment.cashIN ?? 0) - (editData.paid ?? payment.paid ?? 0))}</td>
                    <td className="px-2 py-1">
                      <div className="flex gap-1">
                        {/* Button for Save */}
                        <Button ref={editSaveRef} size="sm" variant="ghost" className="h-6 w-6 p-0 text-green-600" onClick={handleSave}><Check className="w-3 h-3" /></Button>
                        {/* Button for Cancel */}
                        <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-red-600" onClick={handleCancelEdit}><X className="w-3 h-3" /></Button>
                      </div>
                    </td>
                  </>
                ) : (
                  <>
                    <td className="px-2 py-1">
                      {/* Badge for  Payment Type */}
                      <Badge variant="outline" className="text-xs">{payment.paymentType || 'Cash'}</Badge>
                    </td>
                    <td className="px-2 py-1">{payment.description || '_'}</td>
                    <td className="px-2 py-1 text-sm">{getIdPaidLabel(payment.idPaid)}</td>
                    <td className="px-2 py-1 text-right font-semibold">{formatDecimal(payment.cashIN)}</td>
                    <td className="px-2 py-1 text-right">{formatDecimal(payment.paid)}</td>
                    <td className="px-2 py-1 text-right font-semibold">{formatDecimal(payment.cashIN - payment.paid)}</td>
                    <td className="px-2 py-1">
                      <div className="flex gap-1">
                        {/* Button for Edit */}
                        <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => handleStartEdit(payment)}><Check className="w-3 h-3" /></Button>
                        {/* Button for Delete */}
                        <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-red-600" onClick={() => handleDeleteMainWorkPayment(paymentId)}><Trash2 className="w-3 h-3" /></Button>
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
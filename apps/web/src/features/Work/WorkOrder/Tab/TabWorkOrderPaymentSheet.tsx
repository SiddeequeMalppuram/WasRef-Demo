//#region web/src/features/Work/WorkOrder/Tab/TabWorkOrderPaymentSheet.tsx
/**
 * TabWorkOrderPaymentSheet — Bottom sheet for payments on mobile.
 * Thin wrapper around TabWorkOrderPaymentContent (shared with the edit work order sheet).
 * Routes through the parent handleCreate/handleUpdate/handleDeleteWorkPayment.
 * Mobile counterpart of WorkOrderPaymentSheet (desktop side panel).
 *
 * Hierarchy:
 *   Sheet (bottom, max 92vh, violet tint)
 *     ├─ Header   → "Payment" heading + "ID : <id> - <customerName>" subheading
 *     │              + Amount (top-left) | IDPayment (top-center) | Work Exp (top-right)
 *     └─ Content  → TabWorkOrderPaymentContent (opens with the add form ready)
 *         ├─ Payment cards → empty state, view card (tap → edit) | edit card
 *         └─ Add form
 *             ├─ Row 1  → Payment Type | Description
 *             ├─ Row 2  → Paid Date | Cashier | Paid
 *             └─ Actions → Cancel | Save Payment
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useEffect, useState } from 'react'
import { Coins, ReceiptText } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import type { WorkPaymentDTO, WorkIDMainDTO } from '../../Work.types'
import type { ComResourceDTO } from '@/features/Com/Resources/Resources.types'
import { TabWorkOrderPaymentContent } from './TabWorkOrderEdit/TabWorkOrderPaymentContent'

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface TabWorkOrderPaymentSheetProps {
  isOpen: boolean
  onClose: () => void
  workOrderId: number | null
  customerName?: string
  payments: WorkPaymentDTO[]
  idMain: WorkIDMainDTO[]
  allResources: ComResourceDTO[]
  onOpenAmount?: () => void
  onOpenWorkExp?: () => void
  onUpdateWorkPayment: (id: number, data: any) => void
  onCreateWorkPayment: (data: any) => void
  onDeleteWorkPayment: (id: number) => void
}

// -------------------------------------------------------------------------------
// -- TabWorkOrderPaymentSheet ----------------------------------------------------
// -------------------------------------------------------------------------------

export function TabWorkOrderPaymentSheet({
  isOpen,
  onClose,
  workOrderId,
  customerName = '',
  payments,
  idMain,
  allResources,
  onOpenAmount,
  onOpenWorkExp,
  onUpdateWorkPayment,
  onCreateWorkPayment,
  onDeleteWorkPayment,
}: TabWorkOrderPaymentSheetProps) {
  // -----------------------------------------------------------------------------
  // -- State: active payment id (shown in the header IDPayment badge) -----------
  // -----------------------------------------------------------------------------

  // Payment id currently being added (null = New) or edited — shown at the header top-center
  const [activePaymentId, setActivePaymentId] = useState<number | null>(null)

  // -----------------------------------------------------------------------------
  // -- Effect: clear the active payment id on close / order change --------------
  // -----------------------------------------------------------------------------

  useEffect(() => {
    if (!isOpen) setActivePaymentId(null)
  }, [isOpen, workOrderId])

  return (
    /* Sheet for  Payments (mobile) */
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent side="bottom" className="rounded-t-2xl max-h-[92vh] overflow-y-auto gap-1 px-1.5 pb-4 pt-1 bg-gradient-to-b from-violet-50 to-white border-t-2 border-t-violet-500">
        {/* ======================================================================== */}
        {/* Header — title + work/customer subheading                               */}
        {/* ======================================================================== */}
        {/* Card for  Sheet header */}
        <SheetHeader className="w-full">
          {/* Sheet for  Payment (heading + work/customer subheading) */}
          <SheetTitle className="w-full text-center text-lg font-bold text-violet-800">
            Payment
          </SheetTitle>
          {/* Subheading for  Work id + Customer name */}
          <p className="mx-auto w-fit rounded-full bg-violet-100 px-3 py-0.5 text-sm font-medium text-violet-700">
            {workOrderId ? `ID : ${workOrderId}` : ''}{customerName ? ` - ${customerName}` : ''}
          </p>

          {/* Card for  Quick actions (Amount left | IDPayment center | Work Exp right) */}
          <div className="mt-1 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            {/* Button for  Amount sheet */}
            <button
              onClick={onOpenAmount}
              disabled={!workOrderId}
              className="inline-flex h-9 items-center justify-center gap-1.5 justify-self-start rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-sm font-semibold text-emerald-700 shadow-sm active:bg-emerald-100 disabled:opacity-50"
            >
              <Coins className="h-4 w-4" /> Amount
            </button>
            {/* Badge for  IDPayment (top center) */}
            <span className="whitespace-nowrap rounded-full bg-violet-100 px-3 py-0.5 text-xs font-bold text-violet-700">
              IDPayment : <span className="tabular-nums text-violet-900">{activePaymentId ? `#${activePaymentId}` : 'New'}</span>
            </span>
            {/* Button for  Work Exp sheet */}
            <button
              onClick={onOpenWorkExp}
              disabled={!workOrderId}
              className="inline-flex h-9 items-center justify-center gap-1.5 justify-self-end rounded-lg border border-sky-200 bg-sky-50 px-3 text-sm font-semibold text-sky-700 shadow-sm active:bg-sky-100 disabled:opacity-50"
            >
              <ReceiptText className="h-4 w-4" /> Work Exp
            </button>
          </div>
        </SheetHeader>

        {/* ======================================================================== */}
        {/* Content — payment cards + add/edit form                                 */}
        {/* ======================================================================== */}
        {/* Card for  Payments content (cards + add/edit form) */}
        <TabWorkOrderPaymentContent
          workOrderId={workOrderId}
          payments={payments}
          idMain={idMain}
          allResources={allResources}
          autoStartAdd
          onActiveChange={setActivePaymentId}
          onUpdateWorkPayment={onUpdateWorkPayment}
          onCreateWorkPayment={onCreateWorkPayment}
          onDeleteWorkPayment={onDeleteWorkPayment}
        />
      </SheetContent>
    </Sheet>
  )
}

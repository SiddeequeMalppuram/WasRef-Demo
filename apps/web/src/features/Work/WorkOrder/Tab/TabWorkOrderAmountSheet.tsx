//#region web/src/features/Work/WorkOrder/Tab/TabWorkOrderAmountSheet.tsx
/**
 * TabWorkOrderAmountSheet — Bottom sheet for work sub items on mobile (opened from Amount chip).
 * Thin wrapper around TabWorkOrderWSubContent (shared with the edit work order sheet).
 * Routes through the parent handleCreate/handleUpdate/handleDeleteWorkSub.
 * Mobile counterpart of LapWorkOrderSlideSubTable.
 *
 * Hierarchy:
 *   Sheet root (bottom, max 92vh, emerald tint)
 *     ├─ Header → Payment | Amount | Work Exp; work ID/customer + IDSub
 *     └─ Content → TabWorkOrderWSubContent (opens with the add form ready)
 *         ├─ Sub item cards → empty state, view card (tap → edit) | edit card
 *         └─ Add form → IDSub : New
 *             ├─ Category
 *             ├─ Description (multi-select combobox)
 *             ├─ Qty | Rate | Amount
 *             ├─ VAT % | VAmount (read-only) | Disc
 *             ├─ Subtotal | Disc | Net Total (all read-only)
 *             └─ Cancel | Save Sub Item
 *
 * Enter chain (rendered by TabWorkOrderWSubContent):
 *   Category → Description (multi-select; Enter closes list) → Qty → Rate → Amount → VAT % → Disc
 *   → Save Sub Item (= add form closes and Add Sub Item button appears)
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useEffect, useState } from 'react'
import { CreditCard, ReceiptText } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import type { WorkWorkSubDTO, WorkCategoryDTO, WorkDescriptionDTO } from '../../Work.types'
import { TabWorkOrderWSubContent } from './TabWorkOrderEdit/TabWorkOrderWSubContent'

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface TabWorkOrderAmountSheetProps {
  isOpen: boolean
  onClose: () => void
  workOrderId: number | null
  customerName?: string
  workSubs: WorkWorkSubDTO[]
  categories: WorkCategoryDTO[]
  descriptions: WorkDescriptionDTO[]
  onOpenPayment?: () => void
  onOpenWorkExp?: () => void
  onUpdateWorkSub: (id: number, data: any) => void
  onCreateWorkSub: (data: any) => void
  onDeleteWorkSub: (id: number) => void
}

// -------------------------------------------------------------------------------
// -- TabWorkOrderAmountSheet ----------------------------------------------------
// -------------------------------------------------------------------------------

export function TabWorkOrderAmountSheet({
  isOpen,
  onClose,
  workOrderId,
  customerName = '',
  workSubs,
  categories,
  descriptions,
  onOpenPayment,
  onOpenWorkExp,
  onUpdateWorkSub,
  onCreateWorkSub,
  onDeleteWorkSub,
}: TabWorkOrderAmountSheetProps) {
  // ---------------------------------------------------------------------------
  // -- State: active sub id (header IDSub badge) -------------------------------
  // ---------------------------------------------------------------------------

  // Sub id currently being added (null = New) or edited — shown at the header top-center
  const [activeSubId, setActiveSubId] = useState<number | null>(null)

  // ---------------------------------------------------------------------------
  // -- Effect: clear active sub id on close or order change --------------------
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (!isOpen) setActiveSubId(null)
  }, [isOpen, workOrderId])

  // ---------------------------------------------------------------------------
  // -- Render ------------------------------------------------------------------
  // ---------------------------------------------------------------------------

  return (
    /* Sheet for  Work Sub Items (mobile) */
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      {/* Sheet for  Work Sub Items sheet content */}
      <SheetContent
        side="bottom"
        className="rounded-t-2xl max-h-[92vh] overflow-y-auto gap-1 px-1.5 pb-2 pt-1 bg-gradient-to-b from-emerald-50 to-white border-t-2 border-t-emerald-500"
      >
        {/* ======================================================================== */}
        {/* Header — Payment | Amount | Work Exp; work ID/customer + IDSub         */}
        {/* ======================================================================== */}
        {/* Card for  Sheet header */}
        <SheetHeader className="w-full gap-0">
          {/* ==================================================================== */}
          {/* Header row 1 — Payment | Amount | Work Exp                           */}
          {/* ==================================================================== */}
          {/* Card for  Header quick actions */}
          <div className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-1.5 pr-12">
            {/* Button for  Payment sheet */}
            <button
              onClick={onOpenPayment}
              disabled={!workOrderId}
              className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-violet-200 bg-violet-50 px-2.5 text-sm font-semibold text-violet-700 shadow-sm active:bg-violet-100 disabled:opacity-50"
            >
              <CreditCard className="h-4 w-4" /> Payment
            </button>
            {/* Sheet for  Amount (heading centered between the quick actions) */}
            <SheetTitle className="w-full text-center text-lg font-bold text-emerald-800">
              Amount
            </SheetTitle>
            {/* Button for  Work Exp sheet */}
            <button
              onClick={onOpenWorkExp}
              disabled={!workOrderId}
              className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 text-sm font-semibold text-sky-700 shadow-sm active:bg-sky-100 disabled:opacity-50"
            >
              <ReceiptText className="h-4 w-4" /> Work Exp
            </button>
          </div>

          {/* ==================================================================== */}
          {/* Header row 2 — work ID/customer + IDSub                              */}
          {/* ==================================================================== */}
          {/* Card for  Work ID and IDSub */}
          <div className="flex w-full flex-wrap items-center justify-center gap-1">
            {/* Label for  Work id + Customer name */}
            <span className="max-w-[60%] truncate rounded-full bg-emerald-100 px-3 py-0.5 text-sm font-medium text-emerald-700">
              {workOrderId ? `ID : ${workOrderId}` : ''}{customerName ? ` - ${customerName}` : ''}
            </span>
            {/* Label for  IDSub badge (top center) */}
            <span className="whitespace-nowrap rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-700">
              IDSub :{' '}
              <span className="tabular-nums text-emerald-900">{activeSubId ? `#${activeSubId}` : 'New'}</span>
            </span>
          </div>
        </SheetHeader>

        {/* ======================================================================== */}
        {/* Content — sub cards + add/edit form (TabWorkOrderWSubContent)            */}
        {/* ======================================================================== */}
        {/* Card for  Work Sub Items content (cards + add/edit form) */}
        <TabWorkOrderWSubContent
          workOrderId={workOrderId}
          workSubs={workSubs}
          categories={categories}
          descriptions={descriptions}
          autoStartAdd
          hideIdSub
          onActiveSubChange={setActiveSubId}
          onUpdateWorkSub={onUpdateWorkSub}
          onCreateWorkSub={onCreateWorkSub}
          onDeleteWorkSub={onDeleteWorkSub}
        />
      </SheetContent>
    </Sheet>
  )
}

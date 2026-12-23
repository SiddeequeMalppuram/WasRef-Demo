//#region web/src/features/Work/WorkOrder/Tab/TabWorkOrderSub/TabWorkOrderSub.tsx
/**
 * TabWorkOrderSub — Mobile bottom sheet for a work order's sub items.
 *
 * Hierarchy:
 *   Sheet
 *     ├─ Header → work ID/customer
 *     ├─ Financial grid → Amount | Paid | Credit (Amount/Paid select the content view)
 *     └─ Content → TabWorkOrderSubAmount | TabWorkOrderSubPaid
 *   Opens on the view the tapped card tile asked for (initialView).
 */
//#endregion

import { useEffect, useState } from 'react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { formatDecimal } from '@/core/lib/Aib.utils'
import type {
  CreateWorkSubInput,
  CreateWorkPaymentInput,
  UpdateWorkPaymentInput,
  WorkIDMainDTO,
  WorkPaymentDTO,
  UpdateWorkSubInput,
  WorkCategoryDTO,
  WorkDescriptionDTO,
  WorkWorkSubDTO,
} from '../../../Work.types'
import type { ComResourceDTO } from '@/features/Com/Resources/Resources.types'
import { TabWorkOrderSubAmount } from './TabWorkOrderSubAmount'
import { TabWorkOrderSubPaid } from './TabWorkOrderSubPaid'

interface TabWorkOrderSubProps {
  isOpen: boolean
  onClose: () => void
  workOrderId: number | null
  /** View the sheet opens on: Amount tile → 'amount', Paid tile → 'paid' */
  initialView?: 'amount' | 'paid'
  customerName?: string
  amount: number
  paid: number
  credit: number
  defaultIdPaid?: number
  workSubs: WorkWorkSubDTO[]
  payments: WorkPaymentDTO[]
  categories: WorkCategoryDTO[]
  descriptions: WorkDescriptionDTO[]
  idMain: WorkIDMainDTO[]
  allResources: ComResourceDTO[]
  onUpdateWorkSub: (id: number, data: UpdateWorkSubInput) => void
  onCreateWorkSub: (data: CreateWorkSubInput) => void
  onDeleteWorkSub: (id: number) => void
  onUpdateWorkPayment: (id: number, data: UpdateWorkPaymentInput) => void
  onCreateWorkPayment: (data: CreateWorkPaymentInput) => void
  onDeleteWorkPayment: (id: number) => void
  /** Fired after a new category is created via the combobox "Create" row. */
  onCategoryCreated?: (category: WorkCategoryDTO) => void
  /** Fired after a new description is created via the combobox "Create" row. */
  onDescriptionCreated?: (description: WorkDescriptionDTO) => void
}

export function TabWorkOrderSub({
  isOpen,
  onClose,
  workOrderId,
  initialView = 'amount',
  customerName = '',
  amount,
  paid,
  credit,
  defaultIdPaid,
  workSubs,
  payments,
  categories,
  descriptions,
  idMain,
  allResources,
  onUpdateWorkSub,
  onCreateWorkSub,
  onDeleteWorkSub,
  onUpdateWorkPayment,
  onCreateWorkPayment,
  onDeleteWorkPayment,
  onCategoryCreated,
  onDescriptionCreated,
}: TabWorkOrderSubProps) {
  const [activeContent, setActiveContent] = useState<'amount' | 'paid'>('amount')

  useEffect(() => {
    setActiveContent(initialView)
    // Each open lands on the tile that was tapped (Amount tile → amount, Paid tile → paid)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, workOrderId])

  return (
    /* Sheet for  Work Sub Items */
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      {/* Sheet for  Work Sub Items sheet content */}
      <SheetContent
        side="bottom"
        className="max-h-[92vh] gap-1 overflow-y-auto rounded-t-2xl border-t-2 border-t-emerald-500 bg-gradient-to-b from-emerald-50 to-white px-1.5 pb-2 pt-1"
      >
        {/* Card for  Sheet header */}
        <SheetHeader className="w-full gap-1">
          {/* Sheet for  Work Sub */}
          <SheetTitle className="sr-only">Work Sub</SheetTitle>
          {/* Card for  Work ID and Customer */}
          <div className="flex w-full flex-wrap items-center justify-center gap-1">
            {/* Label for  Work id + Customer name */}
            <span className="max-w-[60%] truncate rounded-full bg-emerald-100 px-3 py-0.5 text-sm font-medium text-pink-700">
              {workOrderId ? `ID : ${workOrderId}` : ''}{customerName ? ` - ${customerName}` : ''}
            </span>
          </div>
        </SheetHeader>

        {/* ======================================================================== */}
        {/* Financial grid — Amount | Paid | Credit                                  */}
        {/* ======================================================================== */}
        {/* Card for  Work Order Financial Summary */}
        <div className="grid grid-cols-3 divide-x divide-slate-100 border-y border-slate-100 bg-white text-sm">
          {/* Button for  Amount total and detail view */}
          <button
            type="button"
            aria-pressed={activeContent === 'amount'}
            onClick={() => setActiveContent('amount')}
            className={`flex min-h-11 flex-col items-center justify-center border-t-2 border-t-blue-400 px-1 py-1 tabular-nums ${
              activeContent === 'amount' ? 'bg-blue-50' : 'bg-white'
            }`}
          >
            {/* Label for  Amount tile caption */}
            <span className="text-[10px] font-bold uppercase tracking-wide text-blue-600">Amount</span>
            {/* Label for  Amount total */}
            <span className="whitespace-nowrap text-[13px] font-bold text-slate-900">
              {formatDecimal(amount)}
            </span>
          </button>
          {/* Button for  Paid total and payment view */}
          <button
            type="button"
            aria-pressed={activeContent === 'paid'}
            onClick={() => setActiveContent('paid')}
            className={`flex min-h-11 flex-col items-center justify-center border-t-2 border-t-emerald-400 px-1 py-1 tabular-nums ${
              activeContent === 'paid' ? 'bg-emerald-50' : 'bg-white'
            }`}
          >
            {/* Label for  Paid tile caption */}
            <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-600">Paid</span>
            {/* Label for  Paid total */}
            <span className="whitespace-nowrap text-[13px] font-bold text-slate-900">
              {formatDecimal(paid)}
            </span>
          </button>
          {/* Card for  Credit total */}
          <div className={`flex min-h-11 flex-col items-center justify-center border-t-2 px-1 py-1 tabular-nums ${
            credit > 0 ? 'border-t-rose-400' : 'border-t-emerald-400'
          }`}>
            {/* Label for  Credit tile caption */}
            <span className={`text-[10px] font-bold uppercase tracking-wide ${
              credit > 0 ? 'text-rose-600' : 'text-emerald-600'
            }`}>Credit</span>
            {/* Label for  Credit total */}
            <span className={`whitespace-nowrap text-[13px] font-bold ${
              credit > 0 ? 'text-rose-600' : 'text-emerald-600'
            }`}>
              {formatDecimal(credit)}
            </span>
          </div>
        </div>

        {/* Card for  Amount view */}
        <div hidden={activeContent !== 'amount'}>
          <TabWorkOrderSubAmount
            workOrderId={workOrderId}
            amountTotal={amount}
            workSubs={workSubs}
            categories={categories}
            descriptions={descriptions}
            onUpdateWorkSub={onUpdateWorkSub}
            onCreateWorkSub={onCreateWorkSub}
            onDeleteWorkSub={onDeleteWorkSub}
            onDescriptionCreated={onDescriptionCreated}
            onCategoryCreated={onCategoryCreated}
          />
        </div>
        {/* Card for  Paid view */}
        <div hidden={activeContent !== 'paid'}>
          <TabWorkOrderSubPaid
            workOrderId={workOrderId}
            payments={payments}
            idMain={idMain}
            allResources={allResources}
            defaultIdPaid={defaultIdPaid}
            autoStartAdd={paid <= 0 && payments.length === 0}
            onUpdateWorkPayment={onUpdateWorkPayment}
            onCreateWorkPayment={onCreateWorkPayment}
            onDeleteWorkPayment={onDeleteWorkPayment}
          />
        </div>
      </SheetContent>
    </Sheet>
  )
}

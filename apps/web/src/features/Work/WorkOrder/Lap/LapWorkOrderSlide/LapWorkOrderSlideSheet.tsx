//#region web/src/features/Work/WorkOrder/Lap/LapWorkOrderSlide/LapWorkOrderSlideSheet.tsx
/**
 * LapWorkOrderSlideSheet — Side panel for work sub-items & payments.
 * Opens on F8 keypress from LapWorkOrderModel.
 * Contains LapWorkOrderSlideSubTable + LapWorkOrderSlidePaymentTable with auto-focus on Category.
 *
 * Hierarchy:
 *   Sheet (right panel, w-full → sm:w-3/4 sm:max-w-6xl, scrollable)
 *     ├─ Header            → title + Work # + customer name
 *     ├─ Financial summary → Amount | Discount | Vat | Paid | Credit | Product | Exp | ExpPaid
 *     ├─ Loading           → spinner while the sub-table data loads
 *     ├─ Content           → LapWorkOrderSlideSubTable (sub items) + LapWorkOrderSlidePaymentTable (payments)
 *     └─ Empty state       → "No data available for this work order."
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useEffect, useState, useCallback } from 'react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { loadSubTableData } from '../../../Work.utils'
import type {
  OrderSubTableData,
  WorkWorkSubDTO,
  WorkWorkSubExpenseDTO,
  WorkProductDTO,
  WorkPaymentDTO,
  WorkCategoryDTO,
  WorkDescriptionDTO,
  LookupData,
} from '../../../Work.types'
import { formatDecimal } from '@/core/lib/Aib.utils'
import { LapWorkOrderSlideSubTable } from './LapWorkOrderSlideSubTable'
import { LapWorkOrderSlidePaymentTable } from './LapWorkOrderSlidePaymentTable'

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface LapWorkOrderSlideSheetProps {
  isOpen: boolean
  onClose: () => void
  workOrderId: number | null
  idd?: number
  idPaid?: number
  lookupData: LookupData
  onUpdateWorkSub: (id: number, data: any) => void
  onCreateWorkSub: (data: any) => void
  onDeleteWorkSub: (id: number) => void
  onUpdateWorkWorkSubExpense: (id: number, data: any) => void
  onCreateWorkWorkSubExpense: (data: any) => void
  onDeleteWorkWorkSubExpense: (id: number) => void
  onUpdateWorkProduct: (id: number, data: any) => void
  onCreateWorkProduct: (data: any) => void
  onDeleteWorkProduct: (id: number) => void
  onUpdateWorkPayment: (id: number, data: any) => void
  onCreateWorkPayment: (data: any) => void
  onDeleteWorkPayment: (id: number) => void
  /** Work order fields for financial summary display */
  workAmount?: number
  discount?: number
  vatAmount?: number
  workPaid?: number
  credit?: number
  prodAmount?: number
  workExp?: number
  workExpPaid?: number
  /** Customer name for sheet title */
  customerName?: string
  /** Called when F9 is pressed to close sheet and return focus to parent Amount cell */
  onCloseAndReturnFocus?: () => void
  /** Fired after a new category is created via the combobox "Create" row. */
  onCategoryCreated?: (category: WorkCategoryDTO) => void
  /** Fired after a new description is created via the combobox "Create" row. */
  onDescriptionCreated?: (description: WorkDescriptionDTO) => void
}

// -------------------------------------------------------------------------------
// -- LapWorkOrderSlideSheet -----------------------------------------------------
// -------------------------------------------------------------------------------

export function LapWorkOrderSlideSheet({
  isOpen,
  onClose,
  workOrderId,
  idd = 0,
  idPaid = 0,
  lookupData,
  onUpdateWorkSub,
  onCreateWorkSub,
  onDeleteWorkSub,
  onUpdateWorkWorkSubExpense,
  onCreateWorkWorkSubExpense,
  onDeleteWorkWorkSubExpense,
  onUpdateWorkProduct,
  onCreateWorkProduct,
  onDeleteWorkProduct,
  onUpdateWorkPayment,
  onCreateWorkPayment,
  onDeleteWorkPayment,
  workAmount = 0,
  discount = 0,
  vatAmount = 0,
  workPaid = 0,
  credit = 0,
  prodAmount = 0,
  workExp = 0,
  workExpPaid = 0,
  customerName = '',
  onCloseAndReturnFocus,
  onCategoryCreated,
  onDescriptionCreated,
}: LapWorkOrderSlideSheetProps) {
  // -----------------------------------------------------------------------------
  // -- Local state: sub-table data ----------------------------------------------
  // -----------------------------------------------------------------------------

  const [subData, setSubData] = useState<OrderSubTableData | null>(null)
  const [loading, setLoading] = useState(false)

  // -----------------------------------------------------------------------------
  // -- Local state: auto-focus Category -----------------------------------------
  // -----------------------------------------------------------------------------

  const [autoFocusAdd, setAutoFocusAdd] = useState(false)
  const [hasAutoFocused, setHasAutoFocused] = useState(false)

  // -----------------------------------------------------------------------------
  // -- Effect: load sub-table data on open --------------------------------------
  // -----------------------------------------------------------------------------

  useEffect(() => {
    if (!isOpen || !workOrderId) return

    let cancelled = false
    setLoading(true)
    setHasAutoFocused(false)

    loadSubTableData(workOrderId)
      .then((data) => {
        if (!cancelled) {
          setSubData(data)
          setLoading(false)
        }
      })
      .catch((err) => {
        console.error('Failed to load sub-table data:', err)
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [isOpen, workOrderId])

  // -----------------------------------------------------------------------------
  // -- Effect: auto-focus after the data loads ----------------------------------
  // -----------------------------------------------------------------------------

  useEffect(() => {
    if (isOpen && subData && !loading && !hasAutoFocused) {
      setAutoFocusAdd(true)
      setHasAutoFocused(true)
    }
  }, [isOpen, subData, loading, hasAutoFocused])

  // -----------------------------------------------------------------------------
  // -- Effect: reset auto-focus on close ----------------------------------------
  // -----------------------------------------------------------------------------

  useEffect(() => {
    if (!isOpen) {
      setAutoFocusAdd(false)
      setHasAutoFocused(false)
    }
  }, [isOpen])

  // -----------------------------------------------------------------------------
  // -- Effect: F9 → close and return focus --------------------------------------
  // -----------------------------------------------------------------------------

  // F9 closes the sheet and returns focus to the parent Amount cell.
  useEffect(() => {
    if (!isOpen) return
    const handleF9 = (e: KeyboardEvent) => {
      if (e.key === 'F9') {
        e.preventDefault()
        if (onCloseAndReturnFocus) onCloseAndReturnFocus()
        else onClose()
      }
    }
    document.addEventListener('keydown', handleF9)
    return () => document.removeEventListener('keydown', handleF9)
  }, [isOpen, onClose, onCloseAndReturnFocus])

  // -----------------------------------------------------------------------------
  // -- Handlers: auto-focus consumed --------------------------------------------
  // -----------------------------------------------------------------------------

  // After auto-focus is consumed, clear the flag
  const handleAutoFocusConsumed = useCallback(() => {
    setAutoFocusAdd(false)
  }, [])

  // -----------------------------------------------------------------------------
  // -- Handlers: reload sub-table data ------------------------------------------
  // -----------------------------------------------------------------------------

  // Reload handler for after CRUD operations
  const refreshSubData = useCallback(async () => {
    if (!workOrderId) return
    try {
      const data = await loadSubTableData(workOrderId)
      setSubData(data)
    } catch (err) {
      console.error('Failed to refresh sub-table data:', err)
    }
  }, [workOrderId])

  // -----------------------------------------------------------------------------
  // -- Handlers: CRUD wrappers --------------------------------------------------
  // -----------------------------------------------------------------------------

  // Wrap CRUD handlers to auto-refresh
  const wrapCrud = useCallback(
    (fn: (...args: any[]) => Promise<any>) =>
      async (...args: any[]) => {
        await fn(...args)
        await refreshSubData()
      },
    [refreshSubData],
  )

  const handleUpdateWorkSub = wrapCrud(onUpdateWorkSub)
  const handleCreateWorkSub = wrapCrud(onCreateWorkSub)
  const handleDeleteWorkSub = wrapCrud(onDeleteWorkSub)
  const handleUpdateExpense = wrapCrud(onUpdateWorkWorkSubExpense)
  const handleCreateExpense = wrapCrud(onCreateWorkWorkSubExpense)
  const handleDeleteExpense = wrapCrud(onDeleteWorkWorkSubExpense)
  const handleUpdateProduct = wrapCrud(onUpdateWorkProduct)
  const handleCreateProduct = wrapCrud(onCreateWorkProduct)
  const handleDeleteProduct = wrapCrud(onDeleteWorkProduct)
  const handleUpdatePayment = wrapCrud(onUpdateWorkPayment)
  const handleCreatePayment = wrapCrud(onCreateWorkPayment)
  const handleDeletePayment = wrapCrud(onDeleteWorkPayment)

  // -----------------------------------------------------------------------------
  // -- Derived: credit value ----------------------------------------------------
  // -----------------------------------------------------------------------------

  const creditValue = credit

  // -----------------------------------------------------------------------------
  // -- Render -------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  return (
    // Sheet for  Work Sub Items & Payments
    <Sheet
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      {/* ======================================================================== */}
      {/* Sheet — Work Sub Items & Payments (right, scrollable)                    */}
      {/* ======================================================================== */}
      {/* Sheet for  Work Sub Items & Payments */}
      <SheetContent side="right" className="w-full sm:w-3/4 sm:max-w-6xl overflow-y-auto">
        {/* ======================================================================== */}
        {/* Header — title + Work # + customer name                                  */}
        {/* ======================================================================== */}
        {/* Sheet for  Work Sub Items & Payments header */}
        <SheetHeader>
          {/* Sheet for  Work Sub Items & Payments title */}
          <SheetTitle>
            Work Sub Items & Payments {workOrderId ? `— Work #${workOrderId}${customerName ? ` ${customerName}` : ''}` : ''}
          </SheetTitle>
        </SheetHeader>

        {/* ======================================================================== */}
        {/* Financial summary — 8 tiles (Amount … ExpPaid)                           */}
        {/* ======================================================================== */}
        {/* Card for  Financial summary */}
        <div className="mt-4 bg-white rounded border p-3">
          <div className="grid grid-cols-3 sm:grid-cols-9 gap-3 text-xs">
            {/* Card for  Amount tile */}
            <div className="text-center">
              {/* Label for  Amount caption */}
              <div className="text-gray-500 font-medium">Amount</div>
              {/* Label for  Amount value */}
              <div className="font-semibold text-gray-900">{formatDecimal(workAmount)}</div>
            </div>
            {/* Card for  Discount tile */}
            <div className="text-center">
              {/* Label for  Discount caption */}
              <div className="text-gray-500 font-medium">Discount</div>
              {/* Label for  Discount value */}
              <div className="text-gray-900">{formatDecimal(discount)}</div>
            </div>
            {/* Card for  Vat tile */}
            <div className="text-center">
              {/* Label for  Vat caption */}
              <div className="text-gray-500 font-medium">Vat</div>
              {/* Label for  Vat value */}
              <div className="text-gray-900">{formatDecimal(vatAmount)}</div>
            </div>
            {/* Card for  Paid tile */}
            <div className="text-center">
              {/* Label for  Paid caption */}
              <div className="text-gray-500 font-medium">Paid</div>
              {/* Label for  Paid value */}
              <div className="text-gray-900">{formatDecimal(workPaid)}</div>
            </div>
            {/* Card for  Credit tile (red while the order still owes, green when settled) */}
            <div className="text-center">
              {/* Label for  Credit caption */}
              <div className="text-gray-500 font-medium">Credit</div>
              {/* Label for  Credit value */}
              <div className={`font-semibold ${creditValue > 0 ? 'text-red-600' : 'text-green-600'}`}>
                {formatDecimal(creditValue)}
              </div>
            </div>
            {/* Card for  Product tile */}
            <div className="text-center">
              {/* Label for  Product caption */}
              <div className="text-gray-500 font-medium">Product</div>
              {/* Label for  Product value */}
              <div className="text-gray-900">{formatDecimal(prodAmount)}</div>
            </div>
            {/* Card for  Exp tile */}
            <div className="text-center">
              {/* Label for  Exp caption */}
              <div className="text-gray-500 font-medium">Exp</div>
              {/* Label for  Exp value */}
              <div className="text-gray-900">{formatDecimal(workExp)}</div>
            </div>
            {/* Card for  ExpPaid tile */}
            <div className="text-center">
              {/* Label for  ExpPaid caption */}
              <div className="text-gray-500 font-medium">ExpPaid</div>
              {/* Label for  ExpPaid value */}
              <div className="text-gray-900">{formatDecimal(workExpPaid)}</div>
            </div>
          </div>
        </div>

        {/* ======================================================================== */}
        {/* Loading — spinner while the sub-table data loads                         */}
        {/* ======================================================================== */}
        {/* Card for  Loading spinner */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="w-6 h-6 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
          </div>
        )}

        {/* ======================================================================== */}
        {/* Content — sub items table + payments table                               */}
        {/* ======================================================================== */}
        {/* Card for  Sub items + payments content */}
        {!loading && subData && workOrderId && (
          <div className="mt-4 space-y-4">
            {/* Work Sub Table */}
            {/* Card for  Work Sub Items table */}
            <div className="bg-white rounded border">
              {/* LapWorkOrderSlideSubTable for sub items */}
              <LapWorkOrderSlideSubTable
                workOrderId={workOrderId}
                idd={idd}
                idPaid={idPaid}
                workSubs={subData.workSubs as WorkWorkSubDTO[]}
                products={subData.WorkProducts as WorkProductDTO[]}
                expenses={subData.WorkSubExpenses as WorkWorkSubExpenseDTO[]}
                onUpdateWorkSub={handleUpdateWorkSub}
                onCreateWorkSub={handleCreateWorkSub}
                onDeleteWorkSub={handleDeleteWorkSub}
                onUpdateWorkWorkSubExpense={handleUpdateExpense}
                onCreateWorkWorkSubExpense={handleCreateExpense}
                onDeleteWorkWorkSubExpense={handleDeleteExpense}
                onUpdateWorkProduct={handleUpdateProduct}
                onCreateWorkProduct={handleCreateProduct}
                onDeleteWorkProduct={handleDeleteProduct}
                lookupData={lookupData}
                autoFocusAdd={autoFocusAdd}
                onAutoFocusConsumed={handleAutoFocusConsumed}
                onCategoryCreated={onCategoryCreated}
                onDescriptionCreated={onDescriptionCreated}
              />
            </div>

            {/* Payment Table */}
            {/* Card for  Payments table */}
            <div className="bg-white rounded border">
              {/* LapWorkOrderSlidePaymentTable for payments */}
              <LapWorkOrderSlidePaymentTable
                workOrderId={workOrderId}
                payments={subData.WorkPayments}
                idMain={lookupData.idMain}
                onUpdateWorkPayment={handleUpdatePayment}
                onCreateWorkPayment={handleCreatePayment}
                onDeleteWorkPayment={handleDeletePayment}
              />
            </div>
          </div>
        )}

        {/* ======================================================================== */}
        {/* Empty state — no sub-table data for this order                           */}
        {/* ======================================================================== */}
        {/* Card for  Empty state */}
        {!loading && !subData && workOrderId && (
          <div className="text-center py-12 text-gray-500">
            {/* Label for  Empty state message */}
            <p>No data available for this work order.</p>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}

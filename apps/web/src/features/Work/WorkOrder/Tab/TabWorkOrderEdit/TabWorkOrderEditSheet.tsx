//#region web/src/features/Work/WorkOrder/Tab/TabWorkOrderEdit/TabWorkOrderEditSheet.tsx
/**
 * TabWorkOrderEditSheet — Bottom sheet form for editing a work order on mobile.
 * Touch-optimized stacked form (min 44px controls, native selects + OS pickers).
 * Save routes through the parent handleInlineSave (optimistic update + updateWorkWork).
 *
 * Hierarchy:
 *   Sheet (bottom, full-screen, scrollable, borderless)
 *     ├─ Header            → "Edit Work Order #<id>"
 *     └─ Form
 *         ├─ Row 1         → Date | Director | Finalized checkbox (syncs Com_Customer director)
 *         ├─ Row 2         → Status | Stage
 *         ├─ Customer      → AibComboCustomer + Edit button
 *         ├─ Bill No       → optional text | Date Order | Time Order
 *         ├─ Row 3         → Executor | Helper
 *         ├─ Actions       → Cancel | Save Changes
 *         ├─ Work Sub Items (inline cards + add/edit form)
 *         └─ Payments       (inline cards + add/edit form)
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { AibComboCustomer } from '@/core/AibComponents/AibCombobox'
import type { AibComboCustomerOption } from '@/core/AibComponents/AibCombobox'
import type { WorkWorkRow, WorkWorkSubDTO, WorkPaymentDTO, LookupData, WorkCategoryDTO, WorkDescriptionDTO } from '../../../Work.types'
import { buildTimeOptions, isoDateToNum, numToISODate, numToTimeSelect, timeSelectToNum } from '../../../Work.utils'
import { updateComCustomer } from '../../../../Com/Customer/Customer.api'
import { TabWorkOrderWSubContent } from './TabWorkOrderWSubContent'
import { TabWorkOrderPaymentContent } from './TabWorkOrderPaymentContent'

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface TabWorkOrderEditSheetProps {
  isOpen: boolean
  onClose: () => void
  workOrder: WorkWorkRow | null
  lookupData: LookupData
  saving: boolean
  onSave: (id: number, data: any) => void
  onCreateCustomer?: (firstname: string) => void
  onEditCustomer?: (customerId: number) => void
  workSubs: WorkWorkSubDTO[]
  payments: WorkPaymentDTO[]
  subDataLoading?: boolean
  onUpdateWorkSub: (id: number, data: any) => void
  onCreateWorkSub: (data: any) => void
  onDeleteWorkSub: (id: number) => void
  onUpdateWorkPayment: (id: number, data: any) => void
  onCreateWorkPayment: (data: any) => void
  onDeleteWorkPayment: (id: number) => void
  /** Fired after a new description is created via the combobox "Create" row. */
  onDescriptionCreated?: (description: WorkDescriptionDTO) => void
  /** Fired after a new category is created via the combobox "Create" row. */
  onCategoryCreated?: (category: WorkCategoryDTO) => void
}

// -------------------------------------------------------------------------------
// -- TabWorkOrderEditSheet -------------------------------------------------------
// -------------------------------------------------------------------------------

export function TabWorkOrderEditSheet({
  isOpen,
  onClose,
  workOrder,
  lookupData,
  saving,
  onSave,
  onCreateCustomer,
  onEditCustomer,
  workSubs,
  payments,
  subDataLoading = false,
  onUpdateWorkSub,
  onCreateWorkSub,
  onDeleteWorkSub,
  onUpdateWorkPayment,
  onCreateWorkPayment,
  onDeleteWorkPayment,
  onDescriptionCreated,
  onCategoryCreated,
}: TabWorkOrderEditSheetProps) {
  // -----------------------------------------------------------------------------
  // -- Local state: pending changes + reset on open ------------------------------
  // -----------------------------------------------------------------------------

  const [changes, setChanges] = useState<Record<string, any>>({})

  useEffect(() => {
    if (isOpen) setChanges({})
  }, [isOpen, workOrder?.idWork])

  // -----------------------------------------------------------------------------
  // -- Field accessors: read pending change, else the loaded work order ----------
  // -----------------------------------------------------------------------------

  const get = (field: string) =>
    changes[field] !== undefined ? changes[field] : (workOrder as any)?.[field]

  const setField = (field: string, value: any) => {
    setChanges((prev) => ({ ...prev, [field]: value }))
  }

  // -----------------------------------------------------------------------------
  // -- Handlers: finalized (also syncs Com_Customer director) --------------------
  // -----------------------------------------------------------------------------

  // Finalize mirrors the desktop Finalized checkbox: it also syncs the customer's
  // director so the order and the Com_Customer record stay consistent.
  const handleFinalizedChange = (checked: boolean) => {
    const finalized = checked ? 1 : 0
    setField('finalized', finalized)
    if (finalized === 1) {
      const customerId = get('idCustomer')
      const effectiveDirector = get('idDirector')
      if (customerId) {
        updateComCustomer(customerId, { idDirector: effectiveDirector })
          .catch((err) => console.error('Failed to update Com_Customer director:', err))
      }
    }
  }

  // -----------------------------------------------------------------------------
  // -- Options: customers (with current-customer fallback) + helpers -------------
  // -----------------------------------------------------------------------------

  const customerOptions = useMemo(() => {
    const base: AibComboCustomerOption[] = lookupData.workCustomers.map((customer) => ({
      value: customer.idCustomer,
      label: `${customer.customerName} - ${customer.idCustomer}`,
      data: { ...customer } as AibComboCustomerOption['data'],
    }))
    const currentId = (workOrder as any)?.idCustomer
    if (currentId && !base.some((opt) => opt.value === currentId)) {
      const name = (workOrder as any).customerName || `Customer #${currentId}`
      base.push({
        value: currentId,
        label: name,
        data: {
          idCustomer: currentId,
          customerName: name,
          phone1: null,
          phone2: null,
          city: null,
          address: null,
          idDirector: null,
        } as AibComboCustomerOption['data'],
      })
    }
    return base
  }, [lookupData.workCustomers, workOrder])

  const helperOptions = lookupData.executors

  // -----------------------------------------------------------------------------
  // -- Options: hourly time slots (07:00-12:00 and 16:00-21:00) ------------------
  // -----------------------------------------------------------------------------

  const timeOptions = useMemo(() => buildTimeOptions(), [])

  // -----------------------------------------------------------------------------
  // -- Handlers: save pending changes --------------------------------------------
  // -----------------------------------------------------------------------------

  const hasChanges = Object.keys(changes).length > 0

  const handleSave = () => {
    if (!workOrder || !hasChanges) return
    onSave(workOrder.idWork, changes)
    onClose()
  }

  // -----------------------------------------------------------------------------
  // -- Render guard --------------------------------------------------------------
  // -----------------------------------------------------------------------------

  if (!workOrder) return null

  // -----------------------------------------------------------------------------
  // -- Render helpers: shared field class + resource name lookup -----------------
  // -----------------------------------------------------------------------------

  // Compact field: minimal inner padding (px-1) + text-sm so a 4-column row fits
  // ~6-7 characters (03/10, 07:00, Shop) instead of 3-4. h-11 keeps the 44px touch target.
  const selectClass = 'w-full h-11 px-1 border border-gray-200 rounded-sm text-sm bg-white'

  const resourceName = (id: number | undefined) =>
    lookupData.allResources.find((r) => r.idResources === id)?.resourceName ?? `#${id ?? ''}`

  return (
    /* Sheet for  Edit Work Order (mobile) */
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      {/* Sheet for  Edit Work Order (mobile, full-screen flat like TabWorkOrderList) */}
      <SheetContent
        side="bottom"
        className="top-0 h-full overflow-y-auto border-0 bg-gray-50 px-2 pb-2 pt-2"
      >
        {/* Card for  Sheet header */}
        <SheetHeader className="w-full">
          {/* Sheet for  Edit Work Order (title) */}
          <SheetTitle
            className="w-full text-center text-lg font-bold text-gray-900"
          >
            Edit Work Order #{workOrder.idWork}
          </SheetTitle>
        </SheetHeader>

        {/* Card for  Form (stacked fields) */}
        <div className="mt-2 space-y-1">
          {/* ==================================================================== */}
          {/* Row 1 — Date | Director | Finalized checkbox                        */}
          {/* ==================================================================== */}
          <div className="grid grid-cols-3 gap-1">
            {/* Card for  Date field */}
            <div>
              {/* Label for  Date */}
              <label className="block text-xs font-medium text-gray-500 mb-0.5">Date</label>
              {/* Select for  Date (IDD) */}
              <select
                value={get('idd') ?? ''}
                onChange={(e) => setField('idd', Number(e.target.value))}
                className={selectClass}
              >
                {lookupData.idMain.map((idMain) => {
                  const s = String(idMain.IDDate)
                  return <option key={idMain.IDDate} value={idMain.IDDate}>{s.slice(6, 8)}/{s.slice(4, 6)}/{s.slice(2, 4)}</option>
                })}
              </select>
            </div>
            {/* Card for  Director field */}
            <div>
              {/* Label for  Director */}
              <label className="block text-xs font-medium text-gray-500 mb-0.5">Director</label>
              {/* Select for  Director */}
              <select
                value={get('idDirector') ?? ''}
                onChange={(e) => setField('idDirector', Number(e.target.value))}
                className={selectClass}
              >
                {lookupData.directors.map((d) => <option key={d.idResources} value={d.idResources}>{d.resourceName}</option>)}
                {!lookupData.directors.some((d) => d.idResources === get('idDirector')) && get('idDirector') ? (
                  <option value={get('idDirector')}>{resourceName(get('idDirector'))}</option>
                ) : null}
              </select>
            </div>
            {/* Card for  Finalized field (also syncs Com_Customer director) */}
            <div className="flex items-end">
              {/* Label for  Finalized */}
              <label className="flex items-center gap-2 h-11 px-2">
                {/* Checkbox for  Finalized */}
                <input
                  type="checkbox"
                  checked={!!get('finalized')}
                  onChange={(e) => handleFinalizedChange(e.target.checked)}
                  className="w-5 h-5 accent-blue-600"
                />
                {/* Label for  Finalized caption */}
                <span className="text-base text-gray-700">Finalized</span>
              </label>
            </div>
          </div>

          {/* ==================================================================== */}
          {/* Row 2 — Status | Stage                                              */}
          {/* ==================================================================== */}
          <div className="grid grid-cols-2 gap-1">
            {/* Card for  Status field */}
            <div>
              {/* Label for  Status */}
              <label className="block text-xs font-medium text-gray-500 mb-0.5">Status</label>
              {/* Select for  Status */}
              <select
                value={get('idStatus') ?? ''}
                onChange={(e) => setField('idStatus', Number(e.target.value))}
                className={selectClass}
              >
                {lookupData.statuses.map((s) => <option key={s.idStatus} value={s.idStatus}>{s.label}</option>)}
              </select>
            </div>
            {/* Card for  Stage field */}
            <div>
              {/* Label for  Stage */}
              <label className="block text-xs font-medium text-gray-500 mb-0.5">Stage</label>
              {/* Select for  Stage */}
              <select
                value={get('idStage') ?? ''}
                onChange={(e) => setField('idStage', Number(e.target.value))}
                className={selectClass}
              >
                {lookupData.stages.map((s) => <option key={s.idStage} value={s.idStage}>{s.label}</option>)}
              </select>
            </div>
          </div>

          {/* ==================================================================== */}
          {/* Customer — AibComboCustomer + Edit button                           */}
          {/* ==================================================================== */}
          {/* Card for  Customer row (combobox + edit button) */}
          <div className="flex items-center gap-2">
            {/* Card for  Customer combobox */}
            <div className="flex-1 min-w-0">
              {/* AibCombobox for  Customer */}
              <AibComboCustomer
                value={get('idCustomer') ?? 0}
                onChange={(val) => {
                  const selected = customerOptions.find((c) => c.value === val)
                  setChanges((prev) => ({
                    ...prev,
                    idCustomer: val,
                    idDirector: selected?.data?.idDirector ?? prev.idDirector ?? workOrder.idDirector,
                  }))
                }}
                options={customerOptions}
                placeholder="Search customer..."
                className="w-full"
                onCreateCustomer={onCreateCustomer}
                openOnFocus={false}
                openOnClick={true}
              />
            </div>
            {/* Button for Edit Customer */}
            {get('idCustomer') ? (
              <button
                onClick={() => onEditCustomer?.(get('idCustomer'))}
                className="shrink-0 h-11 px-3 border border-gray-200 rounded-sm text-sm text-blue-600 active:bg-blue-50 transition-colors"
              >
                Edit
              </button>
            ) : null}
          </div>

          {/* ==================================================================== */}
          {/* Bill No | Date Order | Time Order                                   */}
          {/* ==================================================================== */}
          {/* Card for  Bill No + Date Order + Time Order row */}
          <div className="grid grid-cols-3 gap-1">
            {/* Card for  Bill No field */}
            <div>
              {/* Label for  Bill No */}
              <label className="block text-xs font-medium text-gray-500 mb-0.5">Bill No</label>
              {/* Input for  Bill No */}
              <input
                type="text"
                value={get('billNo') ?? ''}
                onChange={(e) => setField('billNo', e.target.value)}
                placeholder="Optional bill number"
                className={selectClass}
              />
            </div>
            {/* Card for  Date Order field */}
            <div>
              {/* Label for  Date Order */}
              <label className="block text-xs font-medium text-gray-500 mb-0.5">Date Order</label>
              {/* Input for  Date Order */}
              <input
                type="date"
                value={numToISODate(get('dateOrder'))}
                onChange={(e) => setField('dateOrder', isoDateToNum(e.target.value))}
                className={selectClass}
              />
            </div>
            {/* Card for  Time Order field */}
            <div>
              {/* Label for  Time Order */}
              <label className="block text-xs font-medium text-gray-500 mb-0.5">Time Order</label>
              {/* Select for  Time Order */}
              <select
                value={numToTimeSelect(get('timeOrder'))}
                onChange={(e) => setField('timeOrder', timeSelectToNum(e.target.value))}
                className={selectClass}
              >
                <option value="">--:--</option>
                {timeOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* ==================================================================== */}
          {/* Row 3 — Executor | Helper                                           */}
          {/* ==================================================================== */}
          <div className="grid grid-cols-2 gap-1">
            {/* Card for  Executor field */}
            <div>
              {/* Label for  Executor */}
              <label className="block text-xs font-medium text-gray-500 mb-0.5">Executor</label>
              {/* Select for  Executor */}
              <select
                value={get('idExecutor') ?? ''}
                onChange={(e) => setField('idExecutor', Number(e.target.value))}
                className={selectClass}
              >
                {lookupData.executors.map((d) => <option key={d.idResources} value={d.idResources}>{d.resourceName}</option>)}
                {!lookupData.executors.some((d) => d.idResources === get('idExecutor')) && get('idExecutor') ? (
                  <option value={get('idExecutor')}>{resourceName(get('idExecutor'))}</option>
                ) : null}
              </select>
            </div>
            {/* Card for  Helper field */}
            <div>
              {/* Label for  Helper */}
              <label className="block text-xs font-medium text-gray-500 mb-0.5">Helper</label>
              {/* Select for  Helper */}
              <select
                value={get('idHelper') ?? ''}
                onChange={(e) => setField('idHelper', Number(e.target.value))}
                className={selectClass}
              >
                {helperOptions.map((d) => <option key={d.idResources} value={d.idResources}>{d.resourceName}</option>)}
                {!helperOptions.some((d) => d.idResources === get('idHelper')) && get('idHelper') ? (
                  <option value={get('idHelper')}>{resourceName(get('idHelper'))}</option>
                ) : null}
              </select>
            </div>
          </div>

          {/* ==================================================================== */}
          {/* Actions — Cancel | Save Changes                                      */}
          {/* ==================================================================== */}
          <div className="flex gap-2 pt-2">
            {/* Button for Cancel */}
            <button
              onClick={onClose}
              disabled={saving}
              className="flex-1 h-12 px-4 border border-gray-200 rounded-sm text-base text-gray-700 active:bg-gray-100 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            {/* Button for Save Changes */}
            <button
              onClick={handleSave}
              disabled={saving || !hasChanges}
              className="flex-1 h-12 px-4 bg-blue-600 text-white rounded-md text-base font-medium active:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>

          {/* ==================================================================== */}
          {/* Work Sub Items — inline cards + add/edit form                        */}
          {/* ==================================================================== */}
          {/* Card for  Work Sub Items (inline) */}
          <div className="pt-2">
            {/* Title for  Work Sub Items */}
            <h2 className="text-sm font-bold text-gray-900 mb-1">Work Sub Items ({workSubs.length})</h2>
            {subDataLoading ? (
              /* Card for  Loading state */
              <div className="flex items-center justify-center py-6">
                <div className="w-5 h-5 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
              </div>
            ) : (
              /* Card for  Work Sub Items content (cards + add/edit form) */
              <TabWorkOrderWSubContent
                key={`sub-${workOrder.idWork}`}
                workOrderId={workOrder.idWork}
                workSubs={workSubs}
                categories={lookupData.categories}
                descriptions={lookupData.descriptions}
                onUpdateWorkSub={onUpdateWorkSub}
                onCreateWorkSub={onCreateWorkSub}
                onDeleteWorkSub={onDeleteWorkSub}
                onDescriptionCreated={onDescriptionCreated}
                onCategoryCreated={onCategoryCreated}
              />
            )}
          </div>

          {/* ==================================================================== */}
          {/* Payments — inline cards + add/edit form                              */}
          {/* ==================================================================== */}
          {/* Card for  Payments (inline) */}
          <div className="pt-2">
            {/* Title for  Payments */}
            <h2 className="text-sm font-bold text-gray-900 mb-1">Payments ({payments.length})</h2>
            {subDataLoading ? (
              /* Card for  Loading state */
              <div className="flex items-center justify-center py-6">
                <div className="w-5 h-5 animate-spin rounded-full border-2 border-violet-600 border-t-transparent" />
              </div>
            ) : (
              /* Card for  Payments content (cards + add/edit form) */
              <TabWorkOrderPaymentContent
                key={`pay-${workOrder.idWork}`}
                workOrderId={workOrder.idWork}
                payments={payments}
                idMain={lookupData.idMain}
                allResources={lookupData.allResources}
                defaultIdPaid={workOrder.idd}
                onUpdateWorkPayment={onUpdateWorkPayment}
                onCreateWorkPayment={onCreateWorkPayment}
                onDeleteWorkPayment={onDeleteWorkPayment}
              />
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}

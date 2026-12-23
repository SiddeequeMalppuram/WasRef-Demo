//#region web/src/features/Work/WorkOrder/Tab/TabWorkOrderAddSheet.tsx
/**
 * TabWorkOrderAddSheet — Bottom sheet form for adding a work order on mobile.
 * Touch-optimized stacked form (min 44px controls, native selects + OS pickers).
 * Defaults mirror the desktop handleStartAdd/handleSaveNew (today IDD, user context,
 * Shop director fallback, executor/helper 10, first status/stage).
 * Save routes through the parent handleCreateWorkOrder (createWorkWork + reload).
 * `initialCustomerId` (dialer double-tap → `?addCustomer=`) pre-selects that customer.
 *
 * Hierarchy:
 *   Sheet (bottom, full-screen, scrollable, borderless)
 *     ├─ Header            → "Add Work Order"
 *     └─ Form
 *         ├─ Row 1         → Date | Director | Finalized checkbox
 *         ├─ Row 2         → Status | Stage
 *         ├─ Customer      → AibComboCustomer (+ create new, syncs director)
 *         ├─ Bill No       → optional text | Date Order | Time Order
 *         ├─ Row 3         → Executor | Helper
 *         └─ Actions       → Cancel | Save Work Order
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { AibComboCustomer } from '@/core/AibComponents/AibCombobox'
import type { AibComboCustomerOption } from '@/core/AibComponents/AibCombobox'
import { useAuthStore } from '../../../Auth'
import type { LookupData } from '../../Work.types'
import { buildTimeOptions, isoDateToNum, numToISODate, numToTimeSelect, resolveDefaultDirectorId, resolveDefaultStageId, timeSelectToNum } from '../../Work.utils'

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface TabWorkOrderAddSheetProps {
  isOpen: boolean
  onClose: () => void
  lookupData: LookupData
  saving: boolean
  onCreate: (data: any) => void
  onCreateCustomer?: (firstname: string) => void
  /** Pre-select a customer (dialer double-tap → `?addCustomer=<id>`). */
  initialCustomerId?: number | null
}

// -------------------------------------------------------------------------------
// -- Form state shape ------------------------------------------------------------
// -------------------------------------------------------------------------------

interface AddFormState {
  billNo: string
  idd: number
  idCustomer: number
  idDirector: number
  idExecutor: number
  idHelper: number
  dateOrder: number
  timeOrder: number
  idStatus: number
  idStage: number
  finalized: number
}

// -------------------------------------------------------------------------------
// -- TabWorkOrderAddSheet --------------------------------------------------------
// -------------------------------------------------------------------------------

export function TabWorkOrderAddSheet({
  isOpen,
  onClose,
  lookupData,
  saving,
  onCreate,
  onCreateCustomer,
  initialCustomerId,
}: TabWorkOrderAddSheetProps) {
  // -----------------------------------------------------------------------------
  // -- Local state ---------------------------------------------------------------
  // -----------------------------------------------------------------------------

  const { user } = useAuthStore()
  const [form, setForm] = useState<AddFormState | null>(null)

  // -----------------------------------------------------------------------------
  // -- Defaults: today IDD, current time, default customer -----------------------
  // -----------------------------------------------------------------------------

  const todayIDD = useMemo(() => {
    const t = new Date()
    return t.getFullYear() * 10000 + (t.getMonth() + 1) * 100 + t.getDate()
  }, [])

  const nowTime = useMemo(() => {
    const t = new Date()
    return t.getHours() * 10000 + Math.floor(t.getMinutes() / 15) * 15 * 100
  }, [])

  const resolveDefaultCustomer = (preferred?: number | null) =>
    preferred && lookupData.workCustomers.some((c) => c.idCustomer === preferred)
      ? preferred
      : lookupData.workCustomers[0]?.idCustomer || 1002

  // -----------------------------------------------------------------------------
  // -- Form initialization (on open; reset on close) -----------------------------
  // -----------------------------------------------------------------------------

  useEffect(() => {
    if (!isOpen) {
      setForm(null)
      return
    }
    setForm({
      billNo: '',
      idd: (user as any)?.idd ?? todayIDD,
      // A customer requested by the dialer wins over the user's default customer
      idCustomer: initialCustomerId ?? resolveDefaultCustomer((user as any)?.idCustomerWork),
      // Director defaults to the current cashier (falls back to the account director, then Shop)
      idDirector: resolveDefaultDirectorId(user, lookupData),
      idExecutor: 10,
      idHelper: 10,
      dateOrder: todayIDD,
      timeOrder: nowTime,
      idStatus: lookupData.statuses[0]?.idStatus || 1,
      // New orders start on the "Active" stage (falls back to the first stage, then 1)
      idStage: resolveDefaultStageId(lookupData.stages),
      finalized: 0,
    })
  }, [isOpen])

  // -----------------------------------------------------------------------------
  // -- Options: customers (with current-customer fallback) + helpers -------------
  // -----------------------------------------------------------------------------

  const customerOptions = useMemo(() => {
    const base: AibComboCustomerOption[] = lookupData.workCustomers.map((customer) => ({
      value: customer.idCustomer,
      label: `${customer.customerName} - ${customer.idCustomer}`,
      data: { ...customer } as AibComboCustomerOption['data'],
    }))
    if (form?.idCustomer && !base.some((opt) => opt.value === form.idCustomer)) {
      base.push({
        value: form.idCustomer,
        label: `Customer #${form.idCustomer}`,
        data: {
          idCustomer: form.idCustomer,
          customerName: `Customer #${form.idCustomer}`,
          phone1: null,
          phone2: null,
          city: null,
          address: null,
          idDirector: null,
        } as AibComboCustomerOption['data'],
      })
    }
    return base
  }, [lookupData.workCustomers, form])
  const helperOptions = lookupData.executors

  // -----------------------------------------------------------------------------
  // -- Options: hourly time slots (07:00-12:00 and 16:00-21:00) ------------------
  // -----------------------------------------------------------------------------

  const timeOptions = useMemo(() => buildTimeOptions(), [])

  // -----------------------------------------------------------------------------
  // -- Handlers: save (builds the create payload, then closes) -------------------
  // -----------------------------------------------------------------------------

  const handleSave = () => {
    if (!form) return
    onCreate({
      idd: form.idd,
      billNo: form.billNo.trim() ? form.billNo.trim() : null,
      idLogin: (user as any)?.idLogin,
      // Honour the selected customer even when it is not in the Work lookup list
      idCustomer: form.idCustomer || resolveDefaultCustomer((user as any)?.idCustomerWork),
      idProducer: 11,
      idDirector: form.idDirector,
      idExecutor: form.idExecutor,
      idHelper: form.idHelper,
      idStatus: form.idStatus,
      idStage: form.idStage,
      workAmount: 0,
      discount: 0,
      cashIN: 0,
      workPaid: 0,
      vatAmount: 0,
      prodAmount: 0,
      work_Exp: 0,
      work_ExpPaid: 0,
      lock: 0,
      finalized: form.finalized,
      dateOrder: form.dateOrder,
      timeOrder: form.timeOrder,
      pending: 0,
      pay: 0,
    })
    onClose()
  }

  // -----------------------------------------------------------------------------
  // -- Render guard --------------------------------------------------------------
  // -----------------------------------------------------------------------------

  if (!form) return null

  // -----------------------------------------------------------------------------
  // -- Render helpers: shared field class + resource name lookup -----------------
  // -----------------------------------------------------------------------------

  // Compact field: minimal inner padding (px-1) + text-sm so a 3-column row fits
  // ~6-7 characters (03/10, 07:00, Shop) instead of 3-4. h-11 keeps the 44px touch target.
  const selectClass = 'w-full h-11 px-1 border border-gray-200 rounded-sm text-sm bg-white'

  const resourceName = (id: number | undefined) =>
    lookupData.allResources.find((r) => r.idResources === id)?.resourceName ?? `#${id ?? ''}`

  return (
    /* Sheet for  Add Work Order (mobile) */
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      {/* Sheet for  Add Work Order (mobile, full-screen flat like TabWorkOrderEditSheet) */}
      <SheetContent
        side="bottom"
        className="top-0 h-full overflow-y-auto border-0 bg-gray-50 px-2 pb-2 pt-2"
      >
        {/* Card for  Sheet header */}
        <SheetHeader className="w-full">
          {/* Sheet for  Add Work Order (title) */}
          <SheetTitle
            className="w-full text-center text-lg font-bold text-gray-900"
          >
            Add Work Order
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
                value={form.idd}
                onChange={(e) => setForm({ ...form, idd: Number(e.target.value) })}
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
                value={form.idDirector}
                onChange={(e) => setForm({ ...form, idDirector: Number(e.target.value) })}
                className={selectClass}
              >
                {lookupData.directors.map((d) => <option key={d.idResources} value={d.idResources}>{d.resourceName}</option>)}
                {!lookupData.directors.some((d) => d.idResources === form.idDirector) && form.idDirector ? (
                  <option value={form.idDirector}>{resourceName(form.idDirector)}</option>
                ) : null}
              </select>
            </div>
            {/* Card for  Finalized field */}
            <div className="flex items-end">
              {/* Label for  Finalized */}
              <label className="flex items-center gap-2 h-11 px-2">
                {/* Checkbox for  Finalized */}
                <input
                  type="checkbox"
                  checked={form.finalized === 1}
                  onChange={(e) => setForm({ ...form, finalized: e.target.checked ? 1 : 0 })}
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
                value={form.idStatus}
                onChange={(e) => setForm({ ...form, idStatus: Number(e.target.value) })}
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
                value={form.idStage}
                onChange={(e) => setForm({ ...form, idStage: Number(e.target.value) })}
                className={selectClass}
              >
                {lookupData.stages.map((s) => <option key={s.idStage} value={s.idStage}>{s.label}</option>)}
              </select>
            </div>
          </div>

          {/* ==================================================================== */}
          {/* Customer — AibComboCustomer (+ create new)                          */}
          {/* ==================================================================== */}
          {/* Card for  Customer row (combobox) */}
          <div className="flex items-center gap-2">
            {/* Card for  Customer combobox */}
            <div className="flex-1 min-w-0">
              {/* AibCombobox for  Customer */}
              <AibComboCustomer
                value={form.idCustomer}
                onChange={(val) => {
                  const selected = customerOptions.find((c) => c.value === val)
                  setForm({ ...form, idCustomer: val, idDirector: selected?.data?.idDirector ?? form.idDirector })
                }}
                options={customerOptions}
                placeholder="Search customer..."
                className="w-full"
                onCreateCustomer={onCreateCustomer}
                openOnFocus={false}
                openOnClick={true}
              />
            </div>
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
                value={form.billNo}
                onChange={(e) => setForm({ ...form, billNo: e.target.value })}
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
                value={numToISODate(form.dateOrder)}
                onChange={(e) => setForm({ ...form, dateOrder: isoDateToNum(e.target.value) })}
                className={selectClass}
              />
            </div>
            {/* Card for  Time Order field */}
            <div>
              {/* Label for  Time Order */}
              <label className="block text-xs font-medium text-gray-500 mb-0.5">Time Order</label>
              {/* Select for  Time Order */}
              <select
                value={numToTimeSelect(form.timeOrder)}
                onChange={(e) => setForm({ ...form, timeOrder: timeSelectToNum(e.target.value) })}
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
                value={form.idExecutor}
                onChange={(e) => setForm({ ...form, idExecutor: Number(e.target.value) })}
                className={selectClass}
              >
                {lookupData.executors.map((d) => <option key={d.idResources} value={d.idResources}>{d.resourceName}</option>)}
                {!lookupData.executors.some((d) => d.idResources === form.idExecutor) && form.idExecutor ? (
                  <option value={form.idExecutor}>{resourceName(form.idExecutor)}</option>
                ) : null}
              </select>
            </div>
            {/* Card for  Helper field */}
            <div>
              {/* Label for  Helper */}
              <label className="block text-xs font-medium text-gray-500 mb-0.5">Helper</label>
              {/* Select for  Helper */}
              <select
                value={form.idHelper}
                onChange={(e) => setForm({ ...form, idHelper: Number(e.target.value) })}
                className={selectClass}
              >
                {helperOptions.map((d) => <option key={d.idResources} value={d.idResources}>{d.resourceName}</option>)}
                {!helperOptions.some((d) => d.idResources === form.idHelper) && form.idHelper ? (
                  <option value={form.idHelper}>{resourceName(form.idHelper)}</option>
                ) : null}
              </select>
            </div>
          </div>

          {/* ==================================================================== */}
          {/* Actions — Cancel | Save Work Order                                   */}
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
            {/* Button for Save Work Order */}
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 h-12 px-4 bg-blue-600 text-white rounded-md text-base font-medium active:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Work Order'}
            </button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}

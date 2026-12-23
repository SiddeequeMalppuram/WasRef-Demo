//#region web/src/features/Work/WorkOrder/Tab/TabWorkOrderCard.tsx
/**
 * TabWorkOrderCard — Single work order card for the mobile card list view.
 * Touch-optimized tap zones (min 44px): Amount tile → sub items sheet, Paid tile → payment sheet,
 * Work Exp tile (double-tap) → combined work products + expenses sheet, Edit icon → edit sheet.
 * Single tap on Date / Director / Status / Stage chip, Customer, Executor or
 * Helper → picker (saves on tap via the matching onChange* callback). Due date / Due time open the
 * merged due sheet (TabWorkOrderDateSheet — OS date picker + time select, saves both fields).
 * Inside the Status and Stage pickers, a DOUBLE-TAP on the header Pencil opens
 * TabWorkOrderStatusSheet / TabWorkOrderStageSheet (add / rename Work statuses and stages).
 * Phone 1 / Phone 2 show the number in a read-only tile whose call icon LEADS (left side) — only
 * that icon hands the number to the Android dialer via the tel: URI (window.location.href); the
 * number itself is not tappable. A WhatsApp icon closes the row after Phone 2 (same line) and
 * opens the customer's WhatsApp chat via wa.me (Phone 2 first, Phone 1 fallback; hidden when
 * neither number is on file). The MapPin button opens the saved
 * customer location in Google Maps; when no location is saved it opens an action sheet with
 * Add location / Cancel options.
 * Replaces the desktop double-click affordances of LapWorkOrderListItem.
 * The card is highlighted (indigo ring + tint) while any of its sheets is open.
 *
 * Hierarchy:
 *   Card root (ring when active)
 *     ├─ Colored accent edges → left vertical strip + bottom horizontal strip
 *     ├─ Header        → chips row (Date | Director | Status | Stage; each single-tappable) 
 *     ├─ Meta row      → MapPin (tap → Google Maps location, or action sheet to add location) + 4 headed columns (Due | Time | Executor | Helper; heading on top, value below, each single-tappable, bold) + Edit button
 *     ├─ Customer      → ID/Customer (customer single-tappable)
 *     ├─ Contact row   → Phone 1 | Phone 2 (call icon dials) | WhatsApp icon after Phone 2 (opens the customer's chat)
 *     └─ Financial grid → Work Exp (WProd + WExp; double-tap) | Amount | Paid | Credit tiles
 *   Chip picker sheet (TabWorkOrderPickSheet) + Customer picker sheet (TabWorkOrderCustomerSheet)
 *   + Due date & time sheet (TabWorkOrderDateSheet) + status / stage lookup sheets
 *   (TabWorkOrderStatusSheet / TabWorkOrderStageSheet, opened from the picker's header Pencil)
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useMemo, useState } from 'react'
import { Pencil, MapPin, Phone } from 'lucide-react'
import type { WorkWorkRow, LookupData } from '../../Work.types'
import { formatDecimal, formatIDDDateShortYY, getDayNameFromIDD } from '@/core/lib/Aib.utils'
import { formatPhone, whatsappHrefOf } from '@/lib/format'
import { AibIconWhatsApp } from '@/core/AibComponents/AibIconWhatsApp'
import { numToTimeSelect, workStatusCardTone } from '../../Work.utils'
import { TabWorkOrderPickSheet } from './TabWorkOrderPickSheet'
import type { TabWorkOrderPickOption } from './TabWorkOrderPickSheet'
import { TabWorkOrderCustomerSheet } from './TabWorkOrderCustomerSheet'
import { TabWorkOrderDateSheet } from './TabWorkOrderDateSheet'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'

// -------------------------------------------------------------------------------
// -- Helpers: phone links --------------------------------------------------------
// -------------------------------------------------------------------------------

// Builds a tel: URI from a stored number (formatPhone output like "+97150 7676 157");
// returns null when the value holds no digits so the tile renders as a static placeholder.
function telHref(raw: string | null | undefined): string | null {
  const number = (raw ?? '').replace(/[^\d+]/g, '')
  return number ? `tel:${number}` : null
}

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface TabWorkOrderCardProps {
  workOrder: WorkWorkRow
  lookupData: LookupData
  onOpenPayments: (workOrderId: number) => void
  onOpenWorkExp: (workOrderId: number) => void
  onOpenSubItems: (workOrderId: number) => void
  isActive?: boolean
  onEdit: () => void
  onChangeDate?: (idWork: number, idd: number) => void
  onChangeStatus?: (idWork: number, idStatus: number) => void
  /** Opens the Work status lookup editor (the Status picker's header Pencil). */
  onEditStatuses?: (currentStatusId: number) => void
  onChangeDirector?: (idWork: number, idDirector: number) => void
  onChangeStage?: (idWork: number, idStage: number) => void
  /** Opens the Work stage lookup editor (the Stage picker's header Pencil). */
  onEditStages?: (currentStageId: number) => void
  onChangeDue?: (idWork: number, dateOrder: number, timeOrder: number) => void
  onChangeExecutor?: (idWork: number, idExecutor: number) => void
  onChangeHelper?: (idWork: number, idHelper: number) => void
  onChangeCustomer?: (idWork: number, idCustomer: number, idDirector?: number | null) => void
  onCreateCustomer?: (firstname: string) => void
  onEditCustomer?: (customerId: number) => void
}

// -------------------------------------------------------------------------------
// -- Types: chip picker field ----------------------------------------------------
// -------------------------------------------------------------------------------

type ChipPickerField =
  | 'date'
  | 'director'
  | 'status'
  | 'stage'
  | 'due'
  | 'executor'
  | 'helper'
  | 'customer'

// -------------------------------------------------------------------------------
// -- TabWorkOrderCard ------------------------------------------------------------
// -------------------------------------------------------------------------------

export function TabWorkOrderCard({
  workOrder,
  lookupData,
  onOpenPayments,
  onOpenWorkExp,
  onOpenSubItems,
  isActive = false,
  onEdit,
  onChangeDate,
  onChangeStatus,
  onEditStatuses,
  onChangeDirector,
  onChangeStage,
  onEditStages,
  onChangeDue,
  onChangeExecutor,
  onChangeHelper,
  onChangeCustomer,
  onCreateCustomer,
  onEditCustomer,
}: TabWorkOrderCardProps) {
  // -----------------------------------------------------------------------------
  // -- Local state: chip picker sheet (chips / customer) -------------------------
  // -----------------------------------------------------------------------------

  const [pickerField, setPickerField] = useState<ChipPickerField | null>(null)

  // Local state for the "add location" action sheet (shown when the MapPin is tapped
  // and the customer has no saved lat/lng).
  const [locationSheetOpen, setLocationSheetOpen] = useState(false)

  // -----------------------------------------------------------------------------
  // -- Derived labels: customer --------------------------------------------------
  // -----------------------------------------------------------------------------

  const customerLabel = useMemo(() => {
    const found = lookupData.workCustomers.find((c) => c.idCustomer === workOrder.idCustomer)
    const name = found?.customerName ?? (workOrder as any).customerName
    return name ? `${name} - ${workOrder.idCustomer}` : `Customer #${workOrder.idCustomer}`
  }, [lookupData.workCustomers, workOrder])

  const customerName = useMemo(() => {
    const found = lookupData.workCustomers.find((c) => c.idCustomer === workOrder.idCustomer)
    return found?.customerName ?? (workOrder as any).customerName ?? ''
  }, [lookupData.workCustomers, workOrder])

  // Contact details for the Phone 1 | Phone 2 + MapPin row.
  const customerContact = useMemo(() => {
    const found = lookupData.workCustomers.find((c) => c.idCustomer === workOrder.idCustomer)
    return {
      phone1: found?.phone1 ?? null,
      phone2: found?.phone2 ?? null,
      locLatitude: found?.locLatitude ?? null,
      locLongitude: found?.locLongitude ?? null,
    }
  }, [lookupData.workCustomers, workOrder])

  // Google Maps search URL for the saved customer location (lat,lng).
  const locationHref = useMemo(() => {
    const lat = String(customerContact.locLatitude ?? '').trim()
    const lng = String(customerContact.locLongitude ?? '').trim()
    return lat && lng ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lat)},${encodeURIComponent(lng)}` : null
  }, [customerContact])

  // WhatsApp chat deep link for the customer: bound to Phone 2 (the slot the icon follows)
  // with a Phone 1 fallback; null hides the icon when neither number is on file.
  const whatsappHref = useMemo(
    () => whatsappHrefOf(customerContact.phone2 || customerContact.phone1),
    [customerContact]
  )

  // -----------------------------------------------------------------------------
  // -- Derived labels: resources (Director / Executor / Helper) ------------------
  // -----------------------------------------------------------------------------

  const directorName = useMemo(() => {
    const found = lookupData.allResources.find((r) => r.idResources === workOrder.idDirector)
    return found?.resourceName ?? `#${workOrder.idDirector}`
  }, [lookupData.allResources, workOrder])

  const executorName = useMemo(() => {
    const found = lookupData.allResources.find((r) => r.idResources === workOrder.idExecutor)
    return found?.resourceName ?? `#${workOrder.idExecutor}`
  }, [lookupData.allResources, workOrder])

  const helperName = useMemo(() => {
    const found = lookupData.allResources.find((r) => r.idResources === workOrder.idHelper)
    return found?.resourceName ?? `#${workOrder.idHelper}`
  }, [lookupData.allResources, workOrder])

  // -----------------------------------------------------------------------------
  // -- Derived labels: status / stage --------------------------------------------
  // -----------------------------------------------------------------------------

  const statusLabel = useMemo(
    () => lookupData.statuses.find((s) => s.idStatus === workOrder.idStatus)?.label ?? `#${workOrder.idStatus}`,
    [lookupData.statuses, workOrder]
  )

  const stageLabel = useMemo(
    () => lookupData.stages.find((s) => s.idStage === workOrder.idStage)?.label ?? `#${workOrder.idStage}`,
    [lookupData.stages, workOrder]
  )

  // Very light card tint + border driven by the Work status label (falls back to white
  // for custom statuses — Work_Status is a user-editable lookup).
  const statusTone = useMemo(() => workStatusCardTone(statusLabel), [statusLabel])

  // -----------------------------------------------------------------------------
  // -- Credit (Amount - Paid, or stored workCredit when present) -----------------
  // -----------------------------------------------------------------------------

  const credit = workOrder.workCredit ?? ((workOrder.workAmount ?? 0) - (workOrder.workPaid ?? 0))
  const hasCredit = credit > 0

  // -----------------------------------------------------------------------------
  // -- Chip picker config (title / tone / options / current value) ---------------
  // -----------------------------------------------------------------------------

  // Keep the sheet mounted when closed so its exit animation plays; the closed
  // state renders the Status config (harmless — nothing is visible).
  const activeField: ChipPickerField = pickerField ?? 'status'

  const pickerConfig = useMemo<{
    title: string
    tone: 'sky' | 'indigo' | 'violet' | 'slate'
    options: TabWorkOrderPickOption[]
    currentValue: number
  }>(() => {
    // Date list shared by the order date (IDD) and the due date.
    // "DD/MM/YY  Ddd" — Work_IDMainFinal.WDay is the raw IDDate, not a day name, so the
    // weekday is derived from the IDDate itself (Chinese-calendar-safe Monday-first order
    // is irrelevant here: the label only needs to read like `24/11/26  Tue`).
    const dateOptions = (current: number, currentLabel: string): TabWorkOrderPickOption[] => {
      const options: TabWorkOrderPickOption[] = lookupData.idMain.map((d) => ({
        value: d.IDDate,
        label: `${formatIDDDateShortYY(d.IDDate)}  ${getDayNameFromIDD(d.IDDate).slice(0, 3)}`,
      }))
      if (current && !options.some((o) => o.value === current)) {
        options.push({ value: current, label: currentLabel })
      }
      return options
    }

    // Executor / Helper share the same resource list; current value is appended
    // when it is not flagged as an executor.
    const resourceOptions = (current: number, currentLabel: string): TabWorkOrderPickOption[] => {
      const options: TabWorkOrderPickOption[] = lookupData.executors.map((r) => ({
        value: r.idResources,
        label: r.resourceName,
      }))
      if (current && !options.some((o) => o.value === current)) {
        options.push({ value: current, label: currentLabel })
      }
      return options
    }

    if (activeField === 'date') {
      return {
        title: 'Date',
        tone: 'indigo',
        // Same "DD/MM/YY  Ddd" shape as the list, so an out-of-range current date looks identical.
        options: dateOptions(
          workOrder.idd,
          `${formatIDDDateShortYY(workOrder.idd)}  ${getDayNameFromIDD(workOrder.idd).slice(0, 3)}`
        ),
        currentValue: workOrder.idd,
      }
    }
    if (activeField === 'executor') {
      return {
        title: 'Executor',
        tone: 'slate',
        options: resourceOptions(workOrder.idExecutor, executorName),
        currentValue: workOrder.idExecutor,
      }
    }
    if (activeField === 'helper') {
      return {
        title: 'Helper',
        tone: 'slate',
        options: resourceOptions(workOrder.idHelper, helperName),
        currentValue: workOrder.idHelper,
      }
    }
    if (activeField === 'director') {
      const options: TabWorkOrderPickOption[] = lookupData.directors.map((d) => ({
        value: d.idResources,
        label: d.resourceName,
      }))
      if (workOrder.idDirector && !options.some((o) => o.value === workOrder.idDirector)) {
        options.push({ value: workOrder.idDirector, label: directorName })
      }
      return { title: 'Director', tone: 'indigo', options, currentValue: workOrder.idDirector }
    }
    if (activeField === 'stage') {
      const options: TabWorkOrderPickOption[] = lookupData.stages.map((s) => ({
        value: s.idStage,
        label: s.label,
      }))
      if (workOrder.idStage && !options.some((o) => o.value === workOrder.idStage)) {
        options.push({ value: workOrder.idStage, label: stageLabel })
      }
      return { title: 'Stage', tone: 'violet', options, currentValue: workOrder.idStage }
    }
    // Status — also the fallback while the customer sheet is open (nothing visible).
    const options: TabWorkOrderPickOption[] = lookupData.statuses.map((s) => ({
      value: s.idStatus,
      label: s.label,
    }))
    if (workOrder.idStatus && !options.some((o) => o.value === workOrder.idStatus)) {
      options.push({ value: workOrder.idStatus, label: statusLabel })
    }
    return { title: 'Status', tone: 'sky', options, currentValue: workOrder.idStatus }
  }, [
    activeField,
    lookupData,
    workOrder,
    directorName,
    executorName,
    helperName,
    stageLabel,
    statusLabel,
  ])

  // -----------------------------------------------------------------------------
  // -- Handler: selected value routes to the matching onChange* callback ---------
  // -----------------------------------------------------------------------------

  const handlePickValue = (value: number) => {
    if (activeField === 'date') onChangeDate?.(workOrder.idWork, value)
    else if (activeField === 'director') onChangeDirector?.(workOrder.idWork, value)
    else if (activeField === 'status') onChangeStatus?.(workOrder.idWork, value)
    else if (activeField === 'stage') onChangeStage?.(workOrder.idWork, value)
    else if (activeField === 'executor') onChangeExecutor?.(workOrder.idWork, value)
    else if (activeField === 'helper') onChangeHelper?.(workOrder.idWork, value)
  }

  return (
    /* Card for  Work Order (root; status-tinted very light bg, indigo ring + tint while any sheet is open) */
    <div
      className={`group relative overflow-hidden rounded-2xl border shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${statusTone.card} ${
        isActive ? 'border-indigo-300 ring-2 ring-indigo-100' : statusTone.border
      }`}
    >
      {/* Card for  Colored accent edge (left) */}
      <div className="absolute inset-y-0 left-0 w-1 bg-linear-to-b from-indigo-500 to-violet-400" />

      {/* Card for  Colored accent edge (bottom) */}
      <div className="absolute inset-x-0 bottom-0 z-10 h-1.5 bg-linear-to-r from-indigo-500 via-sky-400 to-violet-400" />

      {/* ======================================================================== */}
      {/* Header — chips row (Date | Director | Status | Stage)                    */}
      {/* ======================================================================== */}
      <div className="flex items-stretch border-0 border-slate-300 from-indigo-50/50 via-white to-sky-50/40">
        {/* Card for  Work Order Info */}
        <div className="min-h-3 min-w-0 flex-1 py-0.5 pl-0.5 pr-1 text-left">

          {/* ======================================================================== */}
          {/* Chips row — Date | Director | Status | Stage (same line)                */}
          {/* ======================================================================== */}
          <div className="mb-0.5 grid grid-cols-[auto_1fr_1fr_1fr] items-stretch py-1 gap-1 border border-b-card-foreground bg-mist-300 text-[13px] leading-tight">
            {/* Button for  Date chip (single tap opens the date picker; title = full day name + DD/MM/YY) */}
            <button
              type="button"
              onClick={() => { if (onChangeDate) setPickerField('date') }}
              title={`${getDayNameFromIDD(workOrder.idd)} ${formatIDDDateShortYY(workOrder.idd)} — tap to change`}
              aria-label={`Change order date, currently ${getDayNameFromIDD(workOrder.idd)} ${formatIDDDateShortYY(workOrder.idd)}`}
              className="work-order-chip-rounded work-order-chip-padded flex min-w-0 cursor-pointer touch-manipulation select-none items-center justify-center border border-indigo-200 bg-indigo-50 px-1 py-1 font-semibold text-indigo-700 transition-colors active:bg-indigo-100"
            >
              {/* Day + full DD/MM/YY — the Date column is sized to its content (auto) so the
                  year fits without truncating; Director / Status / Stage share the free width */}
              <span className="truncate whitespace-nowrap">
                {getDayNameFromIDD(workOrder.idd).slice(0, 3)} {formatIDDDateShortYY(workOrder.idd)}
              </span>
            </button>
            {/* Button for  Director chip (single tap opens the director picker) */}
            <button
              type="button"
              onClick={() => { if (onChangeDirector) setPickerField('director') }}
              title={`Director: ${directorName} — tap to change`}
              aria-label={`Change director, currently ${directorName}`}
              className="work-order-chip-rounded work-order-chip-padded flex min-w-0 cursor-pointer touch-manipulation select-none items-center justify-center border border-slate-200 bg-slate-50 px-1 py-1 font-semibold text-slate-700 transition-colors active:bg-slate-100"
            >
              {/* Director name without the "Dir:" prefix — the label is on the filter column above */}
              <span className="truncate">{directorName}</span>
            </button>
            {/* Button for  Status chip (single tap opens the status picker; strongest of the soft tones) */}
            <button
              type="button"
              onClick={() => { if (onChangeStatus) setPickerField('status') }}
              title={`Status: ${statusLabel} — tap to change`}
              aria-label={`Change status, currently ${statusLabel}`}
              className="work-order-chip-rounded work-order-chip-padded flex min-w-0 cursor-pointer touch-manipulation select-none items-center justify-center border border-sky-200 bg-sky-50 px-1 py-1 font-semibold text-sky-700 transition-colors active:bg-sky-100"
            >
              <span className="truncate">{statusLabel}</span>
            </button>
            {/* Button for  Stage chip (single tap opens the stage picker; lighter tone than Status) */}
            <button
              type="button"
              onClick={() => { if (onChangeStage) setPickerField('stage') }}
              title={`Stage: ${stageLabel} — tap to change`}
              aria-label={`Change stage, currently ${stageLabel}`}
              className="work-order-chip-rounded work-order-chip-padded flex min-w-0 cursor-pointer touch-manipulation select-none items-center justify-center border border-violet-200 bg-violet-50 px-1 py-1 font-semibold text-violet-700 transition-colors active:bg-violet-100"
            >
              <span className="truncate">{stageLabel}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ======================================================================== */}
      {/* Meta row — MapPin + Due | Time | Executor | Helper (heading on top) + Edit */}
      {/* ======================================================================== */}
      <div className="flex items-center gap-2 px-1 py-1 text-[13px]">
        {/* Button for  Customer location (Google Maps when saved, add-location action sheet when not) */}
        {locationHref ? (
          <button
            type="button"
            onClick={() => window.open(locationHref, '_blank', 'noopener,noreferrer')}
            title="Open saved customer location on Google Maps"
            aria-label="Open customer location"
            className="-my-1 flex min-h-7 min-w-7 shrink-0 items-center justify-center rounded-full bg-green-600 text-white shadow-sm transition-colors hover:bg-green-700 active:bg-green-800"
          >
            {/* Icon for  Customer location */}
            <MapPin className="h-4 w-4 shrink-0" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setLocationSheetOpen(true)}
            title="No saved location — tap to add customer location"
            aria-label="Add customer location"
            className="-my-1 flex min-h-7 min-w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-violet-200 bg-violet-50 text-violet-600 shadow-sm transition-colors hover:bg-violet-100 active:bg-violet-200 touch-manipulation"
          >
            {/* Icon for  Add customer location */}
            <MapPin className="h-4 w-4 shrink-0" />
          </button>
        )}
        {/* Card for  Due date | Due time | Executor | Helper (auto/auto/1fr/1fr so names get the free width) */}
        <div className="grid min-w-0 flex-1 grid-cols-[auto_auto_1fr_1fr] items-start gap-3 text-center font-semibold">
          {/* Card for  Due date column (heading on top, value below; single tap opens the merged due date & time sheet) */}
          <div
            onClick={() => { if (onChangeDue) setPickerField('due') }}
            title={
              workOrder.dateOrder
                ? `Due date: ${formatIDDDateShortYY(workOrder.dateOrder)} — tap to change`
                : 'Set due date (tap)'
            }
            className="flex min-w-0 cursor-pointer touch-manipulation select-none flex-col items-center gap-0.5"
          >
            {/* Label for  Due date heading (amber — matches the Work Exp tile) */}
            <span className="text-[10px] font-bold uppercase leading-none tracking-wide text-amber-500">Due</span>
            {/* Label for  Due date value (full DD/MM/YY — the column is `auto` so the year fits) */}
            <span className="min-w-0 truncate text-emerald-700">
              {workOrder.dateOrder ? formatIDDDateShortYY(workOrder.dateOrder) : '—'}
            </span>
          </div>
          {/* Card for  Due time column (heading on top, value below; single tap opens the merged due date & time sheet) */}
          <div
            onClick={() => { if (onChangeDue) setPickerField('due') }}
            title={
              workOrder.timeOrder
                ? `Due time: ${numToTimeSelect(workOrder.timeOrder)} — tap to change`
                : 'Set due time (tap)'
            }
            className="flex min-w-0 cursor-pointer touch-manipulation select-none flex-col items-center gap-0.5"
          >
            {/* Label for  Due time heading */}
            <span className="text-[10px] font-bold uppercase leading-none tracking-wide text-sky-500">Time</span>
            {/* Label for  Due time value */}
            <span className="min-w-0 truncate text-sky-600">
              {workOrder.timeOrder ? numToTimeSelect(workOrder.timeOrder) : '--:--'}
            </span>
          </div>
          {/* Card for  Executor column (heading on top, value below; single tap opens the executor picker) */}
          <div
            onClick={() => { if (onChangeExecutor) setPickerField('executor') }}
            title={`Executor: ${executorName} — tap to change`}
            className="flex min-w-0 cursor-pointer touch-manipulation select-none flex-col items-center gap-0.5"
          >
            {/* Label for  Executor heading */}
            <span className="text-[10px] font-bold uppercase leading-none tracking-wide text-slate-400">Executor</span>
            {/* Label for  Executor value */}
            <span className="min-w-0 truncate text-slate-700">{executorName}</span>
          </div>
          {/* Card for  Helper column (heading on top, value below; single tap opens the helper picker) */}
          <div
            onClick={() => { if (onChangeHelper) setPickerField('helper') }}
            title={`Helper: ${helperName} — tap to change`}
            className="flex min-w-0 cursor-pointer touch-manipulation select-none flex-col items-center gap-0.5"
          >
            {/* Label for  Helper heading */}
            <span className="text-[10px] font-bold uppercase leading-none tracking-wide text-slate-400">Helper</span>
            {/* Label for  Helper value */}
            <span className="min-w-0 truncate text-slate-700">{helperName}</span>
          </div>
        </div>
        {/* Button for Edit Work Order (ends the meta row; -my-1 keeps the compact row height) */}
        <button
          onClick={onEdit}
          aria-label="Edit work order"
          className="-my-1 flex min-h-7 min-w-7 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-indigo-600 active:bg-indigo-100"
        >
          <Pencil className="h-5 w-5" />
        </button>
      </div>

      {/* ======================================================================== */}
      {/* Customer — Work Order ID badge + customer name (single tap opens picker)  */}
      {/* ======================================================================== */}
      {/* Card for  Work Order ID + Customer */}
      <div className="flex min-w-0 items-center gap-2 px-2 pb-1.5 text-[13px]">
        {/* Label for  Work Order ID badge */}
        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[13px] font-bold tabular-nums text-slate-600 ring-1 ring-slate-200">
          ID {workOrder.idWork}
        </span>
        {/* Label for  Customer (name - id, or Customer #id fallback; single tap opens the customer picker) */}
        <span
          onClick={() => { if (onChangeCustomer) setPickerField('customer') }}
          title={`Customer: ${customerLabel} — tap to change`}
          className="min-w-0 cursor-pointer truncate touch-manipulation select-none text-[13px] font-semibold text-slate-900"
        >
          {customerLabel}
        </span>
      </div>

      {/* ======================================================================== */}
      {/* Contact row — Phone 1 | Phone 2 (number is display-only, only the call icon dials) */}
      {/* + WhatsApp icon closing the row after Phone 2 (opens the customer's chat)          */}
      {/* ======================================================================== */}
      <div className={`grid gap-1 px-2 pb-1.5 text-[12px] leading-tight tabular-nums ${whatsappHref ? 'grid-cols-[1fr_1fr_auto]' : 'grid-cols-2'}`}>
        {[customerContact.phone1, customerContact.phone2].map((rawPhone, index) => {
          // Display the canonical UAE form (+97150 7676 157) even when the stored
          // row still holds a legacy/imported spacing variant.
          const phone = rawPhone ? formatPhone(rawPhone) : rawPhone
          const href = telHref(rawPhone)
          // Soft tile tone per phone so the number stays readable next to the solid call icon.
          const tone = index === 0
            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
            : 'border-sky-200 bg-sky-50 text-sky-700'
          // Solid tone for the call icon itself: emerald for Phone 1, sky for Phone 2.
          const iconTone = index === 0
            ? 'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800'
            : 'bg-sky-600 hover:bg-sky-700 active:bg-sky-800'
          return (
            /* Card for  Phone {index + 1} tile (call icon on the left; tapping the number does not dial) */
            <div
              key={index}
              title={href ? `Phone ${index + 1}: ${phone}` : `Phone ${index + 1}: not on file`}
              className={`flex min-h-7.5 min-w-0 items-center gap-0.5 rounded-md border pl-0.5 pr-1.5 font-semibold ${tone}`}
            >
              {/* Button for  Call Phone {index + 1} (leads the tile; only the icon hands the number to the dialer) */}
              {href ? (
                <button
                  type="button"
                  onClick={() => { window.location.href = href }}
                  title={`Call Phone ${index + 1}: ${phone}`}
                  aria-label={`Call Phone ${index + 1}`}
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded text-white shadow-sm transition-colors ${iconTone}`}
                >
                  {/* Icon for  Call Phone {index + 1} */}
                  <Phone className="h-3 w-3 shrink-0" />
                </button>
              ) : (
                /* Label for  Phone {index + 1} call icon (disabled — no number on file) */
                <span
                  aria-hidden="true"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-slate-200 bg-slate-100 text-slate-300"
                >
                  {/* Icon for  Call Phone {index + 1} (disabled) */}
                  <Phone className="h-3 w-3 shrink-0" />
                </span>
              )}
              {/* Label for  Phone {index + 1} number (display only; `phone-number-tail` clips from the
                  start so the last digits stay visible, `dir="ltr"` keeps the "+" leading) */}
              <span className="phone-number-tail min-w-0 flex-1"><span dir="ltr">{phone || '—'}</span></span>
            </div>
          )
        })}
        {/* Button for  WhatsApp customer (closes the row after Phone 2; opens the customer's WhatsApp chat via wa.me) */}
        {whatsappHref ? (
          <button
            type="button"
            onClick={() => window.open(whatsappHref, '_blank', 'noopener,noreferrer')}
            title="Open customer in WhatsApp"
            aria-label="Open customer in WhatsApp"
            className="flex min-h-7.5 w-8 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-md bg-green-600 text-white shadow-sm transition-colors hover:bg-green-700 active:bg-green-800"
          >
            {/* Icon for  WhatsApp customer */}
            <AibIconWhatsApp className="h-4.5 w-4.5 shrink-0" />
          </button>
        ) : null}
      </div>

      {/* ======================================================================== */}
      {/* Financial grid — Work Exp | Amount | Paid | Credit (transparent so the status tint shows) */}
      {/* ======================================================================== */}
      <div className="grid grid-cols-4 divide-x divide-slate-100 border-t border-slate-100 bg-transparent text-sm">
        {/* Card for  Work Exp (WProd + WExp; double-tap opens the combined products + expenses sheet) */}
        <div
          onDoubleClick={() => onOpenWorkExp(workOrder.idWork)}
          title={`Work Exp: WProd ${formatDecimal(workOrder.prodAmount ?? 0)} + WExp ${formatDecimal(workOrder.work_Exp ?? 0)} — double-tap to edit`}
          className="flex min-h-11.5 cursor-pointer touch-manipulation select-none flex-col items-center justify-center border-t-2 border-t-amber-400 px-1 py-1.5 tabular-nums transition-colors hover:bg-amber-50 active:bg-amber-100"
        >
          {/* Label for  Work Exp tile caption */}
          <span className="text-[10px] font-bold uppercase tracking-wide text-amber-600">Work Exp</span>
          {/* Full value, no truncate — summed WProd + WExp fits every realistic amount in the tile */}
          <span className="whitespace-nowrap text-[13px] font-bold text-slate-900">
            {formatDecimal((workOrder.prodAmount ?? 0) + (workOrder.work_Exp ?? 0))}
          </span>
        </div>

        {/* Button for Amount (open sub items sheet) */}
        <button
          onClick={() => onOpenSubItems(workOrder.idWork)}
          className="flex min-h-11.5 flex-col items-center justify-center border-t-2 border-t-blue-400 px-1 py-1.5 tabular-nums transition-colors hover:bg-blue-50 active:bg-blue-100"
          title="Open Sub Items"
        >
          {/* Label for  Amount tile caption */}
          <span className="text-[10px] font-bold uppercase tracking-wide text-blue-600">Amount</span>
          {/* Full value, no truncate — 14px tabular-nums fits every realistic amount in the tile */}
          <span className="whitespace-nowrap text-[13px] font-bold text-slate-900">
            {formatDecimal(workOrder.workAmount ?? 0)}
          </span>
        </button>

        {/* Button for Paid (open payment sheet) */}
        <button
          onClick={() => onOpenPayments(workOrder.idWork)}
          className="flex min-h-11.5 flex-col items-center justify-center border-t-2 border-t-emerald-400 px-1 py-1.5 tabular-nums transition-colors hover:bg-emerald-50 active:bg-emerald-100"
          title="Open Payments"
        >
          {/* Label for  Paid tile caption */}
          <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-600">Paid</span>
          {/* Full value, no truncate — 14px tabular-nums fits every realistic amount in the tile */}
          <span className="whitespace-nowrap text-[14px] font-bold text-slate-900">
            {formatDecimal(workOrder.workPaid ?? 0)}
          </span>
        </button>

        {/* Card for  Credit (rose when unpaid balance, emerald when settled) */}
        <div
          className={`flex min-h-11.5 flex-col items-center justify-center border-t-2 px-1 py-1.5 tabular-nums ${
            hasCredit ? 'border-t-rose-400' : 'border-t-emerald-400'
          }`}
        >
          {/* Label for  Credit tile caption */}
          <span
            className={`text-[10px] font-bold uppercase tracking-wide ${hasCredit ? 'text-rose-600' : 'text-emerald-600'}`}
          >
            Credit
          </span>
          {/* Full value, no truncate — 14px tabular-nums fits every realistic amount in the tile */}
          <span className={`whitespace-nowrap text-[14px] font-bold ${hasCredit ? 'text-rose-600' : 'text-emerald-600'}`}>
            {formatDecimal(credit)}
          </span>
        </div>
      </div>

      {/* ======================================================================== */}
      {/* Sheets — picker + customer + due date & time                            */}
      {/* ======================================================================== */}
      {/* Sheet for  Chip picker (Date / Director / Status / Stage / Due time / Exec / Help) */}
      <TabWorkOrderPickSheet
        isOpen={pickerField !== null && pickerField !== 'customer' && pickerField !== 'due'}
        onClose={() => setPickerField(null)}
        title={pickerConfig.title}
        workOrderId={workOrder.idWork}
        subtitle={customerLabel}
        options={pickerConfig.options}
        currentValue={pickerConfig.currentValue}
        tone={pickerConfig.tone}
        onSelect={handlePickValue}
        onEditLookup={
          activeField === 'status' && onEditStatuses
            ? () => {
                // Double-tap on the Status picker's header Pencil → Work status lookup editor
                setPickerField(null)
                onEditStatuses(workOrder.idStatus)
              }
            : activeField === 'stage' && onEditStages
              ? () => {
                  // Double-tap on the Stage picker's header Pencil → Work stage lookup editor
                  setPickerField(null)
                  onEditStages(workOrder.idStage)
                }
              : undefined
        }
      />

      {/* Sheet for  Customer picker (single tap on the Customer label) */}
      <TabWorkOrderCustomerSheet
        isOpen={pickerField === 'customer'}
        onClose={() => setPickerField(null)}
        workOrderId={workOrder.idWork}
        customers={lookupData.workCustomers}
        currentCustomerId={workOrder.idCustomer}
        currentCustomerName={customerLabel}
        onSelectCustomer={(idCustomer, idDirector) => onChangeCustomer?.(workOrder.idWork, idCustomer, idDirector)}
        onCreateCustomer={onCreateCustomer}
        onEditCustomer={onEditCustomer}
      />

      {/* Sheet for  Due date & time picker (single tap on the Due date or Due time label) */}
      <TabWorkOrderDateSheet
        isOpen={pickerField === 'due'}
        onClose={() => setPickerField(null)}
        workOrderId={workOrder.idWork}
        customerName={customerName}
        initialValue={workOrder.dateOrder}
        initialTime={workOrder.timeOrder}
        onSave={(dateOrder, timeOrder) => onChangeDue?.(workOrder.idWork, dateOrder, timeOrder)}
      />

      {/* Sheet for  Add location action (shown when MapPin is tapped with no saved lat/lng) */}
      <Sheet open={locationSheetOpen} onOpenChange={(open) => setLocationSheetOpen(open)}>
        <SheetContent side="bottom" className="rounded-t-lg px-4 pb-6 pt-3">
          {/* Sheet for  Add location (title) */}
          <SheetHeader>
            <SheetTitle className="text-center text-base">Add customer location</SheetTitle>
          </SheetHeader>
          {/* Card for  Add location action sheet body */}
          <div className="mt-4 space-y-3">
            {/* Label for  Add location description */}
            <p className="text-center text-sm text-slate-600">
              No saved location for this customer.
            </p>
            {/* Button for  Add location (opens the customer editor) */}
            <button
              type="button"
              onClick={() => {
                setLocationSheetOpen(false)
                onEditCustomer?.(workOrder.idCustomer)
              }}
              className="w-full rounded-lg bg-violet-600 px-4 py-3 text-base font-semibold text-white shadow-sm transition-colors hover:bg-violet-700 active:bg-violet-800"
            >
              Add location
            </button>
            {/* Button for  Cancel (closes the action sheet) */}
            <button
              type="button"
              onClick={() => setLocationSheetOpen(false)}
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-base font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 active:bg-slate-100"
            >
              Cancel
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}

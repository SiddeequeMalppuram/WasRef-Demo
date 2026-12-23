//#region web/src/features/Work/WorkOrder/Tab/TabWorkOrderDateSheet.tsx
/**
 * TabWorkOrderDateSheet — Bottom sheet due date + due time picker for a work order on mobile.
 * Opened by double-tapping the Due date or Due time on TabWorkOrderCard.
 * Uses the OS date picker (`<input type="date">`) + a native time-slot select
 * (buildTimeOptions, 07:00-12:00 and 16:00-21:00) and saves both fields on Save
 * (parent handleInlineSave → updateWorkWork); empty date clears the due date,
 * --:-- clears the due time.
 *
 * Hierarchy:
 *   Sheet (bottom, indigo tint)
 *     ├─ Header   → "Due Date & Time" heading + "ID : <id> - <customerName>" subheading
 *     ├─ Input    → native date picker (YYYY-MM-DD)
 *     ├─ Select   → due time slots + --:-- clear
 *     └─ Actions  → Cancel | Save
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { buildTimeOptions, isoDateToNum, numToISODate, numToTimeSelect, timeSelectToNum } from '../../Work.utils'

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface TabWorkOrderDateSheetProps {
  isOpen: boolean
  onClose: () => void
  workOrderId: number | null
  customerName?: string
  initialValue: number
  initialTime: number
  onSave: (dateOrder: number, timeOrder: number) => void
}

// -------------------------------------------------------------------------------
// -- TabWorkOrderDateSheet -------------------------------------------------------
// -------------------------------------------------------------------------------

export function TabWorkOrderDateSheet({
  isOpen,
  onClose,
  workOrderId,
  customerName = '',
  initialValue,
  initialTime,
  onSave,
}: TabWorkOrderDateSheetProps) {
  // -----------------------------------------------------------------------------
  // -- Local state: draft date + time (reset each time the sheet opens) ---------
  // -----------------------------------------------------------------------------

  const [dateValue, setDateValue] = useState('')
  const [timeValue, setTimeValue] = useState('')

  useEffect(() => {
    if (isOpen) {
      setDateValue(numToISODate(initialValue))
      setTimeValue(numToTimeSelect(initialTime))
    }
  }, [isOpen, initialValue, initialTime])

  const hasChanges =
    dateValue !== numToISODate(initialValue) || timeValue !== numToTimeSelect(initialTime)

  // -----------------------------------------------------------------------------
  // -- Options: hourly time slots (07:00-12:00 and 16:00-21:00) -----------------
  // -----------------------------------------------------------------------------

  const timeOptions = useMemo(() => buildTimeOptions(), [])

  // -----------------------------------------------------------------------------
  // -- Handlers: save both fields as YYYYMMDD / HHMM00 (empty clears) -----------
  // -----------------------------------------------------------------------------

  const handleSave = () => {
    onSave(isoDateToNum(dateValue), timeSelectToNum(timeValue))
    onClose()
  }

  return (
    /* Sheet for  Change Due Date & Time (mobile) */
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent side="bottom" className="rounded-t-lg px-4 pb-6 pt-2 bg-indigo-50">
        {/* ======================================================================== */}
        {/* Header — title + work/customer subheading                               */}
        {/* ======================================================================== */}
        {/* Card for  Sheet header */}
        <SheetHeader className="w-full">
          {/* Sheet for  Change Due Date & Time (heading + work/customer subheading) */}
          <SheetTitle className="w-full text-center text-lg font-bold text-indigo-800">
            Due Date &amp; Time
          </SheetTitle>
          {/* Subheading for  Work id + Customer name */}
          <p className="mx-auto w-fit rounded-full bg-indigo-100 px-3 py-0.5 text-sm font-medium text-indigo-700">
            {workOrderId ? `ID : ${workOrderId}` : ''}{customerName ? ` - ${customerName}` : ''}
          </p>
        </SheetHeader>

        {/* ======================================================================== */}
        {/* Date — native OS date picker (YYYY-MM-DD)                               */}
        {/* ======================================================================== */}
        {/* Card for  Date picker */}
        <div className="mt-3">
          {/* Label for  Due Date */}
          <label className="block text-[13px] font-medium text-gray-500 mb-0.5">Pick date</label>
          {/* Input for  Due Date (native OS date picker) */}
          <input
            type="date"
            value={dateValue}
            onChange={(e) => setDateValue(e.target.value)}
            className="w-full h-12 rounded-md border border-slate-300 bg-white px-3 text-base text-slate-900"
          />
          {/* Label for  Clear hint */}
          <p className="mt-1 text-[13px] text-slate-500">Leave empty and Save to clear the due date.</p>
        </div>

        {/* ======================================================================== */}
        {/* Time — hourly slots + --:-- clear                                       */}
        {/* ======================================================================== */}
        {/* Card for  Time picker */}
        <div className="mt-3">
          {/* Label for  Due Time */}
          <label className="block text-[13px] font-medium text-gray-500 mb-0.5">Pick time</label>
          {/* Select for  Due Time (hourly slots + clear) */}
          <select
            value={timeValue}
            onChange={(e) => setTimeValue(e.target.value)}
            className="w-full h-12 rounded-md border border-slate-300 bg-white px-3 text-base text-slate-900"
          >
            <option value="">--:--</option>
            {timeOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          {/* Label for  Clear hint */}
          <p className="mt-1 text-[13px] text-slate-500">Choose --:-- and Save to clear the due time.</p>
        </div>

        {/* ======================================================================== */}
        {/* Actions — cancel | save                                                 */}
        {/* ======================================================================== */}
        {/* Card for  Actions (Cancel | Save) */}
        <div className="mt-3 flex gap-2">
          {/* Button for  Cancel */}
          <button
            onClick={onClose}
            className="h-12 flex-1 rounded-md border border-slate-300 bg-white text-base text-slate-700 transition-colors active:bg-slate-100"
          >
            Cancel
          </button>
          {/* Button for  Save */}
          <button
            onClick={handleSave}
            disabled={!hasChanges}
            className="h-12 flex-1 rounded-md bg-indigo-600 text-base font-medium text-white transition-colors active:bg-indigo-700 disabled:opacity-50"
          >
            Save
          </button>
        </div>
      </SheetContent>
    </Sheet>
  )
}

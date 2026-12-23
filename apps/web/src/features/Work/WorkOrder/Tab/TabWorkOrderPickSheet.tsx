//#region web/src/features/Work/WorkOrder/Tab/TabWorkOrderPickSheet.tsx
/**
 * TabWorkOrderPickSheet — Bottom sheet value picker for the work order card values.
 * Opened by single-tapping a card value on TabWorkOrderCard: Date / Director / Status / Stage
 * chips, Due date, Due time, Executor or Helper (Customer uses TabWorkOrderCustomerSheet).
 * Tapping an option saves immediately (parent handleInlineSave → updateWorkWork)
 * and closes the sheet; failures surface through the parent error banner.
 * `onEditLookup` (Status only today) adds a Pencil to the LEFT of the title that opens the
 * lookup editor for the current list. The Pencil is a DOUBLE-TAP target: a single tap is a
 * deliberate no-op so the edit action can't fire while the operator scrolls/taps options.
 *
 * Hierarchy:
 *   Sheet (bottom, max 92vh, scrollable, tone tint)
 *     ├─ Header   → Pencil when onEditLookup (double-tap) + "<Title> — Work #<id>" + customer name
 *     ├─ Options  → option buttons (current = ring + check)
 *     └─ Actions  → Cancel
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useRef } from 'react'
import { Check, Pencil } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'

// -------------------------------------------------------------------------------
// -- Constants ------------------------------------------------------------------
// -------------------------------------------------------------------------------

// Window in which a second tap on the header Pencil counts as a double-tap.
const EDIT_LOOKUP_DOUBLE_TAP_MS = 400

// -------------------------------------------------------------------------------
// -- Types ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

export interface TabWorkOrderPickOption {
  value: number
  label: string
}

type PickTone = 'sky' | 'indigo' | 'violet' | 'slate'

interface TabWorkOrderPickSheetProps {
  isOpen: boolean
  onClose: () => void
  title: string
  workOrderId: number | null
  subtitle?: string
  options: TabWorkOrderPickOption[]
  currentValue: number
  tone?: PickTone
  emptyLabel?: string
  onSelect: (value: number) => void
  /** Optional header action that opens the lookup editor for this value list (double-tap). */
  onEditLookup?: () => void
}

// -------------------------------------------------------------------------------
// -- Tone classes (full literals so Tailwind keeps them) -------------------------
// -------------------------------------------------------------------------------

const TONE_CLASS: Record<PickTone, { sheet: string; current: string; idle: string }> = {
  sky: {
    sheet: 'bg-sky-50',
    current: 'border-sky-400 bg-sky-600 text-white shadow-sm ring-2 ring-sky-200',
    idle: 'border-slate-200 bg-white text-slate-800 active:bg-sky-100 hover:bg-sky-50',
  },
  indigo: {
    sheet: 'bg-indigo-50',
    current: 'border-indigo-400 bg-indigo-600 text-white shadow-sm ring-2 ring-indigo-200',
    idle: 'border-slate-200 bg-white text-slate-800 active:bg-indigo-100 hover:bg-indigo-50',
  },
  violet: {
    sheet: 'bg-violet-50',
    current: 'border-violet-400 bg-violet-600 text-white shadow-sm ring-2 ring-violet-200',
    idle: 'border-slate-200 bg-white text-slate-800 active:bg-violet-100 hover:bg-violet-50',
  },
  slate: {
    sheet: 'bg-slate-50',
    current: 'border-slate-400 bg-slate-700 text-white shadow-sm ring-2 ring-slate-200',
    idle: 'border-slate-200 bg-white text-slate-800 active:bg-slate-100 hover:bg-slate-50',
  },
}

// -------------------------------------------------------------------------------
// -- TabWorkOrderPickSheet -------------------------------------------------------
// -------------------------------------------------------------------------------

export function TabWorkOrderPickSheet({
  isOpen,
  onClose,
  title,
  workOrderId,
  subtitle,
  options,
  currentValue,
  tone = 'sky',
  emptyLabel = 'No options configured',
  onSelect,
  onEditLookup,
}: TabWorkOrderPickSheetProps) {
  const toneClass = TONE_CLASS[tone]

  // -----------------------------------------------------------------------------
  // -- Double-tap gate for the header Pencil -------------------------------------
  // -----------------------------------------------------------------------------

  // A lone tap is intentionally a no-op: only the second tap inside the window opens
  // the lookup editor, so the action never fires while the option list is being used.
  const lastEditTapAt = useRef(0)

  const handleEditLookupTap = () => {
    if (!onEditLookup) return
    const now = Date.now()
    const isDoubleTap = now - lastEditTapAt.current < EDIT_LOOKUP_DOUBLE_TAP_MS
    lastEditTapAt.current = isDoubleTap ? 0 : now
    if (!isDoubleTap) return
    onEditLookup()
  }

  return (
    /* Sheet for  Change value (mobile chip picker) */
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent side="bottom" className={`rounded-t-lg max-h-[92vh] overflow-y-auto px-4 pb-6 pt-2 ${toneClass.sheet}`}>
        {/* ======================================================================== */}
        {/* Header — edit-lookup Pencil + title                                     */}
        {/* ======================================================================== */}
        {/* Card for  Sheet header */}
        <SheetHeader className="w-full">
          {/* Sheet for  Change value (title) */}
          <div className="flex items-center justify-center gap-2">
            {/* Button for  Edit lookup (leads the title; double-tap opens the status editor) */}
            {onEditLookup ? (
              <button
                type="button"
                onClick={handleEditLookupTap}
                title={`Double-tap to edit ${title.toLowerCase()} list`}
                aria-label={`Double-tap to edit ${title.toLowerCase()} list`}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/60 bg-white/80 text-slate-600 shadow-sm transition-colors hover:text-indigo-600 active:bg-white"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            ) : null}
            <SheetTitle className="text-center text-base">
              {title} {workOrderId ? `— Work #${workOrderId}` : ''}
            </SheetTitle>
          </div>
          {/* Label for  Customer caption */}
          {subtitle ? (
            <p className="w-full truncate text-center text-sm font-medium text-slate-600">{subtitle}</p>
          ) : null}
        </SheetHeader>

        {/* ======================================================================== */}
        {/* Options — tap to save + close                                           */}
        {/* ======================================================================== */}
        {/* Card for  Options (tap to save + close) */}
        <div className="mt-3 space-y-1.5">
          {options.length === 0 ? (
            /* Card for  Empty state (no options configured) */
            <div className="rounded-lg border border-slate-200 bg-white px-3 py-6 text-center text-sm text-slate-500">
              {emptyLabel}
            </div>
          ) : (
            options.map((option) => {
              const isCurrent = option.value === currentValue
              return (
                /* Button for  Option */
                <button
                  key={option.value}
                  onClick={() => {
                    onSelect(option.value)
                    onClose()
                  }}
                  aria-pressed={isCurrent}
                  title={isCurrent ? `${option.label} (current)` : `Set to ${option.label}`}
                  className={`flex w-full min-h-[44px] items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-base font-semibold transition-colors ${
                    isCurrent ? toneClass.current : toneClass.idle
                  }`}
                >
                  {/* Label for  Option name */}
                  <span className="min-w-0 truncate">{option.label}</span>
                  {/* Icon for  Current option check */}
                  {isCurrent ? <Check className="h-5 w-5 shrink-0" /> : null}
                </button>
              )
            })
          )}
        </div>

        {/* ======================================================================== */}
        {/* Actions — cancel                                                        */}
        {/* ======================================================================== */}
        {/* Button for  Cancel */}
        <button
          onClick={onClose}
          className="mt-3 h-12 w-full rounded-md border border-slate-300 bg-white text-base text-slate-700 transition-colors active:bg-slate-100"
        >
          Cancel
        </button>
      </SheetContent>
    </Sheet>
  )
}

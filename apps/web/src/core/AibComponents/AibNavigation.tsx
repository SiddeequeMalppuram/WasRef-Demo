//#region apps/web/src/core/AibComponents/AibNavigation.tsx
/**
 * AibNavigation — Colorful date navigation control.
 *
 * Icon-only navigation for IDD (YYYYMMDD) dates:
 * First / Previous / Date picker / Next / Today + selected-date label + Reset.
 * Mixed emphasis: nav arrows as ghost + colored icons, primary actions (Date picker / Today)
 * as solid filled buttons.
 */
import { useRef } from 'react'
import { ChevronsLeft, ChevronsRight, ChevronLeft, ChevronRight, Calendar, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatIDDDateShort } from '@/core/lib/Aib.utils'

// ── IDD ↔ <input type="date"> helpers ──────

function iddToDateInput(idd: number): string {
  const s = String(idd).padStart(8, '0')
  if (s.length !== 8) return ''
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`
}

function dateInputToIdd(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [y, m, d] = value.split('-').map(Number)
  if (!y || !m || !d) return null
  const dt = new Date(y, m - 1, d)
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null
  return y * 10000 + m * 100 + d
}

function addDaysToIdd(idd: number, delta: number): number {
  const s = String(idd).padStart(8, '0')
  const y = parseInt(s.slice(0, 4), 10)
  const m = parseInt(s.slice(4, 6), 10)
  const d = parseInt(s.slice(6, 8), 10)
  const dt = new Date(y, m - 1, d)
  dt.setDate(dt.getDate() + delta)
  return dt.getFullYear() * 10000 + (dt.getMonth() + 1) * 100 + dt.getDate()
}

function firstIddOfMonth(idd: number): number {
  const s = String(idd).padStart(8, '0')
  const y = parseInt(s.slice(0, 4), 10)
  const m = parseInt(s.slice(4, 6), 10)
  return y * 10000 + m * 100 + 1
}

function todayIDD(): number {
  const t = new Date()
  return t.getFullYear() * 10000 + (t.getMonth() + 1) * 100 + t.getDate()
}

function getFullDayNameFromIDD(idd: number): string {
  const s = String(idd).padStart(8, '0')
  const y = parseInt(s.slice(0, 4), 10)
  const m = parseInt(s.slice(4, 6), 10)
  const d = parseInt(s.slice(6, 8), 10)
  const date = new Date(y, m - 1, d)
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  return names[date.getDay()] ?? ''
}

// ── Props ──────

export interface AibNavigationProps {
  /** Current date as IDD (YYYYMMDD) */
  idd: number
  /** Called when the date changes */
  onChange: (idd: number) => void
  /** Optional user IDD for the Reset button (hidden when null/undefined or equals idd) */
  userIDD?: number | null
  /** Optional additional class for the wrapper */
  className?: string
}

// ── Component ──────

export function AibNavigation({ idd, onChange, userIDD, className }: AibNavigationProps) {
  const dateInputRef = useRef<HTMLInputElement>(null)

  return (
    <div className={className}>
      <div className="flex items-center justify-center gap-1">
        {/* Button for  First day */}
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-sky-600 hover:text-sky-700 hover:bg-sky-500/15"
          onClick={() => onChange(firstIddOfMonth(idd))}
          title="First day of month"
          aria-label="First day of month"
        >
          <ChevronsLeft className="h-4 w-4" />
        </Button>
        {/* Button for  Previous day */}
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-blue-600 hover:text-blue-700 hover:bg-blue-500/15"
          onClick={() => onChange(addDaysToIdd(idd, -1))}
          title="Previous day"
          aria-label="Previous day"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        {/* Button for  Date picker (icon-only) */}
        <Button
          variant="outline"
          size="icon"
          className="h-7 w-7 bg-emerald-500 hover:bg-emerald-600 text-white hover:text-white border-emerald-500 hover:border-emerald-600"
          onClick={() => {
            const el = dateInputRef.current as HTMLInputElement & { showPicker?: () => void }
            if (!el) return
            try {
              if (el.showPicker) el.showPicker()
              else el.click()
            } catch {
              el.click()
            }
          }}
          title="Pick date"
          aria-label="Pick date"
        >
          <Calendar className="h-4 w-4" />
        </Button>
        {/* Button for  Next day */}
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-violet-600 hover:text-violet-700 hover:bg-violet-500/15"
          onClick={() => onChange(addDaysToIdd(idd, 1))}
          title="Next day"
          aria-label="Next day"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
        {/* Button for  Today */}
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-sky-600 hover:text-sky-700 hover:bg-sky-500/15"
          onClick={() => onChange(todayIDD())}
          title="Go to today"
          aria-label="Go to today"
        >
          <ChevronsRight className="h-4 w-4" />
        </Button>
      </div>
      {/* Input for  Date */}
      <Input
        ref={dateInputRef}
        type="date"
        value={iddToDateInput(idd)}
        onChange={(e) => {
          const next = dateInputToIdd(e.target.value)
          if (next !== null) onChange(next)
        }}
        className="sr-only"
        tabIndex={-1}
        aria-hidden={true}
      />
      <div className="flex flex-wrap items-center justify-center gap-1 mt-1">
        {/* Label for  Selected date */}
        <span className="text-sm font-medium text-fuchsia-900">
          {getFullDayNameFromIDD(idd)}
        </span>
        {userIDD != null && userIDD !== idd && (
          /* Button for  Reset to user IDD */
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 text-rose-600 hover:text-rose-700 hover:bg-rose-500/15"
            onClick={() => onChange(userIDD!)}
            title={`Reset to your IDD ${formatIDDDateShort(userIDD!)}`}
            aria-label={`Reset to ${formatIDDDateShort(userIDD!)}`}
          >
            <RotateCcw className="h-3 w-3" />
          </Button>
        )}
      </div>
    </div>
  )
}
//#endregion

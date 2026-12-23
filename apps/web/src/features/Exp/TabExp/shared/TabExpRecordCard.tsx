//#region apps/web/src/features/Exp/TabExp/shared/TabExpRecordCard.tsx
/**
 * TabExpRecordCard — shared touch card used by every TabExp record list.
 *
 * Mirrors the TabWorkOrderCard conventions: 44px tap zones, white rounded
 * card, Badge row, bold tabular financial pairs and an explicit Pencil action.
 * The whole card is tappable (opens the edit sheet); no delete affordance
 * (delete stays desktop-only).
 */
//#endregion

import { Pencil } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

export interface TabExpPair {
  label: string
  value: string
  strong?: boolean
  tone?: 'default' | 'danger' | 'success'
}

interface TabExpRecordCardProps {
  id?: string | number
  title: string
  subtitle?: string | null
  badges?: string[]
  pairs: TabExpPair[]
  active?: boolean
  finalized?: boolean
  onSelect: () => void
}

export function TabExpRecordCard({
  id,
  title,
  subtitle,
  badges,
  pairs,
  active,
  finalized,
  onSelect,
}: TabExpRecordCardProps) {
  return (
    /* Card for  record */
    <div
      className={`bg-white rounded-lg border shadow-sm overflow-hidden ${
        active ? 'border-blue-400 ring-1 ring-blue-200' : 'border-gray-200'
      }`}
    >
      <div className="flex items-stretch">
        {/* Button for Edit record */}
        <button
          type="button"
          onClick={onSelect}
          className="flex-1 min-w-0 text-left px-3 py-2.5 min-h-[44px] active:bg-gray-50 transition-colors"
        >
          {/* Card for  title row */}
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            {id !== undefined ? (
              <span className="text-xs font-bold text-gray-500 shrink-0 tabular-nums">#{id}</span>
            ) : null}
            <span className="text-base font-bold text-gray-900 truncate">{title}</span>
            {/* Badge for  Finalized */}
            {finalized ? (
              <Badge className="bg-emerald-100 text-emerald-700 border border-emerald-300 hover:bg-emerald-100 font-bold">Fin</Badge>
            ) : null}
            {badges?.map((badge) => (
              /* Badge for  {badge} */
              <Badge key={badge} variant="outline" className="text-xs font-bold shrink-0">
                {badge}
              </Badge>
            ))}
          </div>

          {subtitle ? <div className="mt-0.5 text-xs font-medium text-gray-600 truncate">{subtitle}</div> : null}

          {/* Card for  financial pairs */}
          <div className="mt-1 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px] tabular-nums">
            {pairs.map((pair) => (
              <div key={pair.label} className="flex items-center justify-between gap-1 min-w-0">
                <span className="font-bold text-gray-700 shrink-0">{pair.label} :</span>
                <span
                  className={`font-bold truncate ${
                    pair.tone === 'danger'
                      ? 'text-rose-600'
                      : pair.tone === 'success'
                        ? 'text-emerald-600'
                        : 'text-gray-900'
                  } ${pair.strong ? 'text-sm' : ''}`}
                >
                  {pair.value}
                </span>
              </div>
            ))}
          </div>
        </button>

        {/* Button for Edit record (explicit) */}
        <button
          type="button"
          onClick={onSelect}
          aria-label="Edit record"
          className="shrink-0 self-stretch px-3 min-h-[44px] flex items-center justify-center text-blue-600 active:bg-gray-50 transition-colors border-l border-gray-100"
        >
          <Pencil className="w-5 h-5" />
        </button>
      </div>
    </div>
  )
}

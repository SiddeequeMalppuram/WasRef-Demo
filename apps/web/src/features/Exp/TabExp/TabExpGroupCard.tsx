//#region apps/web/src/features/Exp/TabExp/TabExpGroupCard.tsx
/**
 * TabExpGroupCard — one expense group (Daily / Emp / Monthly / Yearly) on mobile.
 *
 * Replaces the inline `sm:hidden` group cards previously in ExpPage.
 * Shows the group's Amount / Paid / Balance and opens the matching model panel.
 */
//#endregion

import { ChevronRight } from 'lucide-react'
import { formatDecimal } from '@/core/lib/Aib.utils'
import type { ExpMainColumnGroup } from '../Exp.types'

interface TabExpGroupCardProps {
  group: ExpMainColumnGroup
  source: Record<string, unknown>
  onOpen: () => void
}

export function TabExpGroupCard({ group, source, onOpen }: TabExpGroupCardProps) {
  return (
    /* Button for  Group */
    <button
      type="button"
      onClick={onOpen}
      className="w-full text-left rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden min-h-[44px] active:bg-gray-50 transition-colors"
    >
      {/* Card for  Group header */}
      <div className={`flex items-center justify-between gap-2 px-3 py-2 ${group.headerClass}`}>
        <span className="text-sm font-bold text-gray-900">{group.name}</span>
        <ChevronRight className="w-4 h-4 text-gray-700" />
      </div>

      {/* Card for  Group columns */}
      <div className="px-3 py-2 space-y-1">
        {group.columns.map((col) => {
          const raw = col.compute ? col.compute(source) : source[col.key]
          const value = typeof raw === 'number' ? raw : Number(raw) || 0
          const isBalance = col.key.endsWith('Bal')
          return (
            <div key={col.key} className="flex items-center justify-between gap-2 text-sm tabular-nums">
              <span className="font-medium text-gray-600">{col.label}</span>
              <span
                className={`font-bold ${isBalance ? (value > 0 ? 'text-rose-600' : 'text-emerald-600') : 'text-gray-900'}`}
              >
                {formatDecimal(value)}
              </span>
            </div>
          )
        })}
      </div>
    </button>
  )
}

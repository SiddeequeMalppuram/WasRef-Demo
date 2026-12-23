//#region apps/web/src/features/Exp/TabExp/shared/TabExpCategoryCardList.tsx
/**
 * TabExpCategoryCardList — mobile counterpart of the whole-month /
 * whole-year by-Category summary (ExpMonthlyCategory / ExpYearlyCategory).
 *
 * Takes the already-aggregated rows + totals from the parent Category
 * component and renders tap cards (tap a category to drill into its records).
 * `tone` selects the border/tint family: emerald for Monthly, amber for Yearly
 * (same families as the self-contained TabExpMonthly/YearlyModel cards).
 */
//#endregion

import { Badge } from '@/components/ui/badge'
import { formatDecimal } from '@/core/lib/Aib.utils'

export interface TabExpCategoryRow {
  idCategory: number
  categoryName: string
  count: number
  amount: number
  vAmount: number
  discount: number
  total: number
  paid: number
  balance: number
}

type CategoryTone = 'emerald' | 'amber'

// Full literal tone classes so Tailwind keeps them (border / accent edge / tint / label).
const TONE_CLASS: Record<CategoryTone, { cardIdle: string; cardActive: string; totals: string; label: string }> = {
  emerald: {
    cardIdle: 'border-emerald-200 border-l-emerald-500 active:bg-emerald-50',
    cardActive: 'ring-2 ring-emerald-200',
    totals: 'border-emerald-200 bg-emerald-50',
    label: 'text-emerald-600',
  },
  amber: {
    cardIdle: 'border-amber-200 border-l-amber-500 active:bg-amber-50',
    cardActive: 'ring-2 ring-amber-200',
    totals: 'border-amber-200 bg-amber-50',
    label: 'text-amber-600',
  },
}

interface TabExpCategoryCardListProps {
  rows: TabExpCategoryRow[]
  totals: {
    count: number
    amount: number
    vAmount: number
    discount: number
    total: number
    paid: number
    balance: number
  }
  selectedCategoryId: number | null
  onSelectCategory: (idCategory: number | null) => void
  /** Border/tint family — emerald (Monthly, default) or amber (Yearly). */
  tone?: CategoryTone
}

export function TabExpCategoryCardList({
  rows,
  totals,
  selectedCategoryId,
  onSelectCategory,
  tone = 'emerald',
}: TabExpCategoryCardListProps) {
  const toneClass = TONE_CLASS[tone]
  return (
    <div className="space-y-2">
      {rows.map((row) => {
        const active = selectedCategoryId === row.idCategory
        return (
          /* Button for  Category row (tap → drill down; tone accent edge) */
          <button
            key={row.idCategory}
            type="button"
            onClick={() => onSelectCategory(active ? null : row.idCategory)}
            aria-label={`Open ${row.categoryName} records`}
            className={`w-full rounded-xl border border-l-4 shadow-sm overflow-hidden text-left px-3 py-2.5 min-h-[44px] transition-colors ${
              active ? toneClass.cardActive : toneClass.cardIdle
            }`}
          >
            {/* Card for  Category + count */}
            <div className="flex items-center gap-2 min-w-0">
              <span className="min-w-0 truncate text-[13px] font-bold text-slate-900">{row.categoryName}</span>
              {/* Badge for  record count */}
              <span className="ml-auto shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold tabular-nums text-slate-600 ring-1 ring-slate-200">
                {row.count}
              </span>
            </div>
            {/* Card for  category totals */}
            <div className="mt-1 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px] tabular-nums">
              <div className="flex items-center justify-between gap-1">
                <span className={`font-bold ${toneClass.label}`}>Amount :</span>
                <span className="font-bold text-gray-900">{formatDecimal(row.amount)}</span>
              </div>
              <div className="flex items-center justify-between gap-1">
                <span className={`font-bold ${toneClass.label}`}>VatAmt :</span>
                <span className="font-bold text-gray-900">{formatDecimal(row.vAmount)}</span>
              </div>
              <div className="flex items-center justify-between gap-1">
                <span className={`font-bold ${toneClass.label}`}>Disc :</span>
                <span className="font-bold text-gray-900">{formatDecimal(row.discount)}</span>
              </div>
              <div className="flex items-center justify-between gap-1">
                <span className={`font-bold ${toneClass.label}`}>Total :</span>
                <span className="font-bold text-gray-900">{formatDecimal(row.total)}</span>
              </div>
              <div className="flex items-center justify-between gap-1">
                <span className={`font-bold ${toneClass.label}`}>Paid :</span>
                <span className="font-bold text-gray-900">{formatDecimal(row.paid)}</span>
              </div>
              <div className="flex items-center justify-between gap-1">
                <span className={`font-bold ${toneClass.label}`}>Balance :</span>
                <span className={`font-bold ${row.balance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {formatDecimal(row.balance)}
                </span>
              </div>
            </div>
          </button>
        )
      })}

      {rows.length > 1 ? (
        /* Card for  Category totals (tone tint like the read-only tiles) */
        <div className={`rounded-xl border shadow-sm px-3 py-2.5 ${toneClass.totals}`}>
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[13px] font-bold text-slate-900">Total</span>
            {/* Badge for  total record count */}
            <span className="ml-auto shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold tabular-nums text-slate-600 ring-1 ring-slate-200">
              {totals.count}
            </span>
          </div>
          <div className="mt-1 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px] tabular-nums">
            <div className="flex items-center justify-between gap-1">
              <span className={`font-bold ${toneClass.label}`}>Amount :</span>
              <span className="font-bold text-gray-900">{formatDecimal(totals.amount)}</span>
            </div>
            <div className="flex items-center justify-between gap-1">
              <span className={`font-bold ${toneClass.label}`}>VatAmt :</span>
              <span className="font-bold text-gray-900">{formatDecimal(totals.vAmount)}</span>
            </div>
            <div className="flex items-center justify-between gap-1">
              <span className={`font-bold ${toneClass.label}`}>Disc :</span>
              <span className="font-bold text-gray-900">{formatDecimal(totals.discount)}</span>
            </div>
            <div className="flex items-center justify-between gap-1">
              <span className={`font-bold ${toneClass.label}`}>Total :</span>
              <span className="font-bold text-gray-900">{formatDecimal(totals.total)}</span>
            </div>
            <div className="flex items-center justify-between gap-1">
              <span className={`font-bold ${toneClass.label}`}>Paid :</span>
              <span className="font-bold text-gray-900">{formatDecimal(totals.paid)}</span>
            </div>
            <div className="flex items-center justify-between gap-1">
              <span className={`font-bold ${toneClass.label}`}>Balance :</span>
              <span className={`font-bold ${totals.balance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                {formatDecimal(totals.balance)}
              </span>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

//#region apps/web/src/features/Exp/ExpYearly/ExpYearlyCategory.tsx
/**
 * ExpYearlyCategory — Whole-month by-Category summary for Exp_Yearly.
 *
 * Aggregates the working month's Exp_Yearly masters by Category
 * (client-side from `records` which already holds the whole month — see
 * getExpYearlyByDay which queries by idYear = floor(idDate/100)).
 * Clicking a category row filters the detail: ExpYearlyTable opens below
 * showing only that category's masters.
 *
 * Returns `null` when `records` is empty.
 */
//#endregion

import { useMemo } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { formatDecimal } from '@/core/lib/Aib.utils'
import type { ExpYearlyDetailDTO } from '../Exp.types'
import { ExpYearlyTable } from './ExpYearlyTable'
import { TabExpCategoryCardList, TabExpYearlyCardList } from '../TabExp'

// -- Aggregated row type --------

interface CategoryRow {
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

// -- Props --------

interface ExpYearlyCategoryProps {
  records: ExpYearlyDetailDTO[]
  activeId: number | null
  onSelect: (record: ExpYearlyDetailDTO) => void
  selectedCategoryId: number | null
  onCategoryChange: (idCategory: number | null) => void
  /** Tab render path (ExpPage passes useIsTab()). */
  isTab?: boolean
}

// -- Component --------

export function ExpYearlyCategory({
  records,
  activeId,
  onSelect,
  selectedCategoryId,
  onCategoryChange,
  isTab,
}: ExpYearlyCategoryProps) {
  // Aggregate by category (whole-month sums)
  const { rows, totals } = useMemo(() => {
    const map = new Map<number, CategoryRow>()
    for (const rec of records) {
      const key = rec.idCategory || 0
      const name = rec.categoryName || '—'
      const existing = map.get(key)
      if (existing) {
        existing.count += 1
        existing.amount += rec.amount
        existing.vAmount += rec.vAmount
        existing.discount += rec.discount
        existing.total += rec.total
        existing.paid += rec.paid
        existing.balance += rec.balance
      } else {
        map.set(key, {
          idCategory: key,
          categoryName: name,
          count: 1,
          amount: rec.amount,
          vAmount: rec.vAmount,
          discount: rec.discount,
          total: rec.total,
          paid: rec.paid,
          balance: rec.balance,
        })
      }
    }
    const sorted = [...map.values()].sort((a, b) => {
      if (a.idCategory === 0) return 1
      if (b.idCategory === 0) return -1
      return b.total - a.total
    })
    let tAmount = 0
    let tVAmount = 0
    let tDisc = 0
    let tTotal = 0
    let tPaid = 0
    let tBalance = 0
    let tCount = 0
    for (const r of sorted) {
      tCount += r.count
      tAmount += r.amount
      tVAmount += r.vAmount
      tDisc += r.discount
      tTotal += r.total
      tPaid += r.paid
      tBalance += r.balance
    }
    return {
      rows: sorted,
      totals: {
        count: tCount,
        amount: tAmount,
        vAmount: tVAmount,
        discount: tDisc,
        total: tTotal,
        paid: tPaid,
        balance: tBalance,
      },
    }
  }, [records])

  // Filtered records for the selected category
  const filtered = useMemo(() => {
    if (selectedCategoryId === null) return null
    return records.filter((r) => (r.idCategory || 0) === selectedCategoryId)
  }, [records, selectedCategoryId])

  const selectedRow = useMemo(() => {
    if (selectedCategoryId === null) return null
    return rows.find((r) => r.idCategory === selectedCategoryId) ?? null
  }, [rows, selectedCategoryId])

  if (records.length === 0) return null

  const handleCategoryClick = (row: CategoryRow) => {
    if (selectedCategoryId === row.idCategory) {
      onCategoryChange(null)
    } else {
      onCategoryChange(row.idCategory)
    }
  }

  return (
    <div className="space-y-1">
      {isTab ? (
        /* TabExpCategoryCardList for  Category Summary */
        <TabExpCategoryCardList
          rows={rows}
          totals={totals}
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={onCategoryChange}
          tone="amber"
        />
      ) : (
      /* Card for  Category Summary (whole-month by Category) */
      <Card>
        <CardContent className="p-1">
          <div className="overflow-auto rounded-md border max-h-[132px]">
            <table className="w-full border-collapse text-xs" style={{ minWidth: 900 }}>
              <thead className="sticky top-0 z-10 bg-muted/60">
                <tr>
                  {/* Table Headers */}
                  <th className="border-b border-r p-2 font-medium text-left min-w-[180px]">Category</th>
                  {/* Table Header for  # */}
                  <th className="border-b border-r p-2 font-medium text-right min-w-[50px]">#</th>
                  {/* Table Header for  Amount */}
                  <th className="border-b border-r p-2 font-medium text-right min-w-[80px]">Amount</th>
                  {/* Table Header for  VAT Amt */}
                  <th className="border-b border-r p-2 font-medium text-right min-w-[70px]">VatAmt</th>
                  {/* Table Header for  Disc */}
                  <th className="border-b border-r p-2 font-medium text-right min-w-[70px]">Disc</th>
                  {/* Table Header for  Total */}
                  <th className="border-b border-r p-2 font-medium text-right min-w-[80px]">Total</th>
                  {/* Table Header for  Paid */}
                  <th className="border-b border-r p-2 font-medium text-right min-w-[80px]">Paid</th>
                  {/* Table Header for  Balance */}
                  <th className="border-b border-r p-2 font-medium text-right min-w-[80px]">Balance</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.idCategory}
                    onClick={() => handleCategoryClick(row)}
                    className={`cursor-pointer hover:bg-muted/20 ${selectedCategoryId === row.idCategory ? 'bg-emerald-50' : ''}`}
                  >
                    {/* Table Header for  Category */}
                    <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[180px]">{row.categoryName}</td>
                    {/* Table Header for  # */}
                    <td className="border-b border-r p-1 text-right tabular-nums min-w-[50px]">{row.count}</td>
                    {/* Table Header for  Amount */}
                    <td className="border-b border-r p-1 text-right tabular-nums min-w-[80px]">{formatDecimal(row.amount)}</td>
                    {/* Table Header for  VAT Amt */}
                    <td className="border-b border-r p-1 text-right tabular-nums min-w-[70px]">{formatDecimal(row.vAmount)}</td>
                    {/* Table Header for  Disc */}
                    <td className="border-b border-r p-1 text-right tabular-nums min-w-[70px]">{formatDecimal(row.discount)}</td>
                    {/* Table Header for  Total */}
                    <td className="border-b border-r p-1 text-right tabular-nums font-medium min-w-[80px]">{formatDecimal(row.total)}</td>
                    {/* Table Header for  Paid */}
                    <td className="border-b border-r p-1 text-right tabular-nums min-w-[80px]">{formatDecimal(row.paid)}</td>
                    {/* Table Header for  Balance */}
                    <td className="border-b border-r p-1 text-right tabular-nums font-medium min-w-[80px]">{formatDecimal(row.balance)}</td>
                  </tr>
                ))}
                {rows.length > 1 && (
                  <tr className="bg-muted/30 font-semibold">
                    {/* Table Header for  Total */}
                    <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[180px]">Total</td>
                    {/* Table Header for  # */}
                    <td className="border-b border-r p-1 text-right tabular-nums min-w-[50px]">{totals.count}</td>
                    {/* Table Header for  Amount */}
                    <td className="border-b border-r p-1 text-right tabular-nums min-w-[80px]">{formatDecimal(totals.amount)}</td>
                    {/* Table Header for  VAT Amt */}
                    <td className="border-b border-r p-1 text-right tabular-nums min-w-[70px]">{formatDecimal(totals.vAmount)}</td>
                    {/* Table Header for  Disc */}
                    <td className="border-b border-r p-1 text-right tabular-nums min-w-[70px]">{formatDecimal(totals.discount)}</td>
                    {/* Table Header for  Total */}
                    <td className="border-b border-r p-1 text-right tabular-nums font-medium min-w-[80px]">{formatDecimal(totals.total)}</td>
                    {/* Table Header for  Paid */}
                    <td className="border-b border-r p-1 text-right tabular-nums min-w-[80px]">{formatDecimal(totals.paid)}</td>
                    {/* Table Header for  Balance */}
                    <td className="border-b border-r p-1 text-right tabular-nums font-medium min-w-[80px]">{formatDecimal(totals.balance)}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
      )}

      {selectedCategoryId !== null && filtered !== null && (
        <div className="space-y-2">
          {/* Header for  Selected Category */}
          <div className="flex items-center gap-2">
            {/* Button for  All Categories */}
            <Button variant="outline" size="sm" onClick={() => onCategoryChange(null)} title="Show all categories">
              <ArrowLeft className="w-3 h-3 mr-1" /> All Categories
            </Button>
            <span className="text-sm font-semibold">
              {selectedRow ? selectedRow.categoryName : `Category #${selectedCategoryId}`} — {filtered.length} record{filtered.length !== 1 ? 's' : ''}
            </span>
          </div>
          {/* ExpYearlyTable for  Filtered Records */}
          {isTab ? (
            <TabExpYearlyCardList records={filtered} activeId={activeId} onSelect={onSelect} />
          ) : (
            <ExpYearlyTable records={filtered} activeId={activeId} onSelect={onSelect} />
          )}
          {filtered.length === 0 && (
            <div className="text-center text-xs text-muted-foreground py-2">No records in this category.</div>
          )}
        </div>
      )}
    </div>
  )
}

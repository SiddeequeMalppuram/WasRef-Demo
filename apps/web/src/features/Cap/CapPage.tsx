//#region apps/web/src/features/Cap/CapPage.tsx
/**
 * CapPage — Main capital table (changeable IDDate).
 *
 * Shows a single Com_Main row for the selected IDD (initially user.idd, fallback today;
 * changeable via date picker + Prev/Next/Today), displaying the capital columns
 * (Asset/Expense/Deposit/Income/Credit/Debit/Stake) with 7 groups. Bottom
 * Model panels (Asset/Expense/Deposit/Income/Credit/Debit/Stake) receive the
 * selected idd so edits apply to the viewed day.
 */
//#endregion

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuthStore } from '@/features/Auth'
import { getTotalDays, getTotalHierarchy } from '@/features/Total/Total.api'
import type { ComMainTotalsDTO, DayDTO, TotalHierarchyDTO } from '@/features/Total/Total.types'
import { formatDecimal } from '@/core/lib/Aib.utils'
import { AibNavigation } from '@/core/AibComponents/AibNavigation'
import { CAPITAL_MAIN_GROUPS, type CapColumnDef } from './Cap.types'
import { formatIDDLabel, todayIDD } from './Cap.utils'
import { CapAssetModel } from './CapAsset/CapAssetModel'
import { CapExpenseModel } from './CapExpense/CapExpenseModel'
import { CapDepositModel } from './CapDeposit/CapDepositModel'
import { CapIncomeModel } from './CapIncome/CapIncomeModel'
import { CapCreditModel } from './CapCredit/CapCreditModel'
import { CapDebitModel } from './CapDebit/CapDebitModel'
import { CapStakeModel } from './CapStake/CapStakeModel'

// ── Component ──────

export function CapPage() {
  const user = useAuthStore((s) => s.user)
  const [idd, setIdd] = useState<number>(() => user?.idd ?? todayIDD())

  const [day, setDay] = useState<DayDTO | null>(null)
  const [allDays, setAllDays] = useState<DayDTO[]>([])
  const [hierarchy, setHierarchy] = useState<TotalHierarchyDTO | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [assetOpen, setAssetOpen] = useState(false)
  const [expenseOpen, setExpenseOpen] = useState(false)
  const [depositOpen, setDepositOpen] = useState(false)
  const [incomeOpen, setIncomeOpen] = useState(false)
  const [creditOpen, setCreditOpen] = useState(false)
  const [debitOpen, setDebitOpen] = useState(false)
  const [stakeOpen, setStakeOpen] = useState(false)

  const closeAll = useCallback(() => {
    setAssetOpen(false)
    setExpenseOpen(false)
    setDepositOpen(false)
    setIncomeOpen(false)
    setCreditOpen(false)
    setDebitOpen(false)
    setStakeOpen(false)
  }, [])

  const openOnly = useCallback((key: string) => {
    closeAll()
    if (key === 'asset') setAssetOpen(true)
    else if (key === 'expense') setExpenseOpen(true)
    else if (key === 'deposit') setDepositOpen(true)
    else if (key === 'income') setIncomeOpen(true)
    else if (key === 'credit') setCreditOpen(true)
    else if (key === 'debit') setDebitOpen(true)
    else if (key === 'stake') setStakeOpen(true)
  }, [closeAll])

  // Keep initial idd in sync when auth finishes loading after mount
  useEffect(() => {
    if (user?.idd && idd === todayIDD() && user.idd !== idd) {
      setIdd(user.idd)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.idd])

  const year = useMemo(() => Math.floor(idd / 10000), [idd])
  const month = useMemo(() => Math.floor((idd % 10000) / 100), [idd])

  const loadDay = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [days, hier] = await Promise.all([getTotalDays(year, month), getTotalHierarchy()])
      setAllDays(days)
      setHierarchy(hier)
      const match = days.find((d) => d.idDate === idd) ?? null
      setDay(match)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load capitals')
    } finally {
      setLoading(false)
    }
  }, [year, month, idd])

  // Refresh after a save — does NOT toggle `loading`, so the form stays mounted
  const refreshDay = useCallback(async () => {
    setError(null)
    try {
      const [days, hier] = await Promise.all([getTotalDays(year, month), getTotalHierarchy()])
      setAllDays(days)
      setHierarchy(hier)
      setDay(days.find((d) => d.idDate === idd) ?? null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load capitals')
    }
  }, [year, month, idd])

  useEffect(() => {
    loadDay()
  }, [loadDay])

  // ─ Alt+A / X / O / I / R / B / K shortcuts (mutually exclusive) ──────
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return
      const key = e.key.toLowerCase()
      if (key === 'a') { e.preventDefault(); setExpenseOpen(false); setDepositOpen(false); setIncomeOpen(false); setCreditOpen(false); setDebitOpen(false); setStakeOpen(false); setAssetOpen((p) => !p) }
      else if (key === 'x') { e.preventDefault(); setAssetOpen(false); setDepositOpen(false); setIncomeOpen(false); setCreditOpen(false); setDebitOpen(false); setStakeOpen(false); setExpenseOpen((p) => !p) }
      else if (key === 'o') { e.preventDefault(); setAssetOpen(false); setExpenseOpen(false); setIncomeOpen(false); setCreditOpen(false); setDebitOpen(false); setStakeOpen(false); setDepositOpen((p) => !p) }
      else if (key === 'i') { e.preventDefault(); setAssetOpen(false); setExpenseOpen(false); setDepositOpen(false); setCreditOpen(false); setDebitOpen(false); setStakeOpen(false); setIncomeOpen((p) => !p) }
      else if (key === 'r') { e.preventDefault(); setAssetOpen(false); setExpenseOpen(false); setDepositOpen(false); setIncomeOpen(false); setDebitOpen(false); setStakeOpen(false); setCreditOpen((p) => !p) }
      else if (key === 'b') { e.preventDefault(); setAssetOpen(false); setExpenseOpen(false); setDepositOpen(false); setIncomeOpen(false); setCreditOpen(false); setStakeOpen(false); setDebitOpen((p) => !p) }
      else if (key === 'k') { e.preventDefault(); setAssetOpen(false); setExpenseOpen(false); setDepositOpen(false); setIncomeOpen(false); setCreditOpen(false); setDebitOpen(false); setStakeOpen((p) => !p) }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // ── Cell Rendering ──────
  const allColumns: CapColumnDef[] = [
    { key: 'idDate', label: 'IDDate', align: 'left' },
    ...CAPITAL_MAIN_GROUPS.flatMap((g) => g.columns),
  ]

  const renderCell = (col: CapColumnDef): string => {
    if (!day) return ''
    if (col.key === 'idDate') return formatIDDLabel(day.idDate)
    const value = col.compute
      ? col.compute(day.totals as unknown as Record<string, unknown>)
      : (day.totals as unknown as Record<string, unknown>)[col.key]
    if (typeof value === 'number') return formatDecimal(value)
    // fallback: try ComMainTotalsDTO direct
    const direct = (day.totals as unknown as Record<string, unknown>)[col.key]
    if (typeof direct === 'number') return formatDecimal(direct)
    return String(value ?? direct ?? '')
  }

  // Suppress unused vars for build
  void allDays; void hierarchy

  // ── Main Render ──────

  return (
    <>
      {loading ? (
        <>
          {/* AibNavigation for  IDDate */}
          <div className="flex justify-center mb-2">
            <AibNavigation idd={idd} onChange={setIdd} userIDD={user?.idd ?? null} />
          </div>
          {/* Card for  Loading */}
          <div className="p-8 text-center text-muted-foreground">Loading…</div>
        </>
      ) : error ? (
        <>
          {/* AibNavigation for  IDDate */}
          <div className="flex justify-center mb-2">
            <AibNavigation idd={idd} onChange={setIdd} userIDD={user?.idd ?? null} />
          </div>
          {/* AibCard for  Error */}
          <div className="p-8 text-center text-destructive text-sm">{error}</div>
        </>
      ) : !day ? (
        <>
          {/* AibNavigation for  IDDate */}
          <div className="flex justify-center mb-2">
            <AibNavigation idd={idd} onChange={setIdd} userIDD={user?.idd ?? null} />
          </div>
          {/* Card for  Empty */}
          <div className="p-8 text-center text-muted-foreground">No capitals for {formatIDDLabel(idd)}.</div>
        </>
      ) : (
        <>
          {/* Card for  Capital Summary — responsive: table on sm+, cards on mobile */}
          <div className="hidden sm:block overflow-auto border rounded-md -mx-2 sm:mx-0 max-w-[100vw] sm:max-w-full">
            <table className="w-full border-collapse table-fixed" style={{ minWidth: 1400 }}>
              <thead className="sticky top-0 z-30">
                {/* Row 1: Group header bands */}
                <tr>
                  {/* Table Header for  IDDate */}
                  <th
                    rowSpan={2}
                    style={{ minWidth: 150, width: 150 }}
                    className="sticky left-0 z-20 bg-muted/40 py-1 px-1 border-b border-r"
                  >
                    {/* AibNavigation for  IDDate */}
                    <AibNavigation idd={idd} onChange={setIdd} userIDD={user?.idd ?? null} />
                  </th>
                  {/* Table Header for  Group bands (Asset/Expense/Deposit/Income/Credit/Debit/Stake) */}
                  {CAPITAL_MAIN_GROUPS.map((group) => (
                    <th
                      key={`group-${group.key}`}
                      colSpan={group.columns.length}
                      onClick={() => openOnly(group.key)}
                      title={
                        group.key === 'asset' ? 'Asset (Alt+A)'
                          : group.key === 'expense' ? 'Expense (Alt+X)'
                          : group.key === 'deposit' ? 'Deposit (Alt+O)'
                          : group.key === 'income' ? 'Income (Alt+I)'
                          : group.key === 'credit' ? 'Credit (Alt+R)'
                          : group.key === 'debit' ? 'Debit (Alt+B)'
                          : group.key === 'stake' ? 'Stake (Alt+K)'
                          : undefined
                      }
                      className={`${group.headerClass} py-2 px-2 font-semibold border-b border-r text-sm leading-tight text-center whitespace-nowrap cursor-pointer select-none hover:brightness-90 transition`}
                    >
                      {group.name}
                    </th>
                  ))}
                </tr>
                {/* Row 2: Individual column labels */}
                <tr>
                  {/* Table Headers */}
                  {CAPITAL_MAIN_GROUPS.flatMap((group) =>
                    group.columns.map((col) => {
                      const align = col.align === 'left' ? 'text-left' : col.align === 'center' ? 'text-center' : 'text-right'
                      const base = `py-3 px-2 font-semibold border-b border-r bg-muted/30 text-sm leading-tight whitespace-nowrap ${align}`
                      return (
                        /* Table Header for  Column */
                        <th
                          key={`col-${col.key}`}
                          style={{ minWidth: 80 }}
                          className={base}
                        >
                          {col.label}
                        </th>
                      )
                    }),
                  )}
                </tr>
              </thead>
              <tbody>
                {/* Single data row for the current IDDate */}
                <tr className="hover:bg-muted/50 transition-colors text-center">
                  {allColumns.map((col) => {
                    const isStickyIdDate = col.key === 'idDate'
                    const align = 'text-center tabular-nums'
                    const base = `py-3 px-2 border-b border-r text-sm leading-tight whitespace-nowrap ${align}`
                    return (
                      /* Table Cell for  Column */
                      <td
                        key={`${day.idDate}-${col.key}`}
                        style={{ minWidth: col.key === 'idDate' ? 150 : 80, width: col.key === 'idDate' ? 150 : 80 }}
                        className={isStickyIdDate ? `sticky left-0 z-10 bg-background font-medium ${base}` : base}
                      >
                        {renderCell(col)}
                      </td>
                    )
                  })}
                </tr>
              </tbody>
            </table>
          </div>
          {/* Mobile card fallback — visible only on small screens */}
          <div className="sm:hidden space-y-3">
            {/* AibNavigation for  IDDate (mobile) */}
            <div className="flex justify-center">
              <AibNavigation idd={idd} onChange={setIdd} userIDD={user?.idd ?? null} />
            </div>
            <div className="text-center text-xs text-muted-foreground">
              {formatIDDLabel(idd)} • Swipe table horizontally on larger screen for full view
            </div>
            {CAPITAL_MAIN_GROUPS.map((group) => (
              /* Card for Capital Group (mobile) */
              <div
                key={`m-${group.key}`}
                className="rounded-md border p-3 cursor-pointer hover:brightness-95"
                onClick={() => openOnly(group.key)}
              >
                <div className="text-xs font-semibold mb-2 underline decoration-dotted">
                  {group.name} (tap → {group.name})
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {group.columns.map((col) => (
                    <div key={`m-${group.key}-${col.key}`} className="flex justify-between gap-2 text-xs border-b py-1 last:border-0">
                      <span className="text-muted-foreground truncate">{col.label}</span>
                      <span className="font-medium tabular-nums truncate">{renderCell(col)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* CapAssetModel for  Asset */}
      {assetOpen && (
        <CapAssetModel
          idd={idd}
          onSaved={refreshDay}
          onClose={() => setAssetOpen(false)}
        />
      )}

      {/* CapExpenseModel for  Expense */}
      {expenseOpen && (
        <CapExpenseModel
          idd={idd}
          onSaved={refreshDay}
          onClose={() => setExpenseOpen(false)}
        />
      )}

      {/* CapDepositModel for  Deposit */}
      {depositOpen && (
        <CapDepositModel
          idd={idd}
          onSaved={refreshDay}
          onClose={() => setDepositOpen(false)}
        />
      )}

      {/* CapIncomeModel for  Income */}
      {incomeOpen && (
        <CapIncomeModel
          idd={idd}
          onSaved={refreshDay}
          onClose={() => setIncomeOpen(false)}
        />
      )}

      {/* CapCreditModel for  Credit */}
      {creditOpen && (
        <CapCreditModel
          idd={idd}
          onSaved={refreshDay}
          onClose={() => setCreditOpen(false)}
        />
      )}

      {/* CapDebitModel for  Debit */}
      {debitOpen && (
        <CapDebitModel
          idd={idd}
          onSaved={refreshDay}
          onClose={() => setDebitOpen(false)}
        />
      )}

      {/* CapStakeModel for  Stake */}
      {stakeOpen && (
        <CapStakeModel
          idd={idd}
          onSaved={refreshDay}
          onClose={() => setStakeOpen(false)}
        />
      )}
    </>
  )
}

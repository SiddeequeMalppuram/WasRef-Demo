//#region apps/web/src/features/Exp/ExpPage.tsx
/**
 * ExpPage — Main expense table (changeable IDDate).
 *
 * Shows a single Com_Main row for the selected IDD (initially user.idd, fallback today;
 * changeable via date picker + Prev/Next/Today), displaying the expense columns
 * (Daily/Emp/Monthly/Yearly + VAT/Paid/Balance) with the `Exp_` prefix stripped
 * from labels. Bottom continuous-entry forms (Daily/Emp) receive the
 * selected idd so edits apply to the viewed day.
 */
//#endregion

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClipboardList } from 'lucide-react'
import { useAuthStore } from '@/features/Auth'
import { getTotalDays, getTotalHierarchy } from '@/features/Total/Total.api'
import type { DayDTO, TotalHierarchyDTO } from '@/features/Total/Total.types'
import { useIsTab } from '@/core/hooks/useIsTab'
import { EXPENSE_MAIN_GROUPS, type ExpColumnDef } from './Exp.types'
import {
  expenseGroupKeyForColumn,
  formatExpCell,
  formatIDDLabel,
  getExpColumnSource,
  todayIDD,
} from './Exp.utils'
import { ExpDailyModel } from './ExpDaily/ExpDailyModel'
import { ExpEmpModel } from './ExpEmp/ExpEmpModel'
import { ExpMonthlyModel } from './ExpMonthly/ExpMonthlyModel'
import { ExpYearlyModel } from './ExpYearly/ExpYearlyModel'
import { TabExpPage } from './TabExp'
import { AibNavigation } from '@/core/AibComponents/AibNavigation'

// ── Component ──────

export function ExpPage() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const isTab = useIsTab()
  const [idd, setIdd] = useState<number>(() => user?.idd ?? todayIDD())

  const [day, setDay] = useState<DayDTO | null>(null)
  const [allDays, setAllDays] = useState<DayDTO[]>([])
  const [hierarchy, setHierarchy] = useState<TotalHierarchyDTO | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dailyOpen, setDailyOpen] = useState(false)
  const [employeeOpen, setEmployeeOpen] = useState(false)
  const [monthlyOpen, setMonthlyOpen] = useState(false)
  const [yearlyOpen, setYearlyOpen] = useState(false)

  // Keep initial idd in sync when auth finishes loading after mount
  useEffect(() => {
    if (user?.idd && idd === todayIDD() && user.idd !== idd) {
      // only auto-correct if the user hasn't manually changed the date yet
      // (todayIDD matches the initial default)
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
      setError(err instanceof Error ? err.message : 'Failed to load expenses')
    } finally {
      setLoading(false)
    }
  }, [year, month, idd])

  // Refresh after a save — does NOT toggle `loading`, so the continuous-entry form
  // (ExpDailyModel) stays mounted and keeps its state.
  const refreshDay = useCallback(async () => {
    setError(null)
    try {
      const [days, hier] = await Promise.all([getTotalDays(year, month), getTotalHierarchy()])
      setAllDays(days)
      setHierarchy(hier)
      setDay(days.find((d) => d.idDate === idd) ?? null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load expenses')
    }
  }, [year, month, idd])

  // Monthly aggregates — sum across all days in the month so Monthly Amount/Paid/Balance
  // reflect the whole month, not just the selected IDDate (Exp_MonthlySub triggers roll up per IDD into Com_Main daily rows).
  const monthlyTotals = useMemo(() => {
    let m = 0
    let mVat = 0
    let mPaid = 0
    for (const d of allDays) {
      m += Number(d.totals.Exp_Monthly) || 0
      mVat += Number(d.totals.Exp_MonthlyVat) || 0
      mPaid += Number(d.totals.Exp_MonthlyPaid) || 0
    }
    return { Exp_Monthly: m, Exp_MonthlyVat: mVat, Exp_MonthlyPaid: mPaid }
  }, [allDays])

  // Yearly aggregates — take the whole-year totals from the Total hierarchy
  // (Com_Main_Year view) so Yearly Amount/Paid/Balance reflect the whole year,
  // not just the selected IDDate or current month.
  const yearlyTotals = useMemo(() => {
    const y = hierarchy?.years.find((h) => h.year === year)
    return {
      Exp_Yearly: y?.totals.Exp_Yearly ?? 0,
      Exp_YearlyVat: y?.totals.Exp_YearlyVat ?? 0,
      Exp_YearlyPaid: y?.totals.Exp_YearlyPaid ?? 0,
    }
  }, [hierarchy, year])

  useEffect(() => {
    // The Tab shell (TabExpPage) loads its own day data — skip the desktop fetch
    if (isTab) return
    loadDay()
  }, [loadDay, isTab])

  // ─ Alt+D / Alt+E / Alt+M / Alt+Y: toggle Daily / Employee / Monthly / Yearly forms (mutually exclusive) ──────
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey) {
        const key = e.key.toLowerCase()
        if (key === 'd') {
          e.preventDefault()
          setEmployeeOpen(false)
          setMonthlyOpen(false)
          setYearlyOpen(false)
          setDailyOpen((prev) => !prev)
        } else if (key === 'e') {
          e.preventDefault()
          setDailyOpen(false)
          setMonthlyOpen(false)
          setYearlyOpen(false)
          setEmployeeOpen((prev) => !prev)
        } else if (key === 'm') {
          e.preventDefault()
          setDailyOpen(false)
          setEmployeeOpen(false)
          setYearlyOpen(false)
          setMonthlyOpen((prev) => !prev)
        } else if (key === 'y') {
          e.preventDefault()
          setDailyOpen(false)
          setEmployeeOpen(false)
          setMonthlyOpen(false)
          setYearlyOpen((prev) => !prev)
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // ── Cell Rendering ──────

  const allColumns: ExpColumnDef[] = [
    { key: 'idDate', label: 'IDDate', align: 'left' },
    ...EXPENSE_MAIN_GROUPS.flatMap((g) => g.columns),
  ]

  const renderCell = (col: ExpColumnDef): string => {
    if (!day) return ''
    if (col.key === 'idDate') return formatIDDLabel(day.idDate)
    const source = getExpColumnSource(
      expenseGroupKeyForColumn(col.key),
      day,
      monthlyTotals as unknown as Record<string, number>,
      yearlyTotals as unknown as Record<string, number>,
    )
    return formatExpCell(col, source)
  }

  // -- Bottom entry panels (rendered in both desktop + mobile branches) --

  const models = (
    <>
      {/* ExpDailyModel for  Daily */}
      {dailyOpen && (
        <ExpDailyModel
          idd={idd}
          isTab={isTab}
          onSaved={refreshDay}
          onClose={() => setDailyOpen(false)}
        />
      )}

      {/* ExpEmpModel for  Employee */}
      {employeeOpen && (
        <ExpEmpModel
          idd={idd}
          isTab={isTab}
          onSaved={refreshDay}
          onClose={() => setEmployeeOpen(false)}
        />
      )}

      {/* ExpMonthlyModel for  Monthly */}
      {monthlyOpen && (
        <ExpMonthlyModel
          idd={idd}
          isTab={isTab}
          onSaved={refreshDay}
          onClose={() => setMonthlyOpen(false)}
        />
      )}

      {/* ExpYearlyModel for  Yearly */}
      {yearlyOpen && (
        <ExpYearlyModel
          idd={idd}
          isTab={isTab}
          onSaved={refreshDay}
          onClose={() => setYearlyOpen(false)}
        />
      )}
    </>
  )

  // ── Tab layout ──────

  if (isTab) {
    // TabExpPage owns its own data loading, group cards and entry panels
    return <TabExpPage />
  }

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
          <div className="p-8 text-center text-muted-foreground">No expenses for {formatIDDLabel(idd)}.</div>
        </>
      ) : (
        <>
          {/* Card for  Expense Summary — responsive: table on sm+, cards on mobile */}
          <div className="hidden sm:block overflow-auto border rounded-md -mx-2 sm:mx-0 max-w-[100vw] sm:max-w-full">
            <table className="w-full border-collapse table-fixed" style={{ minWidth: 1200 }}>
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
                  {/* Table Header for  Group bands (Daily / Emp / Monthly / Yearly) */}
                  {EXPENSE_MAIN_GROUPS.map((group) => (
                    <th
                      key={`group-${group.key}`}
                      colSpan={group.columns.length}
                      onClick={
                        group.key === 'daily'
                          ? () => { setEmployeeOpen(false); setMonthlyOpen(false); setYearlyOpen(false); setDailyOpen(true) }
                          : group.key === 'emp'
                            ? () => { setDailyOpen(false); setMonthlyOpen(false); setYearlyOpen(false); setEmployeeOpen(true) }
                            : group.key === 'monthly'
                              ? () => { setDailyOpen(false); setEmployeeOpen(false); setYearlyOpen(false); setMonthlyOpen(true) }
                              : group.key === 'yearly'
                                ? () => { setDailyOpen(false); setEmployeeOpen(false); setMonthlyOpen(false); setYearlyOpen(true) }
                                : undefined
                      }
                      title={
                        group.key === 'daily'
                          ? 'Daily (Alt+D)'
                          : group.key === 'emp'
                            ? 'Emp (Alt+E)'
                            : group.key === 'monthly'
                              ? 'Monthly (Alt+M)'
                              : group.key === 'yearly'
                                ? 'Yearly (Alt+Y)'
                                : undefined
                      }
                      className={`${group.headerClass} py-2 px-2 font-semibold border-b border-r text-sm leading-tight text-center whitespace-nowrap ${
                        group.key === 'daily' || group.key === 'emp' || group.key === 'monthly' || group.key === 'yearly'
                          ? 'cursor-pointer select-none hover:brightness-90 transition'
                          : ''
                      }`}
                    >
                      {group.name}
                    </th>
                  ))}
                </tr>
                {/* Row 2: Individual column labels */}
                <tr>
                  {/* Table Headers */}
                  {EXPENSE_MAIN_GROUPS.flatMap((group) =>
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
        </>
      )}

      {/* Button for  Work Order (opens the Active Work Orders page) */}
      <div className="flex justify-center mt-3">
        <button
          onClick={() => navigate('/order-work-order')}
          className="h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-6 text-base font-semibold text-white shadow-md active:from-indigo-700 active:to-blue-700 transition-colors"
        >
          <ClipboardList className="w-5 h-5 shrink-0" /> Work Order
        </button>
      </div>

      {models}
    </>
  )
}

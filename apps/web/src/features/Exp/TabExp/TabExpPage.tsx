//#region apps/web/src/features/Exp/TabExp/TabExpPage.tsx
/**
 * TabExpPage — the Expenses page for the Tab (mobile/native) shell.
 *
 * Tab-specific counterpart of ExpPage: it owns the same data loading, IDDate
 * navigation, monthly/yearly aggregates and mutually-exclusive model panels,
 * but renders only the touch layout (no useIsTab, no wide desktop table) and
 * uses the independent TabExpDailyModel for the Daily group.
 *
 * Hierarchy:
 *   Expenses
 *     ├─ Tabs        → Daily / Emp / Monthly / Yearly
 *     └─ Models      → Daily (TabExpDailyModel) | Emp | Monthly (TabExpMonthlyModel)
 *                      | Yearly (TabExpYearlyModel)
 *
 * Alt+D / Alt+E / Alt+M / Alt+Y toggle the model panels (mutually exclusive).
 * After a save, refreshDay() re-reads totals WITHOUT toggling `loading`, so the
 * open continuous-entry form stays mounted and keeps its state.
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Building2 } from 'lucide-react'
import { useAuthStore } from '@/features/Auth'
import { getTotalDays, getTotalHierarchy } from '@/features/Total/Total.api'
import type { DayDTO, TotalHierarchyDTO } from '@/features/Total/Total.types'
import { todayIDD } from '../Exp.utils'
import { ExpEmpModel } from '../ExpEmp/ExpEmpModel'
import { TabExpDailyModel } from './TabExpDaily/TabExpDailyModel'
import { TabExpMonthlyModel } from './TabExpMonthly/TabExpMonthlyModel'
import { TabExpYearlyModel } from './TabExpYearly/TabExpYearlyModel'

// -------------------------------------------------------------------------------
// -- TabExpPage ------------------------------------------------------------------
// -------------------------------------------------------------------------------

export function TabExpPage() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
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
      setDay(days.find((d) => d.idDate === idd) ?? null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load expenses')
    } finally {
      setLoading(false)
    }
  }, [year, month, idd])

  // Refresh after a save — does NOT toggle `loading`, so the continuous-entry form
  // stays mounted and keeps its state.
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
  // reflect the whole month, not just the selected IDDate.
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

  // Yearly aggregates — whole-year totals from the Total hierarchy.
  const yearlyTotals = useMemo(() => {
    const y = hierarchy?.years.find((h) => h.year === year)
    return {
      Exp_Yearly: y?.totals.Exp_Yearly ?? 0,
      Exp_YearlyVat: y?.totals.Exp_YearlyVat ?? 0,
      Exp_YearlyPaid: y?.totals.Exp_YearlyPaid ?? 0,
    }
  }, [hierarchy, year])

  useEffect(() => {
    loadDay()
  }, [loadDay])

  // -- Alt+D / Alt+E / Alt+M / Alt+Y: toggle model panels (mutually exclusive) --

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return
      const key = e.key.toLowerCase()
      if (!['d', 'e', 'm', 'y'].includes(key)) return
      e.preventDefault()
      setDailyOpen(key === 'd' ? (prev) => !prev : false)
      setEmployeeOpen(key === 'e' ? (prev) => !prev : false)
      setMonthlyOpen(key === 'm' ? (prev) => !prev : false)
      setYearlyOpen(key === 'y' ? (prev) => !prev : false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // -- Group open handler (mutually exclusive) --

  const openGroup = (groupKey: string) => {
    setDailyOpen(groupKey === 'daily')
    setEmployeeOpen(groupKey === 'emp')
    setMonthlyOpen(groupKey === 'monthly')
    setYearlyOpen(groupKey === 'yearly')
  }

  // -- Bottom entry panels --

  const models = (
    <>
      {/* TabExpDailyModel for  Daily */}
      {dailyOpen && (
        <TabExpDailyModel
          idd={idd}
          onSaved={refreshDay}
          onClose={() => setDailyOpen(false)}
        />
      )}

      {/* ExpEmpModel for  Employee */}
      {employeeOpen && (
        <ExpEmpModel
          idd={idd}
          isTab
          onSaved={refreshDay}
          onClose={() => setEmployeeOpen(false)}
        />
      )}

      {/* TabExpMonthlyModel for  Monthly */}
      {monthlyOpen && (
        <TabExpMonthlyModel
          idd={idd}
          onSaved={refreshDay}
          onClose={() => setMonthlyOpen(false)}
        />
      )}

      {/* TabExpYearlyModel for  Yearly */}
      {yearlyOpen && (
        <TabExpYearlyModel
          idd={idd}
          onSaved={refreshDay}
          onClose={() => setYearlyOpen(false)}
        />
      )}
    </>
  )

  // -- Main render (Tab layout only) --

  return (
    <div className="work-orders-shell-bleed flex flex-col gap-3">
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto">
      {/* Card for  Expense tabs */}
      <div className="grid grid-cols-4 border-y border-gray-300 bg-white">
        {/* Button for  Daily tab */}
        <button
          type="button"
          onClick={() => openGroup('daily')}
          className={`h-12 border-r border-gray-300 text-sm font-bold transition-colors ${dailyOpen ? 'bg-sky-300 text-gray-900' : 'bg-sky-100 text-gray-900 active:bg-sky-200'}`}
        >
          Daily
        </button>
        {/* Button for  Emp tab */}
        <button
          type="button"
          onClick={() => openGroup('emp')}
          className={`h-12 border-r border-gray-300 text-sm font-bold transition-colors ${employeeOpen ? 'bg-violet-300 text-gray-900' : 'bg-violet-100 text-gray-900 active:bg-violet-200'}`}
        >
          Emp
        </button>
        {/* Button for  Monthly tab */}
        <button
          type="button"
          onClick={() => openGroup('monthly')}
          className={`h-12 border-r border-gray-300 text-sm font-bold transition-colors ${monthlyOpen ? 'bg-emerald-300 text-gray-900' : 'bg-emerald-100 text-gray-900 active:bg-emerald-200'}`}
        >
          Monthly
        </button>
        {/* Button for  Yearly tab */}
        <button
          type="button"
          onClick={() => openGroup('yearly')}
          className={`h-12 text-sm font-bold transition-colors ${yearlyOpen ? 'bg-amber-300 text-gray-900' : 'bg-amber-100 text-gray-900 active:bg-amber-200'}`}
        >
          Yearly
        </button>
      </div>

      {loading ? (
        /* Card for  Loading */
        <div className="p-8 text-center text-muted-foreground">Loading...</div>
      ) : error ? (
        /* AibCard for  Error */
        <div className="p-8 text-center text-destructive text-sm">{error}</div>
      ) : null}

      {models}
      </div>

      {/* Card for  Footer action row */}
      <div className="flex shrink-0 items-center gap-2 bg-background pb-[env(safe-area-inset-bottom,0px)] pt-1">
        {/* Button for  Work Orders */}
        <button
          type="button"
          onClick={() => navigate('/order-work-order')}
          className="flex-1 h-12 inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 text-base font-semibold text-white shadow-md transition-colors active:from-amber-700 active:to-orange-700"
        >
          <Building2 className="w-5 h-5 shrink-0" /> Work Orders
        </button>
      </div>
    </div>
  )
}

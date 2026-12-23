//#region apps/web/src/features/Total_Cash/TotalCashPage.tsx
/**
 * TotalCashPage — Main page for the Total Cash hierarchy feature.
 *
 * Expandable tree table: Total > Year > Month > Day
 * with 37 numeric columns across 7 financial column groups.
 * Uses manual <table> (NOT AibTable) with horizontal scroll,
 * sticky date/level column, and two-row group headers.
 * Day rows are clickable → open TotalCashDayDetailModal.
 */
//#endregion

import { useEffect, useMemo, useState } from 'react'
import { AibButtonRefresh } from '@/core/AibComponents/AibButton'
import { AibCardError } from '@/core/AibComponents/AibCard'
import { AibPageHeader } from '@/core/AibComponents/AibPageHeader'

import {
  getTotalCashHierarchy,
  getTotalCashDays,
} from './Total_Cash.api'
import {
  COLUMN_GROUPS,
  TOTAL_CASH_TABLE_STYLES,
  type ComMainCashTotalsDTO,
  type DayCashDTO,
  type CashDayDetailModalState,
  type TotalCashHierarchyDTO,
  type TotalCashPageState,
  type CashWorkDetailModalState,
  type CashSaleDetailModalState,
  type CashBulkDetailModalState,
  type CashExpDailyModalState,
  type CashExpMonthlyModalState,
  type CashExpYearlyModalState,
  type CashCapAssetModalState,
  type CashCapEquityModalState,
  type CashCapExpenseModalState,
  type CashPurchDetailModalState,
  type CashPurchBulkDetailModalState,
  type CashProdOpenStockModalState,
  type CashProdDamageModalState,
  type CashProdCorrectionModalState,
  type CashBulkProdOpenStockModalState,
  type CashBulkProdCorrectionModalState,
} from './Total_Cash.types'
import { TotalCashDayDetailModal } from './TotalCashDayDetail/TotalCashDayDetailModal'
import { TotalCashWorkSheet } from './TotalCashDayDetail/TotalCashWork/TotalCashWorkSheet'
import { TotalCashSaleSheet } from './TotalCashDayDetail/TotalCashSale/TotalCashSaleSheet'
import { TotalCashBulkSaleSheet } from './TotalCashDayDetail/TotalCashBulkSale/TotalCashBulkSaleSheet'
import { TotalCashExpDailySheet } from './TotalCashDayDetail/TotalCashExp/TotalCashExpDailySheet'
import { TotalCashExpMonthlySheet } from './TotalCashDayDetail/TotalCashExp/TotalCashExpMonthlySheet'
import { TotalCashExpYearlySheet } from './TotalCashDayDetail/TotalCashExp/TotalCashExpYearlySheet'
import { TotalCashCapAssetSheet } from './TotalCashDayDetail/TotalCashCap/TotalCashCapAssetSheet'
import { TotalCashCapEquitySheet } from './TotalCashDayDetail/TotalCashCap/TotalCashCapEquitySheet'
import { TotalCashCapExpenseSheet } from './TotalCashDayDetail/TotalCashCap/TotalCashCapExpenseSheet'
import { TotalCashPurchSheet } from './TotalCashDayDetail/TotalCashPurch/TotalCashPurchSheet'
import { TotalCashPurchBulkSheet } from './TotalCashDayDetail/TotalCashPurchBulk/TotalCashPurchBulkSheet'
import { TotalCashProdOpenStockSheet } from './TotalCashDayDetail/TotalCashProd/TotalCashProdOpenStockSheet'
import { TotalCashProdDamageSheet } from './TotalCashDayDetail/TotalCashProd/TotalCashProdDamageSheet'
import { TotalCashProdCorrectionSheet } from './TotalCashDayDetail/TotalCashProd/TotalCashProdCorrectionSheet'
import { TotalCashBulkProdOpenStockSheet } from './TotalCashDayDetail/TotalCashBulkProd/TotalCashBulkProdOpenStockSheet'
import { TotalCashBulkProdCorrectionSheet } from './TotalCashDayDetail/TotalCashBulkProd/TotalCashBulkProdCorrectionSheet'
import {
  buildMonthKey,
  formatNumber,
  formatMonthName,
  formatYearLabel,
  formatDayLabel,
  getGroupIsAllZero,
} from './Total_Cash.utils'

// ── Group Visibility Helpers ──────

const ALL_GROUP_KEYS = new Set(COLUMN_GROUPS.map((g) => g.key))

// ── Initial State ──────

const INITIAL_PAGE_STATE: TotalCashPageState = {
  expandedTotal: false,
  expandedYears: new Set(),
  expandedMonths: new Set(),
  loadingDays: new Set(),
  dayCache: new Map(),
  failedMonths: new Set(),
}

// ── Component ──────

export function TotalCashPage() {
  const [hierarchy, setHierarchy] = useState<TotalCashHierarchyDTO | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pageState, setPageState] = useState<TotalCashPageState>(INITIAL_PAGE_STATE)
  const [visibleGroups, setVisibleGroups] = useState<Set<string>>(ALL_GROUP_KEYS)

  // ── Day Detail Modal ──────

  const [dayDetailModal, setDayDetailModal] = useState<CashDayDetailModalState>({
    isOpen: false,
    idDate: null,
    loading: false,
    error: null,
  })
  const [dayDetailDateLabel, setDayDetailDateLabel] = useState('')
  const [workDetailModal, setWorkDetailModal] = useState<CashWorkDetailModalState>({
    isOpen: false,
    idWork: null,
    loading: false,
    error: null,
  })
  const [saleDetailModal, setSaleDetailModal] = useState<CashSaleDetailModalState>({
    isOpen: false,
    idSale: null,
    loading: false,
    error: null,
  })
  const [bulkDetailModal, setBulkDetailModal] = useState<CashBulkDetailModalState>({
    isOpen: false,
    idBulk: null,
    loading: false,
    error: null,
  })
  const [expDailyModal, setExpDailyModal] = useState<CashExpDailyModalState>({ isOpen: false, idDaily: null, loading: false, error: null })
  const [expMonthlyModal, setExpMonthlyModal] = useState<CashExpMonthlyModalState>({ isOpen: false, idMonthly: null, loading: false, error: null })
  const [expYearlyModal, setExpYearlyModal] = useState<CashExpYearlyModalState>({ isOpen: false, idYearly: null, loading: false, error: null })
  const [capAssetModal, setCapAssetModal] = useState<CashCapAssetModalState>({ isOpen: false, idAsset: null, loading: false, error: null })
  const [capEquityModal, setCapEquityModal] = useState<CashCapEquityModalState>({ isOpen: false, idEquity: null, loading: false, error: null })
  const [capExpenseModal, setCapExpenseModal] = useState<CashCapExpenseModalState>({ isOpen: false, idExpense: null, loading: false, error: null })
  const [purchDetailModal, setPurchDetailModal] = useState<CashPurchDetailModalState>({ isOpen: false, idPurchase: null, loading: false, error: null })
  const [purchBulkDetailModal, setPurchBulkDetailModal] = useState<CashPurchBulkDetailModalState>({ isOpen: false, idPurchase: null, loading: false, error: null })
  const [prodOpenStockModal, setProdOpenStockModal] = useState<CashProdOpenStockModalState>({ isOpen: false, idOpenStock: null, loading: false, error: null })
  const [prodDamageModal, setProdDamageModal] = useState<CashProdDamageModalState>({ isOpen: false, idDamage: null, loading: false, error: null })
  const [prodCorrectionModal, setProdCorrectionModal] = useState<CashProdCorrectionModalState>({ isOpen: false, idCorrection: null, loading: false, error: null })
  const [bulkProdOpenStockModal, setBulkProdOpenStockModal] = useState<CashBulkProdOpenStockModalState>({ isOpen: false, idOpenStock: null, loading: false, error: null })
  const [bulkProdCorrectionModal, setBulkProdCorrectionModal] = useState<CashBulkProdCorrectionModalState>({ isOpen: false, idCorrection: null, loading: false, error: null })

  // ── Data Loading ──────

  const loadHierarchy = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getTotalCashHierarchy()
      setHierarchy(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load hierarchy')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadHierarchy()
  }, [])

  // ── Dataset-Level Muted Groups ──────

  /**
   * Compute which column groups are all-zero across the entire dataset.
   * A group is muted when every column in that group is zero in the
   * grand total AND every year AND every month.
   */
  const mutedGroupKeys = useMemo(() => {
    if (!hierarchy) return new Set<string>()

    const allTotals: ComMainCashTotalsDTO[] = [
      hierarchy.total,
      ...hierarchy.years.map((y) => y.totals),
      ...hierarchy.years.flatMap((y) => y.months.map((m) => m.totals)),
    ]

    return new Set(
      COLUMN_GROUPS
        .filter((group) => allTotals.every((t) => getGroupIsAllZero(t, group.key)))
        .map((group) => group.key),
    )
  }, [hierarchy])

  // ── Column Group Visibility ──────

  const visibleColumnGroups = useMemo(
    () => COLUMN_GROUPS.filter((g) => visibleGroups.has(g.key)),
    [visibleGroups],
  )

  const toggleGroup = (groupKey: string) => {
    setVisibleGroups((prev) => {
      const next = new Set(prev)
      if (next.has(groupKey)) {
        // Prevent hiding the last visible group
        if (next.size > 1) next.delete(groupKey)
      } else {
        next.add(groupKey)
      }
      return next
    })
  }

  // ── Expand / Collapse ──────

  const toggleTotal = () => {
    setPageState((prev) => ({
      ...prev,
      expandedTotal: !prev.expandedTotal,
    }))
  }

  const toggleYear = (year: number) => {
    setPageState((prev) => {
      const next = new Set(prev.expandedYears)
      if (next.has(year)) {
        next.delete(year)
      } else {
        next.add(year)
      }
      return { ...prev, expandedYears: next }
    })
  }

  const toggleMonth = async (year: number, month: number) => {
    const monthKey = buildMonthKey(year, month)

    setPageState((prev) => {
      const nextExpanded = new Set(prev.expandedMonths)
      const nextLoading = new Set(prev.loadingDays)
      const nextFailed = new Set(prev.failedMonths)

      if (nextExpanded.has(monthKey)) {
        // Collapse
        nextExpanded.delete(monthKey)
        nextFailed.delete(monthKey)
        return { ...prev, expandedMonths: nextExpanded, failedMonths: nextFailed }
      }

      // Expand — mark loading if not cached
      nextExpanded.add(monthKey)
      nextFailed.delete(monthKey)
      if (!prev.dayCache.has(monthKey)) {
        nextLoading.add(monthKey)
      }

      return { ...prev, expandedMonths: nextExpanded, loadingDays: nextLoading, failedMonths: nextFailed }
    })

    // Fetch days if not cached
    if (!pageState.dayCache.has(monthKey)) {
      try {
        const days = await getTotalCashDays(year, month)
        // Deduplicate by idDate before caching (defense against duplicate Com_Main rows)
        const uniqueByDate = new Map<number, DayCashDTO>()
        for (const d of days) {
          if (!uniqueByDate.has(d.idDate)) uniqueByDate.set(d.idDate, d)
        }
        const uniqueDays = Array.from(uniqueByDate.values())
        setPageState((prev) => {
          const nextCache = new Map(prev.dayCache)
          nextCache.set(monthKey, uniqueDays)
          const nextLoading = new Set(prev.loadingDays)
          nextLoading.delete(monthKey)
          const nextFailed = new Set(prev.failedMonths)
          nextFailed.delete(monthKey)
          return { ...prev, dayCache: nextCache, loadingDays: nextLoading, failedMonths: nextFailed }
        })
      } catch (err) {
        console.error('Failed to load days for', monthKey, err)
        setPageState((prev) => {
          const nextLoading = new Set(prev.loadingDays)
          nextLoading.delete(monthKey)
          const nextFailed = new Set(prev.failedMonths)
          nextFailed.add(monthKey)
          return { ...prev, loadingDays: nextLoading, failedMonths: nextFailed }
        })
      }
    }
  }

  // ── Day Detail Modal Handlers ──────

  const openDayDetail = (day: DayCashDTO) => {
    setDayDetailModal({ isOpen: true, idDate: day.idDate, loading: false, error: null })
    setDayDetailDateLabel(formatDayLabel(day))
  }

  const closeDayDetail = () => {
    setDayDetailModal({ isOpen: false, idDate: null, loading: false, error: null })
    setDayDetailDateLabel('')
  }

  const onSelectWorkOrder = (idWork: number) => {
    setWorkDetailModal({ isOpen: true, idWork, loading: false, error: null })
  }

  const closeWorkDetail = () => {
    setWorkDetailModal({ isOpen: false, idWork: null, loading: false, error: null })
  }

  const onSelectSale = (idSale: number) => {
    setSaleDetailModal({ isOpen: true, idSale, loading: false, error: null })
  }

  const closeSaleDetail = () => {
    setSaleDetailModal({ isOpen: false, idSale: null, loading: false, error: null })
  }

  const onSelectBulk = (idBulk: number) => {
    setBulkDetailModal({ isOpen: true, idBulk, loading: false, error: null })
  }

  const closeBulkDetail = () => {
    setBulkDetailModal({ isOpen: false, idBulk: null, loading: false, error: null })
  }

  const onSelectExpense = (type: string, id: number) => {
    switch (type) {
      case 'daily': setExpDailyModal({ isOpen: true, idDaily: id, loading: false, error: null }); break
      case 'monthly': setExpMonthlyModal({ isOpen: true, idMonthly: id, loading: false, error: null }); break
      case 'yearly': setExpYearlyModal({ isOpen: true, idYearly: id, loading: false, error: null }); break
    }
  }

  const closeExpDaily = () => setExpDailyModal({ isOpen: false, idDaily: null, loading: false, error: null })
  const closeExpMonthly = () => setExpMonthlyModal({ isOpen: false, idMonthly: null, loading: false, error: null })
  const closeExpYearly = () => setExpYearlyModal({ isOpen: false, idYearly: null, loading: false, error: null })

  const onSelectCapital = (type: string, id: number) => {
    switch (type) {
      case 'asset': setCapAssetModal({ isOpen: true, idAsset: id, loading: false, error: null }); break
      case 'equity': setCapEquityModal({ isOpen: true, idEquity: id, loading: false, error: null }); break
      case 'expense': setCapExpenseModal({ isOpen: true, idExpense: id, loading: false, error: null }); break
    }
  }

  const closeCapAsset = () => setCapAssetModal({ isOpen: false, idAsset: null, loading: false, error: null })
  const closeCapEquity = () => setCapEquityModal({ isOpen: false, idEquity: null, loading: false, error: null })
  const closeCapExpense = () => setCapExpenseModal({ isOpen: false, idExpense: null, loading: false, error: null })

  const onSelectPurchase = (type: string, id: number) => {
    if (type === 'purchase') setPurchDetailModal({ isOpen: true, idPurchase: id, loading: false, error: null })
    else if (type === 'bulk') setPurchBulkDetailModal({ isOpen: true, idPurchase: id, loading: false, error: null })
  }

  const closePurchDetail = () => setPurchDetailModal({ isOpen: false, idPurchase: null, loading: false, error: null })
  const closePurchBulkDetail = () => setPurchBulkDetailModal({ isOpen: false, idPurchase: null, loading: false, error: null })

  const onSelectProd = (type: string, id: number) => {
    if (type === 'openstock') setProdOpenStockModal({ isOpen: true, idOpenStock: id, loading: false, error: null })
    else if (type === 'damage') setProdDamageModal({ isOpen: true, idDamage: id, loading: false, error: null })
    else if (type === 'correction') setProdCorrectionModal({ isOpen: true, idCorrection: id, loading: false, error: null })
  }

  const onSelectBulkProd = (type: string, id: number) => {
    if (type === 'openstock') setBulkProdOpenStockModal({ isOpen: true, idOpenStock: id, loading: false, error: null })
    else if (type === 'correction') setBulkProdCorrectionModal({ isOpen: true, idCorrection: id, loading: false, error: null })
  }

  const closeProdOpenStock = () => setProdOpenStockModal({ isOpen: false, idOpenStock: null, loading: false, error: null })
  const closeProdDamage = () => setProdDamageModal({ isOpen: false, idDamage: null, loading: false, error: null })
  const closeProdCorrection = () => setProdCorrectionModal({ isOpen: false, idCorrection: null, loading: false, error: null })
  const closeBulkProdOpenStock = () => setBulkProdOpenStockModal({ isOpen: false, idOpenStock: null, loading: false, error: null })
  const closeBulkProdCorrection = () => setBulkProdCorrectionModal({ isOpen: false, idCorrection: null, loading: false, error: null })

  // ── Derived Values ──────

  const totalVisibleCols = visibleColumnGroups.reduce((sum, g) => sum + g.columns.length, 0)

  /** Equal width for every numeric column. Date column is fixed at 200px. */
  const BASE_COL_WIDTH = 80
  const tableMinWidth = 200 + totalVisibleCols * BASE_COL_WIDTH
  const numericColWidth = totalVisibleCols > 0
    ? `${BASE_COL_WIDTH}px`
    : 'auto'

  // ── Render Helpers ──────

  /** Render all numeric data cells for a row, applying muted styling to all-zero groups */
  const renderDataCells = (totals: ComMainCashTotalsDTO, rowClass: string) => {
    return visibleColumnGroups.map((group) => {
      const isAllZero = getGroupIsAllZero(totals, group.key)
      return group.columns.map((col) => {
        const value = totals[col.key as keyof ComMainCashTotalsDTO]
        const cellClass = isAllZero
          ? TOTAL_CASH_TABLE_STYLES.cellNumericMuted
          : TOTAL_CASH_TABLE_STYLES.cellNumeric
        return (
          <td key={`${rowClass}-${group.key}-${col.key}`} className={cellClass}>
            {formatNumber(value)}
          </td>
        )
      })
    })
  }

  /** Render loading placeholder cells spanning visible columns */
  const renderLoadingRow = (monthKey: string) => {
    const totalCols = visibleColumnGroups.reduce((sum, g) => sum + g.columns.length, 0)
    return (
      <tr key={`loading-${monthKey}`}>
        <td className={TOTAL_CASH_TABLE_STYLES.cellSticky} style={{ paddingLeft: '3rem', width: 200, minWidth: 200 }}>
          <span className="text-muted-foreground italic">Loading days…</span>
        </td>
        <td colSpan={totalCols} className={TOTAL_CASH_TABLE_STYLES.loadingCell}>
          Loading…
        </td>
      </tr>
    )
  }

  /** Render error row when day fetch fails, with retry button */
  const renderFailedRow = (monthKey: string) => {
    const totalCols = visibleColumnGroups.reduce((sum, g) => sum + g.columns.length, 0)
    const [yearStr, monthStr] = monthKey.split('-')
    const year = parseInt(yearStr, 10)
    const month = parseInt(monthStr, 10)
    return (
      <tr key={`failed-${monthKey}`}>
        <td className={TOTAL_CASH_TABLE_STYLES.cellSticky} style={{ paddingLeft: '3rem', width: 200, minWidth: 200 }}>
          <span className="text-destructive italic">Failed to load days</span>
        </td>
        <td colSpan={totalCols} className="p-2 text-center">
          <button
            className="text-xs text-primary hover:underline"
            onClick={(e) => {
              e.stopPropagation()
              toggleMonth(year, month)
            }}
          >
            Retry
          </button>
        </td>
      </tr>
    )
  }

  /**
   * Deduplicate DayCashDTO array by idDate, keeping the first occurrence.
   * Used as defense-in-depth against duplicate Com_Main rows.
   */
  const deduplicateDays = (days: DayCashDTO[]): DayCashDTO[] => {
    const seen = new Set<number>()
    return days.filter((d) => {
      if (seen.has(d.idDate)) return false
      seen.add(d.idDate)
      return true
    })
  }

  /** Render day rows for an expanded month — each row is clickable */
  const renderDayRows = (days: DayCashDTO[]) => {
    const uniqueDays = deduplicateDays(days)
    return uniqueDays.map((day) => (
      <tr
        key={`day-${day.idDate}`}
        className={TOTAL_CASH_TABLE_STYLES.rowDay}
      >
        <td
          className={`${TOTAL_CASH_TABLE_STYLES.rowDaySticky} cursor-pointer hover:bg-accent/50`}
          style={{ width: 200, minWidth: 200 }}
          onClick={() => openDayDetail(day)}
        >
          {formatDayLabel(day)}
        </td>
        {visibleColumnGroups.map((group) => {
          const isAllZero = getGroupIsAllZero(day.totals, group.key)
          return group.columns.map((col) => {
            const value = day.totals[col.key as keyof ComMainCashTotalsDTO]
            const cellClass = isAllZero
              ? TOTAL_CASH_TABLE_STYLES.cellNumericMuted
              : TOTAL_CASH_TABLE_STYLES.cellNumeric
            return (
              <td
                key={`day-${day.idDate}-${group.key}-${col.key}`}
                className={cellClass}
              >
                {formatNumber(value)}
              </td>
            )
          })
        })}
      </tr>
    ))
  }

  // ── Header ──────

  const renderTableHeader = () => {
    return (
      <thead className={TOTAL_CASH_TABLE_STYLES.theadSticky}>
        {/* Row 1: Group headers with colspan */}
        <tr>
          <th className={TOTAL_CASH_TABLE_STYLES.levelHeader} rowSpan={2} style={{ width: 200, minWidth: 200 }}>
            Level / Date
          </th>
          {visibleColumnGroups.map((group) => (
            <th
              key={`group-${group.key}`}
              colSpan={group.columns.length}
              className={mutedGroupKeys.has(group.key)
                ? TOTAL_CASH_TABLE_STYLES.groupHeaderMuted
                : TOTAL_CASH_TABLE_STYLES.groupHeader
              }
            >
              {group.name}
            </th>
          ))}
        </tr>

        {/* Row 2: Individual column headers */}
        <tr>
          {visibleColumnGroups.map((group) =>
            group.columns.map((col) => (
              <th
                key={`col-${col.key}`}
                className={TOTAL_CASH_TABLE_STYLES.columnHeader}
                style={{ width: numericColWidth }}
              >
                {col.label}
              </th>
            ))
          )}
        </tr>
      </thead>
    )
  }

  // ── Body ──────

  const renderTableBody = () => {
    if (!hierarchy) return null

    const rows: React.ReactNode[] = []

    // Total row (expandable — toggles year rows visibility)
    rows.push(
      <tr
        key="total"
        className={TOTAL_CASH_TABLE_STYLES.rowTotal}
        onClick={toggleTotal}
      >
        <td className={TOTAL_CASH_TABLE_STYLES.rowTotalSticky} style={{ width: 200, minWidth: 200 }}>
          <span className={TOTAL_CASH_TABLE_STYLES.toggle}>
            {pageState.expandedTotal ? '▼' : '▶'}
          </span>
          {' '}Total Cash
        </td>
        {renderDataCells(hierarchy.total, 'total')}
      </tr>
    )

    // Year rows (visible only when Total is expanded)
    if (pageState.expandedTotal) {
      for (const yearData of hierarchy.years) {
        const isYearExpanded = pageState.expandedYears.has(yearData.year)

        rows.push(
          <tr
            key={`year-${yearData.year}`}
            className={TOTAL_CASH_TABLE_STYLES.rowYear}
            onClick={() => toggleYear(yearData.year)}
          >
            <td className={TOTAL_CASH_TABLE_STYLES.rowYearSticky} style={{ width: 200, minWidth: 200 }}>
              <span className={TOTAL_CASH_TABLE_STYLES.toggle}>
                {isYearExpanded ? '▼' : '▶'}
              </span>
              {' '}{formatYearLabel(yearData.year)}
            </td>
            {renderDataCells(yearData.totals, `year-${yearData.year}`)}
          </tr>
        )

        // Month rows (visible only when year is expanded)
        if (isYearExpanded) {
          for (const monthData of yearData.months) {
            const monthKey = buildMonthKey(yearData.year, monthData.month)
            const isMonthExpanded = pageState.expandedMonths.has(monthKey)

            rows.push(
              <tr
                key={`month-${monthKey}`}
                className={TOTAL_CASH_TABLE_STYLES.rowMonth}
                onClick={() => toggleMonth(yearData.year, monthData.month)}
              >
                <td className={TOTAL_CASH_TABLE_STYLES.rowMonthSticky} style={{ width: 200, minWidth: 200 }}>
                  <span className={TOTAL_CASH_TABLE_STYLES.toggle}>
                    {isMonthExpanded ? '▼' : '▶'}
                  </span>
                  {' '}{formatMonthName(monthData.month)}
                </td>
                {renderDataCells(monthData.totals, `month-${monthKey}`)}
              </tr>
            )

            // Day rows (visible only when month is expanded)
            if (isMonthExpanded) {
              if (pageState.loadingDays.has(monthKey)) {
                rows.push(renderLoadingRow(monthKey))
              } else if (pageState.failedMonths.has(monthKey)) {
                rows.push(renderFailedRow(monthKey))
              } else if (pageState.dayCache.has(monthKey)) {
                const days = pageState.dayCache.get(monthKey)!
                rows.push(
                  <tr key={`day-scroll-${monthKey}`}>
                    <td colSpan={1 + totalVisibleCols} className={TOTAL_CASH_TABLE_STYLES.dayScrollCell}>
                      <div className={TOTAL_CASH_TABLE_STYLES.dayScrollWrapper}>
                        <table className={TOTAL_CASH_TABLE_STYLES.dayScrollTable} style={{ minWidth: tableMinWidth }}>
                            <thead>
                            <tr style={{ visibility: 'collapse', height: 0 }}>
                              {/* Table Headers */}
                              <th style={{ width: 200, padding: 0 }}>Date</th>
                              {visibleColumnGroups.map((group) =>
                                group.columns.map((col) => (
                                  <th
                                    key={`hidden-${group.key}-${col.key}`}
                                    style={{ width: numericColWidth, padding: 0 }}
                                  >
                                    {col.label}
                                  </th>
                                ))
                              )}
                            </tr>
                          </thead>
                          <tbody>{renderDayRows(days)}</tbody>
                        </table>
                      </div>
                    </td>
                  </tr>
                )
              }
            }
          }
        }
      }
    }

    return <tbody>{rows}</tbody>
  }

  // ── Main Render ──────

  if (error) {
    return (
      <div className={TOTAL_CASH_TABLE_STYLES.container}>
        {/* AibCard for  Error */}
        <AibCardError error={error} />
        <div className="mt-4">
          {/* AibButton for  Refresh */}
          <AibButtonRefresh onClick={loadHierarchy} loading={loading} />
        </div>
      </div>
    )
  }

  if (!loading && !hierarchy) {
    return (
      <div className={TOTAL_CASH_TABLE_STYLES.container}>
        <p className={TOTAL_CASH_TABLE_STYLES.empty}>No data available.</p>
        <div className="mt-4">
          <AibButtonRefresh onClick={loadHierarchy} loading={loading} />
        </div>
      </div>
    )
  }

  return (
    <div className={TOTAL_CASH_TABLE_STYLES.container}>
      <AibPageHeader title="Total Cash" />

      {/* Group visibility toggles + reload button */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-4 px-2 py-2 border rounded-md bg-muted/20">
        <span className="text-xs sm:text-sm font-medium text-muted-foreground shrink-0">Groups:</span>
        {COLUMN_GROUPS.map((group) => (
          <label key={`chk-${group.key}`} className="inline-flex items-center gap-1 sm:gap-1.5 text-xs sm:text-sm cursor-pointer select-none">
            <input
              type="checkbox"
              className="accent-primary"
              checked={visibleGroups.has(group.key)}
              onChange={() => toggleGroup(group.key)}
            />
            <span className={mutedGroupKeys.has(group.key) ? 'text-muted-foreground' : ''}>
              {group.name}
            </span>
          </label>
        ))}
        <div className="ml-auto w-full sm:w-auto flex justify-end mt-2 sm:mt-0">
          <AibButtonRefresh onClick={loadHierarchy} loading={loading} />
        </div>
      </div>

      <div className={TOTAL_CASH_TABLE_STYLES.scrollWrapper}>
        <table className={TOTAL_CASH_TABLE_STYLES.table} style={{ minWidth: tableMinWidth }}>
          {renderTableHeader()}
          {loading && !hierarchy ? (
            <tbody>
              <tr>
                <td colSpan={1 + totalVisibleCols} className={TOTAL_CASH_TABLE_STYLES.empty}>
                  Loading…
                </td>
              </tr>
            </tbody>
          ) : (
            renderTableBody()
          )}
        </table>
      </div>

      {/* ── Day Detail Modal ────── */}
      <TotalCashDayDetailModal
        isOpen={dayDetailModal.isOpen}
        onClose={closeDayDetail}
        idDate={dayDetailModal.idDate}
        dateLabel={dayDetailDateLabel}
        onSelectWorkOrder={onSelectWorkOrder}
        onSelectSale={onSelectSale}
        onSelectBulk={onSelectBulk}
        onSelectExpense={onSelectExpense}
        onSelectCapital={onSelectCapital}
        onSelectPurchase={onSelectPurchase}
        onSelectProd={onSelectProd}
        onSelectBulkProd={onSelectBulkProd}
      />

      {/* ── Work Order Detail Sheet ────── */}
      <TotalCashWorkSheet
        isOpen={workDetailModal.isOpen}
        onClose={closeWorkDetail}
        idWork={workDetailModal.idWork}
      />

      {/* ── Sale Detail Sheet ────── */}
      <TotalCashSaleSheet
        isOpen={saleDetailModal.isOpen}
        onClose={closeSaleDetail}
        idSale={saleDetailModal.idSale}
      />

      {/* ── Bulk Sale Detail Sheet ────── */}
      <TotalCashBulkSaleSheet
        isOpen={bulkDetailModal.isOpen}
        onClose={closeBulkDetail}
        idBulk={bulkDetailModal.idBulk}
      />

      {/* ── Expense Detail Sheets ────── */}
      <TotalCashExpDailySheet isOpen={expDailyModal.isOpen} onClose={closeExpDaily} idDaily={expDailyModal.idDaily} />
      <TotalCashExpMonthlySheet isOpen={expMonthlyModal.isOpen} onClose={closeExpMonthly} idMonthly={expMonthlyModal.idMonthly} />
      <TotalCashExpYearlySheet isOpen={expYearlyModal.isOpen} onClose={closeExpYearly} idYearly={expYearlyModal.idYearly} />

      {/* ── Capital Detail Sheets ────── */}
      <TotalCashCapAssetSheet isOpen={capAssetModal.isOpen} onClose={closeCapAsset} idAsset={capAssetModal.idAsset} />
      <TotalCashCapEquitySheet isOpen={capEquityModal.isOpen} onClose={closeCapEquity} idEquity={capEquityModal.idEquity} />
        <TotalCashCapExpenseSheet isOpen={capExpenseModal.isOpen} onClose={closeCapExpense} idExpense={capExpenseModal.idExpense} />


      {/* ── Purchase Detail Sheets ────── */}
      <TotalCashPurchSheet isOpen={purchDetailModal.isOpen} onClose={closePurchDetail} idPurchase={purchDetailModal.idPurchase} />
      <TotalCashPurchBulkSheet isOpen={purchBulkDetailModal.isOpen} onClose={closePurchBulkDetail} idPurchase={purchBulkDetailModal.idPurchase} />

      {/* ── Product Detail Sheets ────── */}
      <TotalCashProdOpenStockSheet isOpen={prodOpenStockModal.isOpen} onClose={closeProdOpenStock} idOpenStock={prodOpenStockModal.idOpenStock} />
      <TotalCashProdDamageSheet isOpen={prodDamageModal.isOpen} onClose={closeProdDamage} idDamage={prodDamageModal.idDamage} />
      <TotalCashProdCorrectionSheet isOpen={prodCorrectionModal.isOpen} onClose={closeProdCorrection} idCorrection={prodCorrectionModal.idCorrection} />

      {/* ── Product Bulk Detail Sheets ────── */}
      <TotalCashBulkProdOpenStockSheet isOpen={bulkProdOpenStockModal.isOpen} onClose={closeBulkProdOpenStock} idOpenStock={bulkProdOpenStockModal.idOpenStock} />
      <TotalCashBulkProdCorrectionSheet isOpen={bulkProdCorrectionModal.isOpen} onClose={closeBulkProdCorrection} idCorrection={bulkProdCorrectionModal.idCorrection} />

    </div>
  )
}

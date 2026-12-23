//#region apps/web/src/features/Total/TotalDayDetail/TotalDayDetailModal.tsx
/**
 * DayDetailModal — Sheet-based modal showing Work Orders, Sales, Bulk Sales, and Expenses for a day.
 *
 * Fetches 4 data sources in parallel. Uses shadcn/ui Sheet with sticky ID columns.
 * Work order rows → WorkOrderDetailModal. Sale rows → TotalSaleSheet.
 * Bulk rows → TotalBulkSaleSheet. Expense rows → per-type expense sheets.
 */
//#endregion

import { useEffect, useState } from 'react'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'

import { getDayDetail } from './TotalWork/TotalWork.api'
import { getSalesDayDetail, getBulkDayDetail } from './TotalSale/TotalSale.api'
import { getExpensesDayDetail } from './TotalExp/TotalExp.api'
import { getCapitalsDayDetail } from './TotalCap/TotalCap.api'
import { getPurchasesDayDetail } from './TotalPurch/TotalPurch.api'
import { getProdsDayDetail } from './TotalProd/TotalProd.api'
import { getBulkProdsDayDetail } from './TotalBulkProd/TotalBulkProd.api'
import {
  WORK_ORDER_COLUMNS,
  type DayDetailDTO,
  type WorkOrderSummaryDTO,
} from './TotalWork/TotalWork.types'
import {
  SALES_COLUMNS,
  BULK_COLUMNS,
  type SalesDetailDTO,
  type SalesItemDTO,
  type BulkDetailDTO,
  type BulkItemDTO,
} from './TotalSale/TotalSale.types'
import {
  EXPENSES_COLUMNS,
  type ExpensesDetailDTO,
  type ExpItemDTO,
} from './TotalExp/TotalExp.types'
import {
  CAPITAL_COLUMNS,
  type CapitalsDetailDTO,
  type CapItemDTO,
} from './TotalCap/TotalCap.types'
import {
  PURCHASE_COLUMNS,
  type PurchasesDetailDTO,
  type PurchItemDTO,
} from './TotalPurch/TotalPurch.types'
import {
  PROD_COLUMNS,
  type ProdsDetailDTO,
  type ProdItemDTO,
} from './TotalProd/TotalProd.types'
import {
  Bulk_ProdCOLUMNS,
  type BulkProdsDetailDTO,
  type BulkProdItemDTO,
} from './TotalBulkProd/TotalBulkProd.types'
import { formatNumber } from '../Total.utils'

// ── Props ──────

interface DayDetailModalProps {
  isOpen: boolean
  onClose: () => void
  idDate: number | null
  dateLabel: string
  onSelectWorkOrder: (idWork: number) => void
  onSelectSale: (idSale: number) => void
  onSelectBulk: (idBulk: number) => void
  onSelectExpense: (type: string, id: number) => void
  onSelectCapital: (type: string, id: number) => void
  onSelectPurchase: (type: string, id: number) => void
  onSelectProd: (type: string, id: number) => void
  onSelectBulkProd: (type: string, id: number) => void
}

// ── Component ──────

export function DayDetailModal({
  isOpen,
  onClose,
  idDate,
  dateLabel,
  onSelectWorkOrder,
  onSelectSale,
  onSelectBulk,
  onSelectExpense,
  onSelectCapital,
  onSelectPurchase,
  onSelectProd,
  onSelectBulkProd,
}: DayDetailModalProps) {
  const [data, setData] = useState<DayDetailDTO | null>(null)
  const [salesData, setSalesData] = useState<SalesDetailDTO | null>(null)
  const [bulkData, setBulkData] = useState<BulkDetailDTO | null>(null)
  const [expData, setExpData] = useState<ExpensesDetailDTO | null>(null)
  const [capData, setCapData] = useState<CapitalsDetailDTO | null>(null)
  const [purchData, setPurchData] = useState<PurchasesDetailDTO | null>(null)
  const [prodData, setProdData] = useState<ProdsDetailDTO | null>(null)
  const [bulkProdData, setBulkProdData] = useState<BulkProdsDetailDTO | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // ── Data Fetching ──────

  useEffect(() => {
    if (!isOpen || idDate === null) {
      setData(null)
      setSalesData(null)
      setBulkData(null)
      setExpData(null)
      setCapData(null)
      setPurchData(null)
      setProdData(null)
      setBulkProdData(null)
      setError(null)
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)

    Promise.all([
      getDayDetail(idDate),
      getSalesDayDetail(idDate),
      getBulkDayDetail(idDate),
      getExpensesDayDetail(idDate),
      getCapitalsDayDetail(idDate),
      getPurchasesDayDetail(idDate),
      getProdsDayDetail(idDate),
      getBulkProdsDayDetail(idDate),
    ])
      .then(([dayResult, salesResult, bulkResult, expResult, capResult, purchResult, prodResult, bulkProdResult]) => {
        if (!cancelled) {
          setData(dayResult)
          setSalesData(salesResult)
          setBulkData(bulkResult)
          setExpData(expResult)
          setCapData(capResult)
          setPurchData(purchResult)
          setProdData(prodResult)
          setBulkProdData(bulkProdResult)
          setLoading(false)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load day detail')
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [isOpen, idDate])

  // ── Retry Handler ──────

  const handleRetry = () => {
    if (idDate === null) return
    setLoading(true)
    setError(null)
    Promise.all([
      getDayDetail(idDate),
      getSalesDayDetail(idDate),
      getBulkDayDetail(idDate),
      getExpensesDayDetail(idDate),
      getCapitalsDayDetail(idDate),
      getPurchasesDayDetail(idDate),
      getProdsDayDetail(idDate),
      getBulkProdsDayDetail(idDate),
    ])
      .then(([dayResult, salesResult, bulkResult, expResult, capResult, purchResult, prodResult, bulkProdResult]) => {
        setData(dayResult)
        setSalesData(salesResult)
        setBulkData(bulkResult)
        setExpData(expResult)
        setCapData(capResult)
        setPurchData(purchResult)
        setProdData(prodResult)
        setBulkProdData(bulkProdResult)
        setLoading(false)
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load day detail')
        setLoading(false)
      })
  }

  // ── Column Layout Config ──────

  const colStyles: Record<string, { minWidth: number; truncate: boolean }> = {
    idWork:        { minWidth: 40,  truncate: false },
    iddFormatted:  { minWidth: 80,  truncate: false },
    customerName:  { minWidth: 140, truncate: true },
    directorName:  { minWidth: 100, truncate: true },
    tam:           { minWidth: 70,  truncate: false },
    discount:      { minWidth: 70,  truncate: false },
    sAmount:       { minWidth: 70,  truncate: false },
    paid:          { minWidth: 70,  truncate: false },
    vAmount:       { minWidth: 60,  truncate: false },
    finalized:     { minWidth: 60,  truncate: false },
  }

  const salesColStyles: Record<string, { minWidth: number; truncate: boolean }> = {
    idSale:     { minWidth: 40,  truncate: false },
    saleAmount: { minWidth: 70,  truncate: false },
    discount:   { minWidth: 70,  truncate: false },
    subtotal:   { minWidth: 70,  truncate: false },
    paid:       { minWidth: 70,  truncate: false },
    vat:        { minWidth: 60,  truncate: false },
    finalized:  { minWidth: 60,  truncate: false },
  }

  const bulkColStyles: Record<string, { minWidth: number; truncate: boolean }> = {
    idBulk:     { minWidth: 40,  truncate: false },
    bulkAmount: { minWidth: 70,  truncate: false },
    discount:   { minWidth: 70,  truncate: false },
    subtotal:   { minWidth: 70,  truncate: false },
    paid:       { minWidth: 70,  truncate: false },
    vat:        { minWidth: 60,  truncate: false },
    finalized:  { minWidth: 60,  truncate: false },
  }

  // ── Cell Rendering ──────

  const renderCellValue = (row: WorkOrderSummaryDTO, col: (typeof WORK_ORDER_COLUMNS)[number]) => {
    const value = row[col.key as keyof WorkOrderSummaryDTO]
    if (typeof value === 'number') {
      return formatNumber(value)
    }
    return String(value ?? '')
  }

  const renderSalesCellValue = (row: SalesItemDTO, col: (typeof SALES_COLUMNS)[number]) => {
    const value = row[col.key as keyof SalesItemDTO]
    if (typeof value === 'number') {
      return formatNumber(value)
    }
    return String(value ?? '')
  }

  const renderBulkCellValue = (row: BulkItemDTO, col: (typeof BULK_COLUMNS)[number]) => {
    const value = row[col.key as keyof BulkItemDTO]
    if (typeof value === 'number') {
      return formatNumber(value)
    }
    return String(value ?? '')
  }

  const renderExpCellValue = (row: ExpItemDTO, col: (typeof EXPENSES_COLUMNS)[number]) => {
    const value = row[col.key as keyof ExpItemDTO]
    if (col.key === 'type') return String(value)
    if (typeof value === 'number') return formatNumber(value)
    return String(value ?? '')
  }

  const renderCapCellValue = (row: CapItemDTO, col: (typeof CAPITAL_COLUMNS)[number]) => {
    const value = row[col.key as keyof CapItemDTO]
    if (col.key === 'type') return String(value)
    if (typeof value === 'number') return formatNumber(value)
    return String(value ?? '')
  }

  const purchColStyles: Record<string, { minWidth: number; truncate: boolean }> = {
    type:        { minWidth: 50,  truncate: false },
    id:          { minWidth: 40,  truncate: false },
    supplierName:{ minWidth: 120, truncate: true },
    amount:      { minWidth: 70,  truncate: false },
    discount:    { minWidth: 60,  truncate: false },
    paid:        { minWidth: 60,  truncate: false },
    vat:         { minWidth: 45,  truncate: false },
    vAmount:     { minWidth: 65,  truncate: false },
    focAmount:   { minWidth: 55,  truncate: false },
    exp:         { minWidth: 50,  truncate: false },
    expPaid:     { minWidth: 55,  truncate: false },
    finalized:   { minWidth: 45,  truncate: false },
  }

  const renderPurchCellValue = (row: PurchItemDTO, col: (typeof PURCHASE_COLUMNS)[number]) => {
    const value = row[col.key as keyof PurchItemDTO]
    if (col.key === 'type') return String(value).toUpperCase()
    if (typeof value === 'number') return formatNumber(value)
    return String(value ?? '')
  }

  // ── Derived Counts ──────

  const workOrderCount = data?.workOrders.length ?? 0
  const salesCount = salesData?.items.length ?? 0
  const bulkCount = bulkData?.items.length ?? 0
  const expCount = expData?.items.length ?? 0
  const capCount = capData?.items.length ?? 0
  const purchCount = purchData?.items.length ?? 0
  const prodCount = prodData?.items.length ?? 0
  const bulkProdCount = bulkProdData?.items.length ?? 0

  // ── Main Render ──────

  return (
    // Sheet for  Total Day Detail
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      {/* Sheet for  Total Day Detail */}
      <SheetContent side="right" className="sm:max-w-5xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Total Day - {dateLabel}</SheetTitle>
          <SheetDescription>
            {data || salesData || bulkData || expData
              ? `${workOrderCount} work, ${salesCount} sale, ${bulkCount} bulk, ${expCount} exp, ${capCount} cap, ${purchCount} purch, ${prodCount} prod, ${bulkProdCount} p.bulk`
              : 'Loading\u2026'}
          </SheetDescription>
        </SheetHeader>

        {/* ── Loading State ────── */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            {/* Loading spinner */}
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
          </div>
        )}

        {/* ── Error State ────── */}
        {error && !loading && (
          <div className="flex flex-col items-center gap-4 py-12">
            <p className="text-destructive text-sm">{error}</p>
            {/* Button for Retry */}
            <button
              type="button"
              className="text-sm text-primary underline underline-offset-4 hover:text-primary/80"
              onClick={handleRetry}
            >
              Retry
            </button>
          </div>
        )}

        {/* ── Empty State ────── */}
        {!loading && !error && data && data.workOrders.length === 0 && salesData && salesData.items.length === 0 && bulkData && bulkData.items.length === 0 && expData && expData.items.length === 0 && capData && capData.items.length === 0 && purchData && purchData.items.length === 0 && prodData && prodData.items.length === 0 && bulkProdData && bulkProdData.items.length === 0 && (
          <p className="py-12 text-center text-muted-foreground">
            No items for this date
          </p>
        )}

        {/* ── Work Orders Table ────── */}
        {/* Columns: # | IDD | Customer | Director | TAM | Disc | Subtotal | Paid | VAT | Final */}
        {!loading && !error && data && data.workOrders.length > 0 && (
          <div className="mt-4">
            <h3 className="text-sm font-semibold mb-2">Work Orders</h3>
            <div className="overflow-auto rounded-md border">
              <table className="w-full border-collapse table-fixed" style={{ minWidth: 800 }}>
                <thead className="sticky top-0 z-30">
                  <tr>
                    {WORK_ORDER_COLUMNS.map((col) => {
                      const style = colStyles[col.key] ?? { minWidth: 80, truncate: false }
                      const overflow = style.truncate ? 'truncate' : 'whitespace-nowrap'
                      const align = col.align === 'left' ? 'text-left' : col.align === 'center' ? 'text-center' : 'text-right'
                      const base = `py-3 px-2 font-semibold border-b border-r bg-muted/30 text-sm leading-tight ${align} ${overflow}`
                      return (
                        <th
                          key={`col-${col.key}`}
                          style={{ minWidth: style.minWidth }}
                          className={
                            col.key === 'idWork'
                              ? `sticky left-0 z-20 bg-muted/40 ${base}`
                              : base
                          }
                        >
                          {col.label}
                        </th>
                      )
                    })}
                  </tr>
                </thead>
                <tbody>
                  {data.workOrders.map((row) => (
                    <tr
                      key={row.idWork}
                      className="cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => onSelectWorkOrder(row.idWork)}
                    >
                      {WORK_ORDER_COLUMNS.map((col) => {
                        const isStickyIdWork = col.key === 'idWork'
                        const style = colStyles[col.key] ?? { minWidth: 80, truncate: false }
                        const overflow = style.truncate ? 'truncate' : 'whitespace-nowrap'
                        const align = col.align === 'left' ? 'text-left' : col.align === 'center' ? 'text-center' : 'text-right tabular-nums'
                        const base = `py-3 px-2 border-b border-r text-sm leading-tight ${align} ${overflow}`
                        return (
                          <td
                            key={`${row.idWork}-${col.key}`}
                            style={{ minWidth: style.minWidth }}
                            className={
                              isStickyIdWork
                                ? `sticky left-0 z-10 bg-background font-medium ${base}`
                                : base
                            }
                          >
                            {renderCellValue(row, col)}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Sales Table ────── */}
        {/* Columns: # | Sale | Disc | Subtotal | Paid | VAT | Final */}
        {!loading && !error && salesData && salesData.items.length > 0 && (
          <div className="mt-6">
            <h3 className="text-sm font-semibold mb-2">Sales</h3>
            <div className="overflow-auto rounded-md border">
              <table className="w-full border-collapse table-fixed" style={{ minWidth: 500 }}>
                <thead className="sticky top-0 z-30">
                  <tr>
                    {SALES_COLUMNS.map((col) => {
                      const style = salesColStyles[col.key] ?? { minWidth: 70, truncate: false }
                      const overflow = style.truncate ? 'truncate' : 'whitespace-nowrap'
                      const align = col.align === 'left' ? 'text-left' : col.align === 'center' ? 'text-center' : 'text-right'
                      const base = `py-3 px-2 font-semibold border-b border-r bg-muted/30 text-sm leading-tight ${align} ${overflow}`
                      return (
                        <th
                          key={`sales-col-${col.key}`}
                          style={{ minWidth: style.minWidth }}
                          className={
                            col.key === 'idSale'
                              ? `sticky left-0 z-20 bg-muted/40 ${base}`
                              : base
                          }
                        >
                          {col.label}
                        </th>
                      )
                    })}
                  </tr>
                </thead>
                <tbody>
                  {salesData.items.map((row) => (
                    <tr
                      key={row.idSale}
                      className="cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => onSelectSale(row.idSale)}
                    >
                      {SALES_COLUMNS.map((col) => {
                        const isStickyIdSale = col.key === 'idSale'
                        const style = salesColStyles[col.key] ?? { minWidth: 70, truncate: false }
                        const overflow = style.truncate ? 'truncate' : 'whitespace-nowrap'
                        const align = col.align === 'left' ? 'text-left' : col.align === 'center' ? 'text-center' : 'text-right tabular-nums'
                        const base = `py-3 px-2 border-b border-r text-sm leading-tight ${align} ${overflow}`
                        return (
                          <td
                            key={`${row.idSale}-${col.key}`}
                            style={{ minWidth: style.minWidth }}
                            className={
                              isStickyIdSale
                                ? `sticky left-0 z-10 bg-background font-medium ${base}`
                                : base
                            }
                          >
                            {renderSalesCellValue(row, col)}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Bulk Sales Table ────── */}
        {!loading && !error && bulkData && bulkData.items.length > 0 && (
          <div className="mt-6">
            <h3 className="text-sm font-semibold mb-2">Bulk Sales</h3>
            <div className="overflow-auto rounded-md border">
              <table className="w-full border-collapse table-fixed" style={{ minWidth: 500 }}>
                <thead className="sticky top-0 z-30">
                  <tr>
                    {BULK_COLUMNS.map((col) => {
                      const style = bulkColStyles[col.key] ?? { minWidth: 70, truncate: false }
                      const overflow = style.truncate ? 'truncate' : 'whitespace-nowrap'
                      const align = col.align === 'left' ? 'text-left' : col.align === 'center' ? 'text-center' : 'text-right'
                      const base = `py-3 px-2 font-semibold border-b border-r bg-muted/30 text-sm leading-tight ${align} ${overflow}`
                      return (
                        <th
                          key={`bulk-col-${col.key}`}
                          style={{ minWidth: style.minWidth }}
                          className={
                            col.key === 'idBulk'
                              ? `sticky left-0 z-20 bg-muted/40 ${base}`
                              : base
                          }
                        >
                          {col.label}
                        </th>
                      )
                    })}
                  </tr>
                </thead>
                <tbody>
                  {bulkData.items.map((row) => (
                    <tr
                      key={row.idBulk}
                      className="cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => onSelectBulk(row.idBulk)}
                    >
                      {BULK_COLUMNS.map((col) => {
                        const isStickyIdBulk = col.key === 'idBulk'
                        const style = bulkColStyles[col.key] ?? { minWidth: 70, truncate: false }
                        const overflow = style.truncate ? 'truncate' : 'whitespace-nowrap'
                        const align = col.align === 'left' ? 'text-left' : col.align === 'center' ? 'text-center' : 'text-right tabular-nums'
                        const base = `py-3 px-2 border-b border-r text-sm leading-tight ${align} ${overflow}`
                        return (
                          <td
                            key={`${row.idBulk}-${col.key}`}
                            style={{ minWidth: style.minWidth }}
                            className={
                              isStickyIdBulk
                                ? `sticky left-0 z-10 bg-background font-medium ${base}`
                                : base
                            }
                          >
                            {renderBulkCellValue(row, col)}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Expenses Table (Unified) ────── */}
        {/* Columns: Type | ID | Party | Amount | Vat | Paid */}
        {!loading && !error && expData && expData.items.length > 0 && (
          <div className="mt-6">
            <h3 className="text-sm font-semibold mb-2">Expenses</h3>
            <div className="overflow-auto rounded-md border">
              <table className="w-full border-collapse table-fixed" style={{ minWidth: 700 }}>
                <thead className="sticky top-0 z-30">
                  <tr>
                    {EXPENSES_COLUMNS.map((col) => {
                      const align = col.align === 'left' ? 'text-left' : col.align === 'center' ? 'text-center' : 'text-right'
                      const base = `py-3 px-2 font-semibold border-b border-r bg-muted/30 text-sm leading-tight ${align} whitespace-nowrap`
                      return (
                        <th key={`exp-col-${col.key}`} style={{ minWidth: col.key === 'partyName' ? 140 : col.key === 'type' ? 55 : 70 }} className={col.key === 'type' ? `sticky left-0 z-20 bg-muted/40 ${base}` : base}>
                          {col.label}
                        </th>
                      )
                    })}
                  </tr>
                </thead>
                <tbody>
                  {expData.items.map((row) => (
                    <tr key={`${row.type}-${row.id}`} className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => onSelectExpense(row.type, row.id)}>
                      {EXPENSES_COLUMNS.map((col) => {
                        const isStickyType = col.key === 'type'
                        const align = col.align === 'left' ? 'text-left' : col.align === 'center' ? 'text-center' : 'text-right tabular-nums'
                        const base = `py-3 px-2 border-b border-r text-sm leading-tight ${align} whitespace-nowrap`
                        return (
                          <td key={`${row.type}-${row.id}-${col.key}`} className={isStickyType ? `sticky left-0 z-10 bg-background font-medium uppercase ${base}` : base}>
                            {renderExpCellValue(row, col)}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Capital Table (Unified) ────── */}
        {!loading && !error && capData && capData.items.length > 0 && (
          <div className="mt-6">
            <h3 className="text-sm font-semibold mb-2">Capital</h3>
            <div className="overflow-auto rounded-md border">
              <table className="w-full border-collapse table-fixed" style={{ minWidth: 700 }}>
                <thead className="sticky top-0 z-30">
                  <tr>
                    {CAPITAL_COLUMNS.map((col) => {
                      const align = col.align === 'left' ? 'text-left' : col.align === 'center' ? 'text-center' : 'text-right'
                      const base = `py-3 px-2 font-semibold border-b border-r bg-muted/30 text-sm leading-tight ${align} whitespace-nowrap`
                      return (
                        <th key={`cap-col-${col.key}`} style={{ minWidth: col.key === 'partyName' ? 140 : col.key === 'type' ? 55 : 70 }} className={col.key === 'type' ? `sticky left-0 z-20 bg-muted/40 ${base}` : base}>
                          {col.label}
                        </th>
                      )
                    })}
                  </tr>
                </thead>
                <tbody>
                  {capData.items.map((row) => (
                    <tr key={`${row.type}-${row.id}`} className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => onSelectCapital(row.type, row.id)}>
                      {CAPITAL_COLUMNS.map((col) => {
                        const isStickyType = col.key === 'type'
                        const align = col.align === 'left' ? 'text-left' : col.align === 'center' ? 'text-center' : 'text-right tabular-nums'
                        const base = `py-3 px-2 border-b border-r text-sm leading-tight ${align} whitespace-nowrap`
                        return (
                          <td key={`${row.type}-${row.id}-${col.key}`} className={isStickyType ? `sticky left-0 z-10 bg-background font-medium uppercase ${base}` : base}>
                            {renderCapCellValue(row, col)}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Purchases Table (Unified) ────── */}
        {/* Columns: Type | ID | Supplier | Amount | Disc | Paid | Vat | VAmt | FOC | Exp | ExpPaid | Final */}
        {!loading && !error && purchData && purchData.items.length > 0 && (
          <div className="mt-6">
            <h3 className="text-sm font-semibold mb-2">Purchases</h3>
            <div className="overflow-auto rounded-md border">
              <table className="w-full border-collapse table-fixed" style={{ minWidth: 800 }}>
                <thead className="sticky top-0 z-30">
                  <tr>
                    {PURCHASE_COLUMNS.map((col) => {
                      const style = purchColStyles[col.key] ?? { minWidth: 60, truncate: false }
                      const overflow = style.truncate ? 'truncate' : 'whitespace-nowrap'
                      const align = col.align === 'left' ? 'text-left' : col.align === 'center' ? 'text-center' : 'text-right'
                      const base = `py-3 px-2 font-semibold border-b border-r bg-muted/30 text-sm leading-tight ${align} ${overflow}`
                      return (
                        <th key={`purch-col-${col.key}`} style={{ minWidth: style.minWidth }} className={col.key === 'type' ? `sticky left-0 z-20 bg-muted/40 ${base}` : base}>
                          {col.label}
                        </th>
                      )
                    })}
                  </tr>
                </thead>
                <tbody>
                  {purchData.items.map((row) => (
                    <tr key={`${row.type}-${row.id}`} className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => onSelectPurchase(row.type, row.id)}>
                      {PURCHASE_COLUMNS.map((col) => {
                        const isStickyType = col.key === 'type'
                        const style = purchColStyles[col.key] ?? { minWidth: 60, truncate: false }
                        const overflow = style.truncate ? 'truncate' : 'whitespace-nowrap'
                        const align = col.align === 'left' ? 'text-left' : col.align === 'center' ? 'text-center' : 'text-right tabular-nums'
                        const base = `py-3 px-2 border-b border-r text-sm leading-tight ${align} ${overflow}`
                        return (
                          <td key={`${row.type}-${row.id}-${col.key}`} className={isStickyType ? `sticky left-0 z-10 bg-background font-medium uppercase ${base}` : base}>
                            {renderPurchCellValue(row, col)}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Product Table (Unified) ────── */}
        {/* Columns: Type | ID | Supplier | OpenStock | DmgPaid | Correction | Corr.Paid */}
        {!loading && !error && prodData && prodData.items.length > 0 && (
          <div className="mt-6">
            <h3 className="text-sm font-semibold mb-2">Product</h3>
            <div className="overflow-auto rounded-md border">
              <table className="w-full border-collapse table-fixed" style={{ minWidth: 700 }}>
                <thead className="sticky top-0 z-30"><tr>
                  {PROD_COLUMNS.map((col: any) => (<th key={`prod-col-${col.key}`} style={{ minWidth: col.key==='supplierName'?120:col.key==='type'?55:60 }} className={`py-3 px-2 font-semibold border-b border-r bg-muted/30 text-sm leading-tight whitespace-nowrap ${col.key==='type'?'sticky left-0 z-20 bg-muted/40 text-left':'text-right'}`}>{col.label}</th>))}
                </tr></thead>
                <tbody>
                  {prodData.items.map((row: any) => (<tr key={`${row.type}-${row.id}`} className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => onSelectProd(row.type, row.id)}>
                    {PROD_COLUMNS.map((col: any) => (<td key={`${row.type}-${row.id}-${col.key}`} className={`py-3 px-2 border-b border-r text-sm leading-tight whitespace-nowrap ${col.key==='type'?'sticky left-0 z-10 bg-background font-medium uppercase':'text-right tabular-nums'}`}>{col.key==='type'?String(row[col.key]).toUpperCase():typeof row[col.key]==='number'?formatNumber(row[col.key]):(row[col.key]??'—')}</td>))}
                  </tr>))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Product Bulk Table (Unified) ────── */}
        {/* Columns: Type | ID | Supplier | OpenStock | OpenStkPaid | Correction | Corr.Paid */}
        {!loading && !error && bulkProdData && bulkProdData.items.length > 0 && (
          <div className="mt-6">
            <h3 className="text-sm font-semibold mb-2">Product Bulk</h3>
            <div className="overflow-auto rounded-md border">
              <table className="w-full border-collapse table-fixed" style={{ minWidth: 700 }}>
                <thead className="sticky top-0 z-30"><tr>
                  {Bulk_ProdCOLUMNS.map((col: any) => (<th key={`pbulk-col-${col.key}`} style={{ minWidth: col.key==='supplierName'?120:col.key==='type'?55:60 }} className={`py-3 px-2 font-semibold border-b border-r bg-muted/30 text-sm leading-tight whitespace-nowrap ${col.key==='type'?'sticky left-0 z-20 bg-muted/40 text-left':'text-right'}`}>{col.label}</th>))}
                </tr></thead>
                <tbody>
                  {bulkProdData.items.map((row: any) => (<tr key={`${row.type}-${row.id}`} className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => onSelectBulkProd(row.type, row.id)}>
                    {Bulk_ProdCOLUMNS.map((col: any) => (<td key={`${row.type}-${row.id}-${col.key}`} className={`py-3 px-2 border-b border-r text-sm leading-tight whitespace-nowrap ${col.key==='type'?'sticky left-0 z-10 bg-background font-medium uppercase':'text-right tabular-nums'}`}>{col.key==='type'?String(row[col.key]).toUpperCase():typeof row[col.key]==='number'?formatNumber(row[col.key]):(row[col.key]??'—')}</td>))}
                  </tr>))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </SheetContent>
    </Sheet>
  )
}

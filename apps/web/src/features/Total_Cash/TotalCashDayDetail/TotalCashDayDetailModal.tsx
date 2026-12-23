//#region apps/web/src/features/Total_Cash/TotalCashDayDetail/TotalCashDayDetailModal.tsx
/**
 * TotalCashDayDetailModal � Day detail modal showing 8 domain tables with cash/paid amounts.
 * Fetches all domain data from /api/total-cash/day-detail?idDate=N.
 * Each domain row is clickable to open a detail sheet.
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
import { useAuthStore } from '../../Auth'
import { apiUrl } from '@/core/lib/Aib.env'
import { formatNumber } from '../Total_Cash.utils'
import type {
  CashWorkOrderDTO,
  CashSaleItemDTO,
  CashBulkItemDTO,
  CashExpItemDTO,
  CashCapItemDTO,
  CashPurchItemDTO,
  CashProdItemDTO,
  CashBulkProdItemDTO,
  CashDayDetailDTO,
} from '../Total_Cash.types'

// -- Helper: fetchAPI ------
async function fetchAPI<T>(url: string): Promise<T> {
  const { token } = useAuthStore.getState()
  const response = await fetch(apiUrl(url), {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
    },
  })
  const result: { success: boolean; data?: T; error?: string } = await response.json()
  if (!result.success) throw new Error(result.error || 'API request failed')
  return result.data!
}

async function getTotalCashDayDetail(idDate: number): Promise<CashDayDetailDTO> {
  return fetchAPI<CashDayDetailDTO>(`/api/total-cash/day-detail?idDate=${idDate}`)
}

// -- Props ------
interface Props {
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

// -- Component ------
export function TotalCashDayDetailModal({
  isOpen, onClose, idDate, dateLabel,
  onSelectWorkOrder, onSelectSale, onSelectBulk,
  onSelectExpense, onSelectCapital, onSelectPurchase,
  onSelectProd, onSelectBulkProd,
}: Props) {
  const [data, setData] = useState<CashDayDetailDTO | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen || idDate === null) { setData(null); setError(null); return }
    let cancelled = false
    setLoading(true)
    setError(null)
    getTotalCashDayDetail(idDate)
      .then((d) => { if (!cancelled) { setData(d); setLoading(false) } })
      .catch((err) => { if (!cancelled) { setError(err.message); setLoading(false) } })
    return () => { cancelled = true }
  }, [isOpen, idDate])

  const handleRetry = () => {
    if (idDate === null) return
    setLoading(true); setError(null)
    getTotalCashDayDetail(idDate)
      .then(setData).catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  const hasData = data && (
    data.workOrders.length > 0 || data.sales.length > 0 || data.bulkSales.length > 0 ||
    data.expenses.length > 0 || data.capitals.length > 0 || data.purchases.length > 0 ||
    data.products.length > 0 || data.productBulks.length > 0
  )

  return (
    // Sheet for  Total Cash Day � {dateLabel}
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      {/* Sheet for  Total Cash Day � {dateLabel} */}
      <SheetContent side="right" className="sm:max-w-4xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Total Cash Day � {dateLabel}</SheetTitle>
          <SheetDescription>Cash/paid detail for this date</SheetDescription>
        </SheetHeader>

        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
          </div>
        )}

        {error && !loading && (
          <div className="flex flex-col items-center gap-4 py-12">
            <p className="text-destructive text-sm">{error}</p>
            <button type="button" className="text-sm text-primary underline" onClick={handleRetry}>Retry</button>
          </div>
        )}

        {!loading && !error && !hasData && (
          <p className="py-12 text-center text-muted-foreground">No cash items for this date</p>
        )}

        {!loading && !error && data && (
          <>
            {/* Work Orders */}
            {data.workOrders.length > 0 && (
              <div className="mt-4">
                <h3 className="text-sm font-semibold mb-2">Work Orders ({data.workOrders.length})</h3>
                <div className="overflow-auto rounded-md border">
                  <table className="w-full border-collapse table-fixed text-sm">
                    <thead className="bg-muted/30">
                      <tr>
                        <th className="p-2 text-left font-medium border-b">ID</th>
                        <th className="p-2 text-left font-medium border-b">Customer</th>
                        <th className="p-2 text-right font-medium border-b">Cash</th>
                        <th className="p-2 text-right font-medium border-b">Exp Paid</th>
                        <th className="p-2 text-right font-medium border-b">Paid</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.workOrders.map((wo) => (
                        <tr key={wo.idWork} className="cursor-pointer hover:bg-muted/50" onClick={() => onSelectWorkOrder(wo.idWork)}>
                          <td className="p-2 border-b">{wo.idWork}</td>
                          <td className="p-2 border-b truncate max-w-[200px]">{wo.customerName}</td>
                          <td className="p-2 border-b text-right tabular-nums">{formatNumber(wo.workCash)}</td>
                          <td className="p-2 border-b text-right tabular-nums">{formatNumber(wo.workExpPaid)}</td>
                          <td className="p-2 border-b text-right tabular-nums font-medium">{formatNumber(wo.workPaid)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Sales */}
            {data.sales.length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-semibold mb-2">Sales ({data.sales.length})</h3>
                <div className="overflow-auto rounded-md border">
                  <table className="w-full border-collapse table-fixed text-sm">
                    <thead className="bg-muted/30">
                      <tr>
                        <th className="p-2 text-left font-medium border-b">ID</th>
                        <th className="p-2 text-left font-medium border-b">Customer</th>
                        <th className="p-2 text-right font-medium border-b">Cash</th>
                        <th className="p-2 text-right font-medium border-b">Exp Paid</th>
                        <th className="p-2 text-right font-medium border-b">Paid</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.sales.map((s) => (
                        <tr key={s.idSale} className="cursor-pointer hover:bg-muted/50" onClick={() => onSelectSale(s.idSale)}>
                          <td className="p-2 border-b">{s.idSale}</td>
                          <td className="p-2 border-b truncate max-w-[200px]">{s.customerName}</td>
                          <td className="p-2 border-b text-right tabular-nums">{formatNumber(s.saleCash)}</td>
                          <td className="p-2 border-b text-right tabular-nums">{formatNumber(s.saleExpPaid)}</td>
                          <td className="p-2 border-b text-right tabular-nums font-medium">{formatNumber(s.salePaid)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Bulk Sales */}
            {data.bulkSales.length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-semibold mb-2">Bulk Sales ({data.bulkSales.length})</h3>
                <div className="overflow-auto rounded-md border">
                  <table className="w-full border-collapse table-fixed text-sm">
                    <thead className="bg-muted/30">
                      <tr>
                        <th className="p-2 text-left font-medium border-b">ID</th>
                        <th className="p-2 text-left font-medium border-b">Customer</th>
                        <th className="p-2 text-right font-medium border-b">Cash</th>
                        <th className="p-2 text-right font-medium border-b">Exp Paid</th>
                        <th className="p-2 text-right font-medium border-b">Paid</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.bulkSales.map((b) => (
                        <tr key={b.idBulk} className="cursor-pointer hover:bg-muted/50" onClick={() => onSelectBulk(b.idBulk)}>
                          <td className="p-2 border-b">{b.idBulk}</td>
                          <td className="p-2 border-b truncate max-w-[200px]">{b.customerName}</td>
                          <td className="p-2 border-b text-right tabular-nums">{formatNumber(b.bulkSaleCash)}</td>
                          <td className="p-2 border-b text-right tabular-nums">{formatNumber(b.bulkSaleExpPaid)}</td>
                          <td className="p-2 border-b text-right tabular-nums font-medium">{formatNumber(b.bulkSalePaid)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Expenses unified table */}
            {data.expenses.length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-semibold mb-2">Expenses ({data.expenses.length})</h3>
                <div className="overflow-auto rounded-md border">
                  <table className="w-full border-collapse table-fixed text-sm">
                    <thead className="bg-muted/30">
                      <tr>
                        <th className="p-2 text-left font-medium border-b w-16">Type</th>
                        <th className="p-2 text-left font-medium border-b">Party</th>
                        <th className="p-2 text-right font-medium border-b">Amount</th>
                        <th className="p-2 text-right font-medium border-b">Paid</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.expenses.map((e) => (
                        <tr key={`${e.type}-${e.id}`} className="cursor-pointer hover:bg-muted/50" onClick={() => onSelectExpense(e.type, e.id)}>
                          <td className="p-2 border-b uppercase text-xs font-medium">{e.type}</td>
                          <td className="p-2 border-b truncate max-w-[180px]">{e.partyName}</td>
                          <td className="p-2 border-b text-right tabular-nums">{formatNumber(e.amount)}</td>
                          <td className="p-2 border-b text-right tabular-nums font-medium">{formatNumber(e.paid)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Capital unified table */}
            {data.capitals.length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-semibold mb-2">Capital ({data.capitals.length})</h3>
                <div className="overflow-auto rounded-md border">
                  <table className="w-full border-collapse table-fixed text-sm">
                    <thead className="bg-muted/30">
                      <tr>
                        <th className="p-2 text-left font-medium border-b w-20">Type</th>
                        <th className="p-2 text-left font-medium border-b">Party</th>
                        <th className="p-2 text-right font-medium border-b">Amount</th>
                        <th className="p-2 text-right font-medium border-b">Paid</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.capitals.map((c) => (
                        <tr key={`${c.type}-${c.id}`} className="cursor-pointer hover:bg-muted/50" onClick={() => onSelectCapital(c.type, c.id)}>
                          <td className="p-2 border-b uppercase text-xs font-medium">{c.type}</td>
                          <td className="p-2 border-b truncate max-w-[180px]">{c.partyName}</td>
                          <td className="p-2 border-b text-right tabular-nums">{formatNumber(c.amount)}</td>
                          <td className="p-2 border-b text-right tabular-nums font-medium">{formatNumber(c.paid)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Purchases unified table */}
            {data.purchases.length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-semibold mb-2">Purchases ({data.purchases.length})</h3>
                <div className="overflow-auto rounded-md border">
                  <table className="w-full border-collapse table-fixed text-sm">
                    <thead className="bg-muted/30">
                      <tr>
                        <th className="p-2 text-left font-medium border-b w-16">Type</th>
                        <th className="p-2 text-left font-medium border-b">Supplier</th>
                        <th className="p-2 text-right font-medium border-b">Amount</th>
                        <th className="p-2 text-right font-medium border-b">Paid</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.purchases.map((p) => (
                        <tr key={`${p.type}-${p.id}`} className="cursor-pointer hover:bg-muted/50" onClick={() => onSelectPurchase(p.type, p.id)}>
                          <td className="p-2 border-b uppercase text-xs font-medium">{p.type}</td>
                          <td className="p-2 border-b truncate max-w-[180px]">{p.supplierName}</td>
                          <td className="p-2 border-b text-right tabular-nums">{formatNumber(p.amount)}</td>
                          <td className="p-2 border-b text-right tabular-nums font-medium">{formatNumber(p.paid)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Products unified table */}
            {data.products.length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-semibold mb-2">Products ({data.products.length})</h3>
                <div className="overflow-auto rounded-md border">
                  <table className="w-full border-collapse table-fixed text-sm">
                    <thead className="bg-muted/30">
                      <tr>
                        <th className="p-2 text-left font-medium border-b w-20">Type</th>
                        <th className="p-2 text-left font-medium border-b">Supplier</th>
                        <th className="p-2 text-right font-medium border-b">Amount</th>
                        <th className="p-2 text-right font-medium border-b">Paid</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.products.map((p) => (
                        <tr key={`${p.type}-${p.id}`} className="cursor-pointer hover:bg-muted/50" onClick={() => onSelectProd(p.type, p.id)}>
                          <td className="p-2 border-b uppercase text-xs font-medium">{p.type}</td>
                          <td className="p-2 border-b truncate max-w-[180px]">{p.supplierName}</td>
                          <td className="p-2 border-b text-right tabular-nums">{formatNumber(p.amount)}</td>
                          <td className="p-2 border-b text-right tabular-nums font-medium">{formatNumber(p.paid)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Product Bulks unified table */}
            {data.productBulks.length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-semibold mb-2">Product Bulk ({data.productBulks.length})</h3>
                <div className="overflow-auto rounded-md border">
                  <table className="w-full border-collapse table-fixed text-sm">
                    <thead className="bg-muted/30">
                      <tr>
                        <th className="p-2 text-left font-medium border-b w-20">Type</th>
                        <th className="p-2 text-left font-medium border-b">Supplier</th>
                        <th className="p-2 text-right font-medium border-b">Amount</th>
                        <th className="p-2 text-right font-medium border-b">Paid</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.productBulks.map((p) => (
                        <tr key={`${p.type}-${p.id}`} className="cursor-pointer hover:bg-muted/50" onClick={() => onSelectBulkProd(p.type, p.id)}>
                          <td className="p-2 border-b uppercase text-xs font-medium">{p.type}</td>
                          <td className="p-2 border-b truncate max-w-[180px]">{p.supplierName}</td>
                          <td className="p-2 border-b text-right tabular-nums">{formatNumber(p.amount)}</td>
                          <td className="p-2 border-b text-right tabular-nums font-medium">{formatNumber(p.paid)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

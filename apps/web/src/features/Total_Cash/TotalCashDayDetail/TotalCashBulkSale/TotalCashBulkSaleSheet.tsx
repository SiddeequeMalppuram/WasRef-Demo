//#region apps/web/src/features/Total_Cash/TotalCashDayDetail/TotalCashBulkSale/TotalCashBulkSaleSheet.tsx
/**
 * TotalCashBulkSaleSheet — Read-only Sheet showing cash bulk sale detail.
 * Fetches bulk sale by idBulk and displays cash, exp paid, and paid fields.
 */
//#endregion

import { useEffect, useState } from 'react'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { formatNumber } from '../../Total_Cash.utils'
import { getCashBulkDetail } from './TotalCashBulkSale.api'
import type { CashBulkItemDTO } from './TotalCashBulkSale.types'

interface Props {
  isOpen: boolean
  onClose: () => void
  idBulk: number | null
}

export function TotalCashBulkSaleSheet({ isOpen, onClose, idBulk }: Props) {
  const [data, setData] = useState<CashBulkItemDTO | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen || idBulk === null) {
      setData(null)
      setError(null)
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)

    getCashBulkDetail(idBulk)
      .then((d) => { if (!cancelled) { setData(d); setLoading(false) } })
      .catch((err) => { if (!cancelled) { setError(err.message); setLoading(false) } })

    return () => { cancelled = true }
  }, [isOpen, idBulk])

  return (
    // Sheet for  Cash Bulk Sale
        <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      {/* Sheet for  Cash Bulk Sale */}
      <SheetContent side="right" className="sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Cash Bulk Sale</SheetTitle>
        </SheetHeader>

        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
          </div>
        )}

        {error && !loading && (
          <div className="flex flex-col items-center gap-4 py-12">
            <p className="text-destructive text-sm">{error}</p>
            <button
              type="button"
              className="text-sm text-primary underline underline-offset-4 hover:text-primary/80"
              onClick={() => {
                if (idBulk === null) return
                setLoading(true); setError(null)
                getCashBulkDetail(idBulk)
                  .then(setData)
                  .catch((err) => setError(err.message))
                  .finally(() => setLoading(false))
              }}
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && !data && (
          <p className="py-12 text-center text-muted-foreground">No bulk sale data</p>
        )}

        {!loading && !error && data && (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
              <div className="flex justify-between border-b border-border/40 py-2">
                <span className="text-muted-foreground">ID</span>
                <span className="font-medium tabular-nums">{data.idBulk}</span>
              </div>
              <div className="flex justify-between border-b border-border/40 py-2">
                <span className="text-muted-foreground">Customer</span>
                <span className="font-medium">{data.customerName}</span>
              </div>
              <div className="flex justify-between border-b border-border/40 py-2">
                <span className="text-muted-foreground">Cash</span>
                <span className="font-medium tabular-nums">{formatNumber(data.bulkSaleCash)}</span>
              </div>
              <div className="flex justify-between border-b border-border/40 py-2">
                <span className="text-muted-foreground">Exp Paid</span>
                <span className="font-medium tabular-nums">{formatNumber(data.bulkSaleExpPaid)}</span>
              </div>
              <div className="flex justify-between border-b border-border/40 py-2">
                <span className="text-muted-foreground">Paid</span>
                <span className="font-medium tabular-nums">{formatNumber(data.bulkSalePaid)}</span>
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}

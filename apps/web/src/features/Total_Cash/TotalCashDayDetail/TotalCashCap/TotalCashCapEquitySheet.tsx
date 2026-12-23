//#region apps/web/src/features/Total_Cash/TotalCashDayDetail/TotalCashCap/TotalCashCapEquitySheet.tsx
/**
 * TotalCashCapEquitySheet — Read-only Sheet showing capital equity detail.
 * Fetches capital by type='equity' and idEquity, displays cash/paid fields.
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
import { getCashCapDetail } from './TotalCashCap.api'
import type { CashCapDTO } from './TotalCashCap.types'

interface Props {
  isOpen: boolean
  onClose: () => void
  idEquity: number | null
}

export function TotalCashCapEquitySheet({ isOpen, onClose, idEquity }: Props) {
  const [data, setData] = useState<CashCapDTO | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen || idEquity === null) {
      setData(null)
      setError(null)
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)

    getCashCapDetail('equity', idEquity)
      .then((d) => { if (!cancelled) { setData(d); setLoading(false) } })
      .catch((err) => { if (!cancelled) { setError(err.message); setLoading(false) } })

    return () => { cancelled = true }
  }, [isOpen, idEquity])

  return (
    // Sheet for  Capital Equity
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      {/* Sheet for  Capital Equity */}
      <SheetContent side="right" className="sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Capital Equity</SheetTitle>
        </SheetHeader>

        {loading && (
          <div className="flex items-center justify-center py-12">
            {/* Loading spinner */}
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
          </div>
        )}

        {error && !loading && (
          <div className="flex flex-col items-center gap-4 py-12">
            <p className="text-destructive text-sm">{error}</p>
            {/* Button for Retry */}
            <button
              type="button"
              className="text-sm text-primary underline underline-offset-4 hover:text-primary/80"
              onClick={() => {
                if (idEquity === null) return
                setLoading(true); setError(null)
                getCashCapDetail('equity', idEquity)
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
          <p className="py-12 text-center text-muted-foreground">No capital equity data</p>
        )}

        {!loading && !error && data && (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
              <div className="flex justify-between border-b border-border/40 py-2">
                <span className="text-muted-foreground">Type</span>
                <span className="font-medium">{data.type}</span>
              </div>
              <div className="flex justify-between border-b border-border/40 py-2">
                <span className="text-muted-foreground">Party</span>
                <span className="font-medium">{data.partyName}</span>
              </div>
              <div className="flex justify-between border-b border-border/40 py-2">
                <span className="text-muted-foreground">Amount</span>
                <span className="font-medium tabular-nums">{formatNumber(data.amount)}</span>
              </div>
              <div className="flex justify-between border-b border-border/40 py-2">
                <span className="text-muted-foreground">Paid</span>
                <span className="font-medium tabular-nums">{formatNumber(data.paid)}</span>
              </div>
              <div className="flex justify-between border-b border-border/40 py-2">
                <span className="text-muted-foreground">Date</span>
                <span className="font-medium">{data.date}</span>
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
//#region apps/web/src/features/Quotation/QuotationHistorySheet.tsx
/**
 * Version history for one quotation (all rows sharing the same Qtn_No).
 * Older versions are read-only; each version can be printed.
 */
//#endregion

import { useEffect, useState } from 'react'
import { Printer, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { AibCardError } from '@/core/AibComponents/AibCard'
import { formatDecimal, formatIDDDateShort } from '@/core/lib/Aib.utils'
import { statusBadgeClass } from './Quotation.utils'
import { getQuotationHistory } from './Quotation.api'
import type { QuotationDTO } from './Quotation.types'

interface QuotationHistorySheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  quotationId: number | null
  onPrint: (id: number) => void
}

export function QuotationHistorySheet({
  open,
  onOpenChange,
  quotationId,
  onPrint,
}: QuotationHistorySheetProps) {
  const [history, setHistory] = useState<QuotationDTO[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open || !quotationId) return
    let cancelled = false
    setLoading(true)
    setError(null)
    getQuotationHistory(quotationId)
      .then((rows) => {
        if (!cancelled) setHistory(rows)
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load history.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [open, quotationId])

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {/* Sheet for Quotation History */}
      <SheetContent side="right" className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          {/* Sheet Title for Quotation History */}
          <SheetTitle>Quotation History</SheetTitle>
        </SheetHeader>

        <div className="mt-4 space-y-3">
          {error && (
            /* AibCard for Error */
            <AibCardError error={error} />
          )}

          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              {/* Icon for Loading */}
              <Loader2 size={14} className="animate-spin" /> Loading…
            </div>
          ) : (
            <div className="overflow-x-auto rounded-md border border-white/10">
              <table className="w-full text-sm">
                <thead className="bg-white/5 text-left">
                  <tr>
                    {/* Table Header for Version */}
                    <th className="px-2 py-2 font-medium">Version</th>
                    {/* Table Header for Date */}
                    <th className="px-2 py-2 font-medium">Date</th>
                    {/* Table Header for Status */}
                    <th className="px-2 py-2 font-medium">Status</th>
                    {/* Table Header for Total */}
                    <th className="px-2 py-2 font-medium text-right">Total</th>
                    {/* Table Header for Actions */}
                    <th className="px-2 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {history.map((row) => (
                    <tr key={row.idQuotation} className="border-t border-white/10">
                      <td className="px-2 py-2">v{row.version}</td>
                      <td className="px-2 py-2">{formatIDDDateShort(row.idd)}</td>
                      <td className="px-2 py-2">
                        {/* Badge for Status */}
                        <Badge className={statusBadgeClass(row.statusLabel)}>{row.statusLabel ?? '—'}</Badge>
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums">{formatDecimal(row.totalAmount)}</td>
                      <td className="px-2 py-2 text-right">
                        {/* Button for Print Version */}
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => onPrint(row.idQuotation)}
                        >
                          <Printer size={14} className="mr-1" /> Print
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {history.length === 0 && !loading && (
                    <tr>
                      <td colSpan={5} className="px-2 py-4 text-center text-muted-foreground">
                        No history found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

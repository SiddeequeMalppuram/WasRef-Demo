//#region apps/web/src/features/Exp/ExpDaily/ExpDailyTable.tsx
/**
 * ExpDailyTable — Previous-records table for a given IDD.
 *
 * Displays existing Exp_Daily master records in a scrollable table.
 * Clicking a row fires `onSelect` so the parent form can load
 * that record (master + subs) into the continuous-entry panel.
 *
 * Rendered as a Card below the sub table inside ExpDailyForm.
 * Returns `null` when `records` is empty.
 */
//#endregion

import { Card, CardContent } from '@/components/ui/card'
import { formatDecimal, formatIDDDateShort } from '@/core/lib/Aib.utils'
import type { ExpDailyDetailDTO } from '../Exp.types'

// -- Props --------

interface ExpDailyTableProps {
  records: ExpDailyDetailDTO[]
  activeId: number | null
  onSelect: (record: ExpDailyDetailDTO) => void
}

// -- Component --------

export function ExpDailyTable({ records, activeId, onSelect }: ExpDailyTableProps) {
  if (records.length === 0) return null

  return (
    /* Card for  Previous Records */
    <Card>
      <CardContent className="p-2">
        <div className="overflow-auto rounded-md  border">
          <table className="w-full border-collapse text-xs" style={{ minWidth: 1200 }}>
            <thead className="sticky top-0 z-10 bg-muted/60">
              <tr>
                {/* Table Headers */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[60px]">ID</th>
                {/* Table Header for  IDD */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[75px]">IDD</th>
                {/* Table Header for  IDC */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[75px]">IDC</th>
                {/* Table Header for  IDP */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[75px]">IDP</th>
                <th className="border-b border-r p-2 font-medium text-left min-w-[120px]">Category</th>
                <th className="border-b border-r p-2 font-medium text-left w-[160px]">Supplier</th>
                <th className="border-b border-r p-2 font-medium text-left min-w-[60px]">BILL NO</th>
                <th className="border-b border-r p-2 font-medium text-right min-w-[60px]">VAT%</th>
                <th className="border-b border-r p-2 font-medium text-right min-w-[60px]">VatAmt</th>
                <th className="border-b border-r p-2 font-medium text-right min-w-[75px]">Amount</th>
                <th className="border-b border-r p-2 font-medium text-right min-w-[60px]">Disc</th>
                <th className="border-b border-r p-2 font-medium text-right min-min-w-[75px]">Total</th>
                <th className="border-b border-r p-2 font-medium text-right min-min-w-[75px]">Paid</th>
                <th className="border-b border-r p-2 font-medium text-right min-min-w-[75px]">Balance</th>
                <th className="border-b border-r p-2 font-medium text-center">Finalized</th>
              </tr>
            </thead>
            <tbody>
              {records.map((rec) => (
                <tr
                  key={rec.idDaily}
                  onClick={() => onSelect(rec)}
                  className={`cursor-pointer hover:bg-muted/20 ${activeId === rec.idDaily ? 'bg-blue-50' : ''}`}
                >
                  {/* Table Header for  # */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[60px]">{rec.idDaily}</td>
                  {/* Table Header for  IDD */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap">{rec.iddFormatted}</td>
                  {/* Table Header for  IDC */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap">{rec.cashierName}</td>
                  {/* Table Header for  IDP */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap">{formatIDDDateShort(rec.idPaid)}</td>
                  {/* Table Header for  Category */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[120px]">{rec.categoryName || '—'}</td>
                  {/* Table Header for  Supplier */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap w-[160px]">{rec.supplierName}</td>
                  {/* Table Header for  Bill No */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[60px]">{rec.billNo ? rec.billNo.toUpperCase() : '—'}</td>
                  {/* Table Header for  VAT% */}
                  <td className="border-b border-r p-1 text-right tabular-nums min-w-[60px]">{formatDecimal(rec.vat)}</td>
                  {/* Table Header for  VAT Amt */}
                  <td className="border-b border-r p-1 text-right tabular-nums min-w-[60px]">{formatDecimal(rec.vAmount)}</td>
                  {/* Table Header for  Amount */}
                  <td className="border-b border-r p-1 text-right tabular-nums min-w-[75px]">{formatDecimal(rec.amount)}</td>
                  {/* Table Header for  Disc */}
                  <td className="border-b border-r p-1 text-right tabular-nums min-w-[60px]">{formatDecimal(rec.discount)}</td>
                  {/* Table Header for  Total */}
                  <td className="border-b border-r p-1 text-right tabular-nums font-medium min-w-[75px]">{formatDecimal(rec.total)}</td>
                  {/* Table Header for  Paid */}
                  <td className="border-b border-r p-1 text-right tabular-nums min-w-[75px]">{formatDecimal(rec.paid)}</td>
                  {/* Table Header for  Balance */}
                  <td className="border-b border-r p-1 text-right tabular-nums font-medium min-w-[75px]">{formatDecimal(rec.balance)}</td>
                  {/* Table Header for  Finalized */}
                  <td className="border-b border-r p-1 text-center">{rec.finalized !== 0 ? '✓' : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}

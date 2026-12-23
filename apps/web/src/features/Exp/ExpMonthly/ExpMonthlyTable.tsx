//#region apps/web/src/features/Exp/ExpMonthly/ExpMonthlyTable.tsx
/**
 * ExpMonthlyTable — Previous-records table for the working month (YYYYMM).
 *
 * Displays existing Exp_Monthly master records in a scrollable table.
 * Clicking a row fires `onSelect` so the parent form can load that record
 * (master + subs) into the continuous-entry panel.
 *
 * Returns `null` when `records` is empty.
 */
//#endregion

import { Card, CardContent } from '@/components/ui/card'
import { formatDecimal } from '@/core/lib/Aib.utils'
import type { ExpMonthlyDetailDTO } from '../Exp.types'

// -- Props --------

interface ExpMonthlyTableProps {
  records: ExpMonthlyDetailDTO[]
  activeId: number | null
  onSelect: (record: ExpMonthlyDetailDTO) => void
}

// -- Component --------

export function ExpMonthlyTable({ records, activeId, onSelect }: ExpMonthlyTableProps) {
  if (records.length === 0) return null

  return (
    /* Card for  Previous Records */
    <Card>
      <CardContent className="p-0">
        <div className="overflow-auto rounded-md border max-h-[136px]">
          <table className="w-full border-collapse text-xs" style={{ minWidth: 1050 }}>
            <thead className="sticky top-0 z-10 bg-muted">
              <tr>
                {/* Table Header for  Category */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[160px]">Category</th>
                {/* Table Header for  IDMonth */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[80px]">IDMonth</th>
                {/* Table Headers */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[60px]">ID</th>
                {/* Table Header for  IDD */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[85px]">IDD</th>
                {/* Table Header for  IDC */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[90px]">IDC</th>
                {/* Table Header for  IDP */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[85px]">IDP</th>
                {/* Table Header for  Amount */}
                <th className="border-b border-r p-2 font-medium text-right min-w-[75px]">Amount</th>
                {/* Table Header for  VAT Amt */}
                <th className="border-b border-r p-2 font-medium text-right min-w-[60px]">VatAmt</th>
                {/* Table Header for  Disc */}
                <th className="border-b border-r p-2 font-medium text-right min-w-[60px]">Disc</th>
                {/* Table Header for  Total */}
                <th className="border-b border-r p-2 font-medium text-right min-w-[75px]">Total</th>
                {/* Table Header for  Paid */}
                <th className="border-b border-r p-2 font-medium text-right min-w-[75px]">Paid</th>
                {/* Table Header for  Balance */}
                <th className="border-b border-r p-2 font-medium text-right min-w-[75px]">Balance</th>
              </tr>
            </thead>
            <tbody>
              {records.map((rec) => (
                <tr
                  key={rec.idMonthly}
                  onClick={() => onSelect(rec)}
                  className={`cursor-pointer hover:bg-muted/20 ${activeId === rec.idMonthly ? 'bg-emerald-50' : ''}`}
                >
                  {/* Table Header for  Category */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[160px]">{rec.categoryName || '—'}</td>
                  {/* Table Header for  IDMonth */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[80px]">{rec.idMonthFormatted}</td>
                  {/* Table Header for  # */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[60px]">{rec.idMonthly}</td>
                  {/* Table Header for  IDD */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[85px]">{rec.iddFormatted || (rec.idd ? String(rec.idd) : '—')}</td>
                  {/* Table Header for  IDC */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[90px]">{rec.cashierName || (rec.idCashier ? String(rec.idCashier) : '—')}</td>
                  {/* Table Header for  IDP */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[85px]">{rec.idPaidFormatted || (rec.idPaid ? String(rec.idPaid) : '—')}</td>
                  {/* Table Header for  Amount */}
                  <td className="border-b border-r p-1 text-right tabular-nums min-w-[75px]">{formatDecimal(rec.amount)}</td>
                  {/* Table Header for  VAT Amt */}
                  <td className="border-b border-r p-1 text-right tabular-nums min-w-[60px]">{formatDecimal(rec.vAmount)}</td>
                  {/* Table Header for  Disc */}
                  <td className="border-b border-r p-1 text-right tabular-nums min-w-[60px]">{formatDecimal(rec.discount)}</td>
                  {/* Table Header for  Total */}
                  <td className="border-b border-r p-1 text-right tabular-nums font-medium min-w-[75px]">{formatDecimal(rec.total)}</td>
                  {/* Table Header for  Paid */}
                  <td className="border-b border-r p-1 text-right tabular-nums min-w-[75px]">{formatDecimal(rec.paid)}</td>
                  {/* Table Header for  Balance */}
                  <td className="border-b border-r p-1 text-right tabular-nums font-medium min-w-[75px]">{formatDecimal(rec.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}

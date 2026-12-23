//#region apps/web/src/features/Cap/CapCredit/CapCreditTable.tsx
/**
 * CapCreditTable — Previous-records table for a given IDD.
 *
 * Displays existing Cap_Credit master records in a scrollable table.
 * Clicking a row fires `onSelect` so the parent form can load
 * that record (master + incomes + payments) into the panel.
 */
//#endregion

import { Card, CardContent } from '@/components/ui/card'
import { formatDecimal, formatIDDDateShort } from '@/core/lib/Aib.utils'
import type { CapCreditDetailDTO } from '@/features/Cap/Cap.types'

// -- Props --------

interface CapCreditTableProps {
  records: CapCreditDetailDTO[]
  activeId: number | null
  onSelect: (record: CapCreditDetailDTO) => void
}

// -- Component --------

export function CapCreditTable({ records, activeId, onSelect }: CapCreditTableProps) {
  if (records.length === 0) return null

  return (
    /* Card for  Previous Records */
    <Card>
      <CardContent className="p-2">
        <div className="overflow-auto rounded-md border">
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
                <th className="border-b border-r p-2 font-medium text-left w-[160px]">Customer</th>
                {/* Table Header for  Credit */}
                <th className="border-b border-r p-2 font-medium text-right min-w-[75px]">Credit</th>
                {/* Table Header for  Credit Income */}
                <th className="border-b border-r p-2 font-medium text-right min-w-[90px]">Credit Income</th>
                {/* Table Header for  Total (Credit + Credit Income) */}
                <th className="border-b border-r p-2 font-medium text-right min-w-[90px]">Total</th>
                {/* Table Header for  Paid */}
                <th className="border-b border-r p-2 font-medium text-right min-w-[75px]">Paid</th>
                {/* Table Header for  Balance ((Credit + Credit Income) - Paid) */}
                <th className="border-b border-r p-2 font-medium text-right min-w-[90px]">Balance</th>
              </tr>
            </thead>
            <tbody>
              {records.map((rec) => (
                <tr
                  key={rec.idCredit}
                  onClick={() => onSelect(rec)}
                  className={`cursor-pointer hover:bg-muted/20 ${activeId === rec.idCredit ? 'bg-blue-50' : ''}`}
                >
                  {/* Table Header for  # */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[60px]">{rec.idCredit}</td>
                  {/* Table Header for  IDD */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap">{rec.iddFormatted}</td>
                  {/* Table Header for  IDC */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap">{rec.cashierName}</td>
                  {/* Table Header for  IDP */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap">{formatIDDDateShort(rec.idPaid)}</td>
                  {/* Table Header for  Category */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[120px]">{rec.categoryName || '—'}</td>
                  {/* Table Header for  Customer */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap w-[160px]">{rec.customerName}</td>
                  {/* Table Header for  Credit */}
                  <td className="border-b border-r p-1 text-right tabular-nums min-w-[75px]">{formatDecimal(rec.credit)}</td>
                  {/* Table Header for  Credit Income */}
                  <td className="border-b border-r p-1 text-right tabular-nums min-w-[90px]">{formatDecimal(rec.creditIncome)}</td>
                  {/* Table Header for  Total (Credit + Credit Income) */}
                  <td className="border-b border-r p-1 text-right tabular-nums min-w-[90px]">{formatDecimal(rec.credit + rec.creditIncome)}</td>
                  {/* Table Header for  Paid */}
                  <td className="border-b border-r p-1 text-right tabular-nums min-w-[75px]">{formatDecimal(rec.paid)}</td>
                  {/* Table Header for  Balance ((Credit + Credit Income) - Paid) */}
                  <td className="border-b border-r p-1 text-right tabular-nums min-w-[90px]">{formatDecimal(rec.credit + rec.creditIncome - rec.paid)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}

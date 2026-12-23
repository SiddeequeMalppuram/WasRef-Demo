//#region apps/web/src/features/Cap/CapDebit/CapDebitTable.tsx
/**
 * CapDebitTable — Previous-records table for a given IDD.
 *
 * Displays existing Cap_Debit master records in a scrollable table.
 * Clicking a row fires `onSelect` so the parent form can load
 * that record (master + expenses + payments) into the panel.
 */
//#endregion

import { Card, CardContent } from '@/components/ui/card'
import { formatDecimal, formatIDDDateShort } from '@/core/lib/Aib.utils'
import type { CapDebitDetailDTO } from '@/features/Cap/Cap.types'

// -- Props --------

interface CapDebitTableProps {
  records: CapDebitDetailDTO[]
  activeId: number | null
  onSelect: (record: CapDebitDetailDTO) => void
}

// -- Component --------

export function CapDebitTable({ records, activeId, onSelect }: CapDebitTableProps) {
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
                <th className="border-b border-r p-2 font-medium text-left w-[160px]">Supplier</th>
                <th className="border-b border-r p-2 font-medium text-right min-w-[75px]">Debit</th>
                <th className="border-b border-r p-2 font-medium text-right min-w-[90px]">DebitExpense</th>
                <th className="border-b border-r p-2 font-medium text-right min-w-[75px]">Total</th>
                <th className="border-b border-r p-2 font-medium text-right min-w-[75px]">Paid</th>
                <th className="border-b border-r p-2 font-medium text-right min-w-[75px]">Balance</th>
                <th className="border-b border-r p-2 font-medium text-center">Finalized</th>
              </tr>
            </thead>
            <tbody>
              {records.map((rec) => (
                <tr
                  key={rec.idDebit}
                  onClick={() => onSelect(rec)}
                  className={`cursor-pointer hover:bg-muted/20 ${activeId === rec.idDebit ? 'bg-blue-50' : ''}`}
                >
                  {/* Table Header for  # */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[60px]">{rec.idDebit}</td>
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
                  {/* Table Header for  Debit */}
                  <td className="border-b border-r p-1 text-right tabular-nums min-w-[75px]">{formatDecimal(rec.debit)}</td>
                  {/* Table Header for  DebitExpense */}
                  <td className="border-b border-r p-1 text-right tabular-nums min-w-[90px]">{formatDecimal(rec.debitExpense)}</td>
                  {/* Table Header for  Total (Debit + DebitExpense, client-computed) */}
                  <td className="border-b border-r p-1 text-right tabular-nums font-medium min-w-[75px]">{formatDecimal(rec.debit + rec.debitExpense)}</td>
                  {/* Table Header for  Paid */}
                  <td className="border-b border-r p-1 text-right tabular-nums min-w-[75px]">{formatDecimal(rec.paid)}</td>
                  {/* Table Header for  Balance ((Debit + DebitExpense) - Paid, client-computed) */}
                  <td className="border-b border-r p-1 text-right tabular-nums font-medium min-w-[75px]">{formatDecimal(rec.debit + rec.debitExpense - rec.paid)}</td>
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

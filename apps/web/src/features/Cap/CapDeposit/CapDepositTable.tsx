//#region apps/web/src/features/Cap/CapDeposit/CapDepositTable.tsx
/**
 * CapDepositTable — Previous-records table for a given IDD.
 *
 * Displays existing Cap_Deposit master records in a scrollable table.
 * Clicking a row fires `onSelect` so the parent form can load
 * that record into the panel.
 */
//#endregion

import { Card, CardContent } from '@/components/ui/card'
import { formatDecimal, formatIDDDateShort } from '@/core/lib/Aib.utils'
import type { CapDepositDetailDTO } from '@/features/Cap/Cap.types'

// -- Props --------

interface CapDepositTableProps {
  records: CapDepositDetailDTO[]
  activeId: number | null
  onSelect: (record: CapDepositDetailDTO) => void
}

// -- Component --------

export function CapDepositTable({ records, activeId, onSelect }: CapDepositTableProps) {
  if (records.length === 0) return null

  return (
    /* Card for  Previous Records */
    <Card>
      <CardContent className="p-2">
        <div className="overflow-auto rounded-md border">
          <table className="w-full border-collapse text-xs" style={{ minWidth: 950 }}>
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
                {/* Table Header for  Resources */}
                <th className="border-b border-r p-2 font-medium text-left w-[160px]">Resources</th>
                {/* Table Header for  Description */}
                <th className="border-b border-r p-2 font-medium text-left w-[200px]">Description</th>
                {/* Table Header for  CashOut */}
                <th className="border-b border-r p-2 font-medium text-right min-w-[90px]">CashOut</th>
                {/* Table Header for  CashIn */}
                <th className="border-b border-r p-2 font-medium text-right min-w-[90px]">CashIn</th>
                {/* Table Header for  Balance */}
                <th className="border-b border-r p-2 font-medium text-right min-w-[90px]">Balance</th>
              </tr>
            </thead>
            <tbody>
              {records.map((rec) => (
                <tr
                  key={rec.idDeposit}
                  onClick={() => onSelect(rec)}
                  className={`cursor-pointer hover:bg-muted/20 ${activeId === rec.idDeposit ? 'bg-blue-50' : ''}`}
                >
                  {/* Table Header for  # */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[60px]">{rec.idDeposit}</td>
                  {/* Table Header for  IDD */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap">{rec.iddFormatted}</td>
                  {/* Table Header for  IDC */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap">{rec.cashierName}</td>
                  {/* Table Header for  IDP */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap">{formatIDDDateShort(rec.idPaid)}</td>
                  {/* Table Header for  Resources */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap w-[160px]">{rec.resourcesName}</td>
                  {/* Table Header for  Description */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap w-[200px]">{rec.description ?? '—'}</td>
                  {/* Table Header for  CashOut */}
                  <td className="border-b border-r p-1 text-right tabular-nums min-w-[90px]">{formatDecimal(rec.cashOut)}</td>
                  {/* Table Header for  CashIn */}
                  <td className="border-b border-r p-1 text-right tabular-nums min-w-[90px]">{formatDecimal(rec.cashIn)}</td>
                  {/* Table Header for  Balance */}
                  <td className="border-b border-r p-1 text-right tabular-nums min-w-[90px]">{formatDecimal(rec.cashOut - rec.cashIn)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}

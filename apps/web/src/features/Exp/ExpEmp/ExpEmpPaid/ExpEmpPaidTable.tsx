//#region apps/web/src/features/Exp/ExpEmp/ExpEmpPaid/ExpEmpPaidTable.tsx
/**
 * ExpEmpPaidTable — Previous-records table for a given IDD.
 *
 * Displays existing Exp_EmpPaid master records in a scrollable table.
 * Clicking a row fires `onSelect` so the parent form can load
 * that record into the continuous-entry panel.
 *
 * Returns `null` when `records` is empty.
 */
//#endregion

import { Card, CardContent } from '@/components/ui/card'
import { formatDecimal, formatIDDDateShortYY } from '@/core/lib/Aib.utils'
import type { ExpEmpPaidDetailDTO } from '../../Exp.types'

// -- Props --------

interface ExpEmpPaidTableProps {
  records: ExpEmpPaidDetailDTO[]
  activeId: number | null
  onSelect: (record: ExpEmpPaidDetailDTO) => void
}

// -- Component --------

export function ExpEmpPaidTable({ records, activeId, onSelect }: ExpEmpPaidTableProps) {
  if (records.length === 0) return null

  return (
    /* Card for  Previous Paid Records */
    <Card>
      <CardContent className="p-2">
        <div className="overflow-auto rounded-md border">
          <table className="w-full border-collapse text-xs" style={{ minWidth: 900 }}>
            <thead className="sticky top-0 z-10 bg-muted/60">
              <tr>
                {/* Table Headers */}
                <th className="border-b border-r p-2 font-medium text-left w-[60px]">ID</th>
                {/* Table Header for  IDD */}
                <th className="border-b border-r p-2 font-medium text-left w-[75px]">IDD</th>
                {/* Table Header for  IDP */}
                <th className="border-b border-r p-2 font-medium text-left w-[75px]">IDP</th>
                {/* Table Header for  IDC */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[75px]">IDC</th>
                {/* Table Header for  Employee */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[100px]">Employee</th>
                {/* Table Header for  Description */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[140px]">Description</th>
                {/* Table Header for  Paid */}
                <th className="border-b border-r p-2 font-medium text-right min-w-[80px]">Paid</th>
                {/* Table Header for  Finalized */}
                <th className="border-b border-r p-2 font-medium text-center w-[40px]">Finalized</th>
              </tr>
            </thead>
            <tbody>
              {records.map((rec) => (
                <tr
                  key={rec.idEmpPaid}
                  onClick={() => onSelect(rec)}
                  className={`cursor-pointer hover:bg-muted/20 ${activeId === rec.idEmpPaid ? 'bg-blue-50' : ''}`}
                >
                  {/* Table Header for  ID */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap w-[60px]">{rec.idEmpPaid}</td>
                  {/* Table Header for  IDD */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap">{formatIDDDateShortYY(rec.idd)}</td>
                  {/* Table Header for  IDP */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap">{formatIDDDateShortYY(rec.idPaid)}</td>
                  {/* Table Header for  IDC */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap">{rec.cashierName}</td>
                  {/* Table Header for  Employee */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[100px]">{rec.resourcesName}</td>
                  {/* Table Header for  Description */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[140px]">{rec.description ?? ''}</td>
                  {/* Table Header for  Paid */}
                  <td className="border-b border-r p-1 text-right tabular-nums font-medium min-w-[80px]">{formatDecimal(rec.paid)}</td>
                  {/* Table Header for  Finalized */}
                  <td className="border-b border-r p-1 text-center w-[40px]">{rec.finalized !== 0 ? '✓' : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}

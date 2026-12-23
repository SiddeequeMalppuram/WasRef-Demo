//#region apps/web/src/features/Exp/ExpEmp/ExpEmpPaid/ExpEmpPaidCash/ExpEmpCashTable.tsx
/**
 * ExpEmpCashTable — Read-only table for the Exp_EmpCash append-only event log.
 *
 * Displays Exp_EmpCash records (IDEmpCash / IDEmpPaid / IDD / IDPaid /
 * IDUpdate / Cashier / EmpPaid delta) for a given IDD.
 * EmpPaid is a delta (positive on insert, negative on delete, NEW-Old on update).
 *
 * Returns `null` when `records` is empty.
 */
//#endregion

import { Card, CardContent } from '@/components/ui/card'
import { formatDecimal, formatIDDDateShortYY, formatIDUpdate } from '@/core/lib/Aib.utils'
import type { ExpEmpCashDetailDTO } from '../../../Exp.types'

// -- Props --------

interface ExpEmpCashTableProps {
  records: ExpEmpCashDetailDTO[]
}

// -- Component --------

export function ExpEmpCashTable({ records }: ExpEmpCashTableProps) {
  if (records.length === 0) return null

  return (
    /* Card for  Previous Cash Records */
    <Card>
      <CardContent className="pl-0 pr-0 pt-0 pb-0 ">
        <div className=" overflow-auto rounded-md border">
          <table className="w-full border-collapse text-xs table-fixed">
            <thead className="sticky top-0 z-10 bg-muted/60">
              <tr>
                {/* Table Headers */}
                <th className="border-b border-r p-2 font-medium text-left">ID</th>
                {/* Table Header for  Paid ID */}
                <th className="border-b border-r p-2 font-medium text-left">Paid ID</th>
                {/* Table Header for  IDD */}
                <th className="border-b border-r p-2 font-medium text-left">IDD</th>
                {/* Table Header for  Date Paid */}
                <th className="border-b border-r p-2 font-medium text-left">Date Paid</th>
                {/* Table Header for  Updated on */}
                <th className="border-b border-r p-2 font-medium text-left">Updated on</th>
                {/* Table Header for  Cashier */}
                <th className="border-b border-r p-2 font-medium text-left">Cashier</th>
                {/* Table Header for  Cash */}
                <th className="border-b border-r p-2 font-medium text-right">Cash</th>
              </tr>
            </thead>
            <tbody>
              {records.map((rec) => (
                <tr key={rec.idEmpCash} className="hover:bg-muted/20">
                  {/* Table Header for  ID */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap">{rec.idEmpCash}</td>
                  {/* Table Header for  Paid ID */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap">{rec.idEmpPaid}</td>
                  {/* Table Header for  IDD */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap">{formatIDDDateShortYY(rec.idd)}</td>
                  {/* Table Header for  Date Paid */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap">{formatIDDDateShortYY(rec.idPaid)}</td>
                  {/* Table Header for  Updated on */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap">{formatIDUpdate(rec.idUpdate)}</td>
                  {/* Table Header for  Cashier */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap">{rec.cashierName}</td>
                  {/* Table Header for  Cash */}
                  <td className="border-b border-r p-1 text-right tabular-nums font-medium">{formatDecimal(rec.empPaid)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}

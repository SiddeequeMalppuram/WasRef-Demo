//#region apps/web/src/features/Exp/ExpEmp/ExpEmpTable.tsx
/**
 * ExpEmpTable — Previous-records table for Com_Main Emp_* per-day aggregates.
 *
 * Displays per-day Emp_* rows from Com_Main (one per IDDate, using
 * Com_Main.IDDate). Read-only display (no row selection).
 *
 * Mirrors ExpEmployeeTable.tsx — same Card/table/sticky-thead/hover pattern,
 * same numeric formatting via formatDecimal, same inline JSX comment convention.
 * Columns: IDD (DD/MM/YY, PK) / Salary / OverTime / Old Balance /
 * Extra / Producer / Director / Executor / Helper / Commission /
 * Total (computed: salary+overTime+extra+producer+director+
 * executor+helper+commission) / Paid / Balance
 * (computed: Total - Paid).
 *
 * Data is now sourced from Com_Main Emp_* columns (Exp_EmployeeIDD removed).
 * Total and Balance are computed in the frontend; Paid and Old Balance come from Com_Main.
 *
 * Returns `null` when `records` is empty.
 */
//#endregion

import { Card, CardContent } from '@/components/ui/card'
import { formatDecimal, formatIDDDateShortYY } from '@/core/lib/Aib.utils'
import type { ExpEmployeeIDDDTO } from '../Exp.types'

// -- Props --------

interface ExpEmpTableProps {
  records: ExpEmployeeIDDDTO[]
  activeId: number | null
  onSelect?: (record: ExpEmployeeIDDDTO) => void
}

// -- Component --------

export function ExpEmpTable({ records, activeId, onSelect: _onSelect }: ExpEmpTableProps) {
  if (records.length === 0) return null

  return (
    /* Card for  Previous Records */
    <Card className="w-full max-w-none">
      <CardContent className="p-2">
        <div className="overflow-auto rounded-md border">
          <table className="w-full border-collapse text-xs" style={{ minWidth: 900 }}>
            <thead className="sticky top-0 z-10 bg-muted/60">
              <tr>
                {/* Table Header for  IDD */}
                <th className="border-b border-r p-2 font-medium text-left w-[60px]">IDD</th>
                {/* Table Header for  Salary */}
                <th className="border-b border-r p-2 font-medium text-right w-[60px]">Salary</th>
                {/* Table Header for  OverTime */}
                <th className="border-b border-r p-2 font-medium text-right w-[60px]">OverTime</th>
                {/* Table Header for  Old Balance */}
                <th className="border-b border-r p-2 font-medium text-right w-[60px]">Old Bal</th>
                {/* Table Header for  Extra */}
                <th className="border-b border-r p-2 font-medium text-right w-[60px]">Extra</th>
                {/* Table Header for  Producer */}
                <th className="border-b border-r p-2 font-medium text-right w-[60px]">Producer</th>
                {/* Table Header for  Director */}
                <th className="border-b border-r p-2 font-medium text-right w-[60px]">Director</th>
                {/* Table Header for  Executor */}
                <th className="border-b border-r p-2 font-medium text-right w-[60px]">Executor</th>
                {/* Table Header for  Helper */}
                <th className="border-b border-r p-2 font-medium text-right w-[60px]">Helper</th>
                {/* Table Header for  Commission */}
                <th className="border-b border-r p-2 font-medium text-right w-[60px]">Commission</th>
                {/* Table Header for  Total */}
                <th className="border-b border-r p-2 font-medium text-right w-[60px]">Total</th>
                {/* Table Header for  Paid */}
                <th className="border-b border-r p-2 font-medium text-right w-[60px]">Paid</th>
                {/* Table Header for  Balance */}
                <th className="border-b border-r p-2 font-medium text-right w-[60px]">Balance</th>
              </tr>
            </thead>
            <tbody>
              {records.map((rec) => {
                const total = (rec.salary ?? 0) + (rec.overTime ?? 0) + (rec.extra ?? 0) + (rec.producer ?? 0) + (rec.director ?? 0) + (rec.executor ?? 0) + (rec.helper ?? 0) + (rec.commission ?? 0)
                const balance = total - (rec.paid ?? 0)
                return (
                <tr
                  key={rec.idd}
                  className={`${activeId === rec.idd ? 'bg-blue-50' : ''} hover:bg-muted/20`}
                >
                  {/* Table Header for  IDD */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap w-[60px]">{formatIDDDateShortYY(rec.idd)}</td>
                  {/* Table Header for  Salary */}
                  <td className="border-b border-r p-1 text-right tabular-nums w-[60px]">{formatDecimal(rec.salary)}</td>
                  {/* Table Header for  OverTime */}
                  <td className="border-b border-r p-1 text-right tabular-nums w-[60px]">{formatDecimal(rec.overTime)}</td>
                  {/* Table Header for  Old Balance */}
                  <td className="border-b border-r p-1 text-right tabular-nums w-[60px]">{formatDecimal(rec.oldBalance)}</td>
                  {/* Table Header for  Extra */}
                  <td className="border-b border-r p-1 text-right tabular-nums w-[60px]">{formatDecimal(rec.extra)}</td>
                  {/* Table Header for  Producer */}
                  <td className="border-b border-r p-1 text-right tabular-nums w-[60px]">{formatDecimal(rec.producer)}</td>
                  {/* Table Header for  Director */}
                  <td className="border-b border-r p-1 text-right tabular-nums w-[60px]">{formatDecimal(rec.director)}</td>
                  {/* Table Header for  Executor */}
                  <td className="border-b border-r p-1 text-right tabular-nums w-[60px]">{formatDecimal(rec.executor)}</td>
                  {/* Table Header for  Helper */}
                  <td className="border-b border-r p-1 text-right tabular-nums w-[60px]">{formatDecimal(rec.helper)}</td>
                  {/* Table Header for  Commission */}
                  <td className="border-b border-r p-1 text-right tabular-nums w-[60px]">{formatDecimal(rec.commission)}</td>
                  {/* Table Header for  Total */}
                  <td className="border-b border-r p-1 text-right tabular-nums w-[60px]">{formatDecimal(total)}</td>
                  {/* Table Header for  Paid */}
                  <td className="border-b border-r p-1 text-right tabular-nums w-[60px]">{formatDecimal(rec.paid)}</td>
                  {/* Table Header for  Balance */}
                  <td className="border-b border-r p-1 text-right tabular-nums w-[60px]">{formatDecimal(balance)}</td>
                </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}

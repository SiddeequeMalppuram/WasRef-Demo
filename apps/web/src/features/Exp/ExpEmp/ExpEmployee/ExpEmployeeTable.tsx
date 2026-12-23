// #region apps/web/src/features/Exp/ExpEmp/ExpEmployee/ExpEmployeeTable.tsx
/**
 * ExpEmployeeTable — Previous-records table for a given IDD.
 *
 * Displays existing Exp_Employee master records in a scrollable table.
 * Clicking a row fires `onSelect` so the parent form can load
 * that record into the continuous-entry panel.
 *
 * Rendered as a Card below the form inside ExpEmployeeForm.
 * Returns `null` when `records` is empty.
 */
// #endregion

import { Card, CardContent } from '@/components/ui/card'
import { formatDecimal, formatIDDDateShortYY } from '@/core/lib/Aib.utils'
import type { ExpEmployeeDetailDTO } from '../../Exp.types'

// -- Props --------

interface ExpEmployeeTableProps {
  records: ExpEmployeeDetailDTO[]
  activeId: number | null
  onSelect: (record: ExpEmployeeDetailDTO) => void
}

// -- Component --------

export function ExpEmployeeTable({ records, activeId, onSelect }: ExpEmployeeTableProps) {
  if (records.length === 0) return null

  return (
    /* Card for  Previous Records */
    <Card>
      <CardContent className="pl-0 pr-0 pt-0 pb-0 ">
        <div className=" overflow-auto rounded-md border">
          <table className="w-full border-collapse text-xs">
            <thead className="sticky top-0 z-10 bg-muted/60">
              <tr>
                {/* Table Headers */}
                <th className="border-b border-r p-2 font-medium text-left w-[60px]">ID</th>
                {/* Table Header for  IDD */}
                <th className="border-b border-r p-2 font-medium text-left w-[75px]">IDD</th>
                {/* Table Header for  Employee */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[75px]">Employee</th>
                {/* Table Header for  Description */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[100px]">Description</th>
                {/* Table Header for  Producer */}
                <th className="border-b border-r p-2 font-medium text-right w-[70px]">Producer</th>
                {/* Table Header for  Director */}
                <th className="border-b border-r p-2 font-medium text-right w-[70px]">Director</th>
                {/* Table Header for  Executor */}
                <th className="border-b border-r p-2 font-medium text-right w-[70px]">Executor</th>
                {/* Table Header for  Helper */}
                <th className="border-b border-r p-2 font-medium text-right w-[70px]">Helper</th>
                {/* Table Header for  Commission */}
                <th className="border-b border-r p-2 font-medium text-right w-[70px]">Commission</th>
                {/* Table Header for  Extra */}
                <th className="border-b border-r p-2 font-medium text-right w-[70px]">Extra</th>
                {/* Table Header for  Old Balance */}
                <th className="border-b border-r p-2 font-medium text-right w-[70px]">Old Balance</th>
                {/* Table Header for  Total */}
                <th className="border-b border-r p-2 font-medium text-right min-w-[70px]">Total</th>
                {/* Table Header for  Finalized */}
                <th className="border-b border-r p-2 font-medium text-center w-[40px]">Finalized</th>
              </tr>
            </thead>
            <tbody>
              {records.map((rec) => {
                const total = (rec.producer ?? 0) + (rec.director ?? 0) + (rec.executor ?? 0) + (rec.helper ?? 0) + (rec.commission ?? 0) + (rec.extra ?? 0)
                return (
                <tr
                  key={rec.idEmployee}
                  onClick={() => onSelect(rec)}
                  className={`cursor-pointer hover:bg-muted/20 ${activeId === rec.idEmployee ? 'bg-blue-50' : ''}`}
                >
                  {/* Table Header for  ID */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap w-[60px]">{rec.idEmployee}</td>
                  {/* Table Header for  IDD */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap">{formatIDDDateShortYY(rec.idd)}</td>
                  {/* Table Header for  Employee */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[75px]">{rec.resourcesName}</td>
                  {/* Table Header for  Description */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[100px]">{rec.description ?? ''}</td>
                  {/* Table Header for  Producer */}
                  <td className="border-b border-r p-1 text-right tabular-nums w-[70px]">{formatDecimal(rec.producer)}</td>
                  {/* Table Header for  Director */}
                  <td className="border-b border-r p-1 text-right tabular-nums w-[70px]">{formatDecimal(rec.director)}</td>
                  {/* Table Header for  Executor */}
                  <td className="border-b border-r p-1 text-right tabular-nums w-[70px]">{formatDecimal(rec.executor)}</td>
                  {/* Table Header for  Helper */}
                  <td className="border-b border-r p-1 text-right tabular-nums w-[70px]">{formatDecimal(rec.helper)}</td>
                  {/* Table Header for  Commission */}
                  <td className="border-b border-r p-1 text-right tabular-nums w-[70px]">{formatDecimal(rec.commission)}</td>
                  {/* Table Header for  Extra */}
                  <td className="border-b border-r p-1 text-right tabular-nums w-[70px]">{formatDecimal(rec.extra)}</td>
                  {/* Table Header for  Old Balance */}
                  <td className="border-b border-r p-1 text-right tabular-nums w-[70px]">{formatDecimal(rec.oldBalance)}</td>
                  {/* Table Header for  Total */}
                  <td className="border-b border-r p-1 text-right tabular-nums font-medium min-w-[70px]">{formatDecimal(total)}</td>
                  {/* Table Header for  Finalized */}
                  <td className="border-b border-r p-1 text-center w-[40px]">{rec.finalized !== 0 ? '✓' : ''}</td>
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

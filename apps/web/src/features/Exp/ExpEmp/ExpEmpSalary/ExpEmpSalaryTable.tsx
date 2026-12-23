//#region apps/web/src/features/Exp/ExpEmp/ExpEmpSalary/ExpEmpSalaryTable.tsx
/**
 * ExpEmpSalaryTable — Previous-records table for a given IDD.
 *
 * Displays existing Exp_EmpSalary master records in a scrollable table.
 * Clicking a row fires `onSelect` so the parent form can load
 * that record into the continuous-entry panel.
 *
 * Returns `null` when `records` is empty.
 */
//#endregion

import { Card, CardContent } from '@/components/ui/card'
import { formatDecimal, formatIDDDateShortYY } from '@/core/lib/Aib.utils'
import type { ExpEmpSalaryDetailDTO } from '../../Exp.types'

// -- Props --------

interface ExpEmpSalaryTableProps {
  records: ExpEmpSalaryDetailDTO[]
  activeId: number | null
  onSelect: (record: ExpEmpSalaryDetailDTO) => void
}

// -- Component --------

export function ExpEmpSalaryTable({ records, activeId, onSelect }: ExpEmpSalaryTableProps) {
  if (records.length === 0) return null

  return (
    /* Card for  Previous Salary Records */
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
                <th className="border-b border-r p-2 font-medium text-left min-w-[100px]">Employee</th>
                {/* Table Header for  Start */}
                <th className="border-b border-r p-2 font-medium text-left w-[75px]">Start</th>
                {/* Table Header for  End */}
                <th className="border-b border-r p-2 font-medium text-left w-[75px]">End</th>
                {/* Table Header for  Days */}
                <th className="border-b border-r p-2 font-medium text-right w-[60px]">Days</th>
                {/* Table Header for  Description */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[120px]">Description</th>
                {/* Table Header for  Salary */}
                <th className="border-b border-r p-2 font-medium text-right min-w-[80px]">Salary</th>
                {/* Table Header for  Finalized */}
                <th className="border-b border-r p-2 font-medium text-center w-[40px]">Finalized</th>
              </tr>
            </thead>
            <tbody>
              {records.map((rec) => (
                <tr
                  key={rec.idEmpSalary}
                  onClick={() => onSelect(rec)}
                  className={`cursor-pointer hover:bg-muted/20 ${activeId === rec.idEmpSalary ? 'bg-blue-50' : ''}`}
                >
                  {/* Table Header for  ID */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap w-[60px]">{rec.idEmpSalary}</td>
                  {/* Table Header for  IDD */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap">{formatIDDDateShortYY(rec.idd)}</td>
                  {/* Table Header for  Employee */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[100px]">{rec.resourcesName}</td>
                  {/* Table Header for  Start */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap w-[75px]">{rec.startIdd ? formatIDDDateShortYY(rec.startIdd) : ''}</td>
                  {/* Table Header for  End */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap w-[75px]">{rec.endIdd ? formatIDDDateShortYY(rec.endIdd) : ''}</td>
                  {/* Table Header for  Days */}
                  <td className="border-b border-r p-1 text-right tabular-nums w-[60px]">{formatDecimal(rec.days)}</td>
                  {/* Table Header for  Description */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[120px]">{rec.description ?? ''}</td>
                  {/* Table Header for  Salary */}
                  <td className="border-b border-r p-1 text-right tabular-nums font-medium min-w-[80px]">{formatDecimal(rec.salary)}</td>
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

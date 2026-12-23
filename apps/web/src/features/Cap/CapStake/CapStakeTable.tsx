//#region apps/web/src/features/Cap/CapStake/CapStakeTable.tsx
/**
 * CapStakeTable — Previous-records table for a given IDD.
 *
 * Displays existing Cap_Stake master records in a scrollable table.
 * Clicking a row fires `onSelect` so the parent form can load
 * that record into the continuous-entry panel.
 */
//#endregion

import { Card, CardContent } from '@/components/ui/card'
import { formatDecimal, formatIDDDateShort } from '@/core/lib/Aib.utils'
import type { CapStakeDetailDTO } from '@/features/Cap/Cap.types'

// -- Props --------

interface CapStakeTableProps {
  records: CapStakeDetailDTO[]
  activeId: number | null
  onSelect: (record: CapStakeDetailDTO) => void
}

// -- Component --------

export function CapStakeTable({ records, activeId, onSelect }: CapStakeTableProps) {
  if (records.length === 0) return null

  return (
    /* Card for  Previous Records */
    <Card>
      <CardContent className="p-2">
        <div className="overflow-auto rounded-md border">
          <table className="w-full border-collapse text-xs" style={{ minWidth: 900 }}>
            <thead className="sticky top-0 z-10 bg-muted/60">
              <tr>
                {/* Table Headers */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[60px]">ID</th>
                {/* Table Header for  IDD */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[75px]">IDD</th>
                {/* Table Header for  Resources */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[140px]">Resources</th>
                {/* Table Header for  Description */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[140px]">Description</th>
                {/* Table Header for  InvestorProfit */}
                <th className="border-b border-r p-2 font-medium text-right min-w-[90px]">Investor</th>
                {/* Table Header for  PartnerProfit */}
                <th className="border-b border-r p-2 font-medium text-right min-w-[90px]">Partner</th>
                {/* Table Header for  OwnerProfit */}
                <th className="border-b border-r p-2 font-medium text-right min-w-[90px]">Owner</th>
                <th className="border-b border-r p-2 font-medium text-center">Finalized</th>
              </tr>
            </thead>
            <tbody>
              {records.map((rec) => (
                <tr
                  key={rec.idStake}
                  onClick={() => onSelect(rec)}
                  className={`cursor-pointer hover:bg-muted/20 ${activeId === rec.idStake ? 'bg-blue-50' : ''}`}
                >
                  {/* Table Header for  # */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[60px]">{rec.idStake}</td>
                  {/* Table Header for  IDD */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap">{formatIDDDateShort(rec.idd)}</td>
                  {/* Table Header for  Resources */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[140px]">{rec.resourcesName || '—'}</td>
                  {/* Table Header for  Description */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[140px]">{rec.description ? rec.description.toUpperCase() : '—'}</td>
                  {/* Table Header for  InvestorProfit */}
                  <td className="border-b border-r p-1 text-right tabular-nums min-w-[90px]">{formatDecimal(rec.investorProfit)}</td>
                  {/* Table Header for  PartnerProfit */}
                  <td className="border-b border-r p-1 text-right tabular-nums min-w-[90px]">{formatDecimal(rec.partnerProfit)}</td>
                  {/* Table Header for  OwnerProfit */}
                  <td className="border-b border-r p-1 text-right tabular-nums min-w-[90px]">{formatDecimal(rec.ownerProfit)}</td>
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

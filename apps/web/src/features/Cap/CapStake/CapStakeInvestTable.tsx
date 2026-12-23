//#region apps/web/src/features/Cap/CapStake/CapStakeInvestTable.tsx
/**
 * CapStakeInvestTable — Previous-records table for Cap_StakeInvest.
 */
//#endregion

import { Card, CardContent } from '@/components/ui/card'
import { formatDecimal, formatIDDDateShort } from '@/core/lib/Aib.utils'
import type { CapStakeInvestDetailDTO } from '@/features/Cap/Cap.types'

interface CapStakeInvestTableProps {
  records: CapStakeInvestDetailDTO[]
  activeId: number | null
  onSelect: (record: CapStakeInvestDetailDTO) => void
}

export function CapStakeInvestTable({ records, activeId, onSelect }: CapStakeInvestTableProps) {
  if (records.length === 0) return null

  return (
    /* Card for  Previous Records */
    <Card>
      <CardContent className="p-2">
        <div className="overflow-auto rounded-md border">
          <table className="w-full border-collapse text-xs" style={{ minWidth: 1150 }}>
            <thead className="sticky top-0 z-10 bg-muted/60">
              <tr>
                {/* Table Headers */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[60px]">ID</th>
                {/* Table Header for  IDD */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[75px]">IDD</th>
                {/* Table Header for  IDP */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[75px]">IDP</th>
                {/* Table Header for  IDC */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[75px]">IDC</th>
                {/* Table Header for  Resources */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[140px]">Resources</th>
                {/* Table Header for  Description */}
                <th className="border-b border-r p-2 font-medium text-left min-w-[140px]">Description</th>
                {/* Table Header for  Deposit */}
                <th className="border-b border-r p-2 font-medium text-right min-w-[90px]">Deposit</th>
                {/* Table Header for  Withdrawal */}
                <th className="border-b border-r p-2 font-medium text-right min-w-[90px]">Withdrawal</th>
                <th className="border-b border-r p-2 font-medium text-center">Finalized</th>
              </tr>
            </thead>
            <tbody>
              {records.map((rec) => (
                <tr
                  key={rec.idStakeInvest}
                  onClick={() => onSelect(rec)}
                  className={`cursor-pointer hover:bg-muted/20 ${activeId === rec.idStakeInvest ? 'bg-blue-50' : ''}`}
                >
                  {/* Table Header for  # */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[60px]">{rec.idStakeInvest}</td>
                  {/* Table Header for  IDD */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap">{formatIDDDateShort(rec.idd)}</td>
                  {/* Table Header for  IDP */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap">{formatIDDDateShort(rec.idPaid)}</td>
                  {/* Table Header for  IDC */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap">{rec.cashierName}</td>
                  {/* Table Header for  Resources */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[140px]">{rec.resourcesName || '—'}</td>
                  {/* Table Header for  Description */}
                  <td className="border-b border-r p-1 text-left whitespace-nowrap min-w-[140px]">{rec.description ? rec.description.toUpperCase() : '—'}</td>
                  {/* Table Header for  Deposit */}
                  <td className="border-b border-r p-1 text-right tabular-nums min-w-[90px]">{formatDecimal(rec.investDeposit)}</td>
                  {/* Table Header for  Withdrawal */}
                  <td className="border-b border-r p-1 text-right tabular-nums min-w-[90px]">{formatDecimal(rec.investWithdrawal)}</td>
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

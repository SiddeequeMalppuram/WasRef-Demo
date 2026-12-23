//#region apps/web/src/features/Exp/TabExp/Emp/TabExpEmpIddCardList.tsx
/**
 * TabExpEmpIddCardList — mobile counterpart of ExpEmpTable.
 *
 * Com_Main Emp_* per-day aggregates (one card per IDDate).
 * Tapping a card selects that day (drives the Employee / Salary / OverTime / Paid panels).
 */
//#endregion

import { formatDecimal, formatIDDDateShortYY } from '@/core/lib/Aib.utils'
import type { ExpEmployeeIDDDTO } from '../../Exp.types'
import { TabExpRecordCard } from '../shared/TabExpRecordCard'
import { empIddTotal } from '../shared/utils'

interface TabExpEmpIddCardListProps {
  records: ExpEmployeeIDDDTO[]
  activeId: number | null
  onSelect: (record: ExpEmployeeIDDDTO) => void
}

export function TabExpEmpIddCardList({ records, activeId, onSelect }: TabExpEmpIddCardListProps) {
  if (records.length === 0) return null

  return (
    <div className="space-y-2">
      {records.map((rec) => {
        const total = empIddTotal(rec)
        const balance = total - (rec.paid ?? 0)
        return (
          /* Card for  Emp day aggregate */
          <TabExpRecordCard
            key={rec.idd}
            title={formatIDDDateShortYY(rec.idd)}
            subtitle="Employee day totals"
            active={activeId === rec.idd}
            pairs={[
              { label: 'Salary', value: formatDecimal(rec.salary) },
              { label: 'OverTime', value: formatDecimal(rec.overTime) },
              { label: 'Old Bal', value: formatDecimal(rec.oldBalance) },
              { label: 'Extra', value: formatDecimal(rec.extra) },
              { label: 'Producer', value: formatDecimal(rec.producer) },
              { label: 'Director', value: formatDecimal(rec.director) },
              { label: 'Executor', value: formatDecimal(rec.executor) },
              { label: 'Helper', value: formatDecimal(rec.helper) },
              { label: 'Commission', value: formatDecimal(rec.commission) },
              { label: 'Total', value: formatDecimal(total), strong: true },
              { label: 'Paid', value: formatDecimal(rec.paid) },
              { label: 'Balance', value: formatDecimal(balance), tone: balance > 0 ? 'danger' : 'success' },
            ]}
            onSelect={() => onSelect(rec)}
          />
        )
      })}
    </div>
  )
}

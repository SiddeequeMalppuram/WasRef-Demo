//#region apps/web/src/features/Exp/TabExp/Emp/TabExpSalaryCardList.tsx
/**
 * TabExpSalaryCardList — mobile counterpart of ExpEmpSalaryTable.
 * Tapping a card opens TabExpSalaryFormSheet in edit mode.
 */
//#endregion

import { formatDecimal, formatIDDDateShortYY } from '@/core/lib/Aib.utils'
import type { ExpEmpSalaryDetailDTO } from '../../Exp.types'
import { TabExpRecordCard } from '../shared/TabExpRecordCard'

interface TabExpSalaryCardListProps {
  records: ExpEmpSalaryDetailDTO[]
  activeId: number | null
  onSelect: (record: ExpEmpSalaryDetailDTO) => void
}

export function TabExpSalaryCardList({ records, activeId, onSelect }: TabExpSalaryCardListProps) {
  if (records.length === 0) return null

  return (
    <div className="space-y-2">
      {records.map((rec) => (
        /* Card for  Salary record */
        <TabExpRecordCard
          key={rec.idEmpSalary}
          id={rec.idEmpSalary}
          title={rec.resourcesName || `Employee #${rec.idResources}`}
          subtitle={[formatIDDDateShortYY(rec.idd), rec.description].filter(Boolean).join(' · ')}
          active={activeId === rec.idEmpSalary}
          finalized={rec.finalized !== 0}
          pairs={[
            { label: 'Start', value: rec.startIdd ? formatIDDDateShortYY(rec.startIdd) : '-' },
            { label: 'End', value: rec.endIdd ? formatIDDDateShortYY(rec.endIdd) : '-' },
            { label: 'Days', value: formatDecimal(rec.days) },
            { label: 'Salary', value: formatDecimal(rec.salary), strong: true },
          ]}
          onSelect={() => onSelect(rec)}
        />
      ))}
    </div>
  )
}

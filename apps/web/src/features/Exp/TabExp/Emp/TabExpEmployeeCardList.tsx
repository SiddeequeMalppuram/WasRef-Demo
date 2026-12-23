//#region apps/web/src/features/Exp/TabExp/Emp/TabExpEmployeeCardList.tsx
/**
 * TabExpEmployeeCardList — mobile counterpart of ExpEmployeeTable.
 * Tapping a card opens TabExpEmployeeFormSheet in edit mode.
 */
//#endregion

import { formatDecimal, formatIDDDateShortYY } from '@/core/lib/Aib.utils'
import type { ExpEmployeeDetailDTO } from '../../Exp.types'
import { TabExpRecordCard } from '../shared/TabExpRecordCard'
import { employeeAmount } from '../shared/utils'

interface TabExpEmployeeCardListProps {
  records: ExpEmployeeDetailDTO[]
  activeId: number | null
  onSelect: (record: ExpEmployeeDetailDTO) => void
}

export function TabExpEmployeeCardList({ records, activeId, onSelect }: TabExpEmployeeCardListProps) {
  if (records.length === 0) return null

  return (
    <div className="space-y-2">
      {records.map((rec) => (
        /* Card for  Employee Expense record */
        <TabExpRecordCard
          key={rec.idEmployee}
          id={rec.idEmployee}
          title={rec.resourcesName || `Employee #${rec.idResources}`}
          subtitle={[formatIDDDateShortYY(rec.idd), rec.description].filter(Boolean).join(' · ')}
          active={activeId === rec.idEmployee}
          finalized={rec.finalized !== 0}
          pairs={[
            { label: 'Producer', value: formatDecimal(rec.producer) },
            { label: 'Director', value: formatDecimal(rec.director) },
            { label: 'Executor', value: formatDecimal(rec.executor) },
            { label: 'Helper', value: formatDecimal(rec.helper) },
            { label: 'Commission', value: formatDecimal(rec.commission) },
            { label: 'Extra', value: formatDecimal(rec.extra) },
            { label: 'Old Bal', value: formatDecimal(rec.oldBalance) },
            { label: 'Amount', value: formatDecimal(employeeAmount(rec)), strong: true },
          ]}
          onSelect={() => onSelect(rec)}
        />
      ))}
    </div>
  )
}

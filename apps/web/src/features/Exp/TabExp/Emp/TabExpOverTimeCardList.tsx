//#region apps/web/src/features/Exp/TabExp/Emp/TabExpOverTimeCardList.tsx
/**
 * TabExpOverTimeCardList — mobile counterpart of ExpEmpOverTimeTable.
 * Tapping a card opens TabExpOverTimeFormSheet in edit mode.
 */
//#endregion

import { formatDecimal, formatIDDDateShortYY } from '@/core/lib/Aib.utils'
import type { ExpEmpOverTimeDetailDTO } from '../../Exp.types'
import { TabExpRecordCard } from '../shared/TabExpRecordCard'

interface TabExpOverTimeCardListProps {
  records: ExpEmpOverTimeDetailDTO[]
  activeId: number | null
  onSelect: (record: ExpEmpOverTimeDetailDTO) => void
}

export function TabExpOverTimeCardList({ records, activeId, onSelect }: TabExpOverTimeCardListProps) {
  if (records.length === 0) return null

  return (
    <div className="space-y-2">
      {records.map((rec) => (
        /* Card for  OverTime record */
        <TabExpRecordCard
          key={rec.idEmpOverTime}
          id={rec.idEmpOverTime}
          title={rec.resourcesName || `Employee #${rec.idResources}`}
          subtitle={[formatIDDDateShortYY(rec.idd), rec.description].filter(Boolean).join(' · ')}
          active={activeId === rec.idEmpOverTime}
          finalized={rec.finalized !== 0}
          pairs={[
            { label: 'Hours', value: formatDecimal(rec.hours) },
            { label: 'OverTime', value: formatDecimal(rec.overTime), strong: true },
          ]}
          onSelect={() => onSelect(rec)}
        />
      ))}
    </div>
  )
}

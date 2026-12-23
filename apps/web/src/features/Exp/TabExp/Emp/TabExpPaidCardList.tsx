//#region apps/web/src/features/Exp/TabExp/Emp/TabExpPaidCardList.tsx
/**
 * TabExpPaidCardList — mobile counterpart of ExpEmpPaidTable.
 * Tapping a card opens TabExpPaidFormSheet in edit mode.
 */
//#endregion

import { formatDecimal, formatIDDDateShortYY } from '@/core/lib/Aib.utils'
import type { ExpEmpPaidDetailDTO } from '../../Exp.types'
import { TabExpRecordCard } from '../shared/TabExpRecordCard'

interface TabExpPaidCardListProps {
  records: ExpEmpPaidDetailDTO[]
  activeId: number | null
  onSelect: (record: ExpEmpPaidDetailDTO) => void
}

export function TabExpPaidCardList({ records, activeId, onSelect }: TabExpPaidCardListProps) {
  if (records.length === 0) return null

  return (
    <div className="space-y-2">
      {records.map((rec) => (
        /* Card for  Paid record */
        <TabExpRecordCard
          key={rec.idEmpPaid}
          id={rec.idEmpPaid}
          title={rec.resourcesName || `Employee #${rec.idResources}`}
          subtitle={[formatIDDDateShortYY(rec.idd), rec.description].filter(Boolean).join(' · ')}
          badges={rec.cashierName ? [rec.cashierName] : undefined}
          active={activeId === rec.idEmpPaid}
          finalized={rec.finalized !== 0}
          pairs={[
            { label: 'Date Paid', value: rec.idPaid ? formatIDDDateShortYY(rec.idPaid) : '-' },
            { label: 'Paid', value: formatDecimal(rec.paid), strong: true },
          ]}
          onSelect={() => onSelect(rec)}
        />
      ))}
    </div>
  )
}

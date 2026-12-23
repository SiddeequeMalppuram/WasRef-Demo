//#region apps/web/src/features/Exp/TabExp/Yearly/TabExpYearlyCardList.tsx
/**
 * TabExpYearlyCardList — mobile counterpart of ExpYearlyTable.
 *
 * Renders the working year's Exp_Yearly masters as touch cards.
 * Tapping a card opens TabExpYearlyFormSheet in edit mode.
 */
//#endregion

import { formatDecimal, formatIDDDateShortYY } from '@/core/lib/Aib.utils'
import type { ExpYearlyDetailDTO } from '../../Exp.types'
import { TabExpRecordCard } from '../shared/TabExpRecordCard'

interface TabExpYearlyCardListProps {
  records: ExpYearlyDetailDTO[]
  activeId: number | null
  onSelect: (record: ExpYearlyDetailDTO) => void
}

export function TabExpYearlyCardList({ records, activeId, onSelect }: TabExpYearlyCardListProps) {
  if (records.length === 0) return null

  return (
    <div className="space-y-2">
      {records.map((rec) => (
        /* Card for  Yearly Expense record */
        <TabExpRecordCard
          key={rec.idYearly}
          id={rec.idYearly}
          title={rec.categoryName || `Category #${rec.idCategory}`}
          subtitle={[`Year ${rec.idYear}`, formatIDDDateShortYY(rec.idd), rec.cashierName]
            .filter(Boolean)
            .join(' · ')}
          active={activeId === rec.idYearly}
          pairs={[
            { label: 'Amount', value: formatDecimal(rec.amount) },
            { label: 'VatAmt', value: formatDecimal(rec.vAmount) },
            { label: 'Disc', value: formatDecimal(rec.discount) },
            { label: 'Total', value: formatDecimal(rec.total), strong: true },
            { label: 'Paid', value: formatDecimal(rec.paid) },
            {
              label: 'Balance',
              value: formatDecimal(rec.balance),
              tone: rec.balance > 0 ? 'danger' : 'success',
            },
          ]}
          onSelect={() => onSelect(rec)}
        />
      ))}
    </div>
  )
}

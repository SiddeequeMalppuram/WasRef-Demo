//#region apps/web/src/features/Exp/TabExp/Monthly/TabExpMonthlyCardList.tsx
/**
 * TabExpMonthlyCardList — mobile counterpart of ExpMonthlyTable.
 *
 * Renders the working month's Exp_Monthly masters as touch cards.
 * Tapping a card opens TabExpMonthlyFormSheet in edit mode.
 */
//#endregion

import { formatDecimal, formatIDDDateShortYY } from '@/core/lib/Aib.utils'
import type { ExpMonthlyDetailDTO } from '../../Exp.types'
import { TabExpRecordCard } from '../shared/TabExpRecordCard'

interface TabExpMonthlyCardListProps {
  records: ExpMonthlyDetailDTO[]
  activeId: number | null
  onSelect: (record: ExpMonthlyDetailDTO) => void
}

export function TabExpMonthlyCardList({ records, activeId, onSelect }: TabExpMonthlyCardListProps) {
  if (records.length === 0) return null

  return (
    <div className="space-y-2">
      {records.map((rec) => (
        /* Card for  Monthly Expense record */
        <TabExpRecordCard
          key={rec.idMonthly}
          id={rec.idMonthly}
          title={rec.categoryName || `Category #${rec.idCategory}`}
          subtitle={[`Month ${rec.idMonth}`, formatIDDDateShortYY(rec.idd), rec.cashierName]
            .filter(Boolean)
            .join(' · ')}
          active={activeId === rec.idMonthly}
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

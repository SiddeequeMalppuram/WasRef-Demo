//#region apps/web/src/features/Exp/TabExp/Daily/TabExpDailyCardList.tsx
/**
 * TabExpDailyCardList — mobile counterpart of ExpDailyTable.
 *
 * Renders the working day's Exp_Daily masters as touch cards.
 * Tapping a card opens TabExpDailyFormSheet in edit mode.
 */
//#endregion

import { formatDecimal, formatIDDDateShortYY } from '@/core/lib/Aib.utils'
import type { ExpDailyDetailDTO } from '../../Exp.types'
import { TabExpRecordCard } from '../shared/TabExpRecordCard'

interface TabExpDailyCardListProps {
  records: ExpDailyDetailDTO[]
  activeId: number | null
  onSelect: (record: ExpDailyDetailDTO) => void
}

export function TabExpDailyCardList({ records, activeId, onSelect }: TabExpDailyCardListProps) {
  if (records.length === 0) return null

  return (
    <div className="space-y-2">
      {records.map((rec) => (
        /* Card for  Daily Expense record */
        <TabExpRecordCard
          key={rec.idDaily}
          id={rec.idDaily}
          title={rec.supplierName || `Supplier #${rec.idSupplier}`}
          subtitle={[formatIDDDateShortYY(rec.idd), rec.categoryName, rec.billNo ? `Bill ${rec.billNo}` : '']
            .filter(Boolean)
            .join(' · ')}
          badges={rec.cashierName ? [rec.cashierName] : undefined}
          active={activeId === rec.idDaily}
          finalized={rec.finalized !== 0}
          pairs={[
            { label: 'VAT%', value: formatDecimal(rec.vat) },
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

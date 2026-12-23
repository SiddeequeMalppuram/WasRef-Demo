//#region apps/web/src/features/Exp/TabExp/Monthly/TabExpMonthlyFormSheet.tsx
/**
 * TabExpMonthlyFormSheet — mobile Exp_Monthly add/edit sheet.
 * Thin wrapper around the shared monthly/yearly master + sub-items sheet.
 */
//#endregion

import { TabExpCategoryFormSheet } from '../shared/TabExpCategoryFormSheet'

interface TabExpMonthlyFormSheetProps {
  isOpen: boolean
  onClose: () => void
  idd: number
  initialId?: number | null
  initialCategoryId?: number | null
  onSaved: () => void
}

export function TabExpMonthlyFormSheet(props: TabExpMonthlyFormSheetProps) {
  return (
    /* Sheet for  Monthly Expense */
    <TabExpCategoryFormSheet {...props} mode="monthly" />
  )
}

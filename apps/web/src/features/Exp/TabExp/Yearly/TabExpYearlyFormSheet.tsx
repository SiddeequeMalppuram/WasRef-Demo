//#region apps/web/src/features/Exp/TabExp/Yearly/TabExpYearlyFormSheet.tsx
/**
 * TabExpYearlyFormSheet — mobile Exp_Yearly add/edit sheet.
 * Thin wrapper around the shared monthly/yearly master + sub-items sheet.
 */
//#endregion

import { TabExpCategoryFormSheet } from '../shared/TabExpCategoryFormSheet'

interface TabExpYearlyFormSheetProps {
  isOpen: boolean
  onClose: () => void
  idd: number
  initialId?: number | null
  initialCategoryId?: number | null
  onSaved: () => void
}

export function TabExpYearlyFormSheet(props: TabExpYearlyFormSheetProps) {
  return (
    /* Sheet for  Yearly Expense */
    <TabExpCategoryFormSheet {...props} mode="yearly" />
  )
}

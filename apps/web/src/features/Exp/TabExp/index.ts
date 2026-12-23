//#region apps/web/src/features/Exp/TabExp/index.ts
/**
 * TabExp barrel — the Tab (mobile/native) Expenses shell and its card/sheet UI.
 *
 * Shell:
 *   TabExpPage.tsx            -> TabExpPage (self-contained Tab page)
 *   TabExpGroupCard.tsx       -> one tap card per Daily / Emp / Monthly / Yearly group
 *
 * Models (self-contained Tab entry panels, opened by TabExpPage):
 *   TabExpDaily/              -> TabExpDailyModel
 *   TabExpMonthly/            -> TabExpMonthlyModel
 *   TabExpYearly/             -> TabExpYearlyModel
 *
 * Card lists + sheets reused by the desktop models' `isTab` branch:
 *   Daily/   -> TabExpDailyCardList, TabExpDailyFormSheet
 *   Monthly/ -> TabExpMonthlyCardList, TabExpMonthlyFormSheet
 *   Yearly/  -> TabExpYearlyCardList, TabExpYearlyFormSheet
 *   Emp/     -> day aggregates + Employee/Salary/OverTime/Paid cards & sheets
 *
 * Shared primitives (record card, fields, lookups) live in shared/.
 */
//#endregion

export { TabExpPage } from './TabExpPage'
export { TabExpGroupCard } from './TabExpGroupCard'

// Models
export { TabExpDailyModel } from './TabExpDaily/TabExpDailyModel'
export { TabExpDailyForm } from './TabExpDaily/TabExpDailyForm'
export { TabExpDailyList } from './TabExpDaily/TabExpDailyList'
export { TabExpDailyFormSub } from './TabExpDaily/TabExpDailyFormSub'
export { TabExpMonthlyModel } from './TabExpMonthly/TabExpMonthlyModel'
export { TabExpYearlyModel } from './TabExpYearly/TabExpYearlyModel'

// Shared
export { TabExpRecordCard } from './shared/TabExpRecordCard'
export type { TabExpPair } from './shared/TabExpRecordCard'
export { TabExpCategoryCardList } from './shared/TabExpCategoryCardList'
export type { TabExpCategoryRow } from './shared/TabExpCategoryCardList'
export {
  TabCheckbox,
  TabField,
  TabInput,
  TabNumberInput,
  TabSection,
  TabSelect,
  TabSheetActions,
} from './shared/TabExpField'
export { useTabExpLookups } from './shared/useTabExpLookups'
export type { TabExpLookups, TabExpLookupKind } from './shared/useTabExpLookups'

// Groups
export * from './Daily'
export * from './Monthly'
export * from './Yearly'
export * from './Emp'

//#region web/src/features/Com/Customer/CustomerEditPage.tsx
/**
 * CustomerEditPage — Layout dispatcher for the Customers page.
 *
 * Picks the mobile Tab shell on phones/native (useIsTab) and the desktop Lap shell on
 * laptops/desktops, so the /customer-edit route keeps a single component name:
 *   - Tab → features/Com/Customer/Tab/TabCustomerEditFull (card list + bottom-sheet editor)
 *   - Lap → features/Com/Customer/Lap/LapCustomerEdit (table + bulk-save form)
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useIsTab } from '@/core/hooks/useIsTab'
import { LapCustomerEdit } from './Lap/LapCustomerEdit/LapCustomerEdit'
import { TabCustomerEditFull } from './Tab/TabCustomerEdit/TabCustomerEditFull'

// -------------------------------------------------------------------------------
// -- CustomerEditPage ------------------------------------------------------------
// -------------------------------------------------------------------------------

export function CustomerEditPage() {
  const isTab = useIsTab()
  return isTab ? <TabCustomerEditFull /> : <LapCustomerEdit />
}

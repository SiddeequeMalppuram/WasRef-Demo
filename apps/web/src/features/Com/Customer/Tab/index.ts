//#region web/src/features/Com/Customer/Tab/index.ts
/**
 * Tab (mobile) exports for the Customer feature.
 * Mirrors the Lap barrel: page + cards + sheets + the global dialer.
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Exports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

export { TabCustomerEditFull } from './TabCustomerEdit/TabCustomerEditFull'
export { TabCustomerCard } from './TabCustomerEdit/TabCustomerCard'
export { TabCustomerSheet } from './TabCustomerSheet/TabCustomerSheet'
export { TabCustomerContactSheet } from './TabCustomerSheet/TabCustomerContactSheet'
export { TabGoogleImportSheet } from './TabGoogleImport/TabGoogleImportSheet'
export { TabCustomerDialer } from './TabCustomerDialer/TabCustomerDialer'
export { useTabCustomerDialerStore } from './TabCustomerDialer/TabCustomerDialer.store'
export { TabCustomerGoogle } from './TabCustomerGoogle/TabCustomerGoogle'
export { useTabCustomerGoogleStore } from './TabCustomerGoogle/TabCustomerGoogle.store'

//#region web/src/features/Com/Customer/index.ts
/**
 * This file provides an index for all Customer-related components and APIs.
 * It allows for easy imports and better organization of Customer features.
 *
 * Hierarchy:
 *   Barrel export
 *     ├─ CustomerEdit dispatcher     (CustomerEditPage → Lap | Tab by useIsTab)
 *     ├─ CustomerRow/editor types    (Lap/LapCustomerEdit)
 *     ├─ CustomerContactSheet        (Lap/LapCustomerSheet)
 *     ├─ CustomerSheet               (Lap/LapCustomerSheet)
 *     ├─ Customer API client         (Customer.api)
 *     └─ Customer types              (Customer.types)
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Exports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

export { CustomerEditPage as CustomerEdit } from './CustomerEditPage'
export type { CustomerRow, CustomerEditSetters, CustomerEditState } from './Lap/LapCustomerEdit/LapCustomerEdit.types'
export { CUSTOMER_EDIT_STYLES } from './Lap/LapCustomerEdit/LapCustomerEdit.types'
export * from './Customer.api'
export * from './Customer.types'
export { LapCustomerSheet as CustomerSheet } from './Lap/LapCustomerSheet/LapCustomerSheet'
export { LapCustomerContactSheet as CustomerContactSheet } from './Lap/LapCustomerSheet/LapCustomerContactSheet'

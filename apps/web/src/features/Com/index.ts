//#region web/src/features/Com/index.ts
/**
 * This file exports all Com (Common/Commercial) related features.
 */
//#endregion

// Customer exports
export { CustomerEdit } from './Customer'
export type { CustomerRow, CustomerEditSetters, CustomerEditState } from './Customer/Lap/LapCustomerEdit/LapCustomerEdit.types'
export type {
  ComCustomerDTO,
  ComCustomerGroupDTO,
  CreateComCustomerInput,
  UpdateComCustomerInput,
  ComCustomerQueryParams,
} from './Customer/Customer.types'
export { getComCustomers, getComCustomer, createComCustomer, updateComCustomer, deleteComCustomer } from './Customer/Customer.api'
export { CustomerSheet } from './Customer'
export { CustomerContactSheet } from './Customer'

// Resources exports
export { ResourcesEdit } from './Resources/ResourcesEdit'
export type { ResourceRow, ResourcesEditSetters, ResourcesEditState } from './Resources/ResourcesEdit.types'
export type { ComResourceDTO, CreateComResourceInput, UpdateComResourceInput, ComResourcesQueryParams } from './Resources/Resources.types'
export { getComResources, getComResource, createComResource, updateComResource, deleteComResource } from './Resources/Resources.api'

// Supplier exports
export { SupplierEdit } from './Supplier/SupplierEdit'
export type { SupplierRow, SupplierEditSetters, SupplierEditState } from './Supplier/SupplierEdit.types'
export type { ComSupplierDTO, CreateComSupplierInput, UpdateComSupplierInput, ComSupplierQueryParams } from './Supplier/Supplier.types'
export { getComSuppliers, getComSupplier, createComSupplier, updateComSupplier, deleteComSupplier } from './Supplier/Supplier.api'

export type { ApiResponse } from '@/core/lib/Aib.types'

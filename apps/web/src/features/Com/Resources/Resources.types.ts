//#region web/src/features/Com/Resources/Resources.types.ts
/**
 * This file contains TypeScript type definitions for ComResources API client.
 * These types mirror the backend types for type safety.
 */
//#endregion

// DTOs

/**
 * ComResource DTO - Represents a company resource from the API.
 */
export interface ComResourceDTO {
  idResources: number
  resourceName: string
  phone1: string | null
  phone2: string | null
  address: string | null
  country: string | null
  IN: number
  Login: number
  Password: string | null
  Show: number
  Employee: number
  salary: number
  allowance: number
  bonus: number
  total: number
  AllowOverTime: number
  OverTimeAmo: number
  Yearly: number
  Monthly: number
  AllowPaid: number
  AllowVisa: number
  VisaAmo: number
  Cashier: number
  Depositor: number
  Investor: number
  Owner: number
  Ownership: number
  Partner: number
  Partnership: number
  AllowCommission: number
  Commission: number
  Producer: number
  Director: number
  Executor: number
  Helper: number
  updateId: string
}

// Input Types

/**
 * Input for creating a new ComResource.
 */
export interface CreateComResourceInput {
  resourceName: string
  phone1?: string
  phone2?: string
  address?: string
  country?: string
  IN?: number
  Login?: number
  Password?: string
  Show?: number
  Employee?: number
  salary?: number
  allowance?: number
  bonus?: number
  AllowOverTime?: number
  OverTimeAmo?: number
  Yearly?: number
  Monthly?: number
  AllowPaid?: number
  AllowVisa?: number
  VisaAmo?: number
  Cashier?: number
  Depositor?: number
  Investor?: number
  Owner?: number
  Ownership?: number
  Partner?: number
  Partnership?: number
  Stakeholder?: number
  AllowCommission?: number
  Commission?: number
  Producer?: number
  Director?: number
  Executor?: number
  Helper?: number
  updateId?: string
}

/**
 * Input for updating a ComResource (all fields optional).
 */
export interface UpdateComResourceInput {
  resourceName?: string
  phone1?: string
  phone2?: string
  address?: string
  country?: string
  IN?: number
  Login?: number
  Password?: string
  Show?: number
  Employee?: number
  salary?: number
  allowance?: number
  bonus?: number
  AllowOverTime?: number
  OverTimeAmo?: number
  Yearly?: number
  Monthly?: number
  AllowPaid?: number
  AllowVisa?: number
  VisaAmo?: number
  Cashier?: number
  Depositor?: number
  Investor?: number
  Owner?: number
  Ownership?: number
  Partner?: number
  Partnership?: number
  Stakeholder?: number
  AllowCommission?: number
  Commission?: number
  Producer?: number
  Director?: number
  Executor?: number
  Helper?: number
  updateId?: string
}

/**
 * Query parameters for listing ComResources.
 */
export interface ComResourcesQueryParams {
  search?: string
  sort?: 'resourceName' | 'salary' | 'total'
  order?: 'asc' | 'desc'
}



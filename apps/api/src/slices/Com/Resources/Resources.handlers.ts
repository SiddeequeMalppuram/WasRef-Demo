//#region src/slices/Com/Resources/Resources.handlers.ts
/**
 * This file handles all database interactions related to ComResources management, including:
 * - Retrieving resources with filtering and sorting
 * - Getting a single resource by ID
 * - Creating a new resource
 * - Updating an existing resource
 * - Deleting a resource by ID
 */
//#endregion

import { eq, asc, desc, like } from 'drizzle-orm'
import { db } from '../../../db/dbcontext.js'
import { comResources } from '../../../db/schema/Com/ComResources.schema.js'
import type {
  CreateComResourceInput,
  UpdateComResourceInput,
  ComResourcesQueryParams,
} from './Resources.types.js'

// ── Helper Functions ─────────────────────────────────────────────────────────────

/**
 * Convert API input (PascalCase) to database input (lowercase).
 * Maps checkbox fields and other fields from API naming convention to database column names.
 */
function convertToDbInput(input: CreateComResourceInput | UpdateComResourceInput) {
  const dbInput: any = { ...input }
  
  // Map PascalCase API fields to lowercase database fields
  if (dbInput.IN !== undefined) {
    dbInput.in = dbInput.IN
    delete dbInput.IN
  }
  if (dbInput.Login !== undefined) {
    dbInput.login = dbInput.Login
    delete dbInput.Login
  }
  if (dbInput.Show !== undefined) {
    dbInput.show = dbInput.Show
    delete dbInput.Show
  }
  if (dbInput.Employee !== undefined) {
    dbInput.employee = dbInput.Employee
    delete dbInput.Employee
  }
  if (dbInput.AllowOverTime !== undefined) {
    dbInput.allowOverTime = dbInput.AllowOverTime
    delete dbInput.AllowOverTime
  }
  if (dbInput.OverTimeAmo !== undefined) {
    dbInput.overTimeAmo = dbInput.OverTimeAmo
    delete dbInput.OverTimeAmo
  }
  if (dbInput.Yearly !== undefined) {
    dbInput.yearly = dbInput.Yearly
    delete dbInput.Yearly
  }
  if (dbInput.Monthly !== undefined) {
    dbInput.monthly = dbInput.Monthly
    delete dbInput.Monthly
  }
  if (dbInput.AllowPaid !== undefined) {
    dbInput.allowPaid = dbInput.AllowPaid
    delete dbInput.AllowPaid
  }
  if (dbInput.AllowVisa !== undefined) {
    dbInput.allowVisa = dbInput.AllowVisa
    delete dbInput.AllowVisa
  }
  if (dbInput.VisaAmo !== undefined) {
    dbInput.visaAmo = dbInput.VisaAmo
    delete dbInput.VisaAmo
  }
  if (dbInput.Cashier !== undefined) {
    dbInput.cashier = dbInput.Cashier
    delete dbInput.Cashier
  }
  if (dbInput.Depositor !== undefined) {
    dbInput.depositor = dbInput.Depositor
    delete dbInput.Depositor
  }
  if (dbInput.Investor !== undefined) {
    dbInput.investor = dbInput.Investor
    delete dbInput.Investor
  }
  if (dbInput.Owner !== undefined) {
    dbInput.owner = dbInput.Owner
    delete dbInput.Owner
  }
  if (dbInput.Ownership !== undefined) {
    dbInput.ownership = dbInput.Ownership
    delete dbInput.Ownership
  }
  if (dbInput.Partner !== undefined) {
    dbInput.partner = dbInput.Partner
    delete dbInput.Partner
  }
  if (dbInput.Partnership !== undefined) {
    dbInput.partnership = dbInput.Partnership
    delete dbInput.Partnership
  }
  if (dbInput.Stakeholder !== undefined) {
    dbInput.stakeholder = dbInput.Stakeholder
    delete dbInput.Stakeholder
  }
  if (dbInput.AllowCommission !== undefined) {
    dbInput.allowCommission = dbInput.AllowCommission
    delete dbInput.AllowCommission
  }
  if (dbInput.Commission !== undefined) {
    dbInput.commission = dbInput.Commission
    delete dbInput.Commission
  }
  if (dbInput.Producer !== undefined) {
    dbInput.producer = dbInput.Producer
    delete dbInput.Producer
  }
  if (dbInput.Director !== undefined) {
    dbInput.director = dbInput.Director
    delete dbInput.Director
  }
  if (dbInput.Executor !== undefined) {
    dbInput.executor = dbInput.Executor
    delete dbInput.Executor
  }
  if (dbInput.Helper !== undefined) {
    dbInput.helper = dbInput.Helper
    delete dbInput.Helper
  }
  if (dbInput.updateId !== undefined) {
    dbInput.updateId = dbInput.updateId
    delete dbInput.updateId
  }
  
  return dbInput as typeof comResources.$inferInsert
}

/**
 * Convert database row (lowercase) to API response (PascalCase).
 * Maps database fields back to API naming convention.
 */
function convertFromDbRow(row: any): any {
  return {
    idResources: row.idResources,
    resourceName: row.resourceName,
    phone1: row.phone1,
    phone2: row.phone2,
    address: row.address,
    country: row.country,
    IN: row.in,
    Login: row.login,
    Password: row.password,
    Show: row.show,
    Employee: row.employee,
    salary: row.salary,
    allowance: row.allowance,
    bonus: row.bonus,
    total: row.total,
    AllowOverTime: row.allowOverTime,
    OverTimeAmo: row.overTimeAmo,
    Yearly: row.yearly,
    Monthly: row.monthly,
    AllowPaid: row.allowPaid,
    AllowVisa: row.allowVisa,
    VisaAmo: row.visaAmo,
    Cashier: row.cashier,
    Depositor: row.depositor,
    Investor: row.investor,
    Owner: row.owner,
    Ownership: row.ownership,
    Partner: row.partner,
    Partnership: row.partnership,
    Stakeholder: row.stakeholder,
    AllowCommission: row.allowCommission,
    Commission: row.commission,
    Producer: row.producer,
    Director: row.director,
    Executor: row.executor,
    Helper: row.helper,
    updateId: row.updateId,
  }
}

// Queries

/**
 * Get all ComResources with filtering and sorting.
 */
export async function getComResources(params: ComResourcesQueryParams = {}): Promise<any[]> {
  const { search, sort = 'resourceName', order = 'asc' } = params

  // Sort column mapping
  const sortColumn = sort === 'salary' ? comResources.salary :
                     sort === 'total' ? comResources.total :
                     comResources.resourceName
  const sortOrder = order === 'asc' ? asc : desc

  // Build query with conditions
  let rows
  if (search) {
    rows = await db
      .select()
      .from(comResources)
      .where(
        like(comResources.resourceName, `%${search}%`)
      )
      .orderBy(sortOrder(sortColumn))
  } else {
    rows = await db
      .select()
      .from(comResources)
      .orderBy(sortOrder(sortColumn))
  }
  
  // Convert database rows (lowercase) to API response (PascalCase)
  return rows.map(convertFromDbRow)
}

/**
 * Get a single ComResource by ID.
 */
export async function getComResourceById(id: number): Promise<any | null> {
  const [resource] = await db.select().from(comResources).where(eq(comResources.idResources, id))
  return resource ? convertFromDbRow(resource) : null
}

// Commands

/**
 * Create a new ComResource.
 */
export async function createComResource(input: CreateComResourceInput): Promise<any> {
  const [created] = await db
    .insert(comResources)
    .values(convertToDbInput(input))
    .returning()
  return convertFromDbRow(created)
}

/**
 * Update an existing ComResource.
 */
export async function updateComResource(id: number, input: UpdateComResourceInput): Promise<any | null> {
  const [updated] = await db
    .update(comResources)
    .set(convertToDbInput(input))
    .where(eq(comResources.idResources, id))
    .returning()
  return updated ? convertFromDbRow(updated) : null
}

/**
 * Delete a ComResource by ID.
 */
export async function deleteComResource(id: number): Promise<boolean> {
  const result = await db
    .delete(comResources)
    .where(eq(comResources.idResources, id))
    .returning()
  return result.length > 0
}

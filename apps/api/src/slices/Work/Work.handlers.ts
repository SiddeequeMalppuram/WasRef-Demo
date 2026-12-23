//#region src/slices/Work/Work.handlers.ts
/**
 * This file handles all database interactions related to Work management, including:
 * - Lookup tables: Work_Status, Work_Stage, Work_Category, Work_Description
 * - Core entity: Work_Work
 * - Sub-entity: Work_WorkSub
 * - Expense sub-entity: Work_WorkExpense
 * - Related entities: Work_Cash, Work_Product, Work_Payment
 */
//#endregion

import { eq, asc, desc, like, and, sql } from 'drizzle-orm'
import { db, client } from '../../db/dbcontext.js'
import {
  workStatus,
  workStage,
  workCategory,
  workDescription,
  workWork,
  workCash,
  workWorkSub,
  workWorkExpense,
  workProduct,
  workPayment,
} from '../../db/schema/Work/Work.schema.js'
import { comMain } from '../../db/schema/Com/ComMain.schema.js'
import { comCustomer } from '../../db/schema/Com/ComCustomer.schema.js'
import type {
  CreateWorkStatusInput,
  UpdateWorkStatusInput,
  CreateWorkStageInput,
  UpdateWorkStageInput,
  CreateWorkCategoryInput,
  UpdateWorkCategoryInput,
  CreateWorkDescriptionInput,
  UpdateWorkDescriptionInput,
  WorkWorkQueryParams,
  CreateWorkWorkInput,
  UpdateWorkWorkInput,
  CreateWorkCashInput,
  UpdateWorkCashInput,
  CreateWorkWorkSubInput,
  UpdateWorkWorkSubInput,
  CreateWorkWorkExpenseInput,
  UpdateWorkWorkExpenseInput,
  CreateWorkProductInput,
  UpdateWorkProductInput,
  CreateWorkPaymentInput,
  UpdateWorkPaymentInput,
} from './Work.types.js'

// ── Lookup Tables: Work Status ──────────────────────────────────────────────────────────

/**
 * Get all Work Statuses.
 */
export async function getWorkStatuses() {
  return await db.select().from(workStatus).orderBy(workStatus.sortOrder)
}

/**
 * Get a single Work Status by ID.
 */
export async function getWorkStatusById(id: number) {
  const results = await db.select().from(workStatus).where(eq(workStatus.idStatus, id))
  return results[0] || null
}

/**
 * Create a new Work Status.
 */
export async function createWorkStatus(input: CreateWorkStatusInput) {
  const [result] = await db
    .insert(workStatus)
    .values({
      label: input.label,
      description: input.description ?? null,
      sortOrder: input.sortOrder ?? 0,
    })
    .returning()
  return result
}

/**
 * Update an existing Work Status.
 */
export async function updateWorkStatus(id: number, input: UpdateWorkStatusInput) {
  const updates: any = {}
  if (input.label !== undefined) updates.label = input.label
  if (input.description !== undefined) updates.description = input.description
  if (input.sortOrder !== undefined) updates.sortOrder = input.sortOrder

  const [result] = await db
    .update(workStatus)
    .set(updates)
    .where(eq(workStatus.idStatus, id))
    .returning()
  return result || null
}

/**
 * Delete a Work Status by ID.
 */
export async function deleteWorkStatus(id: number) {
  const [result] = await db
    .delete(workStatus)
    .where(eq(workStatus.idStatus, id))
    .returning()
  return result || null
}

// ── Lookup Tables: Work Stage ───────────────────────────────────────────────────────────

/**
 * Get all Work Stages.
 */
export async function getWorkStages() {
  return await db.select().from(workStage).orderBy(workStage.sortOrder)
}

/**
 * Get a single Work Stage by ID.
 */
export async function getWorkStageById(id: number) {
  const results = await db.select().from(workStage).where(eq(workStage.idStage, id))
  return results[0] || null
}

/**
 * Create a new Work Stage.
 */
export async function createWorkStage(input: CreateWorkStageInput) {
  const [result] = await db
    .insert(workStage)
    .values({
      label: input.label,
      description: input.description ?? null,
      sortOrder: input.sortOrder ?? 0,
    })
    .returning()
  return result
}

/**
 * Update an existing Work Stage.
 */
export async function updateWorkStage(id: number, input: UpdateWorkStageInput) {
  const updates: any = {}
  if (input.label !== undefined) updates.label = input.label
  if (input.description !== undefined) updates.description = input.description
  if (input.sortOrder !== undefined) updates.sortOrder = input.sortOrder

  const [result] = await db
    .update(workStage)
    .set(updates)
    .where(eq(workStage.idStage, id))
    .returning()
  return result || null
}

/**
 * Delete a Work Stage by ID.
 */
export async function deleteWorkStage(id: number) {
  const [result] = await db
    .delete(workStage)
    .where(eq(workStage.idStage, id))
    .returning()
  return result || null
}

// ── Lookup Tables: Work Category ───────────────────────────────────────────────────────

/**
 * Get all Work Categories.
 */
export async function getWorkCategories() {
  return await db.select().from(workCategory).orderBy(workCategory.category)
}

/**
 * Get a single Work Category by ID.
 */
export async function getWorkCategoryById(id: number) {
  const results = await db.select().from(workCategory).where(eq(workCategory.idCategory, id))
  return results[0] || null
}

/**
 * Create a new Work Category.
 */
export async function createWorkCategory(input: CreateWorkCategoryInput) {
  const [result] = await db
    .insert(workCategory)
    .values({
      category: input.category,
      sortOrder: input.sortOrder ?? 0,
    })
    .returning()
  return result
}

/**
 * Update an existing Work Category.
 */
export async function updateWorkCategory(id: number, input: UpdateWorkCategoryInput) {
  const updates: any = {}
  if (input.category !== undefined) updates.category = input.category
  if (input.sortOrder !== undefined) updates.sortOrder = input.sortOrder

  const [result] = await db
    .update(workCategory)
    .set(updates)
    .where(eq(workCategory.idCategory, id))
    .returning()
  return result || null
}

/**
 * Delete a Work Category by ID.
 */
export async function deleteWorkCategory(id: number) {
  const [result] = await db
    .delete(workCategory)
    .where(eq(workCategory.idCategory, id))
    .returning()
  return result || null
}

// ── Lookup Tables: Work Description ───────────────────────────────────────────────────

/**
 * Get all Work Descriptions.
 */
export async function getWorkDescriptions() {
  return await db.select().from(workDescription).orderBy(workDescription.description)
}

/**
 * Get a single Work Description by ID.
 */
export async function getWorkDescriptionById(id: number) {
  const results = await db.select().from(workDescription).where(eq(workDescription.idDescription, id))
  return results[0] || null
}

/**
 * Create a new Work Description.
 */
export async function createWorkDescription(input: CreateWorkDescriptionInput) {
  const [result] = await db
    .insert(workDescription)
    .values({
      description: input.description,
      sortOrder: input.sortOrder ?? 0,
    })
    .returning()
  return result
}

/**
 * Update an existing Work Description.
 */
export async function updateWorkDescription(id: number, input: UpdateWorkDescriptionInput) {
  const updates: any = {}
  if (input.description !== undefined) updates.description = input.description
  if (input.sortOrder !== undefined) updates.sortOrder = input.sortOrder

  const [result] = await db
    .update(workDescription)
    .set(updates)
    .where(eq(workDescription.idDescription, id))
    .returning()
  return result || null
}

/**
 * Delete a Work Description by ID.
 */
export async function deleteWorkDescription(id: number) {
  const [result] = await db
    .delete(workDescription)
    .where(eq(workDescription.idDescription, id))
    .returning()
  return result || null
}

// ── Core Entity: Work Work ─────────────────────────────────────────────────────────────

/**
 * Get all Work Works with optional filtering, sorting, and pagination.
 */
export async function getWorkWorks(params: WorkWorkQueryParams = {}, activeOnly = false) {
  const { idCustomer, idStatus, idStage, idd, search, sortBy = 'idWork', sortOrder = 'desc', limit = 1000, offset = 0 } = params

  const conditions: any[] = []
  if (activeOnly) conditions.push(eq(workWork.finalized, 0))
  if (idCustomer !== undefined) conditions.push(eq(workWork.idCustomer, idCustomer))
  if (idStatus !== undefined) conditions.push(eq(workWork.idStatus, idStatus))
  if (idStage !== undefined) conditions.push(eq(workWork.idStage, idStage))
  if (idd !== undefined) conditions.push(eq(workWork.idd, idd))

  const orderColumn = sortBy === 'idWork' ? workWork.idWork :
                      sortBy === 'idd' ? workWork.idd :
                      sortBy === 'workAmount' ? workWork.workAmount :
                      sortBy === 'discount' ? workWork.discount :
                      sortBy === 'workPaid' ? workWork.workPaid :
                      workWork.finalized
  const orderFn = sortOrder === 'asc' ? asc : desc

  if (conditions.length > 0) {
    const rows = await db
      .select()
      .from(workWork)
      .where(and(...conditions))
      .orderBy(orderFn(orderColumn))
      .limit(limit)
      .offset(offset)
    return rows.map(r => ({ ...r, workCredit: (r.workAmount ?? 0) - (r.workPaid ?? 0) }))
  }

  const rows = await db
    .select()
    .from(workWork)
    .orderBy(orderFn(orderColumn))
    .limit(limit)
    .offset(offset)
  return rows.map(r => ({ ...r, workCredit: (r.workAmount ?? 0) - (r.workPaid ?? 0) }))
}

/**
 * Get a single Work Work by ID.
 */
export async function getWorkWorkById(id: number, activeOnly = false) {
  const conditions = [eq(workWork.idWork, id)]
  if (activeOnly) conditions.push(eq(workWork.finalized, 0))
  const results = await db.select().from(workWork).where(and(...conditions))
  if (!results[0]) return null
  const r = results[0]
  return { ...r, workCredit: (r.workAmount ?? 0) - (r.workPaid ?? 0) }
}

/**
 * Create a new Work Work.
 */
export async function createWorkWork(input: CreateWorkWorkInput) {
  // SQLite foreign keys are enabled once during Node startup. D1 enforces them
  // natively and rejects PRAGMA statements, so per-request toggling breaks Worker writes.
  
  // Get first available status and stage for defaults
  const firstStatus = await db.select({ id: workStatus.idStatus }).from(workStatus).limit(1)
  const firstStage = await db.select({ id: workStage.idStage }).from(workStage).limit(1)
  const firstCustomer = await db.select({ id: comCustomer.idCustomer }).from(comCustomer).limit(1)
  
  if (!firstStatus || firstStatus.length === 0) {
    throw new Error('No Work_Status records exist')
  }
  if (!firstStage || firstStage.length === 0) {
    throw new Error('No Work_Stage records exist')
  }
  if (!firstCustomer || firstCustomer.length === 0) {
    throw new Error('No Com_Customer records exist')
  }
  
  // Validate idStatus - use provided value if valid, otherwise use first available
  let finalIdStatus = firstStatus[0].id
  if (input.idStatus != null && input.idStatus > 0) {
    const statusExists = await db.select({ id: workStatus.idStatus }).from(workStatus).where(eq(workStatus.idStatus, input.idStatus)).limit(1)
    if (statusExists && statusExists.length > 0) {
      finalIdStatus = input.idStatus
    }
  }
  
  // Validate idStage - use provided value if valid, otherwise use first available
  let finalIdStage = firstStage[0].id
  if (input.idStage != null && input.idStage > 0) {
    const stageExists = await db.select({ id: workStage.idStage }).from(workStage).where(eq(workStage.idStage, input.idStage)).limit(1)
    if (stageExists && stageExists.length > 0) {
      finalIdStage = input.idStage
    }
  }
  
  // Validate idCustomer - use provided value if valid, otherwise use first available
  let finalIdCustomer = firstCustomer[0].id
  if (input.idCustomer != null && input.idCustomer > 0) {
    const customerExists = await db.select({ id: comCustomer.idCustomer }).from(comCustomer).where(eq(comCustomer.idCustomer, input.idCustomer)).limit(1)
    if (customerExists && customerExists.length > 0) {
      finalIdCustomer = input.idCustomer
    }
  }
  
  const [result] = await db
    .insert(workWork)
    .values({
      billNo: input.billNo ?? null,
      idd: input.idd ?? 20260419,
      idPaid: input.idPaid ?? input.idd ?? 20260419,
      idLogin: input.idLogin ?? 1,
      idCashier: input.idCashier ?? input.idLogin ?? 0,
      idCustomer: finalIdCustomer,
      idProducer: input.idProducer ?? 11,
      idDirector: input.idDirector ?? 10,
      idExecutor: input.idExecutor ?? 10,
      idHelper: input.idHelper ?? 10,
      idStatus: finalIdStatus,
      idStage: finalIdStage,
      workAmount: input.workAmount ?? 0.0,
      discount: input.discount ?? 0.0,
      cashIN: input.cashIN ?? 0.0,
      workPaid: input.workPaid ?? 0.0,
      vatAmount: input.vatAmount ?? 0.0,
      prodAmount: input.prodAmount ?? 0.0,
      work_Exp: input.work_Exp ?? 0.0,
      work_ExpPaid: input.work_ExpPaid ?? 0.0,
      lock: input.lock ?? 0,
      dateOrder: input.dateOrder ?? 0,
      timeOrder: input.timeOrder ?? 0,
      pending: input.pending ?? 0,
      refunded: input.refunded ?? 0,
      finalized: input.finalized ?? 0,
      pay: input.pay ?? 0,
    })
    .returning()
  return { ...result, workCredit: (result.workAmount ?? 0) - (result.workPaid ?? 0) }
}

/**
 * Update an existing Work Work.
 */
export async function updateWorkWork(id: number, input: UpdateWorkWorkInput) {
  const updates: any = {}
  if (input.billNo !== undefined) updates.billNo = input.billNo
  if (input.idd !== undefined) updates.idd = input.idd
  if (input.idPaid !== undefined) updates.idPaid = input.idPaid
  if (input.idLogin !== undefined) updates.idLogin = input.idLogin
  if (input.idCashier !== undefined) updates.idCashier = input.idCashier
  if (input.idCustomer !== undefined) updates.idCustomer = input.idCustomer
  if (input.idProducer !== undefined) updates.idProducer = input.idProducer
  if (input.idDirector !== undefined) updates.idDirector = input.idDirector
  if (input.idExecutor !== undefined) updates.idExecutor = input.idExecutor
  if (input.idHelper !== undefined) updates.idHelper = input.idHelper
  if (input.idStatus !== undefined) {
    const statusExists = await db.select({ id: workStatus.idStatus }).from(workStatus).where(eq(workStatus.idStatus, input.idStatus))
    if (!statusExists.length) {
      throw new Error(`Work_Status with ID ${input.idStatus} does not exist`)
    }
    updates.idStatus = input.idStatus
  }
  if (input.idStage !== undefined) {
    const stageExists = await db.select({ id: workStage.idStage }).from(workStage).where(eq(workStage.idStage, input.idStage))
    if (!stageExists.length) {
      throw new Error(`Work_Stage with ID ${input.idStage} does not exist`)
    }
    updates.idStage = input.idStage
  }
  if (input.workAmount !== undefined) updates.workAmount = input.workAmount
  if (input.discount !== undefined) updates.discount = input.discount
  if (input.cashIN !== undefined) updates.cashIN = input.cashIN
  if (input.workPaid !== undefined) updates.workPaid = input.workPaid
  if (input.vatAmount !== undefined) updates.vatAmount = input.vatAmount
  if (input.prodAmount !== undefined) updates.prodAmount = input.prodAmount
  if (input.work_Exp !== undefined) updates.work_Exp = input.work_Exp
  if (input.work_ExpPaid !== undefined) updates.work_ExpPaid = input.work_ExpPaid
  if (input.lock !== undefined) updates.lock = input.lock
  if (input.dateOrder !== undefined) updates.dateOrder = input.dateOrder
  if (input.timeOrder !== undefined) updates.timeOrder = input.timeOrder
  if (input.pending !== undefined) updates.pending = input.pending
  if (input.refunded !== undefined) updates.refunded = input.refunded
  if (input.finalized !== undefined) updates.finalized = input.finalized
  if (input.pay !== undefined) updates.pay = input.pay

  const [result] = await db
    .update(workWork)
    .set(updates)
    .where(eq(workWork.idWork, id))
    .returning()
  if (!result) return null
  return { ...result, workCredit: (result.workAmount ?? 0) - (result.workPaid ?? 0) }
}

/**
 * Delete a Work Work by ID.
 */
export async function deleteWorkWork(id: number) {
  const [result] = await db
    .delete(workWork)
    .where(eq(workWork.idWork, id))
    .returning()
  return result || null
}

// ── Related Entity: Work Cash ───────────────────────────────────────────────────────────

/**
 * Get Work Cash by Work ID.
 */
export async function getWorkCashByWorkId(idWork: number) {
  const results = await db.select().from(workCash).where(eq(workCash.idWork, idWork))
  return results
}

/**
 * Get a single Work Cash by ID.
 */
export async function getWorkCashById(id: number) {
  const results = await db.select().from(workCash).where(eq(workCash.idWorkCash, id))
  return results[0] || null
}

/**
 * Create a new Work Cash.
 */
export async function createWorkCash(input: CreateWorkCashInput) {
  const [result] = await db
    .insert(workCash)
    .values({
      idWork: input.idWork,
      idLogin: input.idLogin,
      idCashier: input.idCashier,
      idPaid: input.idPaid,
      work_Cash: input.work_Cash ?? 0.0,
      work_ExpPaid: input.work_ExpPaid ?? 0.0,
    })
    .returning()
  return result
}

/**
 * Update an existing Work Cash.
 */
export async function updateWorkCash(id: number, input: UpdateWorkCashInput) {
  const updates: any = {}
  if (input.idLogin !== undefined) updates.idLogin = input.idLogin
  if (input.idCashier !== undefined) updates.idCashier = input.idCashier
  if (input.idPaid !== undefined) updates.idPaid = input.idPaid
  if (input.work_Cash !== undefined) updates.work_Cash = input.work_Cash
  if (input.work_ExpPaid !== undefined) updates.work_ExpPaid = input.work_ExpPaid

  const [result] = await db
    .update(workCash)
    .set(updates)
    .where(eq(workCash.idWorkCash, id))
    .returning()
  return result || null
}

/**
 * Delete a Work Cash by ID.
 */
export async function deleteWorkCash(id: number) {
  const [result] = await db
    .delete(workCash)
    .where(eq(workCash.idWorkCash, id))
    .returning()
  return result || null
}

// ── Related Entity: Work WorkSub ───────────────────────────────────────────────────────

/**
 * Get all Work WorkSubs for a Work.
 */
export async function getWorkWorkSubs(idWork: number) {
  return await db.select().from(workWorkSub).where(eq(workWorkSub.idWork, idWork))
}

/**
 * Get a single Work WorkSub by ID.
 */
export async function getWorkWorkSubById(id: number) {
  const results = await db.select().from(workWorkSub).where(eq(workWorkSub.idWorkSub, id))
  return results[0] || null
}

/**
 * Create a new Work WorkSub.
 */
export async function createWorkWorkSub(input: CreateWorkWorkSubInput) {
  const [result] = await db
    .insert(workWorkSub)
    .values({
      idWork: input.idWork,
      idCategory: input.idCategory,
      description: input.description ?? null,
      qty: input.qty ?? 1.0,
      rate: input.rate ?? 0.0,
      amountSub: input.amountSub ?? (input as any).amount ?? 0.0,
      discountSub: input.discountSub ?? (input as any).discount ?? 0.0,
      vatSub: input.vatSub ?? (input as any).vat ?? (input as any).VAT ?? 0.0,
      vAmountSub: input.vAmountSub ?? 0.0,
      tAmountSub: input.tAmountSub ?? (input as any).svAmountSub ?? null,
    })
    .returning()
  return result
}

/**
 * Update an existing Work WorkSub.
 */
export async function updateWorkWorkSub(id: number, input: UpdateWorkWorkSubInput) {
  const updates: any = {}
  if (input.idCategory !== undefined) updates.idCategory = input.idCategory
  if (input.description !== undefined) updates.description = input.description
  if (input.qty !== undefined) updates.qty = input.qty
  if (input.rate !== undefined) updates.rate = input.rate
  if (input.amountSub !== undefined) updates.amountSub = input.amountSub
  else if ((input as any).amount !== undefined) updates.amountSub = (input as any).amount
  if (input.discountSub !== undefined) updates.discountSub = input.discountSub
  else if ((input as any).discount !== undefined) updates.discountSub = (input as any).discount
  if (input.vatSub !== undefined) updates.vatSub = input.vatSub
  else if ((input as any).vat !== undefined) updates.vatSub = (input as any).vat
  else if ((input as any).VAT !== undefined) updates.vatSub = (input as any).VAT
  if (input.vAmountSub !== undefined) updates.vAmountSub = input.vAmountSub
  if (input.tAmountSub !== undefined) updates.tAmountSub = input.tAmountSub
  else if ((input as any).svAmountSub !== undefined) updates.tAmountSub = (input as any).svAmountSub

  const [result] = await db
    .update(workWorkSub)
    .set(updates)
    .where(eq(workWorkSub.idWorkSub, id))
    .returning()
  return result || null
}

/**
 * Delete a Work WorkSub by ID.
 */
export async function deleteWorkWorkSub(id: number) {
  const [result] = await db
    .delete(workWorkSub)
    .where(eq(workWorkSub.idWorkSub, id))
    .returning()
  return result || null
}

// ── Related Entity: Work WorkExpense ─────────────────────────────────────────────────

/**
 * Get all Work WorkExpenses for a Work.
 */
export async function getWorkWorkExpenses(idWork: number) {
  return await db.select().from(workWorkExpense).where(eq(workWorkExpense.idWork, idWork))
}

/**
 * Get a single Work WorkExpense by ID.
 */
export async function getWorkWorkExpenseById(id: number) {
  const results = await db.select().from(workWorkExpense).where(eq(workWorkExpense.idWorkExpense, id))
  return results[0] || null
}

/**
 * Create a new Work WorkExpense.
 */
export async function createWorkWorkExpense(input: CreateWorkWorkExpenseInput) {
  const [result] = await db
    .insert(workWorkExpense)
    .values({
      idWork: input.idWork,
      idd: input.idd,
      idPaid: input.idPaid,
      idLogin: input.idLogin ?? 0,
      idCashier: input.idCashier ?? 10,
      idSupplier: input.idSupplier,
      expDescription: input.expDescription ?? null,
      work_Exp: input.work_Exp ?? 0.0,
      work_ExpPaid: input.work_ExpPaid ?? 0.0,
    })
    .returning()
  return result
}

/**
 * Update an existing Work WorkExpense.
 */
export async function updateWorkWorkExpense(id: number, input: UpdateWorkWorkExpenseInput) {
  const updates: any = {}
  if (input.idd !== undefined) updates.idd = input.idd
  if (input.idPaid !== undefined) updates.idPaid = input.idPaid
  if (input.idLogin !== undefined) updates.idLogin = input.idLogin
  if (input.idCashier !== undefined) updates.idCashier = input.idCashier
  if (input.idSupplier !== undefined) updates.idSupplier = input.idSupplier
  if (input.expDescription !== undefined) updates.expDescription = input.expDescription
  if (input.work_Exp !== undefined) updates.work_Exp = input.work_Exp
  if (input.work_ExpPaid !== undefined) updates.work_ExpPaid = input.work_ExpPaid

  const [result] = await db
    .update(workWorkExpense)
    .set(updates)
    .where(eq(workWorkExpense.idWorkExpense, id))
    .returning()
  return result || null
}

/**
 * Delete a Work WorkExpense by ID.
 */
export async function deleteWorkWorkExpense(id: number) {
  const [result] = await db
    .delete(workWorkExpense)
    .where(eq(workWorkExpense.idWorkExpense, id))
    .returning()
  return result || null
}

// ── Related Entity: Work Product ────────────────────────────────────────────────────────

/**
 * Get all Work Products for a Work.
 */
export async function getWorkProducts(idWork: number) {
  return await db.select().from(workProduct).where(eq(workProduct.idWork, idWork))
}

/**
 * Get a single Work Product by ID.
 */
export async function getWorkProductById(id: number) {
  const results = await db.select().from(workProduct).where(eq(workProduct.idWorkProduct, id))
  return results[0] || null
}

/**
 * Create a new Work Product.
 */
export async function createWorkProduct(input: CreateWorkProductInput) {
  const [result] = await db
    .insert(workProduct)
    .values({
      idWork: input.idWork,
      idProduct: input.idProduct,
      qty: input.qty ?? 1.0,
      pRate: input.pRate ?? 0.0,
      mRate: input.mRate ?? 0.0,
      pAmount: input.pAmount ?? 0.0,
    })
    .returning()
  return result
}

export async function updateWorkProduct(id: number, input: UpdateWorkProductInput) {
  const updates: any = {}
  if (input.idWork !== undefined) updates.idWork = input.idWork
  if (input.idProduct !== undefined) updates.idProduct = input.idProduct
  if (input.qty !== undefined) updates.qty = input.qty
  if (input.pRate !== undefined) updates.pRate = input.pRate
  if (input.mRate !== undefined) updates.mRate = input.mRate
  if (input.pAmount !== undefined) updates.pAmount = input.pAmount

  const [result] = await db
    .update(workProduct)
    .set(updates)
    .where(eq(workProduct.idWorkProduct, id))
    .returning()
  return result || null
}

/**
 * Delete a Work Product by ID.
 */
export async function deleteWorkProduct(id: number) {
  const [result] = await db
    .delete(workProduct)
    .where(eq(workProduct.idWorkProduct, id))
    .returning()
  return result || null
}

// ── Related Entity: Work Payment ───────────────────────────────────────────────────────

/**
 * Get all Work Payments for a Work.
 */
export async function getWorkPayments(idWork: number) {
  return await db.select().from(workPayment).where(eq(workPayment.idWork, idWork))
}

/**
 * Get a single Work Payment by ID.
 */
export async function getWorkPaymentById(id: number) {
  const results = await db.select().from(workPayment).where(eq(workPayment.idWorkPayment, id))
  return results[0] || null
}

/**
 * Create a new Work Payment.
 */
export async function createWorkPayment(input: CreateWorkPaymentInput) {
  const [result] = await db
    .insert(workPayment)
    .values({
      idWork: input.idWork,
      idd: input.idd,
      idPaid: input.idPaid,
      idLogin: input.idLogin ?? 0,
      idCashier: input.idCashier ?? 0,
      paymentType: input.paymentType ?? 'Cash',
      description: input.description ?? '_',
      cashIN: input.cashIN ?? 0.0,
      paid: input.paid ?? 0.0,
    })
    .returning()
  return result
}

/**
 * Update an existing Work Payment.
 */
export async function updateWorkPayment(id: number, input: UpdateWorkPaymentInput) {
  const updates: any = {}
  if (input.idd !== undefined) updates.idd = input.idd
  if (input.idPaid !== undefined) updates.idPaid = input.idPaid
  if (input.idLogin !== undefined) updates.idLogin = input.idLogin
  if (input.idCashier !== undefined) updates.idCashier = input.idCashier
  if (input.paymentType !== undefined) updates.paymentType = input.paymentType
  if (input.description !== undefined) updates.description = input.description
  if (input.cashIN !== undefined) updates.cashIN = input.cashIN
  if (input.paid !== undefined) updates.paid = input.paid

  const [result] = await db
    .update(workPayment)
    .set(updates)
    .where(eq(workPayment.idWorkPayment, id))
    .returning()
  return result || null
}

/**
 * Delete a Work Payment by ID.
 */
export async function deleteWorkPayment(id: number) {
  const [result] = await db
    .delete(workPayment)
    .where(eq(workPayment.idWorkPayment, id))
    .returning()
  return result || null
}

// ── Lookup Tables: ID Main Views ────────────────────────────────────────────────────────

/**
 * Get all ID Main records (from Work_IDMainFinal view).
 * Returns IDDate, WDay, and Month for dropdown selection.
 * Used by WorkEdit and Work_Order (shared features).
 */
export async function getIDMain() {
  const result = await client.execute(
    `SELECT IDDate, WDay, Month, SDate FROM Work_IDMainFinal`
  )
  return result.rows
}

/**
 * Get Work_IDMainFinal records with all financial fields.
 * Returns IDDate, WDay, Month, Work_Work, Work_WorkVat, Work_WorkPaid,
 * Work_WorkExp, Work_WorkExpPaid, Work_WorkCost.
 * Used by Work_Main feature for the Group Footer Summary Row.
 */
export async function getWorkMainFinal() {
  const result = await client.execute(
    `SELECT IDDate, WDay, Month, Work_Work, Work_WorkVat, Work_WorkPaid, Work_WorkExp, Work_WorkExpPaid, Work_WorkCost FROM Work_IDMainFinal`
  )
  return result.rows
}

// ── Work ID Main Final View (Com_Main daily summaries) ──────────────────────────────────────────

/**
 * Get all Work Order records (from Work_IDMainFinal view).
 * Returns daily summaries with IDDate, WDay, Work_Work (Amount), Work_WorkPaid (Paid), Credit.
 * This is the parent data for the ParentListView.
 */
export async function getWorkOrders() {
  const result = await client.execute(
    `SELECT IDDate, WDay, Work_Work as Amount, Work_WorkPaid as Paid, Work_Work - Work_WorkPaid as Credit FROM Work_IDMainFinal`
  )
  return result.rows
}

/**
 * Get work orders grouped by IDD (for child rows).
 * Returns work orders from Work_Work table grouped by IDD.
 */
export async function getWorkOrdersByIDD() {
  const result = await client.execute(
    `SELECT IDD, COUNT(*) as count FROM Work_Work GROUP BY IDD`
  )
  return result.rows
}

// ── GetAll variants (no filter) ─────────────────────────────────────────────────────────────

/**
 * Get all Work WorkSubs (no filter).
 */
export async function getAllWorkWorkSubs() {
  return await db.select().from(workWorkSub)
}

/**
 * Get all Work WorkExpenses (no filter).
 */
export async function getAllWorkWorkExpenses() {
  return await db.select().from(workWorkExpense)
}

/**
 * Get all Work Products (no filter).
 */
export async function getAllWorkProducts() {
  return await db.select().from(workProduct)
}

/**
 * Get all Work Payments (no filter).
 */
export async function getAllWorkPayments() {
  return await db.select().from(workPayment)
}

// ── Change Detection (deprecated: UpdatedAt removed) ───────────────────────────────

/**
 * Get works changed since a given timestamp.
 * UpdatedAt column removed; polling now returns empty until alternative mechanism added.
 * @param since - Unix timestamp (ignored)
 * @param activeOnly - if true, only return active (finalized=0) works
 */
export async function getChangedSince(since: number, activeOnly = false): Promise<{ idWork: number; updatedAt: number }[]> {
  // No UpdatedAt column — return empty to keep API compatible
  void since
  void activeOnly
  return []
}

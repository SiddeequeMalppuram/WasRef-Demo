//#region apps/api/src/slices/Total/TotalWork/TotalWork.handlers.ts
/**
 * Work-specific handlers extracted from Total.handlers.ts.
 *
 * Provides:
 * - getDayDetail(idDate): work orders for a specific day
 * - getWorkOrderDetail(idWork): work order with sub-items
 * - updateWorkOrder(idWork, input): update editable work order fields
 * - createWorkSub(input), updateWorkSub(id, input), deleteWorkSub(id): work sub CRUD
 *
 * All queries use raw SQL (client.execute) — no Drizzle ORM.
 */
//#endregion

import { client } from '../../../db/dbcontext.js'
import { toNumber, formatDateFromIDDate, getDayOfWeek } from '../Total.handlers.js'
import type {
  DayDetailDTO,
  WorkOrderDetailDTO,
  WorkOrderSummaryDTO,
  WorkSubDetailDTO,
  UpdateWorkOrderInput,
  UpdateWorkSubInput,
  CreateWorkSubInput,
} from './TotalWork.types.js'

// ── Helpers ─────────────────────────────────────────────────────────────────────────

/**
 * Format IDD or Date_Order (YYYYMMDD integer) as DD/MM/YYYY string.
 */
function formatDate(idd: number): string {
  const str = String(idd)
  if (str.length !== 8) return str
  return `${str.slice(6, 8)}/${str.slice(4, 6)}/${str.slice(0, 4)}`
}

/**
 * Map a raw SQL row to WorkSubDetailDTO.
 */
function mapRowToWorkSubDetailDTO(row: Record<string, unknown>): WorkSubDetailDTO {
  return {
    idWorkSub: toNumber(row.IDWorkSub),
    idWork: toNumber(row.IDWork),
    idCategory: toNumber(row.IDCategory),
    categoryName: String(row.CategoryName ?? ''),
    description: String(row.Description ?? ''),
    qty: toNumber(row.Qty),
    rate: toNumber(row.Rate),
    amount: toNumber(row.Amount),
    discount: toNumber(row.Discount),
    pAmount: toNumber(row.PAmount),
    vat: toNumber(row.VAT),
    vAmountSub: toNumber(row.VAmountSub),
    svAmountSub: toNumber(row.SVAmountSub),
    workExp: toNumber(row.Work_Exp),
    workExpPaid: toNumber(row.Work_ExpPaid),
  }
}

// ── Day Detail ──────

/**
 * Get all work orders for a specific day (IDD = idDate).
 * Returns DayDetailDTO with date info from Com_Main and work orders from Work_Work.
 * Empty result yields an empty workOrders array (not an error).
 * Includes customerName, producerName, directorName via JOINs, plus formatted dates.
 */
export async function getDayDetail(idDate: number): Promise<DayDetailDTO> {
  // Pull work-order rows for the day with JOINs for names
  const workResult = await client.execute({
    sql: `
      SELECT
        w.IDWork, w.IDD AS IDDate, w.IDCustomer, w.IDProducer, w.IDDirector,
        w.IDStatus, w.IDStage, w.Work_Amount, w.Discount,
        (w.Work_Amount - w.Discount) AS SAmount,
        w.Work_Paid, w.CashIN, w.Vat_Amount, w.Prod_Amount,
        w.Work_Exp, w.Work_ExpPaid, w.Finalized, w.Date_Order,
        c.FirstName || ' ' || COALESCE(c.LastName, '') AS CustomerName,
        p.ResourceName AS ProducerName,
        d.ResourceName AS DirectorName
      FROM Work_Work w
      LEFT JOIN Com_Customer c ON w.IDCustomer = c.IDCustomer
      LEFT JOIN Com_Resources p ON w.IDProducer = p.IDResources
      LEFT JOIN Com_Resources d ON w.IDDirector = d.IDResources
      WHERE w.IDD = ?
      ORDER BY w.IDWork ASC
    `,
    args: [idDate],
  })

  const workOrders: WorkOrderSummaryDTO[] = (workResult.rows ?? []).map((row) => ({
    idWork: toNumber(row.IDWork),
    idDate: toNumber(row.IDDate),
    idDateFormatted: formatDate(toNumber(row.IDDate)),
    idCustomer: toNumber(row.IDCustomer),
    customerName: String(row.CustomerName ?? ''),
    idProducer: toNumber(row.IDProducer),
    producerName: String(row.ProducerName ?? ''),
    idDirector: toNumber(row.IDDirector),
    directorName: String(row.DirectorName ?? ''),
    idStatus: toNumber(row.IDStatus),
    idStage: toNumber(row.IDStage),
    workAmount: toNumber(row.Work_Amount),
    discount: toNumber(row.Discount),
    sAmount: toNumber(row.SAmount),
    workPaid: toNumber(row.Work_Paid),
    cashIN: toNumber(row.CashIN),
    vatAmount: toNumber(row.Vat_Amount),
    prodAmount: toNumber(row.Prod_Amount),
    workExp: toNumber(row.Work_Exp),
    workExpPaid: toNumber(row.Work_ExpPaid),
    finalized: toNumber(row.Finalized),
    dateOrder: toNumber(row.Date_Order),
    dateOrderFormatted: formatDate(toNumber(row.Date_Order)),
  }))

  return {
    idDate,
    date: formatDateFromIDDate(idDate),
    wDay: getDayOfWeek(idDate),
    workOrders,
  }
}

// ── Work Order Detail ──────

/**
 * Get a single work order paired with all its sub-items.
 * Returns WorkOrderDetailDTO; throws if the work order does not exist.
 * Includes customer/producer/director names and formatted dates.
 */
export async function getWorkOrderDetail(idWork: number): Promise<WorkOrderDetailDTO> {
  // Work-order header with JOINs for names
  const workResult = await client.execute({
    sql: `
      SELECT
        w.IDWork, w.IDD AS IDDate, w.IDCustomer, w.IDProducer, w.IDDirector,
        w.IDStatus, w.IDStage, w.Work_Amount, w.Discount,
        (w.Work_Amount - w.Discount) AS SAmount,
        w.Work_Paid, w.CashIN, w.Vat_Amount, w.Prod_Amount,
        w.Work_Exp, w.Work_ExpPaid, w.Finalized, w.Date_Order,
        c.FirstName || ' ' || COALESCE(c.LastName, '') AS CustomerName,
        p.ResourceName AS ProducerName,
        d.ResourceName AS DirectorName
      FROM Work_Work w
      LEFT JOIN Com_Customer c ON w.IDCustomer = c.IDCustomer
      LEFT JOIN Com_Resources p ON w.IDProducer = p.IDResources
      LEFT JOIN Com_Resources d ON w.IDDirector = d.IDResources
      WHERE w.IDWork = ?
    `,
    args: [idWork],
  })

  const workRow = workResult.rows?.[0]
  if (!workRow) {
    throw new Error(`Work order ${idWork} not found`)
  }

  // Format IDDate and Date_Order as DD/MM/YYYY
  const formatIDD = (idd: number): string => {
    const str = String(idd)
    if (str.length !== 8) return str
    return `${str.slice(6, 8)}/${str.slice(4, 6)}/${str.slice(0, 4)}`
  }

  const workOrder: WorkOrderSummaryDTO = {
    idWork: toNumber(workRow.IDWork),
    idDate: toNumber(workRow.IDDate),
    idDateFormatted: formatIDD(toNumber(workRow.IDDate)),
    idCustomer: toNumber(workRow.IDCustomer),
    customerName: String(workRow.CustomerName ?? ''),
    idProducer: toNumber(workRow.IDProducer),
    producerName: String(workRow.ProducerName ?? ''),
    idDirector: toNumber(workRow.IDDirector),
    directorName: String(workRow.DirectorName ?? ''),
    idStatus: toNumber(workRow.IDStatus),
    idStage: toNumber(workRow.IDStage),
    workAmount: toNumber(workRow.Work_Amount),
    discount: toNumber(workRow.Discount),
    sAmount: toNumber(workRow.SAmount),
    workPaid: toNumber(workRow.Work_Paid),
    cashIN: toNumber(workRow.CashIN),
    vatAmount: toNumber(workRow.Vat_Amount),
    prodAmount: toNumber(workRow.Prod_Amount),
    workExp: toNumber(workRow.Work_Exp),
    workExpPaid: toNumber(workRow.Work_ExpPaid),
    finalized: toNumber(workRow.Finalized),
    dateOrder: toNumber(workRow.Date_Order),
    dateOrderFormatted: formatIDD(toNumber(workRow.Date_Order)),
  }

  // Sub-items with category name lookup
  const subResult = await client.execute({
    sql: `
      SELECT
        s.IDWorkSub, s.IDWork, s.IDCategory, c.Category AS CategoryName, s.Description,
        s.Qty, s.Rate, s.AmountSub AS Amount, s.DiscountSub AS Discount, 0 AS PAmount,
        s.VatSub AS VAT, s.VAmountSub,
        (s.AmountSub - s.DiscountSub + s.VAmountSub) AS SVAmountSub,
        0 AS Work_Exp, 0 AS Work_ExpPaid
      FROM Work_WorkSub s
      LEFT JOIN Work_Category c ON s.IDCategory = c.IDCategory
      WHERE s.IDWork = ?
      ORDER BY s.IDWorkSub ASC
    `,
    args: [idWork],
  })

  const subItems: WorkSubDetailDTO[] = (subResult.rows ?? []).map((row) => ({
    idWorkSub: toNumber(row.IDWorkSub),
    idWork: toNumber(row.IDWork),
    idCategory: toNumber(row.IDCategory),
    categoryName: String(row.CategoryName ?? ''),
    description: String(row.Description ?? ''),
    qty: toNumber(row.Qty),
    rate: toNumber(row.Rate),
    amount: toNumber(row.Amount),
    discount: toNumber(row.Discount),
    pAmount: toNumber(row.PAmount),
    vat: toNumber(row.VAT),
    vAmountSub: toNumber(row.VAmountSub),
    svAmountSub: toNumber(row.SVAmountSub),
    workExp: toNumber(row.Work_Exp),
    workExpPaid: toNumber(row.Work_ExpPaid),
  }))

  return {
    workOrder,
    subItems,
  }
}

// ── Update Work Order ──────

/**
 * Update editable fields on a Work_Work row.
 * Only updates fields present in the input; undefined fields are left unchanged.
 * Returns the updated WorkOrderSummaryDTO (with JOINed names and formatted dates).
 */
export async function updateWorkOrder(idWork: number, input: UpdateWorkOrderInput): Promise<WorkOrderSummaryDTO> {
  const setClauses: string[] = []
  const args: unknown[] = []

  if (input.idStatus !== undefined) {
    setClauses.push('IDStatus = ?')
    args.push(input.idStatus)
  }
  if (input.idStage !== undefined) {
    setClauses.push('IDStage = ?')
    args.push(input.idStage)
  }
  if (input.workAmount !== undefined) {
    setClauses.push('Work_Amount = ?')
    args.push(input.workAmount)
  }
  if (input.discount !== undefined) {
    setClauses.push('Discount = ?')
    args.push(input.discount)
  }
  if (input.cashIN !== undefined) {
    setClauses.push('CashIN = ?')
    args.push(input.cashIN)
  }
  if (input.workPaid !== undefined) {
    setClauses.push('Work_Paid = ?')
    args.push(input.workPaid)
  }
  if (input.vatAmount !== undefined) {
    setClauses.push('Vat_Amount = ?')
    args.push(input.vatAmount)
  }
  if (input.prodAmount !== undefined) {
    setClauses.push('Prod_Amount = ?')
    args.push(input.prodAmount)
  }
  if (input.workExp !== undefined) {
    setClauses.push('Work_Exp = ?')
    args.push(input.workExp)
  }
  if (input.workExpPaid !== undefined) {
    setClauses.push('Work_ExpPaid = ?')
    args.push(input.workExpPaid)
  }
  if (input.finalized !== undefined) {
    setClauses.push('Finalized = ?')
    args.push(input.finalized)
  }

  if (setClauses.length === 0) {
    throw new Error('No fields to update')
  }

  args.push(idWork)

  await client.execute({
    sql: `UPDATE Work_Work SET ${setClauses.join(', ')} WHERE IDWork = ?`,
    args,
  })

  // Re-fetch the updated row with JOINed names
  const updated = await getWorkOrderDetail(idWork)
  return updated.workOrder
}

// ── Create Work Sub ──────

/**
 * Create a new Work_WorkSub row.
 * Returns the created WorkSubDetailDTO (with JOINed category name).
 */
export async function createWorkSub(input: CreateWorkSubInput): Promise<WorkSubDetailDTO> {
  await client.execute({
    sql: `
      INSERT INTO Work_WorkSub (IDWork, IDCategory, Description, Qty, Rate, Amount, Discount, PAmount, VAT, VAmountSub)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      input.idWork,
      input.idCategory,
      input.description ?? null,
      input.qty ?? 1.0,
      input.rate ?? 0.0,
      input.amount ?? 0.0,
      input.discount ?? 0.0,
      input.pAmount ?? 0.0,
      input.vat ?? 0.0,
      input.vAmountSub ?? 0.0,
    ],
  })

  const idResult = await client.execute(`SELECT last_insert_rowid() AS IDWorkSub`)
  const idWorkSub = toNumber(idResult.rows?.[0]?.IDWorkSub)
  if (!idWorkSub) {
    throw new Error('Failed to create work sub-item')
  }

  const subResult = await client.execute({
    sql: `
      SELECT
        s.IDWorkSub, s.IDWork, s.IDCategory, c.Category AS CategoryName, s.Description,
        s.Qty, s.Rate, s.AmountSub AS Amount, s.DiscountSub AS Discount, 0 AS PAmount,
        s.VatSub AS VAT, s.VAmountSub,
        (s.AmountSub - s.DiscountSub + s.VAmountSub) AS SVAmountSub,
        0 AS Work_Exp, 0 AS Work_ExpPaid
      FROM Work_WorkSub s
      LEFT JOIN Work_Category c ON s.IDCategory = c.IDCategory
      WHERE s.IDWorkSub = ?
    `,
    args: [idWorkSub],
  })

  const row = subResult.rows?.[0]
  if (!row) {
    throw new Error(`Created work sub-item ${idWorkSub} not found`)
  }

  return mapRowToWorkSubDetailDTO(row)
}

// ── Update Work Sub ──────

/**
 * Update editable fields on a Work_WorkSub row.
 * Only updates fields present in the input; undefined fields are left unchanged.
 * Returns the updated WorkSubDetailDTO (with JOINed category name).
 */
export async function updateWorkSub(idWorkSub: number, input: UpdateWorkSubInput): Promise<WorkSubDetailDTO> {
  const setClauses: string[] = []
  const args: unknown[] = []

  if (input.idCategory !== undefined) {
    setClauses.push('IDCategory = ?')
    args.push(input.idCategory)
  }
  if (input.description !== undefined) {
    setClauses.push('Description = ?')
    args.push(input.description)
  }
  if (input.qty !== undefined) {
    setClauses.push('Qty = ?')
    args.push(input.qty)
  }
  if (input.rate !== undefined) {
    setClauses.push('Rate = ?')
    args.push(input.rate)
  }
  if (input.amount !== undefined) {
    setClauses.push('Amount = ?')
    args.push(input.amount)
  }
  if (input.discount !== undefined) {
    setClauses.push('Discount = ?')
    args.push(input.discount)
  }
  if (input.pAmount !== undefined) {
    setClauses.push('PAmount = ?')
    args.push(input.pAmount)
  }
  if (input.vat !== undefined) {
    setClauses.push('VAT = ?')
    args.push(input.vat)
  }
  if (input.vAmountSub !== undefined) {
    setClauses.push('VAmountSub = ?')
    args.push(input.vAmountSub)
  }

  if (setClauses.length === 0) {
    throw new Error('No fields to update')
  }

  args.push(idWorkSub)

  await client.execute({
    sql: `UPDATE Work_WorkSub SET ${setClauses.join(', ')} WHERE IDWorkSub = ?`,
    args,
  })

  const subResult = await client.execute({
    sql: `
      SELECT
        s.IDWorkSub, s.IDWork, s.IDCategory, c.Category AS CategoryName, s.Description,
        s.Qty, s.Rate, s.AmountSub AS Amount, s.DiscountSub AS Discount, 0 AS PAmount,
        s.VatSub AS VAT, s.VAmountSub,
        (s.AmountSub - s.DiscountSub + s.VAmountSub) AS SVAmountSub,
        0 AS Work_Exp, 0 AS Work_ExpPaid
      FROM Work_WorkSub s
      LEFT JOIN Work_Category c ON s.IDCategory = c.IDCategory
      WHERE s.IDWorkSub = ?
    `,
    args: [idWorkSub],
  })

  const row = subResult.rows?.[0]
  if (!row) {
    throw new Error(`Work sub-item ${idWorkSub} not found`)
  }

  return mapRowToWorkSubDetailDTO(row)
}

// ── Delete Work Sub ──────

/**
 * Delete a Work_WorkSub row by ID.
 */
export async function deleteWorkSub(idWorkSub: number): Promise<void> {
  await client.execute({
    sql: `DELETE FROM Work_WorkSub WHERE IDWorkSub = ?`,
    args: [idWorkSub],
  })
}

//#region apps/api/src/slices/Total/TotalSale/TotalSale.handlers.ts
/**
 * Sale-specific handlers extracted from Total.handlers.ts.
 *
 * Provides:
 * - getSalesDayDetail(idDate): sales day-detail query
 * - getSaleDetail(idSale), updateSale(idSale, input): sale CRUD
 * - getSaleSubs, createSaleSub, updateSaleSub, deleteSaleSub: sale sub CRUD
 * - getSalePayments, createSalePayment, updateSalePayment, deleteSalePayment: payment CRUD
 *
 * All queries use raw SQL (client.execute) — no Drizzle ORM.
 */
//#endregion

import { client } from '../../../db/dbcontext.js'
import { toNumber, formatDateFromIDDate, getDayOfWeek } from '../Total.handlers.js'
import type {
  SalesDetailDTO,
  SaleDetailDTO,
  UpdateSaleInput,
  SaleSubDetailDTO,
  CreateSaleSubInput,
  UpdateSaleSubInput,
  SalePaymentDTO,
  CreateSalePaymentInput,
  UpdateSalePaymentInput,
} from './TotalSale.types.js'

// ── Helpers ─────────────────────────────────────────────────────────────────────────

/**
 * Format IDD (YYYYMMDD integer) as DD/MM/YYYY string.
 */
function formatDate(idd: number): string {
  const str = String(idd)
  if (str.length !== 8) return str
  return `${str.slice(6, 8)}/${str.slice(4, 6)}/${str.slice(0, 4)}`
}

/**
 * Map a raw SQL row to SaleDetailDTO.
 */
function mapRowToSaleDetailDTO(row: Record<string, unknown>): SaleDetailDTO {
  return {
    idSale: toNumber(row.IDSale),
    idd: toNumber(row.IDD),
    iddFormatted: formatDate(toNumber(row.IDD)),
    idLogin: toNumber(row.IDLogin),
    loginName: String(row.LoginName ?? ''),
    idCashier: toNumber(row.IDCashier),
    cashierName: String(row.CashierName ?? ''),
    idCustomer: toNumber(row.IDCustomer),
    customerName: String(row.CustomerName ?? ''),
    saleAmount: toNumber(row.TAM),
    discount: toNumber(row.Discount),
    cashIN: toNumber(row.CashIN),
    paid: toNumber(row.Paid),
    vat: toNumber(row.VAT),
    vAmount: toNumber(row.VAmount),
    pAmount: toNumber(row.PAmount),
    saleExp: toNumber(row.Sale_Exp),
    saleExpPaid: toNumber(row.Sale_ExpPaid),
    finalized: toNumber(row.Lock),
    order: toNumber(row.Ord),
    pending: toNumber(row.Pending),
    return_: toNumber(row.Return),
    pay: toNumber(row.Pay),
  }
}

/**
 * Map a raw SQL row to SaleSubDetailDTO.
 */
function mapRowToSaleSubDetailDTO(row: Record<string, unknown>): SaleSubDetailDTO {
  return {
    idSaleSub: toNumber(row.IDSaleSub),
    idSale: toNumber(row.IDSale),
    idProduct: toNumber(row.IDProduct),
    productName: String(row.ProductName ?? ''),
    idExpSupplier: row.IDExpSupplier != null ? toNumber(row.IDExpSupplier) : null,
    code: row.Code != null ? String(row.Code) : null,
    qty: toNumber(row.Qty),
    rate: toNumber(row.Rate),
    amount: toNumber(row.Amount),
    discount: toNumber(row.Discount),
    pAmount: toNumber(row.PAmount),
    expDescription: row.ExpDescription != null ? String(row.ExpDescription) : null,
    saleExp: toNumber(row.Sale_Exp),
    saleExpPaid: toNumber(row.Sale_ExpPaid),
    vat: toNumber(row.VAT),
    vAmountSub: toNumber(row.VAmountSub),
    bQty: toNumber(row.B_Qty),
    wQty: toNumber(row.W_Qty),
    retQty: toNumber(row.Ret_Qty),
    svAmountSub: toNumber(row.SVAmountSub),
  }
}

/**
 * Map a raw SQL row to SalePaymentDTO.
 */
function mapRowToSalePaymentDTO(row: Record<string, unknown>): SalePaymentDTO {
  return {
    idSalePayment: toNumber(row.IDSalePayment),
    idSale: toNumber(row.IDSale),
    paymentType: row.PaymentType != null ? String(row.PaymentType) : null,
    description: row.Description != null ? String(row.Description) : null,
    paymentDate: row.PaymentDate != null ? String(row.PaymentDate) : null,
    amount: toNumber(row.Amount),
    paid: toNumber(row.Paid),
  }
}

/**
 * Fetch date header info from Com_Main for a given idDate (used by domain day-detail handlers).
 */
async function getDateHeader(idDate: number): Promise<{ idDate: number; date: string; wDay: string }> {
  return {
    idDate,
    date: formatDateFromIDDate(idDate),
    wDay: getDayOfWeek(idDate),
  }
}

// ── Sales Day Detail ──────

/**
 * Query Sale_Sale for all sales orders on a specific day (IDD = idDate).
 * Returns SalesDetailDTO with date header and real transaction rows.
 */
export async function getSalesDayDetail(idDate: number): Promise<SalesDetailDTO> {
  const header = await getDateHeader(idDate)
  const result = await client.execute({
    sql: `SELECT * FROM Sale_Sale WHERE IDD = ? ORDER BY IDSale`,
    args: [idDate],
  })

  const items: SalesDetailDTO['items'] = (result.rows ?? []).map((row) => {
    const tam = toNumber(row.TAM)
    const discount = toNumber(row.Discount)
    return {
      idSale: toNumber(row.IDSale),
      saleAmount: tam,
      discount,
      subtotal: tam - discount,
      paid: toNumber(row.Paid),
      vat: toNumber(row.VAT),
      finalized: toNumber(row.Lock),
    }
  })

  return {
    ...header,
    items,
  }
}

// ── Sale Detail ──────

/**
 * Get a single Sale_Sale row with JOINed customer and login names.
 * Returns SaleDetailDTO; throws if the sale does not exist.
 */
export async function getSaleDetail(idSale: number): Promise<SaleDetailDTO> {
  const result = await client.execute({
    sql: `
      SELECT
        s.IDSale, s.IDD, s.IDLogin, s.IDCashier, s.IDCustomer,
        s.TAM, s.Discount, s.CashIN, s.Paid, s.VAT,
        s.VAmount, s.PAmount, s.Sale_Exp, s.Sale_ExpPaid,
        s.Lock, s."Order" AS Ord, s.Pending, s.Return, s.Pay,
        c.FirstName || ' ' || COALESCE(c.LastName, '') AS CustomerName,
        l.username AS LoginName,
        cs.username AS CashierName
      FROM Sale_Sale s
      LEFT JOIN Com_Customer c ON s.IDCustomer = c.IDCustomer
      LEFT JOIN \`Auth_User\` l ON s.IDLogin = l.IDUser
      LEFT JOIN \`Auth_User\` cs ON s.IDCashier = cs.IDUser
      WHERE s.IDSale = ?
    `,
    args: [idSale],
  })

  const row = result.rows?.[0]
  if (!row) {
    throw new Error(`Sale ${idSale} not found`)
  }

  return mapRowToSaleDetailDTO(row)
}

// ── Update Sale ──────

/**
 * Update editable fields on a Sale_Sale row.
 * Only updates fields present in the input; undefined fields are left unchanged.
 * Returns the updated SaleDetailDTO (with JOINed names and formatted dates).
 */
export async function updateSale(idSale: number, input: UpdateSaleInput): Promise<SaleDetailDTO> {
  const setClauses: string[] = []
  const args: unknown[] = []

  if (input.idd !== undefined) {
    setClauses.push('IDD = ?')
    args.push(input.idd)
  }
  if (input.idCustomer !== undefined) {
    setClauses.push('IDCustomer = ?')
    args.push(input.idCustomer)
  }
  if (input.saleAmount !== undefined) {
    setClauses.push('TAM = ?')
    args.push(input.saleAmount)
  }
  if (input.discount !== undefined) {
    setClauses.push('Discount = ?')
    args.push(input.discount)
  }
  if (input.cashIN !== undefined) {
    setClauses.push('CashIN = ?')
    args.push(input.cashIN)
  }
  if (input.paid !== undefined) {
    setClauses.push('Paid = ?')
    args.push(input.paid)
  }
  if (input.vat !== undefined) {
    setClauses.push('VAT = ?')
    args.push(input.vat)
  }
  if (input.vAmount !== undefined) {
    setClauses.push('VAmount = ?')
    args.push(input.vAmount)
  }
  if (input.pAmount !== undefined) {
    setClauses.push('PAmount = ?')
    args.push(input.pAmount)
  }
  if (input.saleExp !== undefined) {
    setClauses.push('Sale_Exp = ?')
    args.push(input.saleExp)
  }
  if (input.saleExpPaid !== undefined) {
    setClauses.push('Sale_ExpPaid = ?')
    args.push(input.saleExpPaid)
  }
  if (input.finalized !== undefined) {
    setClauses.push('Lock = ?')
    args.push(input.finalized)
  }

  if (setClauses.length === 0) {
    throw new Error('No fields to update')
  }

  args.push(idSale)

  await client.execute({
    sql: `UPDATE Sale_Sale SET ${setClauses.join(', ')} WHERE IDSale = ?`,
    args,
  })

  // Re-fetch the updated row with JOINed names
  return getSaleDetail(idSale)
}

// ── Sale Sub CRUD ──────

/**
 * Get a single sale sub-item with product name.
 */
async function getSaleSubDetail(idSaleSub: number): Promise<SaleSubDetailDTO> {
  const result = await client.execute({
    sql: `
      SELECT
        s.*,
        item.Item AS ProductName,
        (s.Amount - s.Discount + s.VAmountSub) AS SVAmountSub
      FROM Sale_SaleSub s
      LEFT JOIN Prod_Product prod ON s.IDProduct = prod.IDProduct
      LEFT JOIN Prod_Item item ON prod.IDItem = item.IDItem
      WHERE s.IDSaleSub = ?
    `,
    args: [idSaleSub],
  })

  const row = result.rows?.[0]
  if (!row) throw new Error(`Sale sub ${idSaleSub} not found`)
  return mapRowToSaleSubDetailDTO(row)
}

/**
 * Get all sub-items for a sale, with product names.
 */
export async function getSaleSubs(idSale: number): Promise<SaleSubDetailDTO[]> {
  const result = await client.execute({
    sql: `
      SELECT
        s.*,
        item.Item AS ProductName,
        (s.Amount - s.Discount + s.VAmountSub) AS SVAmountSub
      FROM Sale_SaleSub s
      LEFT JOIN Prod_Product prod ON s.IDProduct = prod.IDProduct
      LEFT JOIN Prod_Item item ON prod.IDItem = item.IDItem
      WHERE s.IDSale = ?
      ORDER BY s.IDSaleSub ASC
    `,
    args: [idSale],
  })

  return (result.rows ?? []).map((row) => mapRowToSaleSubDetailDTO(row))
}

/**
 * Create a new sale sub-item.
 */
export async function createSaleSub(input: CreateSaleSubInput): Promise<SaleSubDetailDTO> {
  await client.execute({
    sql: `
      INSERT INTO Sale_SaleSub
        (IDSale, IDProduct, IDExpSupplier, Code, Qty, Rate, Amount, Discount, PAmount,
         ExpDescription, Sale_Exp, Sale_ExpPaid, VAT, VAmountSub)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      input.idSale, input.idProduct, input.idExpSupplier ?? null, input.code ?? null,
      input.qty ?? 1, input.rate ?? 0, input.amount ?? 0, input.discount ?? 0,
      input.pAmount ?? 0, input.expDescription ?? null, input.saleExp ?? 0,
      input.saleExpPaid ?? 0, input.vat ?? 0, input.vAmountSub ?? 0,
    ],
  })

  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create sale sub-item')
  return getSaleSubDetail(id)
}

/**
 * Update a sale sub-item. Only provided fields are updated.
 */
export async function updateSaleSub(idSaleSub: number, input: UpdateSaleSubInput): Promise<SaleSubDetailDTO> {
  const setClauses: string[] = []
  const args: unknown[] = []

  if (input.idProduct !== undefined) { setClauses.push('IDProduct = ?'); args.push(input.idProduct) }
  if (input.qty !== undefined) { setClauses.push('Qty = ?'); args.push(input.qty) }
  if (input.rate !== undefined) { setClauses.push('Rate = ?'); args.push(input.rate) }
  if (input.amount !== undefined) { setClauses.push('Amount = ?'); args.push(input.amount) }
  if (input.discount !== undefined) { setClauses.push('Discount = ?'); args.push(input.discount) }
  if (input.pAmount !== undefined) { setClauses.push('PAmount = ?'); args.push(input.pAmount) }
  if (input.expDescription !== undefined) { setClauses.push('ExpDescription = ?'); args.push(input.expDescription) }
  if (input.saleExp !== undefined) { setClauses.push('Sale_Exp = ?'); args.push(input.saleExp) }
  if (input.saleExpPaid !== undefined) { setClauses.push('Sale_ExpPaid = ?'); args.push(input.saleExpPaid) }
  if (input.vat !== undefined) { setClauses.push('VAT = ?'); args.push(input.vat) }
  if (input.vAmountSub !== undefined) { setClauses.push('VAmountSub = ?'); args.push(input.vAmountSub) }

  if (setClauses.length === 0) throw new Error('No fields to update')

  args.push(idSaleSub)
  await client.execute({
    sql: `UPDATE Sale_SaleSub SET ${setClauses.join(', ')} WHERE IDSaleSub = ?`,
    args,
  })

  return getSaleSubDetail(idSaleSub)
}

/**
 * Delete a sale sub-item.
 */
export async function deleteSaleSub(idSaleSub: number): Promise<void> {
  await client.execute({ sql: `DELETE FROM Sale_SaleSub WHERE IDSaleSub = ?`, args: [idSaleSub] })
}

// ── Sale Payment CRUD ──────

/**
 * Get all payments for a sale.
 */
export async function getSalePayments(idSale: number): Promise<SalePaymentDTO[]> {
  const result = await client.execute({
    sql: `SELECT * FROM Sale_SalePayment WHERE IDSale = ? ORDER BY IDSalePayment ASC`,
    args: [idSale],
  })
  return (result.rows ?? []).map((row) => mapRowToSalePaymentDTO(row))
}

/**
 * Create a new sale payment.
 */
export async function createSalePayment(input: CreateSalePaymentInput): Promise<SalePaymentDTO> {
  await client.execute({
    sql: `
      INSERT INTO Sale_SalePayment (IDSale, PaymentType, Description, PaymentDate, Amount, Paid)
      VALUES (?, ?, ?, ?, ?, ?)
    `,
    args: [input.idSale, input.paymentType ?? 'Cash', input.description ?? '', input.paymentDate ?? null, input.amount ?? 0, input.paid ?? 0],
  })

  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create sale payment')

  const result = await client.execute({
    sql: `SELECT * FROM Sale_SalePayment WHERE IDSalePayment = ?`,
    args: [id],
  })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Created payment ${id} not found`)
  return mapRowToSalePaymentDTO(row)
}

/**
 * Update a sale payment. Only provided fields are updated.
 */
export async function updateSalePayment(id: number, input: UpdateSalePaymentInput): Promise<SalePaymentDTO> {
  const setClauses: string[] = []
  const args: unknown[] = []

  if (input.paymentType !== undefined) { setClauses.push('PaymentType = ?'); args.push(input.paymentType) }
  if (input.description !== undefined) { setClauses.push('Description = ?'); args.push(input.description) }
  if (input.paymentDate !== undefined) { setClauses.push('PaymentDate = ?'); args.push(input.paymentDate) }
  if (input.amount !== undefined) { setClauses.push('Amount = ?'); args.push(input.amount) }
  if (input.paid !== undefined) { setClauses.push('Paid = ?'); args.push(input.paid) }

  if (setClauses.length === 0) throw new Error('No fields to update')

  args.push(id)
  await client.execute({
    sql: `UPDATE Sale_SalePayment SET ${setClauses.join(', ')} WHERE IDSalePayment = ?`,
    args,
  })

  const result = await client.execute({
    sql: `SELECT * FROM Sale_SalePayment WHERE IDSalePayment = ?`,
    args: [id],
  })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Payment ${id} not found`)
  return mapRowToSalePaymentDTO(row)
}

/**
 * Delete a sale payment.
 */
export async function deleteSalePayment(id: number): Promise<void> {
  await client.execute({ sql: `DELETE FROM Sale_SalePayment WHERE IDSalePayment = ?`, args: [id] })
}

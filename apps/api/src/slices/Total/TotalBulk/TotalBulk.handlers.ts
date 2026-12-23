//#region apps/api/src/slices/Total/TotalBulk/TotalBulk.handlers.ts
/**
 * Bulk sale-specific handlers — Bulk_Sale family (Sale_Sale pattern, IDBSale/BSale).
 *
 * Provides:
 * - getBulkDayDetail(idDate): domain day-detail
 * - getBulkDetail(idBSale), updateBulk(idBSale, input): bulk sale CRUD
 * - getBulkSaleSubs, createBulkSaleSub, updateBulkSaleSub, deleteBulkSaleSub: sub CRUD
 * - getBulkSaleExpenses, createBulkSaleExpense, updateBulkSaleExpense, deleteBulkSaleExpense: expense CRUD
 * - getBulkSalePayments, createBulkSalePayment, updateBulkSalePayment, deleteBulkSalePayment: payment CRUD
 *
 * All queries use raw SQL (client.execute) — no Drizzle ORM.
 */
//#endregion

import { client } from '../../../db/dbcontext.js'
import { toNumber, formatDateFromIDDate, getDayOfWeek } from '../Total.handlers.js'
import type {
  BulkDetailDTO,
  BulkSaleDetailDTO,
  UpdateBulkInput,
  BulkSaleSubDetailDTO,
  CreateBulkSaleSubInput,
  UpdateBulkSaleSubInput,
  BulkSaleExpenseDTO,
  CreateBulkSaleExpenseInput,
  UpdateBulkSaleExpenseInput,
  BulkSalePaymentDTO,
  CreateBulkSalePaymentInput,
  UpdateBulkSalePaymentInput,
} from './TotalBulk.types.js'

// ── Helpers ─────────────────────────────────────────────────────────────────────────

function formatDate(idd: number): string {
  const str = String(idd)
  if (str.length !== 8) return str
  return `${str.slice(6, 8)}/${str.slice(4, 6)}/${str.slice(0, 4)}`
}

function mapRowToBulkSaleDetailDTO(row: Record<string, unknown>): BulkSaleDetailDTO {
  return {
    idBSale: toNumber(row.IDBSale),
    idd: toNumber(row.IDD),
    iddFormatted: formatDate(toNumber(row.IDD)),
    idPaid: toNumber(row.IDPaid),
    idLogin: toNumber(row.IDLogin),
    loginName: String(row.LoginName ?? ''),
    idCashier: toNumber(row.IDCashier),
    cashierName: String(row.CashierName ?? ''),
    idCustomer: toNumber(row.IDCustomer),
    customerName: String(row.CustomerName ?? ''),
    idStatus: toNumber(row.IDStatus),
    statusLabel: String(row.StatusLabel ?? ''),
    billNo: row.Bill_No != null ? String(row.Bill_No) : null,
    cashIN: toNumber(row.CashIN),
    bSaleAmount: toNumber(row.BSale_Amount),
    vatAmount: toNumber(row.Vat_Amount),
    discount: toNumber(row.Discount),
    finalAmount: toNumber(row.Final_Amount),
    bSalePaid: toNumber(row.BSale_Paid),
    bSaleCredit: toNumber(row.BSale_Credit),
    bSaleExp: toNumber(row.BSale_Exp),
    bSaleExpPaid: toNumber(row.BSale_ExpPaid),
    cashOut: toNumber(row.CashOut),
    bSaleCost: toNumber(row.BSaleCost),
    lock: toNumber(row.Lock),
    dateOrder: toNumber(row.Date_Order),
    pending: toNumber(row.Pending),
    refunded: toNumber(row.Refunded),
    finalized: toNumber(row.Finalized),
    pay: toNumber(row.Pay),
  }
}

function mapRowToBulkSaleSubDetailDTO(row: Record<string, unknown>): BulkSaleSubDetailDTO {
  return {
    idBSaleSub: toNumber(row.IDBSaleSub),
    idBSale: toNumber(row.IDBSale),
    idBProduct: toNumber(row.IDBProduct),
    productName: String(row.ProductName ?? ''),
    code: row.Code != null ? String(row.Code) : null,
    qty: toNumber(row.Qty),
    rate: toNumber(row.Rate),
    amountSub: toNumber(row.AmountSub),
    discountSub: toNumber(row.DiscountSub),
    vatSub: toNumber(row.VatSub),
    vAmountSub: toNumber(row.VAmountSub),
    tAmountSub: row.TAmountSub != null ? toNumber(row.TAmountSub) : null,
    pAmountSub: toNumber(row.PAmountSub),
    bSaleCostSub: toNumber(row.BSaleCostSub),
    bQty: toNumber(row.B_Qty),
    wQty: toNumber(row.W_Qty),
    retQty: toNumber(row.Ret_Qty),
  }
}

function mapRowToBulkSaleExpenseDTO(row: Record<string, unknown>): BulkSaleExpenseDTO {
  return {
    idBSaleExpense: toNumber(row.IDBSaleExpense),
    idBSale: toNumber(row.IDBSale),
    idd: toNumber(row.IDD),
    idPaid: toNumber(row.IDPaid),
    idLogin: toNumber(row.IDLogin),
    idCashier: toNumber(row.IDCashier),
    idSupplier: toNumber(row.IDSupplier),
    supplierName: String(row.SupplierName ?? ''),
    expDescription: row.ExpDescription != null ? String(row.ExpDescription) : null,
    bSaleExp: toNumber(row.BSale_Exp),
    bSaleExpPaid: toNumber(row.BSale_ExpPaid),
  }
}

function mapRowToBulkSalePaymentDTO(row: Record<string, unknown>): BulkSalePaymentDTO {
  return {
    idBSalePayment: toNumber(row.IDBSalePayment),
    idBSale: toNumber(row.IDBSale),
    idd: toNumber(row.IDD),
    idPaid: toNumber(row.IDPaid),
    idLogin: toNumber(row.IDLogin),
    idCashier: toNumber(row.IDCashier),
    paymentDate: toNumber(row.PaymentDate),
    paymentAmount: toNumber(row.PaymentAmount),
    paymentType: String(row.PaymentType ?? 'Cash'),
    description: String(row.Description ?? '_'),
    cashIN: toNumber(row.CashIN),
    paid: toNumber(row.Paid),
  }
}

async function getDateHeader(idDate: number): Promise<{ idDate: number; date: string; wDay: string }> {
  return {
    idDate,
    date: formatDateFromIDDate(idDate),
    wDay: getDayOfWeek(idDate),
  }
}

// ── Bulk Day Detail ──────

export async function getBulkDayDetail(idDate: number): Promise<BulkDetailDTO> {
  const header = await getDateHeader(idDate)
  const result = await client.execute({
    sql: `SELECT IDBSale, BSale_Amount, Discount, BSale_Paid, Vat_Amount, Finalized FROM Bulk_Sale WHERE IDD = ? ORDER BY IDBSale`,
    args: [idDate],
  })

  const items = (result.rows ?? []).map((row) => {
    const amount = toNumber(row.BSale_Amount)
    const discount = toNumber(row.Discount)
    return {
      idBSale: toNumber(row.IDBSale),
      bSaleAmount: amount,
      discount,
      subtotal: amount - discount,
      bSalePaid: toNumber(row.BSale_Paid),
      vatAmount: toNumber(row.Vat_Amount),
      finalized: toNumber(row.Finalized),
    }
  })

  return {
    ...header,
    items,
  } as BulkDetailDTO
}

// ── Bulk Detail ──────

export async function getBulkDetail(idBSale: number): Promise<BulkSaleDetailDTO> {
  const result = await client.execute({
    sql: `
      SELECT
        b.IDBSale, b.Bill_No, b.IDD, b.IDPaid, b.IDLogin, b.IDCashier, b.IDCustomer, b.IDStatus,
        b.CashIN, b.BSale_Amount, b.Vat_Amount, b.Discount, b.Final_Amount,
        b.BSale_Paid, b.BSale_Credit, b.BSale_Exp, b.BSale_ExpPaid, b.CashOut, b.BSaleCost,
        b.Lock, b.Date_Order, b.Pending, b.Refunded, b.Finalized, b.Pay,
        c.FirstName || ' ' || COALESCE(c.LastName, '') AS CustomerName,
        l.username AS LoginName,
        cs.username AS CashierName,
        st.Label AS StatusLabel
      FROM Bulk_Sale b
      LEFT JOIN Com_Customer c ON b.IDCustomer = c.IDCustomer
      LEFT JOIN \`Auth_User\` l ON b.IDLogin = l.IDUser
      LEFT JOIN \`Auth_User\` cs ON b.IDCashier = cs.IDUser
      LEFT JOIN Com_Status st ON b.IDStatus = st.IDStatus
      WHERE b.IDBSale = ?
    `,
    args: [idBSale],
  })

  const row = result.rows?.[0]
  if (!row) {
    throw new Error(`Bulk sale ${idBSale} not found`)
  }

  return mapRowToBulkSaleDetailDTO(row)
}

// ── Update Bulk ──────

export async function updateBulk(idBSale: number, input: UpdateBulkInput): Promise<BulkSaleDetailDTO> {
  const setClauses: string[] = []
  const args: unknown[] = []

  if (input.idd !== undefined) { setClauses.push('IDD = ?'); args.push(input.idd) }
  if (input.idPaid !== undefined) { setClauses.push('IDPaid = ?'); args.push(input.idPaid) }
  if (input.idCustomer !== undefined) { setClauses.push('IDCustomer = ?'); args.push(input.idCustomer) }
  if (input.idStatus !== undefined) { setClauses.push('IDStatus = ?'); args.push(input.idStatus) }
  if (input.billNo !== undefined) { setClauses.push('Bill_No = ?'); args.push(input.billNo) }
  if (input.bSaleAmount !== undefined) { setClauses.push('BSale_Amount = ?'); args.push(input.bSaleAmount) }
  if (input.vatAmount !== undefined) { setClauses.push('Vat_Amount = ?'); args.push(input.vatAmount) }
  if (input.discount !== undefined) { setClauses.push('Discount = ?'); args.push(input.discount) }
  if (input.finalAmount !== undefined) { setClauses.push('Final_Amount = ?'); args.push(input.finalAmount) }
  if (input.bSalePaid !== undefined) { setClauses.push('BSale_Paid = ?'); args.push(input.bSalePaid) }
  if (input.bSaleCredit !== undefined) { setClauses.push('BSale_Credit = ?'); args.push(input.bSaleCredit) }
  if (input.bSaleExp !== undefined) { setClauses.push('BSale_Exp = ?'); args.push(input.bSaleExp) }
  if (input.bSaleExpPaid !== undefined) { setClauses.push('BSale_ExpPaid = ?'); args.push(input.bSaleExpPaid) }
  if (input.bSaleCost !== undefined) { setClauses.push('BSaleCost = ?'); args.push(input.bSaleCost) }
  if (input.finalized !== undefined) { setClauses.push('Finalized = ?'); args.push(input.finalized) }

  if (setClauses.length === 0) {
    throw new Error('No fields to update')
  }

  args.push(idBSale)

  await client.execute({
    sql: `UPDATE Bulk_Sale SET ${setClauses.join(', ')} WHERE IDBSale = ?`,
    args,
  })

  return getBulkDetail(idBSale)
}

// ── Bulk Sale Sub CRUD ──────

async function getBulkSaleSubDetail(idBSaleSub: number): Promise<BulkSaleSubDetailDTO> {
  const result = await client.execute({
    sql: `
      SELECT
        s.*,
        COALESCE(item.Item, '') AS ProductName
      FROM Bulk_SaleSub s
      LEFT JOIN Bulk_ProdProduct prod ON s.IDBProduct = prod.IDBProduct
      LEFT JOIN Bulk_ProdItem item ON prod.IDItem = item.IDItem
      WHERE s.IDBSaleSub = ?
    `,
    args: [idBSaleSub],
  })

  const row = result.rows?.[0]
  if (!row) throw new Error(`Bulk sale sub ${idBSaleSub} not found`)
  return mapRowToBulkSaleSubDetailDTO(row)
}

export async function getBulkSaleSubs(idBSale: number): Promise<BulkSaleSubDetailDTO[]> {
  const result = await client.execute({
    sql: `
      SELECT
        s.*,
        COALESCE(item.Item, '') AS ProductName
      FROM Bulk_SaleSub s
      LEFT JOIN Bulk_ProdProduct prod ON s.IDBProduct = prod.IDBProduct
      LEFT JOIN Bulk_ProdItem item ON prod.IDItem = item.IDItem
      WHERE s.IDBSale = ?
      ORDER BY s.IDBSaleSub ASC
    `,
    args: [idBSale],
  })

  return (result.rows ?? []).map((row) => mapRowToBulkSaleSubDetailDTO(row))
}

export async function createBulkSaleSub(input: CreateBulkSaleSubInput): Promise<BulkSaleSubDetailDTO> {
  await client.execute({
    sql: `
      INSERT INTO Bulk_SaleSub
        (IDBSale, IDBProduct, Code, Qty, Rate, AmountSub, DiscountSub, VatSub, VAmountSub, TAmountSub, PAmountSub, BSaleCostSub, B_Qty, W_Qty, Ret_Qty)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      input.idBSale, input.idBProduct, input.code ?? null,
      input.qty ?? 1, input.rate ?? 0, input.amountSub ?? 0, input.discountSub ?? 0,
      input.vatSub ?? 0, input.vAmountSub ?? 0, input.tAmountSub ?? null, input.pAmountSub ?? 0, input.bSaleCostSub ?? 0,
      input.bQty ?? 0, input.wQty ?? 0, input.retQty ?? 0,
    ],
  })

  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create bulk sale sub')
  return getBulkSaleSubDetail(id)
}

export async function updateBulkSaleSub(idBSaleSub: number, input: UpdateBulkSaleSubInput): Promise<BulkSaleSubDetailDTO> {
  const setClauses: string[] = []
  const args: unknown[] = []

  if (input.idBProduct !== undefined) { setClauses.push('IDBProduct = ?'); args.push(input.idBProduct) }
  if (input.code !== undefined) { setClauses.push('Code = ?'); args.push(input.code) }
  if (input.qty !== undefined) { setClauses.push('Qty = ?'); args.push(input.qty) }
  if (input.rate !== undefined) { setClauses.push('Rate = ?'); args.push(input.rate) }
  if (input.amountSub !== undefined) { setClauses.push('AmountSub = ?'); args.push(input.amountSub) }
  if (input.discountSub !== undefined) { setClauses.push('DiscountSub = ?'); args.push(input.discountSub) }
  if (input.vatSub !== undefined) { setClauses.push('VatSub = ?'); args.push(input.vatSub) }
  if (input.vAmountSub !== undefined) { setClauses.push('VAmountSub = ?'); args.push(input.vAmountSub) }
  if (input.tAmountSub !== undefined) { setClauses.push('TAmountSub = ?'); args.push(input.tAmountSub) }
  if (input.pAmountSub !== undefined) { setClauses.push('PAmountSub = ?'); args.push(input.pAmountSub) }
  if (input.bSaleCostSub !== undefined) { setClauses.push('BSaleCostSub = ?'); args.push(input.bSaleCostSub) }
  if (input.bQty !== undefined) { setClauses.push('B_Qty = ?'); args.push(input.bQty) }
  if (input.wQty !== undefined) { setClauses.push('W_Qty = ?'); args.push(input.wQty) }
  if (input.retQty !== undefined) { setClauses.push('Ret_Qty = ?'); args.push(input.retQty) }

  if (setClauses.length === 0) throw new Error('No fields to update')

  args.push(idBSaleSub)
  await client.execute({
    sql: `UPDATE Bulk_SaleSub SET ${setClauses.join(', ')} WHERE IDBSaleSub = ?`,
    args,
  })

  return getBulkSaleSubDetail(idBSaleSub)
}

export async function deleteBulkSaleSub(idBSaleSub: number): Promise<void> {
  await client.execute({ sql: `DELETE FROM Bulk_SaleSub WHERE IDBSaleSub = ?`, args: [idBSaleSub] })
}

// ── Bulk Sale Expense CRUD ──────

async function getBulkSaleExpenseDetail(idBSaleExpense: number): Promise<BulkSaleExpenseDTO> {
  const result = await client.execute({
    sql: `
      SELECT e.*, COALESCE(s.SupplierName, '') AS SupplierName
      FROM Bulk_SaleExp e
      LEFT JOIN Com_Supplier s ON e.IDSupplier = s.IDSupplier
      WHERE e.IDBSaleExpense = ?
    `,
    args: [idBSaleExpense],
  })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Bulk sale expense ${idBSaleExpense} not found`)
  return mapRowToBulkSaleExpenseDTO(row)
}

export async function getBulkSaleExpenses(idBSale: number): Promise<BulkSaleExpenseDTO[]> {
  const result = await client.execute({
    sql: `
      SELECT e.*, COALESCE(s.SupplierName, '') AS SupplierName
      FROM Bulk_SaleExp e
      LEFT JOIN Com_Supplier s ON e.IDSupplier = s.IDSupplier
      WHERE e.IDBSale = ?
      ORDER BY e.IDBSaleExpense ASC
    `,
    args: [idBSale],
  })
  return (result.rows ?? []).map((row) => mapRowToBulkSaleExpenseDTO(row))
}

export async function createBulkSaleExpense(input: CreateBulkSaleExpenseInput): Promise<BulkSaleExpenseDTO> {
  await client.execute({
    sql: `
      INSERT INTO Bulk_SaleExp (IDBSale, IDD, IDPaid, IDLogin, IDCashier, IDSupplier, ExpDescription, BSale_Exp, BSale_ExpPaid)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      input.idBSale, input.idd, input.idPaid, input.idLogin ?? 0, input.idCashier ?? 10,
      input.idSupplier, input.expDescription ?? null, input.bSaleExp ?? 0, input.bSaleExpPaid ?? 0,
    ],
  })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create bulk sale expense')
  return getBulkSaleExpenseDetail(id)
}

export async function updateBulkSaleExpense(idBSaleExpense: number, input: UpdateBulkSaleExpenseInput): Promise<BulkSaleExpenseDTO> {
  const setClauses: string[] = []
  const args: unknown[] = []
  if (input.idd !== undefined) { setClauses.push('IDD = ?'); args.push(input.idd) }
  if (input.idPaid !== undefined) { setClauses.push('IDPaid = ?'); args.push(input.idPaid) }
  if (input.idSupplier !== undefined) { setClauses.push('IDSupplier = ?'); args.push(input.idSupplier) }
  if (input.expDescription !== undefined) { setClauses.push('ExpDescription = ?'); args.push(input.expDescription) }
  if (input.bSaleExp !== undefined) { setClauses.push('BSale_Exp = ?'); args.push(input.bSaleExp) }
  if (input.bSaleExpPaid !== undefined) { setClauses.push('BSale_ExpPaid = ?'); args.push(input.bSaleExpPaid) }
  if (setClauses.length === 0) throw new Error('No fields to update')
  args.push(idBSaleExpense)
  await client.execute({ sql: `UPDATE Bulk_SaleExp SET ${setClauses.join(', ')} WHERE IDBSaleExpense = ?`, args })
  return getBulkSaleExpenseDetail(idBSaleExpense)
}

export async function deleteBulkSaleExpense(idBSaleExpense: number): Promise<void> {
  await client.execute({ sql: `DELETE FROM Bulk_SaleExp WHERE IDBSaleExpense = ?`, args: [idBSaleExpense] })
}

// ── Bulk Sale Payment CRUD ──────

async function getBulkSalePaymentDetail(idBSalePayment: number): Promise<BulkSalePaymentDTO> {
  const result = await client.execute({
    sql: `SELECT * FROM Bulk_SalePayment WHERE IDBSalePayment = ?`,
    args: [idBSalePayment],
  })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Bulk sale payment ${idBSalePayment} not found`)
  return mapRowToBulkSalePaymentDTO(row)
}

export async function getBulkSalePayments(idBSale: number): Promise<BulkSalePaymentDTO[]> {
  const result = await client.execute({
    sql: `SELECT * FROM Bulk_SalePayment WHERE IDBSale = ? ORDER BY IDBSalePayment ASC`,
    args: [idBSale],
  })
  return (result.rows ?? []).map((row) => mapRowToBulkSalePaymentDTO(row))
}

export async function createBulkSalePayment(input: CreateBulkSalePaymentInput): Promise<BulkSalePaymentDTO> {
  await client.execute({
    sql: `
      INSERT INTO Bulk_SalePayment (IDBSale, IDD, IDPaid, IDLogin, IDCashier, PaymentDate, PaymentAmount, PaymentType, Description, CashIN, Paid)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      input.idBSale, input.idd, input.idPaid, input.idLogin ?? 0, input.idCashier ?? 10,
      input.paymentDate ?? 0, input.paymentAmount ?? 0, input.paymentType ?? 'Cash', input.description ?? '_',
      input.cashIN ?? 0, input.paid ?? 0,
    ],
  })
  const idRes = await client.execute(`SELECT last_insert_rowid() AS id`)
  const id = toNumber(idRes.rows?.[0]?.id)
  if (!id) throw new Error('Failed to create bulk sale payment')
  return getBulkSalePaymentDetail(id)
}

export async function updateBulkSalePayment(idBSalePayment: number, input: UpdateBulkSalePaymentInput): Promise<BulkSalePaymentDTO> {
  const setClauses: string[] = []
  const args: unknown[] = []
  if (input.idd !== undefined) { setClauses.push('IDD = ?'); args.push(input.idd) }
  if (input.idPaid !== undefined) { setClauses.push('IDPaid = ?'); args.push(input.idPaid) }
  if (input.paymentDate !== undefined) { setClauses.push('PaymentDate = ?'); args.push(input.paymentDate) }
  if (input.paymentAmount !== undefined) { setClauses.push('PaymentAmount = ?'); args.push(input.paymentAmount) }
  if (input.paymentType !== undefined) { setClauses.push('PaymentType = ?'); args.push(input.paymentType) }
  if (input.description !== undefined) { setClauses.push('Description = ?'); args.push(input.description) }
  if (input.cashIN !== undefined) { setClauses.push('CashIN = ?'); args.push(input.cashIN) }
  if (input.paid !== undefined) { setClauses.push('Paid = ?'); args.push(input.paid) }
  if (setClauses.length === 0) throw new Error('No fields to update')
  args.push(idBSalePayment)
  await client.execute({ sql: `UPDATE Bulk_SalePayment SET ${setClauses.join(', ')} WHERE IDBSalePayment = ?`, args })
  return getBulkSalePaymentDetail(idBSalePayment)
}

export async function deleteBulkSalePayment(idBSalePayment: number): Promise<void> {
  await client.execute({ sql: `DELETE FROM Bulk_SalePayment WHERE IDBSalePayment = ?`, args: [idBSalePayment] })
}

// ── Legacy compatibility shims (keep old route handlers compiling) ──────

// Old bulk payment table was Bulk_Payment; new is Bulk_SalePayment.
// Alias legacy handlers to new ones so old /bulk-payments routes keep working if not yet removed.
export const getBulkPayments = getBulkSalePayments
export const createBulkPayment = createBulkSalePayment
export const updateBulkPayment = updateBulkSalePayment
export const deleteBulkPayment = deleteBulkSalePayment

// Old bulk products table was Bulk_SaleProduct; now subsumed by Bulk_SaleSub product-based.
// Return empty for backward compat until web migrates.
export async function getBulkSaleProducts(_idBSale: number): Promise<never[]> { return [] as never[] }
export async function createBulkSaleProduct(_input: unknown): Promise<never> { throw new Error('Bulk_SaleProduct removed — use Bulk_SaleSub') }
export async function updateBulkSaleProduct(_id: number, _input: unknown): Promise<never> { throw new Error('Bulk_SaleProduct removed — use Bulk_SaleSub') }
export async function deleteBulkSaleProduct(_id: number): Promise<void> {}

// Old lookup tables Bulk_Category / Bulk_Description removed (no tables in new family)
export async function getBulkCategories(): Promise<{ idCategory: number; category: string }[]> { return [] }
export async function getBulkDescriptions(): Promise<{ idDescription: number; description: string }[]> { return [] }

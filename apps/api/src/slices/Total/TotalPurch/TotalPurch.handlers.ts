//#region apps/api/src/slices/Total/TotalPurch/TotalPurch.handlers.ts
/**
 * Purchase-specific handlers covering 2 sub-domains.
 *
 * Provides:
 * - getPurchasesDayDetail(idDate): unified day-level query across both purchase types
 * - Purchase: getPurchaseDetail, updatePurchase, sub-items CRUD, expenses CRUD, expCash, payments CRUD, cash CRUD
 * - PurchaseBulk: getPurchaseBulkDetail, updatePurchaseBulk, sub-items CRUD, payments CRUD, cash CRUD
 *
 * All queries use raw SQL (client.execute).
 */
//#endregion

import { client } from '../../../db/dbcontext.js'
import { toNumber, formatDateFromIDDate, getDayOfWeek } from '../Total.handlers.js'
import type {
  PurchItemDTO,
  PurchasesDetailDTO,
  PurchaseDetailDTO,
  UpdatePurchaseInput,
  PurchaseSubDetailDTO,
  CreatePurchaseSubInput,
  UpdatePurchaseSubInput,
  PurchaseExpenseDTO,
  CreatePurchaseExpenseInput,
  UpdatePurchaseExpenseInput,
  PurchExpCashDTO,
  PurchasePaymentDTO,
  CreatePurchasePaymentInput,
  UpdatePurchasePaymentInput,
  PurchaseCashDTO,
  CreatePurchaseCashInput,
  UpdatePurchaseCashInput,
  PurchaseBulkDetailDTO,
  UpdatePurchaseBulkInput,
  PurchaseBulkSubDetailDTO,
  CreatePurchaseBulkSubInput,
  UpdatePurchaseBulkSubInput,
  PurchaseBulkCashDTO,
  CreatePurchaseBulkCashInput,
  UpdatePurchaseBulkCashInput,
  PurchaseBulkPaymentDTO,
  CreatePurchaseBulkPaymentInput,
  UpdatePurchaseBulkPaymentInput,
} from './TotalPurch.types.js'

// ── Helpers ──────────────────────────────────────────────────────────

function formatDate(idd: number): string {
  const str = String(idd)
  if (str.length !== 8) return str
  return `${str.slice(6, 8)}/${str.slice(4, 6)}/${str.slice(0, 4)}`
}

async function getDateHeader(idDate: number) {
  return {
    idDate,
    date: formatDateFromIDDate(idDate),
    wDay: getDayOfWeek(idDate),
  }
}

// ── Unified Day-Detail ──────────────────────────────────────────────

export async function getPurchasesDayDetail(idDate: number): Promise<PurchasesDetailDTO> {
  const header = await getDateHeader(idDate)

  const [regularRows, bulkRows] = await Promise.all([
    client.execute({
      sql: `SELECT p.IDPurchase, p.IDD, p.Purch_Amount, p.Discount, p.Purch_Paid, p.Vat_Amount,
                   p.FOCAmount, p.Purch_Exp, p.Purch_ExpPaid, p.Purch_Debit, p.Final_Amount, p.Lock, p.Returned, p.Finalized, p.Pay, p.Bill_No,
                   COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS SupplierName
            FROM Sale_Purchase p
            LEFT JOIN Com_Supplier s ON p.IDSupplier = s.IDSupplier
            WHERE p.IDD = ?`,
      args: [idDate],
    }),
    client.execute({
      sql: `SELECT p.IDPurchase, p.IDD, p.TAM, p.Discount, p.Paid, p.VAT, p.VAmount, p.Lock,
                   COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS SupplierName
            FROM Purch_Bulk_Purchase p
            LEFT JOIN Com_Supplier s ON p.IDSupplier = s.IDSupplier
            WHERE p.IDD = ?`,
      args: [idDate],
    }),
  ])

  const items: PurchItemDTO[] = [
    ...(regularRows.rows ?? []).map((r: Record<string, unknown>) => ({
      type: 'purchase' as const,
      id: toNumber(r.IDPurchase),
      idd: toNumber(r.IDD),
      supplierName: String(r.SupplierName ?? ''),
      amount: toNumber(r.Purch_Amount) - toNumber(r.Discount),
      discount: toNumber(r.Discount),
      paid: toNumber(r.Purch_Paid),
      vat: 0,
      vAmount: toNumber(r.Vat_Amount),
      focAmount: toNumber(r.FOCAmount),
      exp: toNumber(r.Purch_Exp),
      expPaid: toNumber(r.Purch_ExpPaid),
      finalized: toNumber(r.Lock),
    })),
    ...(bulkRows.rows ?? []).map((r: Record<string, unknown>) => ({
      type: 'bulk' as const,
      id: toNumber(r.IDPurchase),
      idd: toNumber(r.IDD),
      supplierName: String(r.SupplierName ?? ''),
      amount: toNumber(r.TAM) - toNumber(r.Discount),
      discount: toNumber(r.Discount),
      paid: toNumber(r.Paid),
      vat: toNumber(r.VAT),
      vAmount: toNumber(r.VAmount),
      focAmount: 0,
      exp: 0,
      expPaid: 0,
      finalized: toNumber(r.Lock),
    })),
  ]

  return { ...header, items }
}

// ────────────────────────────────────────────────────────────────────
//  SALE_PURCHASE HANDLERS
// ────────────────────────────────────────────────────────────────────

function mapRowToPurchaseDetailDTO(row: Record<string, unknown>): PurchaseDetailDTO {
  return {
    idPurchase: toNumber(row.IDPurchase),
    idd: toNumber(row.IDD),
    iddFormatted: formatDate(toNumber(row.IDD)),
    idPaid: toNumber(row.IDPaid),
    idLogin: toNumber(row.IDLogin),
    loginName: String(row.LoginName ?? ''),
    idCashier: toNumber(row.IDCashier),
    cashierName: String(row.CashierName ?? ''),
    idSupplier: toNumber(row.IDSupplier),
    supplierName: String(row.SupplierName ?? ''),
    idProducer: toNumber(row.IDProducer),
    idDirector: toNumber(row.IDDirector),
    idExecutor: toNumber(row.IDExecutor),
    idHelper: toNumber(row.IDHelper),
    billNo: row.Bill_No != null ? String(row.Bill_No) : null,
    purchAmount: toNumber(row.Purch_Amount),
    vatAmount: toNumber(row.Vat_Amount),
    discount: toNumber(row.Discount),
    finalAmount: toNumber(row.Final_Amount),
    purchPaid: toNumber(row.Purch_Paid),
    purchDebit: toNumber(row.Purch_Debit),
    purchExp: toNumber(row.Purch_Exp),
    purchExpPaid: toNumber(row.Purch_ExpPaid),
    focAmount: toNumber(row.FOCAmount),
    lock: toNumber(row.Lock),
    returned: toNumber(row.Returned),
    finalized: toNumber(row.Finalized),
    pay: toNumber(row.Pay),
  }
}

export async function getPurchaseDetail(idPurchase: number): Promise<PurchaseDetailDTO> {
  const result = await client.execute({
    sql: `SELECT p.*, COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS SupplierName,
                 l.username AS LoginName, cs.username AS CashierName
          FROM Sale_Purchase p
          LEFT JOIN Com_Supplier s ON p.IDSupplier = s.IDSupplier
          LEFT JOIN \`Auth_User\` l ON p.IDLogin = l.IDUser
          LEFT JOIN \`Auth_User\` cs ON p.IDCashier = cs.IDUser
          WHERE p.IDPurchase = ?`,
    args: [idPurchase],
  })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Purchase ${idPurchase} not found`)
  return mapRowToPurchaseDetailDTO(row)
}

export async function updatePurchase(idPurchase: number, input: UpdatePurchaseInput): Promise<PurchaseDetailDTO> {
  const sets: string[] = []
  const args: unknown[] = []

  if (input.idd !== undefined) { sets.push('IDD = ?'); args.push(input.idd) }
  if (input.idPaid !== undefined) { sets.push('IDPaid = ?'); args.push(input.idPaid) }
  if (input.idSupplier !== undefined) { sets.push('IDSupplier = ?'); args.push(input.idSupplier) }
  if (input.idLogin !== undefined) { sets.push('IDLogin = ?'); args.push(input.idLogin) }
  if (input.idCashier !== undefined) { sets.push('IDCashier = ?'); args.push(input.idCashier) }
  if (input.idProducer !== undefined) { sets.push('IDProducer = ?'); args.push(input.idProducer) }
  if (input.idDirector !== undefined) { sets.push('IDDirector = ?'); args.push(input.idDirector) }
  if (input.idExecutor !== undefined) { sets.push('IDExecutor = ?'); args.push(input.idExecutor) }
  if (input.idHelper !== undefined) { sets.push('IDHelper = ?'); args.push(input.idHelper) }
  if (input.billNo !== undefined) { sets.push('Bill_No = ?'); args.push(input.billNo) }
  if (input.purchAmount !== undefined) { sets.push('Purch_Amount = ?'); args.push(input.purchAmount) }
  if (input.vatAmount !== undefined) { sets.push('Vat_Amount = ?'); args.push(input.vatAmount) }
  if (input.discount !== undefined) { sets.push('Discount = ?'); args.push(input.discount) }
  if (input.finalAmount !== undefined) { sets.push('Final_Amount = ?'); args.push(input.finalAmount) }
  if (input.purchPaid !== undefined) { sets.push('Purch_Paid = ?'); args.push(input.purchPaid) }
  if (input.purchDebit !== undefined) { sets.push('Purch_Debit = ?'); args.push(input.purchDebit) }
  if (input.purchExp !== undefined) { sets.push('Purch_Exp = ?'); args.push(input.purchExp) }
  if (input.purchExpPaid !== undefined) { sets.push('Purch_ExpPaid = ?'); args.push(input.purchExpPaid) }
  if (input.focAmount !== undefined) { sets.push('FOCAmount = ?'); args.push(input.focAmount) }
  if (input.lock !== undefined) { sets.push('Lock = ?'); args.push(input.lock) }
  if (input.returned !== undefined) { sets.push('Returned = ?'); args.push(input.returned) }
  if (input.finalized !== undefined) { sets.push('Finalized = ?'); args.push(input.finalized) }
  if (input.pay !== undefined) { sets.push('Pay = ?'); args.push(input.pay) }

  if (sets.length === 0) return getPurchaseDetail(idPurchase)

  args.push(idPurchase)
  await client.execute({ sql: `UPDATE Sale_Purchase SET ${sets.join(', ')} WHERE IDPurchase = ?`, args })

  return getPurchaseDetail(idPurchase)
}

// ── Sale_PurchaseSub CRUD ──────

function mapRowToPurchaseSubDTO(row: Record<string, unknown>): PurchaseSubDetailDTO {
  return {
    idPurchaseSub: toNumber(row.IDPurchaseSub),
    idPurchase: toNumber(row.IDPurchase),
    idProduct: toNumber(row.IDProduct),
    productName: String(row.ProductName ?? ''),
    qtyBox: toNumber(row.Qty_Box),
    qtyUnit: toNumber(row.Qty_Unit),
    rateBox: toNumber(row.Rate_Box),
    amountSub: toNumber(row.AmountSub),
    discountSub: toNumber(row.DiscountSub),
    vatSub: toNumber(row.VatSub),
    vAmountSub: toNumber(row.VAmountSub),
    tAmountSub: row.TAmountSub != null ? toNumber(row.TAmountSub) : null,
    focAmountSub: row.FOCAmountSub != null ? toNumber(row.FOCAmountSub) : null,
    type: row.Type != null ? String(row.Type) : null,
    idSupplier: row.IDSupplier != null ? toNumber(row.IDSupplier) : null,
    pRate: toNumber(row.P_Rate),
    sRate: toNumber(row.S_Rate),
    bQty: toNumber(row.B_Qty),
    bsRate: toNumber(row.BS_Rate),
    rQty: toNumber(row.R_Qty),
    rsRate: toNumber(row.RS_Rate),
    retQty: toNumber(row.Ret_Qty),
    foc: toNumber(row.FOC),
  }
}

export async function getPurchaseSubs(idPurchase: number): Promise<PurchaseSubDetailDTO[]> {
  const result = await client.execute({
    sql: `SELECT s.*, COALESCE(p.Code, p.Model) AS ProductName
          FROM Sale_PurchaseSub s
          LEFT JOIN Prod_Product p ON s.IDProduct = p.IDProduct
          WHERE s.IDPurchase = ?
          ORDER BY s.IDPurchaseSub`,
    args: [idPurchase],
  })
  return (result.rows ?? []).map(mapRowToPurchaseSubDTO)
}

export async function createPurchaseSub(input: CreatePurchaseSubInput): Promise<PurchaseSubDetailDTO> {
  const result = await client.execute({
    sql: `INSERT INTO Sale_PurchaseSub (IDPurchase, IDProduct, Qty_Box, Qty_Unit, Rate_Box, AmountSub, DiscountSub, VatSub, VAmountSub, TAmountSub, FOCAmountSub, Type, IDSupplier, P_Rate, S_Rate, B_Qty, BS_Rate, R_Qty, RS_Rate, Ret_Qty, FOC)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      input.idPurchase, input.idProduct,
      input.qtyBox ?? 0, input.qtyUnit ?? 0, input.rateBox ?? 0,
      input.amountSub ?? 0, input.discountSub ?? 0, input.vatSub ?? 0,
      input.vAmountSub ?? 0, input.tAmountSub ?? null, input.focAmountSub ?? null,
      input.type ?? null, input.idSupplier ?? null,
      input.pRate ?? 0, input.sRate ?? 0,
      input.bQty ?? 0, input.bsRate ?? 0,
      input.rQty ?? 0, input.rsRate ?? 0,
      input.retQty ?? 0, input.foc ?? 0,
    ],
  })
  const id = toNumber(result.lastRowId ?? 0)
  const rows = await getPurchaseSubs(input.idPurchase)
  const created = rows.find((r) => r.idPurchaseSub === id)
  if (!created) throw new Error('Failed to create purchase sub')
  return created
}

export async function updatePurchaseSub(id: number, input: UpdatePurchaseSubInput): Promise<PurchaseSubDetailDTO> {
  const sets: string[] = []
  const args: unknown[] = []

  if (input.idProduct !== undefined) { sets.push('IDProduct = ?'); args.push(input.idProduct) }
  if (input.qtyBox !== undefined) { sets.push('Qty_Box = ?'); args.push(input.qtyBox) }
  if (input.qtyUnit !== undefined) { sets.push('Qty_Unit = ?'); args.push(input.qtyUnit) }
  if (input.rateBox !== undefined) { sets.push('Rate_Box = ?'); args.push(input.rateBox) }
  if (input.amountSub !== undefined) { sets.push('AmountSub = ?'); args.push(input.amountSub) }
  if (input.discountSub !== undefined) { sets.push('DiscountSub = ?'); args.push(input.discountSub) }
  if (input.vatSub !== undefined) { sets.push('VatSub = ?'); args.push(input.vatSub) }
  if (input.vAmountSub !== undefined) { sets.push('VAmountSub = ?'); args.push(input.vAmountSub) }
  if (input.tAmountSub !== undefined) { sets.push('TAmountSub = ?'); args.push(input.tAmountSub) }
  if (input.focAmountSub !== undefined) { sets.push('FOCAmountSub = ?'); args.push(input.focAmountSub) }
  if (input.type !== undefined) { sets.push('Type = ?'); args.push(input.type) }
  if (input.idSupplier !== undefined) { sets.push('IDSupplier = ?'); args.push(input.idSupplier) }
  if (input.pRate !== undefined) { sets.push('P_Rate = ?'); args.push(input.pRate) }
  if (input.sRate !== undefined) { sets.push('S_Rate = ?'); args.push(input.sRate) }
  if (input.bQty !== undefined) { sets.push('B_Qty = ?'); args.push(input.bQty) }
  if (input.bsRate !== undefined) { sets.push('BS_Rate = ?'); args.push(input.bsRate) }
  if (input.rQty !== undefined) { sets.push('R_Qty = ?'); args.push(input.rQty) }
  if (input.rsRate !== undefined) { sets.push('RS_Rate = ?'); args.push(input.rsRate) }
  if (input.retQty !== undefined) { sets.push('Ret_Qty = ?'); args.push(input.retQty) }
  if (input.foc !== undefined) { sets.push('FOC = ?'); args.push(input.foc) }

  if (sets.length === 0) {
    const result = await client.execute({ sql: 'SELECT * FROM Sale_PurchaseSub WHERE IDPurchaseSub = ?', args: [id] })
    const row = result.rows?.[0]
    if (!row) throw new Error(`Purchase sub ${id} not found`)
    return mapRowToPurchaseSubDTO(row)
  }

  args.push(id)
  await client.execute({ sql: `UPDATE Sale_PurchaseSub SET ${sets.join(', ')} WHERE IDPurchaseSub = ?`, args })

  const result = await client.execute({ sql: `SELECT s.*, COALESCE(p.Code, p.Model) AS ProductName FROM Sale_PurchaseSub s LEFT JOIN Prod_Product p ON s.IDProduct = p.IDProduct WHERE s.IDPurchaseSub = ?`, args: [id] })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Purchase sub ${id} not found after update`)
  return mapRowToPurchaseSubDTO(row)
}

export async function deletePurchaseSub(id: number): Promise<void> {
  await client.execute({ sql: 'DELETE FROM Sale_PurchaseSub WHERE IDPurchaseSub = ?', args: [id] })
}

// ── Sale_PurchExp CRUD ──────

function mapRowToPurchaseExpenseDTO(row: Record<string, unknown>): PurchaseExpenseDTO {
  return {
    idPurchExpense: toNumber(row.IDPurchExpense),
    idPurchase: toNumber(row.IDPurchase),
    idd: toNumber(row.IDD),
    idPaid: toNumber(row.IDPaid),
    idLogin: toNumber(row.IDLogin),
    idCashier: toNumber(row.IDCashier),
    idSupplier: toNumber(row.IDSupplier),
    supplierName: row.SupplierName != null ? String(row.SupplierName) : null,
    expDescription: row.ExpDescription != null ? String(row.ExpDescription) : null,
    purchExp: toNumber(row.Purch_Exp),
    purchExpPaid: toNumber(row.Purch_ExpPaid),
  }
}

export async function getPurchaseExpenses(idPurchase: number): Promise<PurchaseExpenseDTO[]> {
  const result = await client.execute({
    sql: `SELECT e.*, COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS SupplierName
          FROM Sale_PurchExp e
          LEFT JOIN Com_Supplier s ON e.IDSupplier = s.IDSupplier
          WHERE e.IDPurchase = ? ORDER BY e.IDPurchExpense`,
    args: [idPurchase],
  })
  return (result.rows ?? []).map(mapRowToPurchaseExpenseDTO)
}

export async function createPurchaseExpense(input: CreatePurchaseExpenseInput): Promise<PurchaseExpenseDTO> {
  const result = await client.execute({
    sql: `INSERT INTO Sale_PurchExp (IDPurchase, IDD, IDPaid, IDLogin, IDCashier, IDSupplier, ExpDescription, Purch_Exp, Purch_ExpPaid)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [input.idPurchase, input.idd, input.idPaid, input.idLogin ?? 0, input.idCashier ?? 10, input.idSupplier, input.expDescription ?? null, input.purchExp ?? 0, input.purchExpPaid ?? 0],
  })
  const id = toNumber(result.lastRowId ?? 0)
  const next = await client.execute({ sql: `SELECT e.*, COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS SupplierName FROM Sale_PurchExp e LEFT JOIN Com_Supplier s ON e.IDSupplier = s.IDSupplier WHERE e.IDPurchExpense = ?`, args: [id] })
  const row = next.rows?.[0]
  if (!row) throw new Error('Failed to create purchase expense')
  return mapRowToPurchaseExpenseDTO(row)
}

export async function updatePurchaseExpense(id: number, input: UpdatePurchaseExpenseInput): Promise<PurchaseExpenseDTO> {
  const sets: string[] = []
  const args: unknown[] = []
  if (input.idd !== undefined) { sets.push('IDD = ?'); args.push(input.idd) }
  if (input.idPaid !== undefined) { sets.push('IDPaid = ?'); args.push(input.idPaid) }
  if (input.idLogin !== undefined) { sets.push('IDLogin = ?'); args.push(input.idLogin) }
  if (input.idCashier !== undefined) { sets.push('IDCashier = ?'); args.push(input.idCashier) }
  if (input.idSupplier !== undefined) { sets.push('IDSupplier = ?'); args.push(input.idSupplier) }
  if (input.expDescription !== undefined) { sets.push('ExpDescription = ?'); args.push(input.expDescription) }
  if (input.purchExp !== undefined) { sets.push('Purch_Exp = ?'); args.push(input.purchExp) }
  if (input.purchExpPaid !== undefined) { sets.push('Purch_ExpPaid = ?'); args.push(input.purchExpPaid) }
  if (sets.length === 0) {
    const result = await client.execute({ sql: `SELECT e.*, COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS SupplierName FROM Sale_PurchExp e LEFT JOIN Com_Supplier s ON e.IDSupplier = s.IDSupplier WHERE e.IDPurchExpense = ?`, args: [id] })
    const row = result.rows?.[0]
    if (!row) throw new Error(`Purchase expense ${id} not found`)
    return mapRowToPurchaseExpenseDTO(row)
  }
  args.push(id)
  await client.execute({ sql: `UPDATE Sale_PurchExp SET ${sets.join(', ')} WHERE IDPurchExpense = ?`, args })
  const result = await client.execute({ sql: `SELECT e.*, COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS SupplierName FROM Sale_PurchExp e LEFT JOIN Com_Supplier s ON e.IDSupplier = s.IDSupplier WHERE e.IDPurchExpense = ?`, args: [id] })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Purchase expense ${id} not found after update`)
  return mapRowToPurchaseExpenseDTO(row)
}

export async function deletePurchaseExpense(id: number): Promise<void> {
  await client.execute({ sql: 'DELETE FROM Sale_PurchExp WHERE IDPurchExpense = ?', args: [id] })
}

// ── Sale_PurchExpCash (append-only log) ──────

function mapRowToPurchExpCashDTO(row: Record<string, unknown>): PurchExpCashDTO {
  return {
    idPurchCash: toNumber(row.IDPurchCash),
    idPurchExpense: toNumber(row.IDPurchExpense),
    idd: toNumber(row.IDD),
    idUpdate: toNumber(row.IDUpdate),
    idPaid: toNumber(row.IDPaid),
    idLogin: toNumber(row.IDLogin),
    idCashier: toNumber(row.IDCashier),
    purchExpPaid: toNumber(row.Purch_ExpPaid),
  }
}

export async function getPurchExpCash(idPurchase: number): Promise<PurchExpCashDTO[]> {
  const result = await client.execute({
    sql: `SELECT ec.* FROM Sale_PurchExpCash ec
          JOIN Sale_PurchExp e ON ec.IDPurchExpense = e.IDPurchExpense
          WHERE e.IDPurchase = ? ORDER BY ec.IDPurchCash`,
    args: [idPurchase],
  })
  return (result.rows ?? []).map(mapRowToPurchExpCashDTO)
}

// ── Sale_PurchPayment CRUD ──────

function mapRowToPurchasePaymentDTO(row: Record<string, unknown>): PurchasePaymentDTO {
  return {
    idPurchPayment: toNumber(row.IDPurchPayment),
    idPurchase: toNumber(row.IDPurchase),
    idd: toNumber(row.IDD),
    idPaid: toNumber(row.IDPaid),
    idLogin: toNumber(row.IDLogin),
    idCashier: toNumber(row.IDCashier),
    paymentDate: toNumber(row.PaymentDate),
    paymentAmount: toNumber(row.PaymentAmount),
    paymentType: row.PaymentType != null ? String(row.PaymentType) : null,
    description: row.Description != null ? String(row.Description) : null,
    paid: toNumber(row.Paid),
  }
}

export async function getPurchasePayments(idPurchase: number): Promise<PurchasePaymentDTO[]> {
  const result = await client.execute({
    sql: 'SELECT * FROM Sale_PurchPayment WHERE IDPurchase = ? ORDER BY IDPurchPayment',
    args: [idPurchase],
  })
  return (result.rows ?? []).map(mapRowToPurchasePaymentDTO)
}

export async function createPurchasePayment(input: CreatePurchasePaymentInput): Promise<PurchasePaymentDTO> {
  const result = await client.execute({
    sql: `INSERT INTO Sale_PurchPayment (IDPurchase, IDD, IDPaid, IDLogin, IDCashier, PaymentDate, PaymentAmount, PaymentType, Description, Paid)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [input.idPurchase, input.idd, input.idPaid, input.idLogin ?? 0, input.idCashier ?? 10, input.paymentDate ?? 0, input.paymentAmount ?? 0, input.paymentType ?? 'Cash', input.description ?? '_', input.paid ?? 0],
  })
  const id = toNumber(result.lastRowId ?? 0)
  const next = await client.execute({ sql: 'SELECT * FROM Sale_PurchPayment WHERE IDPurchPayment = ?', args: [id] })
  const row = next.rows?.[0]
  if (!row) throw new Error('Failed to create purchase payment')
  return mapRowToPurchasePaymentDTO(row)
}

export async function updatePurchasePayment(id: number, input: UpdatePurchasePaymentInput): Promise<PurchasePaymentDTO> {
  const sets: string[] = []
  const args: unknown[] = []
  if (input.idd !== undefined) { sets.push('IDD = ?'); args.push(input.idd) }
  if (input.idPaid !== undefined) { sets.push('IDPaid = ?'); args.push(input.idPaid) }
  if (input.idLogin !== undefined) { sets.push('IDLogin = ?'); args.push(input.idLogin) }
  if (input.idCashier !== undefined) { sets.push('IDCashier = ?'); args.push(input.idCashier) }
  if (input.paymentDate !== undefined) { sets.push('PaymentDate = ?'); args.push(input.paymentDate) }
  if (input.paymentAmount !== undefined) { sets.push('PaymentAmount = ?'); args.push(input.paymentAmount) }
  if (input.paymentType !== undefined) { sets.push('PaymentType = ?'); args.push(input.paymentType) }
  if (input.description !== undefined) { sets.push('Description = ?'); args.push(input.description) }
  if (input.paid !== undefined) { sets.push('Paid = ?'); args.push(input.paid) }
  if (sets.length === 0) {
    const result = await client.execute({ sql: 'SELECT * FROM Sale_PurchPayment WHERE IDPurchPayment = ?', args: [id] })
    const row = result.rows?.[0]
    if (!row) throw new Error(`Purchase payment ${id} not found`)
    return mapRowToPurchasePaymentDTO(row)
  }
  args.push(id)
  await client.execute({ sql: `UPDATE Sale_PurchPayment SET ${sets.join(', ')} WHERE IDPurchPayment = ?`, args })
  const result = await client.execute({ sql: 'SELECT * FROM Sale_PurchPayment WHERE IDPurchPayment = ?', args: [id] })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Purchase payment ${id} not found after update`)
  return mapRowToPurchasePaymentDTO(row)
}

export async function deletePurchasePayment(id: number): Promise<void> {
  await client.execute({ sql: 'DELETE FROM Sale_PurchPayment WHERE IDPurchPayment = ?', args: [id] })
}

// ── Sale_PurchPaymentCash (append-only log, per-payment) ──────

function mapRowToPurchaseCashDTO(row: Record<string, unknown>): PurchaseCashDTO {
  return {
    idPurchCash: toNumber(row.IDPurchCash),
    idPurchPayment: toNumber(row.IDPurchPayment),
    idd: toNumber(row.IDD),
    idUpdate: toNumber(row.IDUpdate),
    idPaid: toNumber(row.IDPaid),
    idLogin: toNumber(row.IDLogin),
    idCashier: toNumber(row.IDCashier),
    purchPaid: toNumber(row.Purch_Paid),
  }
}

export async function getPurchaseCash(idPurchase: number): Promise<PurchaseCashDTO[]> {
  const result = await client.execute({
    sql: `SELECT c.* FROM Sale_PurchPaymentCash c
          JOIN Sale_PurchPayment p ON c.IDPurchPayment = p.IDPurchPayment
          WHERE p.IDPurchase = ? ORDER BY c.IDPurchCash`,
    args: [idPurchase],
  })
  return (result.rows ?? []).map(mapRowToPurchaseCashDTO)
}

export async function createPurchaseCash(input: CreatePurchaseCashInput): Promise<PurchaseCashDTO> {
  // Sale_PurchPaymentCash is append-only log — normally populated by Sale_PurchPayment triggers, not directly
  const result = await client.execute({
    sql: `INSERT INTO Sale_PurchPaymentCash (IDPurchPayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Purch_Paid)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [input.idPurchPayment, input.idd, Date.now(), input.idPaid, input.idLogin, input.idCashier, input.purchPaid ?? 0],
  })
  const id = toNumber(result.lastRowId ?? 0)
  const next = await client.execute({ sql: 'SELECT * FROM Sale_PurchPaymentCash WHERE IDPurchCash = ?', args: [id] })
  const row = next.rows?.[0]
  if (!row) throw new Error('Failed to create purchase cash')
  return mapRowToPurchaseCashDTO(row)
}

export async function updatePurchaseCash(id: number, input: UpdatePurchaseCashInput): Promise<PurchaseCashDTO> {
  const sets: string[] = []
  const args: unknown[] = []
  if (input.purchPaid !== undefined) { sets.push('Purch_Paid = ?'); args.push(input.purchPaid) }
  if (sets.length === 0) {
    const result = await client.execute({ sql: 'SELECT * FROM Sale_PurchPaymentCash WHERE IDPurchCash = ?', args: [id] })
    const row = result.rows?.[0]
    if (!row) throw new Error(`Purchase cash ${id} not found`)
    return mapRowToPurchaseCashDTO(row)
  }
  args.push(id)
  await client.execute({ sql: `UPDATE Sale_PurchPaymentCash SET ${sets.join(', ')} WHERE IDPurchCash = ?`, args })
  const result = await client.execute({ sql: 'SELECT * FROM Sale_PurchPaymentCash WHERE IDPurchCash = ?', args: [id] })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Purchase cash ${id} not found after update`)
  return mapRowToPurchaseCashDTO(row)
}

export async function deletePurchaseCash(id: number): Promise<void> {
  await client.execute({ sql: 'DELETE FROM Sale_PurchPaymentCash WHERE IDPurchCash = ?', args: [id] })
}

// ────────────────────────────────────────────────────────────────────
//  PURCH_BULK_PURCHASE HANDLERS
// ────────────────────────────────────────────────────────────────────

function mapRowToPurchaseBulkDetailDTO(row: Record<string, unknown>): PurchaseBulkDetailDTO {
  return {
    idPurchase: toNumber(row.IDPurchase),
    idd: toNumber(row.IDD),
    iddFormatted: formatDate(toNumber(row.IDD)),
    idLogin: toNumber(row.IDLogin),
    loginName: String(row.LoginName ?? ''),
    idCashier: toNumber(row.IDCashier),
    cashierName: String(row.CashierName ?? ''),
    idSupplier: toNumber(row.IDSupplier),
    supplierName: String(row.SupplierName ?? ''),
    billNo: row.Bill_No != null ? String(row.Bill_No) : null,
    tam: toNumber(row.TAM),
    discount: toNumber(row.Discount),
    paid: toNumber(row.Paid),
    vat: toNumber(row.VAT),
    vAmount: toNumber(row.VAmount),
    finalized: toNumber(row.Lock),
    pending: toNumber(row.Pending),
    return_: toNumber(row.Return),
    pay: toNumber(row.Pay),
    balance: toNumber(row.Balance),
  }
}

export async function getPurchaseBulkDetail(idPurchase: number): Promise<PurchaseBulkDetailDTO> {
  const result = await client.execute({
    sql: `SELECT p.*, COALESCE(s.SupplierName, s.FirstName || ' ' || COALESCE(s.LastName, '')) AS SupplierName,
                 l.username AS LoginName, cs.username AS CashierName
          FROM Purch_Bulk_Purchase p
          LEFT JOIN Com_Supplier s ON p.IDSupplier = s.IDSupplier
          LEFT JOIN \`Auth_User\` l ON p.IDLogin = l.IDUser
          LEFT JOIN \`Auth_User\` cs ON p.IDCashier = cs.IDUser
          WHERE p.IDPurchase = ?`,
    args: [idPurchase],
  })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Bulk purchase ${idPurchase} not found`)
  return mapRowToPurchaseBulkDetailDTO(row)
}

export async function updatePurchaseBulk(idPurchase: number, input: UpdatePurchaseBulkInput): Promise<PurchaseBulkDetailDTO> {
  const sets: string[] = []
  const args: unknown[] = []

  if (input.idd !== undefined) { sets.push('IDD = ?'); args.push(input.idd) }
  if (input.idSupplier !== undefined) { sets.push('IDSupplier = ?'); args.push(input.idSupplier) }
  if (input.tam !== undefined) { sets.push('TAM = ?'); args.push(input.tam) }
  if (input.discount !== undefined) { sets.push('Discount = ?'); args.push(input.discount) }
  if (input.paid !== undefined) { sets.push('Paid = ?'); args.push(input.paid) }
  if (input.vat !== undefined) { sets.push('VAT = ?'); args.push(input.vat) }
  if (input.vAmount !== undefined) { sets.push('VAmount = ?'); args.push(input.vAmount) }
  if (input.finalized !== undefined) { sets.push('Lock = ?'); args.push(input.finalized) }

  if (sets.length === 0) return getPurchaseBulkDetail(idPurchase)

  args.push(idPurchase)
  await client.execute({ sql: `UPDATE Purch_Bulk_Purchase SET ${sets.join(', ')} WHERE IDPurchase = ?`, args })

  return getPurchaseBulkDetail(idPurchase)
}

// ── Purch_Bulk_PurchaseSub CRUD ──────

function mapRowToPurchaseBulkSubDTO(row: Record<string, unknown>): PurchaseBulkSubDetailDTO {
  return {
    idPurchaseSub: toNumber(row.IDPurchaseSub),
    idPurchase: toNumber(row.IDPurchase),
    idBulkProduct: toNumber(row.IDBProduct),
    bulkProductName: String(row.BulkProductName ?? ''),
    qtyBox: toNumber(row.Qty_Box),
    qtyUnit: toNumber(row.Qty_Unit),
    rateBox: toNumber(row.Rate_Box),
    amount: toNumber(row.Amount),
    discount: toNumber(row.Discount),
    vat: toNumber(row.VAT),
    vAmountSub: toNumber(row.VAmountSub),
    type: row.Type != null ? String(row.Type) : null,
    idSupplier: row.IDSupplier != null ? toNumber(row.IDSupplier) : null,
    pRate: toNumber(row.P_Rate),
    sRate: toNumber(row.S_Rate),
    bQty: toNumber(row.B_Qty),
    bsRate: toNumber(row.BS_Rate),
    rQty: toNumber(row.R_Qty),
    rsRate: toNumber(row.RS_Rate),
    retQty: toNumber(row.Ret_Qty),
    pVAmountSub: toNumber(row.PVAmountSub),
  }
}

export async function getPurchaseBulkSubs(idPurchase: number): Promise<PurchaseBulkSubDetailDTO[]> {
  const result = await client.execute({
    sql: `SELECT s.*, COALESCE(bp.Product, bp.Product || '') AS BulkProductName
          FROM Purch_Bulk_PurchaseSub s
          LEFT JOIN Bulk_ProdProduct bp ON s.IDBProduct = bp.IDBProduct
          WHERE s.IDPurchase = ?
          ORDER BY s.IDPurchaseSub`,
    args: [idPurchase],
  })
  return (result.rows ?? []).map(mapRowToPurchaseBulkSubDTO)
}

export async function createPurchaseBulkSub(input: CreatePurchaseBulkSubInput): Promise<PurchaseBulkSubDetailDTO> {
  const result = await client.execute({
    sql: `INSERT INTO Purch_Bulk_PurchaseSub (IDPurchase, IDBProduct, Qty_Box, Qty_Unit, Rate_Box, Amount, Discount, VAT, VAmountSub, Type, IDSupplier, P_Rate, S_Rate, B_Qty, BS_Rate, R_Qty, RS_Rate, Ret_Qty)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      input.idPurchase, input.idBulkProduct,
      input.qtyBox ?? null, input.qtyUnit ?? null, input.rateBox ?? 0,
      input.amount ?? 0, input.discount ?? null, input.vat ?? null,
      input.vAmountSub ?? null,
      input.type ?? null, input.idSupplier ?? null,
      input.pRate ?? 0, input.sRate ?? 0,
      input.bQty ?? 0, input.bsRate ?? 0,
      input.rQty ?? 0, input.rsRate ?? 0,
      input.retQty ?? 0,
    ],
  })
  const id = toNumber(result.lastRowId ?? 0)
  const rows = await getPurchaseBulkSubs(input.idPurchase)
  const created = rows.find((r) => r.idPurchaseSub === id)
  if (!created) throw new Error('Failed to create purchase bulk sub')
  return created
}

export async function updatePurchaseBulkSub(id: number, input: UpdatePurchaseBulkSubInput): Promise<PurchaseBulkSubDetailDTO> {
  const sets: string[] = []
  const args: unknown[] = []

  if (input.idBulkProduct !== undefined) { sets.push('IDBProduct = ?'); args.push(input.idBulkProduct) }
  if (input.qtyBox !== undefined) { sets.push('Qty_Box = ?'); args.push(input.qtyBox) }
  if (input.qtyUnit !== undefined) { sets.push('Qty_Unit = ?'); args.push(input.qtyUnit) }
  if (input.rateBox !== undefined) { sets.push('Rate_Box = ?'); args.push(input.rateBox) }
  if (input.amount !== undefined) { sets.push('Amount = ?'); args.push(input.amount) }
  if (input.discount !== undefined) { sets.push('Discount = ?'); args.push(input.discount) }
  if (input.vat !== undefined) { sets.push('VAT = ?'); args.push(input.vat) }
  if (input.vAmountSub !== undefined) { sets.push('VAmountSub = ?'); args.push(input.vAmountSub) }
  if (input.type !== undefined) { sets.push('Type = ?'); args.push(input.type) }
  if (input.idSupplier !== undefined) { sets.push('IDSupplier = ?'); args.push(input.idSupplier) }
  if (input.pRate !== undefined) { sets.push('P_Rate = ?'); args.push(input.pRate) }
  if (input.sRate !== undefined) { sets.push('S_Rate = ?'); args.push(input.sRate) }
  if (input.bQty !== undefined) { sets.push('B_Qty = ?'); args.push(input.bQty) }
  if (input.bsRate !== undefined) { sets.push('BS_Rate = ?'); args.push(input.bsRate) }
  if (input.rQty !== undefined) { sets.push('R_Qty = ?'); args.push(input.rQty) }
  if (input.rsRate !== undefined) { sets.push('RS_Rate = ?'); args.push(input.rsRate) }
  if (input.retQty !== undefined) { sets.push('Ret_Qty = ?'); args.push(input.retQty) }

  if (sets.length === 0) {
    const result = await client.execute({ sql: `SELECT s.*, COALESCE(bp.Product, bp.Product || '') AS BulkProductName FROM Purch_Bulk_PurchaseSub s LEFT JOIN Bulk_ProdProduct bp ON s.IDBProduct = bp.IDBProduct WHERE s.IDPurchaseSub = ?`, args: [id] })
    const row = result.rows?.[0]
    if (!row) throw new Error(`Purchase bulk sub ${id} not found`)
    return mapRowToPurchaseBulkSubDTO(row)
  }

  args.push(id)
  await client.execute({ sql: `UPDATE Purch_Bulk_PurchaseSub SET ${sets.join(', ')} WHERE IDPurchaseSub = ?`, args })

  const result = await client.execute({ sql: `SELECT s.*, COALESCE(bp.Product, bp.Product || '') AS BulkProductName FROM Purch_Bulk_PurchaseSub s LEFT JOIN Bulk_ProdProduct bp ON s.IDBProduct = bp.IDBProduct WHERE s.IDPurchaseSub = ?`, args: [id] })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Purchase bulk sub ${id} not found after update`)
  return mapRowToPurchaseBulkSubDTO(row)
}

export async function deletePurchaseBulkSub(id: number): Promise<void> {
  await client.execute({ sql: 'DELETE FROM Purch_Bulk_PurchaseSub WHERE IDPurchaseSub = ?', args: [id] })
}

// ── Purch_Bulk_Cash CRUD ──────

function mapRowToPurchaseBulkCashDTO(row: Record<string, unknown>): PurchaseBulkCashDTO {
  return {
    idPurchaseCash: toNumber(row.IDPurchaseCash),
    idPurchase: toNumber(row.IDPurchase),
    idLogin: toNumber(row.IDLogin),
    idCashier: toNumber(row.IDCashier),
    idPaid: toNumber(row.IDPaid),
    purchasedPaid: toNumber(row.Purch_Paid),
  }
}

export async function getPurchaseBulkCash(idPurchase: number): Promise<PurchaseBulkCashDTO[]> {
  const result = await client.execute({
    sql: 'SELECT * FROM Purch_Bulk_Cash WHERE IDPurchase = ? ORDER BY IDPurchaseCash',
    args: [idPurchase],
  })
  return (result.rows ?? []).map(mapRowToPurchaseBulkCashDTO)
}

export async function createPurchaseBulkCash(input: CreatePurchaseBulkCashInput): Promise<PurchaseBulkCashDTO> {
  const result = await client.execute({
    sql: 'INSERT INTO Purch_Bulk_Cash (IDPurchase, IDLogin, IDCashier, IDPaid, Purch_Paid) VALUES (?, ?, ?, ?, ?)',
    args: [input.idPurchase, input.idLogin, input.idCashier, input.idPaid ?? null, input.purchasedPaid ?? 0],
  })
  const id = toNumber(result.lastRowId ?? 0)
  const next = await client.execute({ sql: 'SELECT * FROM Purch_Bulk_Cash WHERE IDPurchaseCash = ?', args: [id] })
  const row = next.rows?.[0]
  if (!row) throw new Error('Failed to create purchase bulk cash')
  return mapRowToPurchaseBulkCashDTO(row)
}

export async function updatePurchaseBulkCash(id: number, input: UpdatePurchaseBulkCashInput): Promise<PurchaseBulkCashDTO> {
  const sets: string[] = []
  const args: unknown[] = []
  if (input.purchasedPaid !== undefined) { sets.push('Purch_Paid = ?'); args.push(input.purchasedPaid) }
  if (sets.length === 0) {
    const result = await client.execute({ sql: 'SELECT * FROM Purch_Bulk_Cash WHERE IDPurchaseCash = ?', args: [id] })
    const row = result.rows?.[0]
    if (!row) throw new Error(`Purchase bulk cash ${id} not found`)
    return mapRowToPurchaseBulkCashDTO(row)
  }
  args.push(id)
  await client.execute({ sql: `UPDATE Purch_Bulk_Cash SET ${sets.join(', ')} WHERE IDPurchaseCash = ?`, args })
  const result = await client.execute({ sql: 'SELECT * FROM Purch_Bulk_Cash WHERE IDPurchaseCash = ?', args: [id] })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Purchase bulk cash ${id} not found after update`)
  return mapRowToPurchaseBulkCashDTO(row)
}

export async function deletePurchaseBulkCash(id: number): Promise<void> {
  await client.execute({ sql: 'DELETE FROM Purch_Bulk_Cash WHERE IDPurchaseCash = ?', args: [id] })
}

// ── Purch_Bulk_Payment CRUD ──────

function mapRowToPurchaseBulkPaymentDTO(row: Record<string, unknown>): PurchaseBulkPaymentDTO {
  return {
    idPurchasePayment: toNumber(row.IDPurchasePayment),
    idPurchase: toNumber(row.IDPurchase),
    paymentType: row.PaymentType != null ? String(row.PaymentType) : null,
    description: row.Description != null ? String(row.Description) : null,
    paymentDate: row.PaymentDate != null ? String(row.PaymentDate) : null,
    amount: toNumber(row.Amount),
    paid: toNumber(row.Paid),
  }
}

export async function getPurchaseBulkPayments(idPurchase: number): Promise<PurchaseBulkPaymentDTO[]> {
  const result = await client.execute({
    sql: 'SELECT * FROM Purch_Bulk_Payment WHERE IDPurchase = ? ORDER BY IDPurchasePayment',
    args: [idPurchase],
  })
  return (result.rows ?? []).map(mapRowToPurchaseBulkPaymentDTO)
}

export async function createPurchaseBulkPayment(input: CreatePurchaseBulkPaymentInput): Promise<PurchaseBulkPaymentDTO> {
  const result = await client.execute({
    sql: 'INSERT INTO Purch_Bulk_Payment (IDPurchase, PaymentType, Description, PaymentDate, Amount, Paid) VALUES (?, ?, ?, ?, ?, ?)',
    args: [input.idPurchase, input.paymentType ?? null, input.description ?? null, input.paymentDate ?? null, input.amount ?? 0, input.paid ?? 0],
  })
  const id = toNumber(result.lastRowId ?? 0)
  const next = await client.execute({ sql: 'SELECT * FROM Purch_Bulk_Payment WHERE IDPurchasePayment = ?', args: [id] })
  const row = next.rows?.[0]
  if (!row) throw new Error('Failed to create purchase bulk payment')
  return mapRowToPurchaseBulkPaymentDTO(row)
}

export async function updatePurchaseBulkPayment(id: number, input: UpdatePurchaseBulkPaymentInput): Promise<PurchaseBulkPaymentDTO> {
  const sets: string[] = []
  const args: unknown[] = []
  if (input.paymentType !== undefined) { sets.push('PaymentType = ?'); args.push(input.paymentType) }
  if (input.description !== undefined) { sets.push('Description = ?'); args.push(input.description) }
  if (input.paymentDate !== undefined) { sets.push('PaymentDate = ?'); args.push(input.paymentDate) }
  if (input.amount !== undefined) { sets.push('Amount = ?'); args.push(input.amount) }
  if (input.paid !== undefined) { sets.push('Paid = ?'); args.push(input.paid) }
  if (sets.length === 0) {
    const result = await client.execute({ sql: 'SELECT * FROM Purch_Bulk_Payment WHERE IDPurchasePayment = ?', args: [id] })
    const row = result.rows?.[0]
    if (!row) throw new Error(`Purchase bulk payment ${id} not found`)
    return mapRowToPurchaseBulkPaymentDTO(row)
  }
  args.push(id)
  await client.execute({ sql: `UPDATE Purch_Bulk_Payment SET ${sets.join(', ')} WHERE IDPurchasePayment = ?`, args })
  const result = await client.execute({ sql: 'SELECT * FROM Purch_Bulk_Payment WHERE IDPurchasePayment = ?', args: [id] })
  const row = result.rows?.[0]
  if (!row) throw new Error(`Purchase bulk payment ${id} not found after update`)
  return mapRowToPurchaseBulkPaymentDTO(row)
}

export async function deletePurchaseBulkPayment(id: number): Promise<void> {
  await client.execute({ sql: 'DELETE FROM Purch_Bulk_Payment WHERE IDPurchasePayment = ?', args: [id] })
}

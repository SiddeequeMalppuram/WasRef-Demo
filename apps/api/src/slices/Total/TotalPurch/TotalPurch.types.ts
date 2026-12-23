//#region apps/api/src/slices/Total/TotalPurch/TotalPurch.types.ts
/**
 * Purchase-specific type definitions.
 *
 * Covers 2 sub-domains:
 * - Sale_Purchase      (regular purchases from suppliers — Sale/Work pattern)
 * - Purch_Bulk_Purchase (bulk purchases)
 *
 * Each has: detail DTO, update input, sub-item DTO/inputs, expense DTO/inputs,
 * payment DTO/inputs, cash DTO/inputs.
 * Plus a unified PurchItemDTO for the day-level merged table.
 */
//#endregion

// ── Unified Day-Item DTO ──────

export type PurchType = 'purchase' | 'bulk'

export interface PurchItemDTO {
  type: PurchType
  id: number
  idd: number
  supplierName: string
  amount: number
  discount: number
  paid: number
  vat: number
  vAmount: number
  focAmount: number
  exp: number
  expPaid: number
  finalized: number
}

export interface PurchasesDetailDTO {
  idDate: number
  date: string
  wDay: string
  items: PurchItemDTO[]
}

// ── Sale_Purchase Types ──────

export interface PurchaseDetailDTO {
  idPurchase: number
  idd: number
  iddFormatted: string
  idPaid: number
  idLogin: number
  loginName: string
  idCashier: number
  cashierName: string
  idSupplier: number
  supplierName: string
  idProducer: number
  idDirector: number
  idExecutor: number
  idHelper: number
  billNo: string | null
  purchAmount: number
  vatAmount: number
  discount: number
  finalAmount: number
  purchPaid: number
  purchDebit: number
  purchExp: number
  purchExpPaid: number
  focAmount: number
  lock: number
  returned: number
  finalized: number
  pay: number
}

export interface UpdatePurchaseInput {
  idd?: number
  idPaid?: number
  idSupplier?: number
  idLogin?: number
  idCashier?: number
  idProducer?: number
  idDirector?: number
  idExecutor?: number
  idHelper?: number
  billNo?: string | null
  purchAmount?: number
  vatAmount?: number
  discount?: number
  finalAmount?: number
  purchPaid?: number
  purchDebit?: number
  purchExp?: number
  purchExpPaid?: number
  focAmount?: number
  lock?: number
  returned?: number
  finalized?: number
  pay?: number
}

// ── Sale_PurchaseSub Types ──────

export interface PurchaseSubDetailDTO {
  idPurchaseSub: number
  idPurchase: number
  idProduct: number
  productName: string
  qtyBox: number
  qtyUnit: number
  rateBox: number
  amountSub: number
  discountSub: number
  vatSub: number
  vAmountSub: number
  tAmountSub: number | null
  focAmountSub: number | null
  type: string | null
  idSupplier: number | null
  pRate: number
  sRate: number
  bQty: number
  bsRate: number
  rQty: number
  rsRate: number
  retQty: number
  foc: number
}

export interface CreatePurchaseSubInput {
  idPurchase: number
  idProduct: number
  qtyBox?: number
  qtyUnit?: number
  rateBox?: number
  amountSub?: number
  discountSub?: number
  vatSub?: number
  vAmountSub?: number
  tAmountSub?: number | null
  focAmountSub?: number | null
  type?: string | null
  idSupplier?: number | null
  pRate?: number
  sRate?: number
  bQty?: number
  bsRate?: number
  rQty?: number
  rsRate?: number
  retQty?: number
  foc?: number
}

export interface UpdatePurchaseSubInput {
  idProduct?: number
  qtyBox?: number
  qtyUnit?: number
  rateBox?: number
  amountSub?: number
  discountSub?: number
  vatSub?: number
  vAmountSub?: number
  tAmountSub?: number | null
  focAmountSub?: number | null
  type?: string | null
  idSupplier?: number | null
  pRate?: number
  sRate?: number
  bQty?: number
  bsRate?: number
  rQty?: number
  rsRate?: number
  retQty?: number
  foc?: number
}

// ── Sale_PurchExp Types ──────

export interface PurchaseExpenseDTO {
  idPurchExpense: number
  idPurchase: number
  idd: number
  idPaid: number
  idLogin: number
  idCashier: number
  idSupplier: number
  supplierName: string | null
  expDescription: string | null
  purchExp: number
  purchExpPaid: number
}

export interface CreatePurchaseExpenseInput {
  idPurchase: number
  idd: number
  idPaid: number
  idLogin?: number
  idCashier?: number
  idSupplier: number
  expDescription?: string | null
  purchExp?: number
  purchExpPaid?: number
}

export interface UpdatePurchaseExpenseInput {
  idd?: number
  idPaid?: number
  idLogin?: number
  idCashier?: number
  idSupplier?: number
  expDescription?: string | null
  purchExp?: number
  purchExpPaid?: number
}

// ── Sale_PurchExpCash Types ──────

export interface PurchExpCashDTO {
  idPurchCash: number
  idPurchExpense: number
  idd: number
  idUpdate: number
  idPaid: number
  idLogin: number
  idCashier: number
  purchExpPaid: number
}

// ── Sale_PurchPayment Types ──────

export interface PurchasePaymentDTO {
  idPurchPayment: number
  idPurchase: number
  idd: number
  idPaid: number
  idLogin: number
  idCashier: number
  paymentDate: number
  paymentAmount: number
  paymentType: string | null
  description: string | null
  paid: number
}

export interface CreatePurchasePaymentInput {
  idPurchase: number
  idd: number
  idPaid: number
  idLogin?: number
  idCashier?: number
  paymentDate?: number
  paymentAmount?: number
  paymentType?: string | null
  description?: string | null
  paid?: number
}

export interface UpdatePurchasePaymentInput {
  idd?: number
  idPaid?: number
  idLogin?: number
  idCashier?: number
  paymentDate?: number
  paymentAmount?: number
  paymentType?: string | null
  description?: string | null
  paid?: number
}

// ── Sale_PurchPaymentCash Types ──────

export interface PurchaseCashDTO {
  idPurchCash: number
  idPurchPayment: number
  idd: number
  idUpdate: number
  idPaid: number
  idLogin: number
  idCashier: number
  purchPaid: number
}

export interface CreatePurchaseCashInput {
  idPurchPayment: number
  idd: number
  idPaid: number
  idLogin: number
  idCashier: number
  purchPaid?: number
}

export interface UpdatePurchaseCashInput {
  purchPaid?: number
}

// ── Purch_Bulk_Purchase Types ──────

export interface PurchaseBulkDetailDTO {
  idPurchase: number
  idd: number
  iddFormatted: string
  idLogin: number
  loginName: string
  idCashier: number
  cashierName: string
  idSupplier: number
  supplierName: string
  billNo: string | null
  tam: number
  discount: number
  paid: number
  vat: number
  vAmount: number
  finalized: number
  pending: number
  return_: number
  pay: number
  balance: number
}

export interface UpdatePurchaseBulkInput {
  idd?: number
  idSupplier?: number
  tam?: number
  discount?: number
  paid?: number
  vat?: number
  vAmount?: number
  finalized?: number
}

// ── Purch_Bulk_PurchaseSub Types ──────

export interface PurchaseBulkSubDetailDTO {
  idPurchaseSub: number
  idPurchase: number
  idBulkProduct: number
  bulkProductName: string
  qtyBox: number
  qtyUnit: number
  rateBox: number
  amount: number
  discount: number
  vat: number
  vAmountSub: number
  type: string | null
  idSupplier: number | null
  pRate: number
  sRate: number
  bQty: number
  bsRate: number
  rQty: number
  rsRate: number
  retQty: number
  pVAmountSub: number
}

export interface CreatePurchaseBulkSubInput {
  idPurchase: number
  idBulkProduct: number
  qtyBox?: number
  qtyUnit?: number
  rateBox?: number
  amount?: number
  discount?: number
  vat?: number
  vAmountSub?: number
  type?: string | null
  idSupplier?: number | null
  pRate?: number
  sRate?: number
  bQty?: number
  bsRate?: number
  rQty?: number
  rsRate?: number
  retQty?: number
}

export interface UpdatePurchaseBulkSubInput {
  idBulkProduct?: number
  qtyBox?: number
  qtyUnit?: number
  rateBox?: number
  amount?: number
  discount?: number
  vat?: number
  vAmountSub?: number
  type?: string | null
  idSupplier?: number | null
  pRate?: number
  sRate?: number
  bQty?: number
  bsRate?: number
  rQty?: number
  rsRate?: number
  retQty?: number
}

// ── Purch_Bulk_Cash Types ──────

export interface PurchaseBulkCashDTO {
  idPurchaseCash: number
  idPurchase: number
  idLogin: number
  idCashier: number
  idPaid: number
  purchasedPaid: number
}

export interface CreatePurchaseBulkCashInput {
  idPurchase: number
  idLogin: number
  idCashier: number
  idPaid?: number
  purchasedPaid?: number
}

export interface UpdatePurchaseBulkCashInput {
  purchasedPaid?: number
}

// ── Purch_Bulk_Payment Types ──────

export interface PurchaseBulkPaymentDTO {
  idPurchasePayment: number
  idPurchase: number
  paymentType: string | null
  description: string | null
  paymentDate: string | null
  amount: number
  paid: number
}

export interface CreatePurchaseBulkPaymentInput {
  idPurchase: number
  paymentType?: string | null
  description?: string | null
  paymentDate?: string | null
  amount?: number
  paid?: number
}

export interface UpdatePurchaseBulkPaymentInput {
  paymentType?: string | null
  description?: string | null
  paymentDate?: string | null
  amount?: number
  paid?: number
}

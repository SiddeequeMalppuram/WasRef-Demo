//#region apps/web/src/features/Total/TotalDayDetail/TotalPurch/TotalPurch.types.ts
/**
 * Purchase-specific type definitions for the frontend.
 * Mirrors apps/api/src/slices/Total/TotalPurch/TotalPurch.types.ts
 *
 * Covers Sale_Purchase with sub-items, expenses, payments, and cash.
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

// ── Purchase Detail DTO ──────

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

// ── Purchase Sub-Item DTO ──────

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

// ── Purchase Expense DTO ──────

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

// ── Sale_PurchExpCash DTO ──────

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

// ── Purchase Payment DTO ──────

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

// ── Purchase Cash DTO ──────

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

// ── Modal State Types ──────

export interface PurchaseDetailModalState { isOpen: boolean; idPurchase: number | null; loading: boolean; error: string | null }

// ── Column Definitions ──────

export interface PurchColumnDef { key: string; label: string; align: 'left' | 'center' | 'right' }

export const PURCHASE_COLUMNS: PurchColumnDef[] = [
  { key: 'type',        label: 'Type',      align: 'left' },
  { key: 'id',          label: '#',         align: 'left' },
  { key: 'supplierName',label: 'Supplier',  align: 'left' },
  { key: 'amount',      label: 'Amount',    align: 'right' },
  { key: 'discount',    label: 'Discount',  align: 'right' },
  { key: 'paid',        label: 'Paid',      align: 'right' },
  { key: 'vat',         label: 'VAT%',      align: 'right' },
  { key: 'vAmount',     label: 'VAT Amt',   align: 'right' },
  { key: 'focAmount',   label: 'FOC',       align: 'right' },
  { key: 'exp',         label: 'Exp',       align: 'right' },
  { key: 'expPaid',     label: 'Exp Paid',  align: 'right' },
  { key: 'finalized',   label: 'Lock',      align: 'right' },
]

export const PURCHASE_SUB_COLUMNS: PurchColumnDef[] = [
  { key: 'idProduct',    label: 'Product',   align: 'left' },
  { key: 'qtyBox',       label: 'Qty Box',   align: 'right' },
  { key: 'rateBox',      label: 'Rate Box',  align: 'right' },
  { key: 'qtyUnit',      label: 'Qty Unit',  align: 'right' },
  { key: 'amountSub',    label: 'Amount',    align: 'right' },
  { key: 'discountSub',  label: 'Disc',      align: 'right' },
  { key: 'vatSub',       label: 'VAT%',      align: 'right' },
  { key: 'vAmountSub',   label: 'VAT Amt',   align: 'right' },
  { key: 'focAmountSub', label: 'FOC',       align: 'right' },
  { key: 'pRate',        label: 'P Rate',    align: 'right' },
  { key: 'action',       label: '',          align: 'center' },
]

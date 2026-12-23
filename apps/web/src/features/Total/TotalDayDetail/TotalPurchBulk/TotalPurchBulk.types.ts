//#region apps/web/src/features/Total/TotalDayDetail/TotalPurchBulk/TotalPurchBulk.types.ts
/**
 * Bulk purchase-specific type definitions for the frontend.
 * Mirrors apps/api/src/slices/Total/TotalPurch/TotalPurch.types.ts (bulk portion).
 */
//#endregion

// ── Bulk Purchase Detail DTO ──────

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

// ── Bulk Purchase Sub-Item DTO ──────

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

// ── Bulk Purchase Payment DTO ──────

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

// ── Bulk Purchase Cash DTO ──────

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

// ── Modal State ──────

export interface PurchaseBulkDetailModalState { isOpen: boolean; idPurchase: number | null; loading: boolean; error: string | null }

// ── Column Definitions ──────

export interface PurchBulkColumnDef { key: string; label: string; align: 'left' | 'center' | 'right' }

export const PURCHASE_BULK_SUB_COLUMNS: PurchBulkColumnDef[] = [
  { key: 'idBulkProduct',  label: 'Product',   align: 'left' },
  { key: 'qtyBox',         label: 'Qty Box',   align: 'right' },
  { key: 'rateBox',        label: 'Rate Box',  align: 'right' },
  { key: 'qtyUnit',        label: 'Qty Unit',  align: 'right' },
  { key: 'amount',         label: 'Amount',    align: 'right' },
  { key: 'discount',       label: 'Disc',      align: 'right' },
  { key: 'vat',            label: 'VAT%',      align: 'right' },
  { key: 'vAmountSub',     label: 'VAT Amt',   align: 'right' },
  { key: 'pRate',          label: 'P Rate',    align: 'right' },
  { key: 'action',         label: '',          align: 'center' },
]

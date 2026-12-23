//#region apps/web/src/features/Total/TotalDayDetail/TotalBulkSale/TotalBulkSale.types.ts
/**
 * Bulk sale-specific type definitions.
 *
 * Includes bulk detail DTOs, sub-items, products, payments, and column definitions.
 */
//#endregion

// ── Bulk Detail Types ──────

export interface BulkDetailDTO {
  idBulk: number
  idd: number
  iddFormatted: string
  idLogin: number
  loginName: string
  idCashier: number
  cashierName: string
  idCustomer: number
  customerName: string
  bulkAmount: number
  discount: number
  cashIN: number
  paid: number
  vat: number
  vAmount: number
  pAmount: number
  bulkExp: number
  bulkExpPaid: number
  finalized: number
  order: number
  pending: number
  return_: number
  pay: number
}

export interface UpdateBulkInput {
  idd?: number
  idCustomer?: number
  bulkAmount?: number
  discount?: number
  cashIN?: number
  paid?: number
  vat?: number
  vAmount?: number
  pAmount?: number
  bulkExp?: number
  bulkExpPaid?: number
  finalized?: number
}

export interface BulkDetailModalState {
  isOpen: boolean
  idBulk: number | null
  loading: boolean
  error: string | null
}

// ── Bulk Sale Sub Types ──────

export interface BulkSaleSubDetailDTO {
  idBulkSub: number
  idBulk: number
  idExpSupplier: number | null
  idCategory: number
  categoryName: string
  idDescription: number
  descriptionName: string
  qty: number
  rate: number
  amount: number
  discount: number
  pAmount: number
  expDescription: string | null
  bulkExp: number
  bulkExpPaid: number
  vat: number
  vAmountSub: number
}

export interface CreateBulkSaleSubInput {
  idBulk: number
  idExpSupplier?: number | null
  idCategory: number
  idDescription: number
  qty?: number
  rate?: number
  amount?: number
  discount?: number
  pAmount?: number
  expDescription?: string | null
  bulkExp?: number
  bulkExpPaid?: number
  vat?: number
  vAmountSub?: number
}

export interface UpdateBulkSaleSubInput {
  idCategory?: number
  idDescription?: number
  qty?: number
  rate?: number
  amount?: number
  discount?: number
  pAmount?: number
  expDescription?: string | null
  bulkExp?: number
  bulkExpPaid?: number
  vat?: number
  vAmountSub?: number
}

// ── Bulk Sale Product Types ──────

export interface BulkSaleProductDetailDTO {
  idBulkSaleProduct: number
  idBulk: number
  idBulkProduct: number
  productName: string
  qty: number
  rate: number
  amount: number
  discount: number
  pAmount: number
  vat: number
  vAmountSub: number
}

export interface CreateBulkSaleProductInput {
  idBulk: number
  idBulkProduct: number
  qty?: number
  rate?: number
  amount?: number
  discount?: number
  pAmount?: number
  vat?: number
  vAmountSub?: number
}

export interface UpdateBulkSaleProductInput {
  idBulkProduct?: number
  qty?: number
  rate?: number
  amount?: number
  discount?: number
  pAmount?: number
  vat?: number
  vAmountSub?: number
}

// ── Bulk Payment Types ──────

export interface BulkPaymentDTO {
  idBulkPayment: number
  idBulk: number
  paymentType: string | null
  description: string | null
  paymentDate: string | null
  amount: number
  paid: number
}

export interface CreateBulkPaymentInput {
  idBulk: number
  paymentType?: string | null
  description?: string | null
  paymentDate?: string | null
  amount?: number
  paid?: number
}

export interface UpdateBulkPaymentInput {
  paymentType?: string | null
  description?: string | null
  paymentDate?: string | null
  amount?: number
  paid?: number
}

// ── Column Definitions ──────

export interface DomainColumnDef {
  key: string
  label: string
  align: 'left' | 'center' | 'right'
}

export interface BulkSubColumnDef {
  key: string
  label: string
  align: 'left' | 'right'
}

export interface BulkProductColumnDef {
  key: string
  label: string
  align: 'left' | 'right'
}

export const BULK_SALE_SUB_COLUMNS: BulkSubColumnDef[] = [
  { key: 'action',         label: 'Action',     align: 'left' },
  { key: 'idBulkSub',      label: '#',          align: 'left' },
  { key: 'categoryName',   label: 'Category',   align: 'left' },
  { key: 'descriptionName',label: 'Description',align: 'left' },
  { key: 'qty',            label: 'Qty',        align: 'right' },
  { key: 'rate',           label: 'Rate',       align: 'right' },
  { key: 'amount',         label: 'Amount',     align: 'right' },
  { key: 'discount',       label: 'Disc',       align: 'right' },
  { key: 'pAmount',        label: 'Cost',       align: 'right' },
  { key: 'bulkExp',        label: 'Exp',        align: 'right' },
  { key: 'bulkExpPaid',    label: 'ExpPaid',    align: 'right' },
  { key: 'vat',            label: 'VAT%',       align: 'right' },
  { key: 'vAmountSub',     label: 'VAT Amt',    align: 'right' },
]

export const BULK_SALE_PRODUCT_COLUMNS: BulkProductColumnDef[] = [
  { key: 'action',       label: 'Action',   align: 'left' },
  { key: 'productName',   label: 'Product',  align: 'left' },
  { key: 'qty',           label: 'Qty',      align: 'right' },
  { key: 'rate',          label: 'Rate',     align: 'right' },
  { key: 'amount',        label: 'Amount',   align: 'right' },
  { key: 'discount',      label: 'Disc',     align: 'right' },
  { key: 'pAmount',       label: 'Cost',     align: 'right' },
  { key: 'vat',           label: 'VAT%',     align: 'right' },
  { key: 'vAmountSub',    label: 'VAT Amt',  align: 'right' },
]

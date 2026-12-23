//#region apps/web/src/features/Total/TotalDayDetail/TotalSale/TotalSale.types.ts
/**
 * Sale-specific type definitions extracted from Total.types.ts.
 * Includes sales/bulk detail DTOs, sale detail DTOs, sub-items, payments, and column defs.
 */
//#endregion

// ── Domain Detail DTOs ──────

export interface SalesItemDTO {
  idSale: number
  saleAmount: number
  discount: number
  subtotal: number
  paid: number
  vat: number
  finalized: number
}

export interface BulkItemDTO {
  idBulk: number
  bulkAmount: number
  discount: number
  subtotal: number
  paid: number
  vat: number
  finalized: number
}

export interface SalesDetailDTO {
  idDate: number
  date: string
  wDay: string
  items: SalesItemDTO[]
}

export interface BulkDetailDTO {
  idDate: number
  date: string
  wDay: string
  items: BulkItemDTO[]
}

export type DomainDetailDTO =
  | SalesDetailDTO
  | BulkDetailDTO

// ── Sale Detail Types ──────

export interface SaleDetailDTO {
  idSale: number
  idd: number
  iddFormatted: string
  idLogin: number
  loginName: string
  idCashier: number
  cashierName: string
  idCustomer: number
  customerName: string
  saleAmount: number
  discount: number
  cashIN: number
  paid: number
  vat: number
  vAmount: number
  pAmount: number
  saleExp: number
  saleExpPaid: number
  finalized: number
  order: number
  pending: number
  return_: number
  pay: number
}

export interface UpdateSaleInput {
  idd?: number
  idCustomer?: number
  saleAmount?: number
  discount?: number
  cashIN?: number
  paid?: number
  vat?: number
  vAmount?: number
  pAmount?: number
  saleExp?: number
  saleExpPaid?: number
  finalized?: number
}

export interface SaleDetailModalState {
  isOpen: boolean
  idSale: number | null
  loading: boolean
  error: string | null
}

// ── Sale Sub Types ──────

export interface SaleSubDetailDTO {
  idSaleSub: number
  idSale: number
  idProduct: number
  productName: string
  idExpSupplier: number | null
  code: string | null
  qty: number
  rate: number
  amount: number
  discount: number
  pAmount: number
  expDescription: string | null
  saleExp: number
  saleExpPaid: number
  vat: number
  vAmountSub: number
  bQty: number
  wQty: number
  retQty: number
  svAmountSub: number
}

export interface CreateSaleSubInput {
  idSale: number
  idProduct: number
  idExpSupplier?: number | null
  code?: string | null
  qty?: number
  rate?: number
  amount?: number
  discount?: number
  pAmount?: number
  expDescription?: string | null
  saleExp?: number
  saleExpPaid?: number
  vat?: number
  vAmountSub?: number
}

export interface UpdateSaleSubInput {
  idProduct?: number
  qty?: number
  rate?: number
  amount?: number
  discount?: number
  pAmount?: number
  expDescription?: string | null
  saleExp?: number
  saleExpPaid?: number
  vat?: number
  vAmountSub?: number
}

// ── Sale Payment Types ──────

export interface SalePaymentDTO {
  idSalePayment: number
  idSale: number
  paymentType: string | null
  description: string | null
  paymentDate: string | null
  amount: number
  paid: number
}

export interface CreateSalePaymentInput {
  idSale: number
  paymentType?: string | null
  description?: string | null
  paymentDate?: string | null
  amount?: number
  paid?: number
}

export interface UpdateSalePaymentInput {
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

export interface SaleSubColumnDef {
  key: string
  label: string
  align: 'left' | 'right'
}

export const SALES_COLUMNS: DomainColumnDef[] = [
  { key: 'idSale',     label: '#',        align: 'left' },
  { key: 'saleAmount', label: 'Sale',     align: 'right' },
  { key: 'discount',   label: 'Disc',     align: 'right' },
  { key: 'subtotal',   label: 'Subtotal', align: 'right' },
  { key: 'paid',       label: 'Paid',     align: 'right' },
  { key: 'vat',        label: 'VAT',      align: 'right' },
  { key: 'finalized',  label: 'Final',    align: 'right' },
]

export const BULK_COLUMNS: DomainColumnDef[] = [
  { key: 'idBulk',     label: '#',        align: 'left' },
  { key: 'bulkAmount', label: 'Sale',     align: 'right' },
  { key: 'discount',   label: 'Disc',     align: 'right' },
  { key: 'subtotal',   label: 'Subtotal', align: 'right' },
  { key: 'paid',       label: 'Paid',     align: 'right' },
  { key: 'vat',        label: 'VAT',      align: 'right' },
  { key: 'finalized',  label: 'Final',    align: 'right' },
]

export const DOMAIN_COLUMNS: Record<string, DomainColumnDef[]> = {
  sales:    SALES_COLUMNS,
  bulk:     BULK_COLUMNS,
}

export const DOMAIN_TITLES: Record<string, string> = {
  sales:    'Sales Orders',
  bulk:     'Bulk Orders',
}

export const SALE_SUB_COLUMNS: SaleSubColumnDef[] = [
  { key: 'action',       label: 'Action',   align: 'left' },
  { key: 'productName',  label: 'Product',  align: 'left' },
  { key: 'qty',          label: 'Qty',      align: 'right' },
  { key: 'rate',         label: 'Rate',     align: 'right' },
  { key: 'amount',       label: 'Amount',   align: 'right' },
  { key: 'discount',     label: 'Disc',     align: 'right' },
  { key: 'pAmount',      label: 'Cost',     align: 'right' },
  { key: 'saleExp',      label: 'Exp',      align: 'right' },
  { key: 'saleExpPaid',  label: 'ExpPaid',  align: 'right' },
  { key: 'vat',          label: 'VAT%',     align: 'right' },
  { key: 'vAmountSub',   label: 'VAT Amt',  align: 'right' },
  { key: 'svAmountSub',  label: 'Total',    align: 'right' },
]

export interface DomainDetailModalState {
  isOpen: boolean
  idDate: number | null
  loading: boolean
  error: string | null
}

//#region apps/web/src/features/Total/TotalDayDetail/TotalBulkProd/TotalBulkProd.types.ts
/**
 * Bulk product (openstock/correction) type definitions for the frontend.
 * Mirrors apps/api/src/slices/Total/TotalBulkProd/.
 */
//#endregion

// ── BulkProd Type ──────

export type BulkProdType = 'openstock' | 'correction'

// ── BulkProd Item (day listing) ──────

export interface BulkProdItemDTO {
  type: BulkProdType
  id: number
  idd: number
  supplierName: string
  amount: number
  discount: number
  paid: number
  vat: number
  vAmount: number
  focAmount: number
  finalized: number
}

export interface BulkProdsDetailDTO {
  idDate: number
  date: string
  wDay: string
  items: BulkProdItemDTO[]
}

// ── OpenStock Detail DTO ──────

export interface BulkProdOpenStockDetailDTO {
  idOpenStock: number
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
  focAmount: number
  finalized: number
  pending: number
  return_: number
  pay: number
  balance: number
}

export interface UpdateBulkProdOpenStockInput {
  idd?: number
  idSupplier?: number
  tam?: number
  discount?: number
  paid?: number
  vat?: number
  vAmount?: number
  focAmount?: number
  finalized?: number
}

// ── OpenStock Sub-Item DTO ──────

export interface BulkProdOpenStockSubDTO {
  idOpenStockSub: number
  idOpenStock: number
  idBulkProduct: number
  bulkProductName: string
  qtyBox: number
  qtyUnit: number
  rateBox: number
  amount: number
  discount: number
  vat: number
  vAmountSub: number
  focAmountSub: number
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

export interface CreateBulkProdOpenStockSubInput {
  idOpenStock: number
  idBulkProduct: number
  qtyBox?: number
  qtyUnit?: number
  rateBox?: number
  amount?: number
  discount?: number
  vat?: number
  vAmountSub?: number
  focAmountSub?: number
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

export interface UpdateBulkProdOpenStockSubInput {
  idBulkProduct?: number
  qtyBox?: number
  qtyUnit?: number
  rateBox?: number
  amount?: number
  discount?: number
  vat?: number
  vAmountSub?: number
  focAmountSub?: number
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

// ── OpenStock Cash DTO ──────

export interface BulkProdOpenStockCashDTO {
  idOpenStockCash: number
  idOpenStock: number
  idLogin: number
  idCashier: number
  idPaid: number
  ostockPaid: number
  ostockExpPaid: number
}

export interface CreateBulkProdOpenStockCashInput {
  idOpenStock: number
  idLogin: number
  idCashier: number
  idPaid?: number
  ostockPaid?: number
  ostockExpPaid?: number
}

export interface UpdateBulkProdOpenStockCashInput {
  ostockPaid?: number
  ostockExpPaid?: number
}

// ── Correction Detail DTO ──────

export interface BulkProdCorrectionDetailDTO {
  idCorrection: number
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
  focAmount: number
  finalized: number
  pending: number
  return_: number
  pay: number
  balance: number
}

export interface UpdateBulkProdCorrectionInput {
  idd?: number
  idSupplier?: number
  tam?: number
  discount?: number
  paid?: number
  vat?: number
  vAmount?: number
  focAmount?: number
  finalized?: number
}

// ── Correction Sub-Item DTO ──────

export interface BulkProdCorrectionSubDTO {
  idCorrectionSub: number
  idCorrection: number
  idBulkProduct: number
  bulkProductName: string
  qtyBox: number
  qtyUnit: number
  rateBox: number
  amount: number
  discount: number
  vat: number
  vAmountSub: number
  focAmountSub: number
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

export interface CreateBulkProdCorrectionSubInput {
  idCorrection: number
  idBulkProduct: number
  qtyBox?: number
  qtyUnit?: number
  rateBox?: number
  amount?: number
  discount?: number
  vat?: number
  vAmountSub?: number
  focAmountSub?: number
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

export interface UpdateBulkProdCorrectionSubInput {
  idBulkProduct?: number
  qtyBox?: number
  qtyUnit?: number
  rateBox?: number
  amount?: number
  discount?: number
  vat?: number
  vAmountSub?: number
  focAmountSub?: number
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

// ── Correction Cash DTO ──────

export interface BulkProdCorrectionCashDTO {
  idCorrectionCash: number
  idCorrection: number
  idLogin: number
  idCashier: number
  idPaid: number
  corrPaid: number
  corrExpPaid: number
}

export interface CreateBulkProdCorrectionCashInput {
  idCorrection: number
  idLogin: number
  idCashier: number
  idPaid?: number
  corrPaid?: number
  corrExpPaid?: number
}

export interface UpdateBulkProdCorrectionCashInput {
  corrPaid?: number
  corrExpPaid?: number
}

// ── Modal States ──────

export interface BulkProdOpenStockDetailModalState { isOpen: boolean; idOpenStock: number | null; loading: boolean; error: string | null }

export interface BulkProdCorrectionDetailModalState { isOpen: boolean; idCorrection: number | null; loading: boolean; error: string | null }

// ── Column Definitions ──────

export interface BulkProdColumnDef { key: string; label: string; align: 'left' | 'center' | 'right' }

export const Bulk_ProdCOLUMNS: BulkProdColumnDef[] = [
  { key: 'idBulkProduct',  label: 'Product',   align: 'left' },
  { key: 'qtyBox',         label: 'Qty Box',   align: 'right' },
  { key: 'rateBox',        label: 'Rate Box',  align: 'right' },
  { key: 'qtyUnit',        label: 'Qty Unit',  align: 'right' },
  { key: 'amount',         label: 'Amount',    align: 'right' },
  { key: 'discount',       label: 'Disc',      align: 'right' },
  { key: 'vat',            label: 'VAT%',      align: 'right' },
  { key: 'vAmountSub',     label: 'VAT Amt',   align: 'right' },
  { key: 'focAmountSub',   label: 'FOC Amt',   align: 'right' },
  { key: 'pRate',          label: 'P Rate',    align: 'right' },
  { key: 'action',         label: '',          align: 'center' },
]

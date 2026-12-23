//#region apps/web/src/features/Total/TotalDayDetail/TotalProd/TotalProd.types.ts
/**
 * Product-specific type definitions for the frontend.
 * Mirrors apps/api/src/slices/Total/TotalProd/TotalProd.types.ts
 *
 * Covers 3 sub-domains (OpenStock, Damage, Correction) plus unified day-level table.
 */
//#endregion

// ── Unified Day-Item DTO ──────

export type ProdType = 'openstock' | 'damage' | 'correction'

export interface ProdItemDTO {
  type: ProdType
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

export interface ProdsDetailDTO {
  idDate: number
  date: string
  wDay: string
  items: ProdItemDTO[]
}

// ── Prod_OpenStock Types ──────

export interface ProdOpenStockDetailDTO {
  idOpenStock: number; idd: number; iddFormatted: string
  idLogin: number; loginName: string; idCashier: number; cashierName: string
  idSupplier: number; supplierName: string; billNo: string | null
  tam: number; discount: number; paid: number; vat: number; vAmount: number; focAmount: number
  finalized: number; pending: number; return_: number; pay: number; balance: number
}

export interface UpdateProdOpenStockInput {
  idd?: number; idSupplier?: number; tam?: number; discount?: number
  paid?: number; vat?: number; vAmount?: number; focAmount?: number; finalized?: number
}

export interface ProdOpenStockSubDTO {
  idOpenStockSub: number; idOpenStock: number
  idProduct: number; productName: string
  qtyBox: number; qtyUnit: number; rateBox: number; amount: number
  discount: number; vat: number; vAmountSub: number; focAmountSub: number
  type: number; idSupplier: number
  pRate: number; sRate: number; bQty: number; bsRate: number
  rQty: number; rsRate: number; retQty: number; foc: number
}

export interface CreateProdOpenStockSubInput {
  idOpenStock: number; idProduct: number
  qtyBox?: number; qtyUnit?: number; rateBox?: number; amount?: number
  discount?: number; vat?: number; vAmountSub?: number; focAmountSub?: number
  type?: number; idSupplier?: number
  pRate?: number; sRate?: number; bQty?: number; bsRate?: number
  rQty?: number; rsRate?: number; retQty?: number; foc?: number
}

export interface UpdateProdOpenStockSubInput {
  idProduct?: number
  qtyBox?: number; qtyUnit?: number; rateBox?: number; amount?: number
  discount?: number; vat?: number; vAmountSub?: number; focAmountSub?: number
  type?: number; idSupplier?: number
  pRate?: number; sRate?: number; bQty?: number; bsRate?: number
  rQty?: number; rsRate?: number; retQty?: number; foc?: number
}

export interface ProdOpenStockCashDTO {
  idOpenStockCash: number; idOpenStock: number
  idLogin: number; idCashier: number; idPaid: number
  ostockPaid: number; ostockExpPaid: number
}

export interface CreateProdOpenStockCashInput {
  idOpenStock: number; idLogin: number; idCashier: number
  idPaid?: number; ostockPaid?: number; ostockExpPaid?: number
}

export interface UpdateProdOpenStockCashInput {
  ostockPaid?: number; ostockExpPaid?: number
}

// ── Prod_Damage Types ──────

export interface ProdDamageDetailDTO {
  idDamage: number; idd: number; iddFormatted: string
  idLogin: number; loginName: string; idCashier: number; cashierName: string
  idSupplier: number; supplierName: string; billNo: string | null
  tam: number; discount: number; paid: number; vat: number; vAmount: number; focAmount: number
  finalized: number; pending: number; return_: number; pay: number; balance: number
}

export interface UpdateProdDamageInput {
  idd?: number; idSupplier?: number; tam?: number; discount?: number
  paid?: number; vat?: number; vAmount?: number; focAmount?: number; finalized?: number
}

export interface ProdDamageSubDTO {
  idDamageSub: number; idDamage: number
  idProduct: number; productName: string
  qtyBox: number; qtyUnit: number; rateBox: number; amount: number
  discount: number; vat: number; vAmountSub: number; focAmountSub: number
  type: number; idSupplier: number
  pRate: number; sRate: number; bQty: number; bsRate: number
  rQty: number; rsRate: number; retQty: number; foc: number
}

export interface CreateProdDamageSubInput {
  idDamage: number; idProduct: number
  qtyBox?: number; qtyUnit?: number; rateBox?: number; amount?: number
  discount?: number; vat?: number; vAmountSub?: number; focAmountSub?: number
  type?: number; idSupplier?: number
  pRate?: number; sRate?: number; bQty?: number; bsRate?: number
  rQty?: number; rsRate?: number; retQty?: number; foc?: number
}

export interface UpdateProdDamageSubInput {
  idProduct?: number
  qtyBox?: number; qtyUnit?: number; rateBox?: number; amount?: number
  discount?: number; vat?: number; vAmountSub?: number; focAmountSub?: number
  type?: number; idSupplier?: number
  pRate?: number; sRate?: number; bQty?: number; bsRate?: number
  rQty?: number; rsRate?: number; retQty?: number; foc?: number
}

export interface ProdDamageCashDTO {
  idDamageCash: number; idDamage: number
  idLogin: number; idCashier: number; idPaid: number
  damagePaid: number; damageExpPaid: number
}

export interface CreateProdDamageCashInput {
  idDamage: number; idLogin: number; idCashier: number
  idPaid?: number; damagePaid?: number; damageExpPaid?: number
}

export interface UpdateProdDamageCashInput {
  damagePaid?: number; damageExpPaid?: number
}

// ── Prod_Correction Types ──────

export interface ProdCorrectionDetailDTO {
  idCorrection: number; idd: number; iddFormatted: string
  idLogin: number; loginName: string; idCashier: number; cashierName: string
  idSupplier: number; supplierName: string; billNo: string | null
  tam: number; discount: number; paid: number; vat: number; vAmount: number; focAmount: number
  finalized: number; pending: number; return_: number; pay: number; balance: number
}

export interface UpdateProdCorrectionInput {
  idd?: number; idSupplier?: number; tam?: number; discount?: number
  paid?: number; vat?: number; vAmount?: number; focAmount?: number; finalized?: number
}

export interface ProdCorrectionSubDTO {
  idCorrectionSub: number; idCorrection: number
  idProduct: number; productName: string
  qtyBox: number; qtyUnit: number; rateBox: number; amount: number
  discount: number; vat: number; vAmountSub: number; focAmountSub: number
  type: number; idSupplier: number
  pRate: number; sRate: number; bQty: number; bsRate: number
  rQty: number; rsRate: number; retQty: number; foc: number
}

export interface CreateProdCorrectionSubInput {
  idCorrection: number; idProduct: number
  qtyBox?: number; qtyUnit?: number; rateBox?: number; amount?: number
  discount?: number; vat?: number; vAmountSub?: number; focAmountSub?: number
  type?: number; idSupplier?: number
  pRate?: number; sRate?: number; bQty?: number; bsRate?: number
  rQty?: number; rsRate?: number; retQty?: number; foc?: number
}

export interface UpdateProdCorrectionSubInput {
  idProduct?: number
  qtyBox?: number; qtyUnit?: number; rateBox?: number; amount?: number
  discount?: number; vat?: number; vAmountSub?: number; focAmountSub?: number
  type?: number; idSupplier?: number
  pRate?: number; sRate?: number; bQty?: number; bsRate?: number
  rQty?: number; rsRate?: number; retQty?: number; foc?: number
}

export interface ProdCorrectionCashDTO {
  idCorrectionCash: number; idCorrection: number
  idLogin: number; idCashier: number; idPaid: number
  correctionPaid: number; correctionExpPaid: number
}

export interface CreateProdCorrectionCashInput {
  idCorrection: number; idLogin: number; idCashier: number
  idPaid?: number; correctionPaid?: number; correctionExpPaid?: number
}

export interface UpdateProdCorrectionCashInput {
  correctionPaid?: number; correctionExpPaid?: number
}

// ── Modal State Types ──────

export interface ProdOpenStockDetailModalState { isOpen: boolean; idOpenStock: number | null; loading: boolean; error: string | null }
export interface ProdDamageDetailModalState { isOpen: boolean; idDamage: number | null; loading: boolean; error: string | null }
export interface ProdCorrectionDetailModalState { isOpen: boolean; idCorrection: number | null; loading: boolean; error: string | null }

// ── Column Definitions ──────

export interface ProdColumnDef { key: string; label: string; align: 'left' | 'center' | 'right' }

export const PROD_COLUMNS: ProdColumnDef[] = [
  { key: 'type',        label: 'Type',       align: 'left' },
  { key: 'id',          label: '#',          align: 'left' },
  { key: 'supplierName',label: 'Supplier',   align: 'left' },
  { key: 'amount',      label: 'Amount',     align: 'right' },
  { key: 'discount',    label: 'Disc',       align: 'right' },
  { key: 'paid',        label: 'Paid',       align: 'right' },
  { key: 'vat',         label: 'VAT%',       align: 'right' },
  { key: 'vAmount',     label: 'VAT Amt',    align: 'right' },
  { key: 'focAmount',   label: 'FOC Amt',    align: 'right' },
  { key: 'finalized',   label: 'Lock',       align: 'right' },
]

export const PROD_OPENSTOCK_SUB_COLUMNS: ProdColumnDef[] = [
  { key: 'action',      label: 'Action',     align: 'left' },
  { key: 'productName', label: 'Product',   align: 'left' },
  { key: 'qtyBox',      label: 'Qty Box',   align: 'right' },
  { key: 'rateBox',     label: 'Rate Box',  align: 'right' },
  { key: 'qtyUnit',     label: 'Qty Unit',  align: 'right' },
  { key: 'amount',      label: 'Amount',    align: 'right' },
  { key: 'discount',    label: 'Disc',      align: 'right' },
  { key: 'vat',         label: 'VAT%',      align: 'right' },
  { key: 'vAmountSub',  label: 'VAT Amt',   align: 'right' },
  { key: 'focAmountSub',label: 'FOC Amt',   align: 'right' },
]

export const PROD_DAMAGE_SUB_COLUMNS: ProdColumnDef[] = PROD_OPENSTOCK_SUB_COLUMNS
export const PROD_CORRECTION_SUB_COLUMNS: ProdColumnDef[] = PROD_OPENSTOCK_SUB_COLUMNS

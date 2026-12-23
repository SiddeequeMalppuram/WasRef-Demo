//#region apps/api/src/slices/Total/TotalProd/TotalProd.types.ts
/**
 * Product-specific type definitions.
 *
 * Covers 3 sub-domains:
 * - Prod_OpenStock  (open stock entries)
 * - Prod_Damage     (damaged goods)
 * - Prod_Correction (stock corrections)
 *
 * Each has: detail DTO, update input, sub-item DTO/inputs, cash DTO/inputs.
 * Plus a unified ProdItemDTO for the day-level merged table.
 */
//#endregion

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
  idSupplier: number; supplierName: string
  billNo: string | null; tam: number; discount: number; paid: number
  vat: number; vAmount: number; focAmount: number
  finalized: number; pending: number; return_: number; pay: number; balance: number
}
export interface UpdateProdOpenStockInput {
  idd?: number; idSupplier?: number; tam?: number; discount?: number
  paid?: number; vat?: number; vAmount?: number; focAmount?: number; finalized?: number
}

// ── Prod_OpenStockSub Types ──────

export interface ProdOpenStockSubDTO { idOpenStockSub: number; idOpenStock: number; idProduct: number; productName: string; qtyBox: number; qtyUnit: number; rateBox: number; amount: number; discount: number; vat: number; vAmountSub: number; focAmountSub: number; type: string | null; idSupplier: number | null; pRate: number; sRate: number; bQty: number; bsRate: number; rQty: number; rsRate: number; retQty: number; foc: number }
export interface CreateProdOpenStockSubInput { idOpenStock: number; idProduct: number; qtyBox?: number; qtyUnit?: number; rateBox?: number; amount?: number; discount?: number; vat?: number; vAmountSub?: number; focAmountSub?: number; type?: string | null; idSupplier?: number | null; pRate?: number; sRate?: number; bQty?: number; bsRate?: number; rQty?: number; rsRate?: number; retQty?: number; foc?: number }
export interface UpdateProdOpenStockSubInput { idProduct?: number; qtyBox?: number; qtyUnit?: number; rateBox?: number; amount?: number; discount?: number; vat?: number; vAmountSub?: number; focAmountSub?: number; type?: string | null; idSupplier?: number | null; pRate?: number; sRate?: number; bQty?: number; bsRate?: number; rQty?: number; rsRate?: number; retQty?: number; foc?: number }

// ── Prod_OpenStockCash Types ──────

export interface ProdOpenStockCashDTO { idOpenStockCash: number; idOpenStock: number; idLogin: number; idCashier: number; idPaid: number; ostockPaid: number; ostockExpPaid: number | null }
export interface CreateProdOpenStockCashInput { idOpenStock: number; idLogin: number; idCashier: number; idPaid?: number; ostockPaid?: number; ostockExpPaid?: number | null }
export interface UpdateProdOpenStockCashInput { ostockPaid?: number; ostockExpPaid?: number | null }

// ── Prod_Damage Types ──────

export interface ProdDamageDetailDTO {
  idDamage: number; idd: number; iddFormatted: string
  idLogin: number; loginName: string; idCashier: number; cashierName: string
  idSupplier: number; supplierName: string
  billNo: string | null; description: string | null
  tam: number; discount: number; paid: number
  vat: number; vAmount: number; focAmount: number
  finalized: number; pending: number; return_: number; pay: number; balance: number
}
export interface UpdateProdDamageInput { idd?: number; idSupplier?: number; tam?: number; discount?: number; paid?: number; vat?: number; vAmount?: number; focAmount?: number; finalized?: number }

export interface ProdDamageSubDTO { idDamageSub: number; idDamage: number; idProduct: number; productName: string; qtyBox: number; qtyUnit: number; rateBox: number; amount: number; discount: number; vat: number; vAmountSub: number; focAmountSub: number; type: string | null; idSupplier: number | null; pRate: number; sRate: number; bQty: number; bsRate: number; rQty: number; rsRate: number; retQty: number; foc: number }
export interface CreateProdDamageSubInput { idDamage: number; idProduct: number; qtyBox?: number; qtyUnit?: number; rateBox?: number; amount?: number; discount?: number; vat?: number; vAmountSub?: number; focAmountSub?: number; type?: string | null; idSupplier?: number | null; pRate?: number; sRate?: number; bQty?: number; bsRate?: number; rQty?: number; rsRate?: number; retQty?: number; foc?: number }
export interface UpdateProdDamageSubInput { idProduct?: number; qtyBox?: number; qtyUnit?: number; rateBox?: number; amount?: number; discount?: number; vat?: number; vAmountSub?: number; focAmountSub?: number; type?: string | null; idSupplier?: number | null; pRate?: number; sRate?: number; bQty?: number; bsRate?: number; rQty?: number; rsRate?: number; retQty?: number; foc?: number }

export interface ProdDamageCashDTO { idDamageCash: number; idDamage: number; idLogin: number; idCashier: number; idPaid: number; damagePaid: number; damageExpPaid: number | null }
export interface CreateProdDamageCashInput { idDamage: number; idLogin: number; idCashier: number; idPaid?: number; damagePaid?: number; damageExpPaid?: number | null }
export interface UpdateProdDamageCashInput { damagePaid?: number; damageExpPaid?: number | null }

// ── Prod_Correction Types ──────

export interface ProdCorrectionDetailDTO {
  idCorrection: number; idd: number; iddFormatted: string
  idLogin: number; loginName: string; idCashier: number; cashierName: string
  idSupplier: number; supplierName: string
  billNo: string | null; description: string | null
  tam: number; discount: number; paid: number
  vat: number; vAmount: number; focAmount: number
  finalized: number; pending: number; return_: number; pay: number; balance: number
}
export interface UpdateProdCorrectionInput { idd?: number; idSupplier?: number; tam?: number; discount?: number; paid?: number; vat?: number; vAmount?: number; focAmount?: number; finalized?: number }

export interface ProdCorrectionSubDTO { idCorrectionSub: number; idCorrection: number; idProduct: number; productName: string; qtyBox: number; qtyUnit: number; rateBox: number; amount: number; discount: number; vat: number; vAmountSub: number; focAmountSub: number; type: string | null; idSupplier: number | null; pRate: number; sRate: number; bQty: number; bsRate: number; rQty: number; rsRate: number; retQty: number; foc: number }
export interface CreateProdCorrectionSubInput { idCorrection: number; idProduct: number; qtyBox?: number; qtyUnit?: number; rateBox?: number; amount?: number; discount?: number; vat?: number; vAmountSub?: number; focAmountSub?: number; type?: string | null; idSupplier?: number | null; pRate?: number; sRate?: number; bQty?: number; bsRate?: number; rQty?: number; rsRate?: number; retQty?: number; foc?: number }
export interface UpdateProdCorrectionSubInput { idProduct?: number; qtyBox?: number; qtyUnit?: number; rateBox?: number; amount?: number; discount?: number; vat?: number; vAmountSub?: number; focAmountSub?: number; type?: string | null; idSupplier?: number | null; pRate?: number; sRate?: number; bQty?: number; bsRate?: number; rQty?: number; rsRate?: number; retQty?: number; foc?: number }

export interface ProdCorrectionCashDTO { idCorrectionCash: number; idCorrection: number; idLogin: number; idCashier: number; idPaid: number; correctionPaid: number; correctionExpPaid: number | null }
export interface CreateProdCorrectionCashInput { idCorrection: number; idLogin: number; idCashier: number; idPaid?: number; correctionPaid?: number; correctionExpPaid?: number | null }
export interface UpdateProdCorrectionCashInput { correctionPaid?: number; correctionExpPaid?: number | null }

//#region apps/api/src/slices/Total/TotalBulkProd/TotalBulkProd.types.ts
/**
 * Bulk product-specific type definitions.
 *
 * Covers 2 sub-domains:
 * - Bulk_ProdOpenStock  (bulk open stock entries)
 * - Bulk_ProdCorrection (bulk stock corrections)
 */
//#endregion

export type BulkProdType = 'openstock' | 'correction'

export interface BulkProdItemDTO {
  type: BulkProdType; id: number; idd: number; supplierName: string
  amount: number; discount: number; paid: number
  vat: number; vAmount: number; focAmount: number; finalized: number
}

export interface BulkProdsDetailDTO { idDate: number; date: string; wDay: string; items: BulkProdItemDTO[] }

// ── Bulk OpenStock ──────

export interface BulkProdOpenStockDetailDTO {
  idOpenStock: number; idd: number; iddFormatted: string; idLogin: number; loginName: string; idCashier: number; cashierName: string
  idSupplier: number; supplierName: string; billNo: string | null
  tam: number; discount: number; paid: number; vat: number; vAmount: number; focAmount: number
  finalized: number; pending: number; return_: number; pay: number; balance: number
}
export interface UpdateBulkProdOpenStockInput { idd?: number; idSupplier?: number; tam?: number; discount?: number; paid?: number; vat?: number; vAmount?: number; focAmount?: number; finalized?: number }

export interface BulkProdOpenStockSubDTO { idOpenStockSub: number; idOpenStock: number; idBulkProduct: number; bulkProductName: string; qtyBox: number; qtyUnit: number; rateBox: number; amount: number; discount: number; vat: number; vAmountSub: number; focAmountSub: number; type: string | null; idSupplier: number | null; pRate: number; sRate: number; bQty: number; bsRate: number; rQty: number; rsRate: number; retQty: number; foc: number }
export interface CreateBulkProdOpenStockSubInput { idOpenStock: number; idBulkProduct: number; qtyBox?: number; qtyUnit?: number; rateBox?: number; amount?: number; discount?: number; vat?: number; vAmountSub?: number; focAmountSub?: number; type?: string | null; idSupplier?: number | null; pRate?: number; sRate?: number; bQty?: number; bsRate?: number; rQty?: number; rsRate?: number; retQty?: number; foc?: number }
export interface UpdateBulkProdOpenStockSubInput { idBulkProduct?: number; qtyBox?: number; qtyUnit?: number; rateBox?: number; amount?: number; discount?: number; vat?: number; vAmountSub?: number; focAmountSub?: number; type?: string | null; idSupplier?: number | null; pRate?: number; sRate?: number; bQty?: number; bsRate?: number; rQty?: number; rsRate?: number; retQty?: number; foc?: number }

export interface BulkProdOpenStockCashDTO { idOpenStockCash: number; idOpenStock: number; idLogin: number; idCashier: number; idPaid: number; ostockPaid: number; ostockExpPaid: number | null }
export interface CreateBulkProdOpenStockCashInput { idOpenStock: number; idLogin: number; idCashier: number; idPaid?: number; ostockPaid?: number; ostockExpPaid?: number | null }
export interface UpdateBulkProdOpenStockCashInput { ostockPaid?: number; ostockExpPaid?: number | null }

// ── Bulk Correction ──────

export interface BulkProdCorrectionDetailDTO {
  idCorrection: number; idd: number; iddFormatted: string; idLogin: number; loginName: string; idCashier: number; cashierName: string
  idSupplier: number; supplierName: string; billNo: string | null; description: string | null
  tam: number; discount: number; paid: number; vat: number; vAmount: number; focAmount: number
  finalized: number; pending: number; return_: number; pay: number; balance: number
}
export interface UpdateBulkProdCorrectionInput { idd?: number; idSupplier?: number; tam?: number; discount?: number; paid?: number; vat?: number; vAmount?: number; focAmount?: number; finalized?: number }

export interface BulkProdCorrectionSubDTO { idCorrectionSub: number; idCorrection: number; idBulkProduct: number; bulkProductName: string; qtyBox: number; qtyUnit: number; rateBox: number; amount: number; discount: number; vat: number; vAmountSub: number; focAmountSub: number; type: string | null; idSupplier: number | null; pRate: number; sRate: number; bQty: number; bsRate: number; rQty: number; rsRate: number; retQty: number; foc: number }
export interface CreateBulkProdCorrectionSubInput { idCorrection: number; idBulkProduct: number; qtyBox?: number; qtyUnit?: number; rateBox?: number; amount?: number; discount?: number; vat?: number; vAmountSub?: number; focAmountSub?: number; type?: string | null; idSupplier?: number | null; pRate?: number; sRate?: number; bQty?: number; bsRate?: number; rQty?: number; rsRate?: number; retQty?: number; foc?: number }
export interface UpdateBulkProdCorrectionSubInput { idBulkProduct?: number; qtyBox?: number; qtyUnit?: number; rateBox?: number; amount?: number; discount?: number; vat?: number; vAmountSub?: number; focAmountSub?: number; type?: string | null; idSupplier?: number | null; pRate?: number; sRate?: number; bQty?: number; bsRate?: number; rQty?: number; rsRate?: number; retQty?: number; foc?: number }

export interface BulkProdCorrectionCashDTO { idCorrectionCash: number; idCorrection: number; idLogin: number; idCashier: number; idPaid: number; correctionPaid: number; correctionExpPaid: number | null }
export interface CreateBulkProdCorrectionCashInput { idCorrection: number; idLogin: number; idCashier: number; idPaid?: number; correctionPaid?: number; correctionExpPaid?: number | null }
export interface UpdateBulkProdCorrectionCashInput { correctionPaid?: number; correctionExpPaid?: number | null }

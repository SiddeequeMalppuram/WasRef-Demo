//#region apps/api/src/slices/Total/TotalCap/TotalCap.types.ts
/**
 * Capital-specific type definitions.
 *
 * Covers 2 sub-domains:
 * - Cap_Asset      (asset purchases)
 * - Cap_Expense    (capital expenses)
 *
 * Each has: detail DTO, update input.
 * Plus a unified CapItemDTO for the day-level merged table.
 */
//#endregion

// ── Unified Day-Item DTO ──────

export type CapType = 'asset' | 'expense'

export interface CapItemDTO {
  type: CapType
  id: number
  idd: number
  partyName: string
  amount: number
  discount: number
  paid: number
  vat: number
  vAmount: number
  finalized: number
}

export interface CapitalsDetailDTO {
  idDate: number
  date: string
  wDay: string
  items: CapItemDTO[]
}

// ── Cap_Asset Types ──────

export interface CapAssetDetailDTO {
  idAsset: number; idd: number; iddFormatted: string
  idLogin: number; loginName: string; idCashier: number; cashierName: string
  idSupplier: number; supplierName: string; idCategory: number; categoryName: string
  billNo: string | null; tam: number; discount: number; paid: number
  finalized: number; pending: number; return_: number; pay: number
}

export interface UpdateCapAssetInput {
  idd?: number; idSupplier?: number; idCategory?: number; tam?: number
  discount?: number; paid?: number; finalized?: number
}

// ── Cap_Expense Types ──────

export interface CapExpenseDetailDTO {
  idExpense: number; idd: number; iddFormatted: string
  idLogin: number; loginName: string; idCashier: number; cashierName: string
  idSupplier: number; supplierName: string; idCategory: number; categoryName: string
  billNo: string | null; tam: number; discount: number; paid: number
  finalized: number; pending: number; return_: number; pay: number
}

export interface UpdateCapExpenseInput {
  idd?: number; idSupplier?: number; idCategory?: number; tam?: number
  discount?: number; paid?: number; finalized?: number
}


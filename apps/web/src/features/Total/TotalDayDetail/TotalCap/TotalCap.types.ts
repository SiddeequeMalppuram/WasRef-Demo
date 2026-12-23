//#region apps/web/src/features/Total/TotalDayDetail/TotalCap/TotalCap.types.ts
/**
 * Capital-specific type definitions for the frontend.
 * Mirrors apps/api/src/slices/Total/TotalCap/TotalCap.types.ts
 *
 * Covers 2 sub-domains (Asset, Expense) plus unified day-level table.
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

// ── Cap_Equity Types ──────

export interface CapEquityDetailDTO {
  idEquity: number; idd: number; iddFormatted: string
  idLogin: number; loginName: string; idCashier: number; cashierName: string
  idCategory: number; categoryName: string; idDescription: number; descriptionName: string
  amount: number; paid: number
}

export interface UpdateCapEquityInput {
  idd?: number; idCategory?: number; idDescription?: number; amount?: number; paid?: number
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


// ── Modal State Types ──────

export interface TotalCapAssetDetailModalState { isOpen: boolean; idAsset: number | null; loading: boolean; error: string | null }
export interface TotalCapEquityDetailModalState { isOpen: boolean; idEquity: number | null; loading: boolean; error: string | null }
export interface TotalCapExpenseDetailModalState { isOpen: boolean; idExpense: number | null; loading: boolean; error: string | null }

// ── Column Definitions ──────

export interface CapColumnDef { key: string; label: string; align: 'left' | 'center' | 'right' }

export const CAPITAL_COLUMNS: CapColumnDef[] = [
  { key: 'type',      label: 'Type',     align: 'left' },
  { key: 'id',        label: '#',        align: 'left' },
  { key: 'partyName', label: 'Party',    align: 'left' },
  { key: 'amount',    label: 'Amount',   align: 'right' },
  { key: 'discount',  label: 'Disc',     align: 'right' },
  { key: 'paid',      label: 'Paid',     align: 'right' },
  { key: 'finalized', label: 'Lock',     align: 'right' },
]

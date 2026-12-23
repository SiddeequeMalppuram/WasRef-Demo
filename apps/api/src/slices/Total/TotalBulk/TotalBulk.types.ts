//#region apps/api/src/slices/Total/TotalBulk/TotalBulk.types.ts
/**
 * Bulk sale-specific type definitions — Bulk_Sale family (Sale_Sale pattern, BSale/IDBSale).
 *
 * Covers bulk detail DTOs (full Bulk_Sale row with JOINed names),
 * bulk sub-items (Bulk_SaleSub with product JOINs),
 * bulk expenses (Bulk_SaleExp) and payments (Bulk_SalePayment) + cash logs.
 */
//#endregion

// -- Bulk Day Detail (for /bulk/day) ------

/**
 * Bulk day-detail DTO — header + per-day Bulk_Sale items for getBulkDayDetail.
 */
export interface BulkDetailDTO {
  idDate: number
  date: string
  wDay: string
  items: BulkSaleDayItemDTO[]
}

export interface BulkSaleDayItemDTO {
  idBSale: number
  bSaleAmount: number
  discount: number
  subtotal: number
  bSalePaid: number
  vatAmount: number
  finalized: number
}

// -- Bulk Detail DTO (single Bulk_Sale) ------

/**
 * Bulk detail DTO — full Bulk_Sale row with JOINed names.
 */
export interface BulkSaleDetailDTO {
  idBSale: number
  idd: number
  iddFormatted: string          // DD/MM/YYYY computed from IDD
  idPaid: number
  idLogin: number
  loginName: string              // JOINed from Auth_User
  idCashier: number
  cashierName: string            // JOINed from Auth_User
  idCustomer: number
  customerName: string           // JOINed from Com_Customer
  idStatus: number
  statusLabel: string
  billNo: string | null
  cashIN: number
  bSaleAmount: number            // BSale_Amount
  vatAmount: number              // Vat_Amount
  discount: number
  finalAmount: number
  bSalePaid: number              // BSale_Paid
  bSaleCredit: number
  bSaleExp: number               // BSale_Exp
  bSaleExpPaid: number           // BSale_ExpPaid
  cashOut: number
  bSaleCost: number              // BSaleCost
  lock: number
  dateOrder: number
  pending: number
  refunded: number
  finalized: number              // Finalized
  pay: number
}

// Aliases for backward compat with existing Total/index.ts routes
export type BulkDetailDTOSingle = BulkSaleDetailDTO
export type BulkSaleFullDTO = BulkSaleDetailDTO

/**
 * Update Bulk Input — editable fields for PUT /api/total/bulk/:idBSale.
 * All fields are optional; only provided fields will be updated.
 */
export interface UpdateBulkInput {
  idd?: number
  idPaid?: number
  idCustomer?: number
  idStatus?: number
  billNo?: string | null
  bSaleAmount?: number
  vatAmount?: number
  discount?: number
  finalAmount?: number
  bSalePaid?: number
  bSaleCredit?: number
  bSaleExp?: number
  bSaleExpPaid?: number
  bSaleCost?: number
  finalized?: number
}

// -- Bulk Sale Sub Types (product-based, mirrors Sale_SaleSub) ------

/**
 * Bulk sale sub DTO — one row from Bulk_SaleSub joined with product info.
 */
export interface BulkSaleSubDetailDTO {
  idBSaleSub: number
  idBSale: number
  idBProduct: number
  productName: string             // JOINed from Bulk_ProdItem / Bulk_ProdProduct
  code: string | null
  qty: number
  rate: number
  amountSub: number
  discountSub: number
  vatSub: number
  vAmountSub: number
  tAmountSub: number | null
  pAmountSub: number
  bSaleCostSub: number
  bQty: number
  wQty: number
  retQty: number
}

export interface CreateBulkSaleSubInput {
  idBSale: number
  idBProduct: number
  code?: string | null
  qty?: number
  rate?: number
  amountSub?: number
  discountSub?: number
  vatSub?: number
  vAmountSub?: number
  tAmountSub?: number | null
  pAmountSub?: number
  bSaleCostSub?: number
  bQty?: number
  wQty?: number
  retQty?: number
}

export interface UpdateBulkSaleSubInput {
  idBProduct?: number
  code?: string | null
  qty?: number
  rate?: number
  amountSub?: number
  discountSub?: number
  vatSub?: number
  vAmountSub?: number
  tAmountSub?: number | null
  pAmountSub?: number
  bSaleCostSub?: number
  bQty?: number
  wQty?: number
  retQty?: number
}

// -- Bulk Sale Expense Types (mirrors Sale_SaleExp) ------

export interface BulkSaleExpenseDTO {
  idBSaleExpense: number
  idBSale: number
  idd: number
  idPaid: number
  idLogin: number
  idCashier: number
  idSupplier: number
  supplierName: string
  expDescription: string | null
  bSaleExp: number
  bSaleExpPaid: number
}

export interface CreateBulkSaleExpenseInput {
  idBSale: number
  idd: number
  idPaid: number
  idLogin?: number
  idCashier?: number
  idSupplier: number
  expDescription?: string | null
  bSaleExp?: number
  bSaleExpPaid?: number
}

export interface UpdateBulkSaleExpenseInput {
  idd?: number
  idPaid?: number
  idSupplier?: number
  expDescription?: string | null
  bSaleExp?: number
  bSaleExpPaid?: number
}

// -- Bulk Sale Payment Types (mirrors Sale_SalePayment) ------

export interface BulkSalePaymentDTO {
  idBSalePayment: number
  idBSale: number
  idd: number
  idPaid: number
  idLogin: number
  idCashier: number
  paymentDate: number
  paymentAmount: number
  paymentType: string
  description: string
  cashIN: number
  paid: number
}

export interface CreateBulkSalePaymentInput {
  idBSale: number
  idd: number
  idPaid: number
  idLogin?: number
  idCashier?: number
  paymentDate?: number
  paymentAmount?: number
  paymentType?: string
  description?: string
  cashIN?: number
  paid?: number
}

export interface UpdateBulkSalePaymentInput {
  idd?: number
  idPaid?: number
  paymentDate?: number
  paymentAmount?: number
  paymentType?: string
  description?: string
  cashIN?: number
  paid?: number
}

// -- Legacy aliases (for routes that still reference old names — keep compiling) ------

export type BulkPaymentDTO = BulkSalePaymentDTO
export type CreateBulkPaymentInput = CreateBulkSalePaymentInput
export type UpdateBulkPaymentInput = UpdateBulkSalePaymentInput

// Bulk products were a separate legacy table; now subsumed by Bulk_SaleSub product-based.
// Keep aliases so old Total/index.ts bulk-products routes compile if not yet removed.
export interface BulkSaleProductDetailDTO {
  idBulkSaleProduct: number
  idBSale: number
  idBProduct: number
  productName: string
  qty: number
  rate: number
  amount: number
  discount: number
  pAmount: number
  vat: number
  vAmountSub: number
}
export interface CreateBulkSaleProductInput { idBSale: number; idBProduct: number; qty?: number; rate?: number; amount?: number; discount?: number; pAmount?: number; vat?: number; vAmountSub?: number }
export interface UpdateBulkSaleProductInput { idBProduct?: number; qty?: number; rate?: number; amount?: number; discount?: number; pAmount?: number; vat?: number; vAmountSub?: number }

// Legacy Bulk_Category / Bulk_Description lookups — no tables in new family; keep empty aliases.
export type BulkCategory = { idCategory: number; category: string }
export type BulkDescription = { idDescription: number; description: string }

//#region apps/api/src/slices/Total/TotalSale/TotalSale.types.ts
/**
 * Sale-specific type definitions extracted from Total.types.ts.
 * Includes sales detail DTOs, sale detail DTOs, sub-items, and payment types.
 * Bulk types moved to TotalBulk/TotalBulk.types.ts (IDBSale/BSale).
 */
//#endregion

// ── Domain Detail DTOs ──────

/**
 * Sales item - one row from Sale_Sale for a given day.
 */
export interface SalesItemDTO {
  idSale: number
  saleAmount: number
  discount: number
  subtotal: number
  paid: number
  vat: number
  finalized: number
}

/**
 * Sales detail DTO - one day with all sales items.
 */
export interface SalesDetailDTO {
  idDate: number
  date: string
  wDay: string
  items: SalesItemDTO[]
}

// ── Sale Detail DTO ──────

/**
 * Sale detail DTO — full Sale_Sale row with JOINed names.
 * Mirrored in web Total.types.ts.
 */
export interface SaleDetailDTO {
  idSale: number
  idd: number
  iddFormatted: string          // DD/MM/YYYY computed from IDD
  idLogin: number
  loginName: string              // JOINed from Auth
  idCashier: number
  cashierName: string            // JOINed from Auth
  idCustomer: number
  customerName: string           // JOINed from Com_Customer
  saleAmount: number             // TAM
  discount: number
  cashIN: number
  paid: number
  vat: number                    // VAT
  vAmount: number
  pAmount: number
  saleExp: number                // Sale_Exp
  saleExpPaid: number            // Sale_ExpPaid
  finalized: number              // Lock
  order: number                  // Order
  pending: number                // Pending
  return_: number                // Return
  pay: number                    // Pay
}

/**
 * Update Sale Input — editable fields for PUT /api/total/sale/:idSale.
 * All fields are optional; only provided fields will be updated.
 */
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

// ── Sale Sub Types ──────

/**
 * Sale sub-item DTO — one row from Sale_SaleSub joined with product name.
 */
export interface SaleSubDetailDTO {
  idSaleSub: number
  idSale: number
  idProduct: number
  productName: string          // JOINed from Prod_Product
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

/**
 * Sale payment DTO — one row from Sale_SalePayment.
 */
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

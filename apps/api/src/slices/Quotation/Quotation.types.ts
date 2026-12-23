//#region src/slices/Quotation/Quotation.types.ts
/**
 * Type definitions for the Quotation domain.
 * - QuotationSettingsDTO  : single-row company letterhead + defaults
 * - QuotationStatusDTO    : status lookup
 * - QuotationDTO          : quotation header (enriched with names)
 * - QuotationItemDTO      : free-text line item
 * - Create/Update inputs + query params
 */
//#endregion

// -- Settings -----------------------------------------------------------------

export interface QuotationSettingsDTO {
  idSetting: number
  companyName: string
  phone: string | null
  address: string | null
  email: string | null
  trn: string | null
  website: string | null
  defaultVat: number
  footerNote: string | null
  updatedAt: number | null
}

export interface UpdateQuotationSettingsInput {
  companyName?: string
  phone?: string | null
  address?: string | null
  email?: string | null
  trn?: string | null
  website?: string | null
  defaultVat?: number
  footerNote?: string | null
}

// -- Status lookup -------------------------------------------------------------

export interface QuotationStatusDTO {
  idStatus: number
  label: string
  description: string | null
  sortOrder: number
}

export interface CreateQuotationStatusInput {
  label: string
  description?: string | null
  sortOrder?: number
}

export interface UpdateQuotationStatusInput {
  label?: string
  description?: string | null
  sortOrder?: number
}

// -- Items --------------------------------------------------------------------

export interface QuotationItemDTO {
  idQuotationItem: number
  idQuotation: number
  sortOrder: number
  description: string
  qty: number
  price: number
  total: number
}

export interface QuotationItemInput {
  description: string
  qty: number
  price: number
}

// -- Header -------------------------------------------------------------------

export interface QuotationDTO {
  idQuotation: number
  qtnNo: string
  version: number
  isLatest: number
  idd: number
  validUntil: number | null
  idCustomer: number
  idSalesman: number | null
  idLogin: number
  idStatus: number
  currency: string
  vatPercent: number
  subTotal: number
  vatAmount: number
  totalAmount: number
  notes: string | null
  terms: string | null
  createdAt: number | null
  updatedAt: number | null
  isDeleted: number
  customerName?: string | null
  customerAddress?: string | null
  customerPhone?: string | null
  customerTrn?: string | null
  salesmanName?: string | null
  statusLabel?: string | null
  items?: QuotationItemDTO[]
}

export interface CreateQuotationInput {
  idd: number
  validUntil?: number | null
  idCustomer: number
  customerAddress?: string | null
  customerTrn?: string | null
  idSalesman?: number | null
  idLogin?: number
  idStatus?: number
  currency?: string
  vatPercent?: number
  notes?: string | null
  terms?: string | null
  items?: QuotationItemInput[]
}

export interface UpdateQuotationInput {
  idd?: number
  validUntil?: number | null
  idCustomer?: number
  customerAddress?: string | null
  customerTrn?: string | null
  idSalesman?: number | null
  idStatus?: number
  currency?: string
  vatPercent?: number
  notes?: string | null
  terms?: string | null
  items?: QuotationItemInput[]
}

export interface QuotationQueryParams {
  from?: number
  to?: number
  idCustomer?: number
  idStatus?: number
  search?: string
  includeDeleted?: boolean
  includeAllVersions?: boolean
}

// -- Shared computed totals ----------------------------------------------------

export interface QuotationTotals {
  subTotal: number
  vatAmount: number
  totalAmount: number
}

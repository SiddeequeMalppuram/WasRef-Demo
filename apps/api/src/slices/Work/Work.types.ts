//#region src/slices/Work/Work.types.ts
/**
 * Combined type definitions for Work, MainWork, and OrderWork.
 * Covers all /work-* endpoints.
 */
//#endregion

// ══════════════════════════════════════════════════════════════════════════════
// Work Types (/work-* endpoints)
// ══════════════════════════════════════════════════════════════════════════════

// ── Work: Lookup Tables ───────────────────────────────────────────────────────

export interface WorkStatusDTO {
  idStatus: number
  label: string
  description: string | null
  sortOrder: number
}

export interface CreateWorkStatusInput {
  label: string
  description?: string | null
  sortOrder?: number
}

export interface UpdateWorkStatusInput {
  label?: string
  description?: string | null
  sortOrder?: number
}

export interface WorkStageDTO {
  idStage: number
  label: string
  description: string | null
  sortOrder: number
}

export interface CreateWorkStageInput {
  label: string
  description?: string | null
  sortOrder?: number
}

export interface UpdateWorkStageInput {
  label?: string
  description?: string | null
  sortOrder?: number
}

export interface WorkCategoryDTO {
  idCategory: number
  category: string
  sortOrder: number
}

export interface CreateWorkCategoryInput {
  category: string
  sortOrder?: number
}

export interface UpdateWorkCategoryInput {
  category?: string
  sortOrder?: number
}

export interface WorkDescriptionDTO {
  idDescription: number
  description: string
  sortOrder: number
}

export interface CreateWorkDescriptionInput {
  description: string
  sortOrder?: number
}

export interface UpdateWorkDescriptionInput {
  description?: string
  sortOrder?: number
}

// ── Work: Core Entity ─────────────────────────────────────────────────────────

export interface WorkWorkDTO {
  idWork: number
  billNo?: string | null
  idd: number
  idPaid: number
  idLogin: number
  idCashier: number
  idCustomer: number
  idProducer: number
  idDirector: number
  idExecutor: number
  idHelper: number
  idStatus: number
  idStage: number
  workAmount: number
  discount: number
  cashIN: number
  workPaid: number
  vatAmount: number
  prodAmount: number
  finalAmount: number
  workCredit: number
  work_Exp: number
  work_ExpPaid: number
  lock: number
  dateOrder: number
  timeOrder: number
  pending: number
  refunded: number
  finalized: number
  pay: number
  cashOut: number
}

export interface CreateWorkWorkInput {
  billNo?: string | null
  idd: number
  idPaid: number
  idLogin: number
  idCashier?: number
  idCustomer: number
  idProducer: number
  idDirector: number
  idExecutor?: number
  idHelper?: number
  idStatus?: number
  idStage?: number
  workAmount?: number
  discount?: number
  cashIN?: number
  workPaid?: number
  vatAmount?: number
  prodAmount?: number
  finalAmount?: number
  workCredit?: number
  work_Exp?: number
  work_ExpPaid?: number
  lock?: number
  dateOrder?: number
  timeOrder?: number
  pending?: number
  refunded?: number
  finalized?: number
  pay?: number
}

export interface UpdateWorkWorkInput {
  billNo?: string | null
  idd?: number
  idPaid?: number
  idLogin?: number
  idCashier?: number
  idCustomer?: number
  idProducer?: number
  idDirector?: number
  idExecutor?: number
  idHelper?: number
  idStatus?: number
  idStage?: number
  workAmount?: number
  discount?: number
  cashIN?: number
  workPaid?: number
  vatAmount?: number
  prodAmount?: number
  finalAmount?: number
  workCredit?: number
  work_Exp?: number
  work_ExpPaid?: number
  lock?: number
  dateOrder?: number
  timeOrder?: number
  pending?: number
  refunded?: number
  finalized?: number
  pay?: number
}

export interface WorkWorkQueryParams {
  idCustomer?: number
  idStatus?: number
  idStage?: number
  idd?: number
  search?: string
  sortBy?: 'idWork' | 'idd' | 'workAmount' | 'discount' | 'workPaid' | 'order'
  sortOrder?: 'asc' | 'desc'
  limit?: number
  offset?: number
}

// ── Work: Related Entities ────────────────────────────────────────────────────

export interface WorkCashDTO {
  idWorkCash: number
  idWork: number
  idLogin: number
  idCashier: number
  idPaid: number
  work_Cash: number
  work_ExpPaid: number
}

export interface CreateWorkCashInput {
  idWork: number
  idLogin: number
  idCashier: number
  idPaid: number
  work_Cash?: number
  work_ExpPaid?: number
}

export interface UpdateWorkCashInput {
  idLogin?: number
  idCashier?: number
  idPaid?: number
  work_Cash?: number
  work_ExpPaid?: number
}

export interface WorkWorkSubDTO {
  idWorkSub: number
  idWork: number
  idCategory: number
  description: string | null
  qty: number
  rate: number
  amountSub: number
  discountSub: number
  vatSub: number
  vAmountSub: number
  tAmountSub: number | null
  // legacy aliases (for backward compat, will be removed)
  amount?: number
  discount?: number
  vat?: number
  svAmountSub?: number
}

export interface CreateWorkWorkSubInput {
  idWork: number
  idCategory: number
  description?: string | null
  qty?: number
  rate?: number
  amountSub?: number
  discountSub?: number
  vatSub?: number
  vAmountSub?: number
  tAmountSub?: number | null
  // legacy
  amount?: number
  discount?: number
  vat?: number
  svAmountSub?: number
}

export interface UpdateWorkWorkSubInput {
  idCategory?: number
  description?: string | null
  qty?: number
  rate?: number
  amountSub?: number
  discountSub?: number
  vatSub?: number
  vAmountSub?: number
  tAmountSub?: number | null
  // legacy
  amount?: number
  discount?: number
  vat?: number
  svAmountSub?: number
}

export interface WorkWorkExpenseDTO {
  idWorkExpense: number
  idWork: number
  idd: number
  idPaid: number
  idLogin: number
  idCashier: number
  idSupplier: number
  expDescription: string | null
  work_Exp: number
  work_ExpPaid: number
}

export interface CreateWorkWorkExpenseInput {
  idWork: number
  idd: number
  idPaid: number
  idLogin?: number
  idCashier?: number
  idSupplier: number
  expDescription?: string | null
  work_Exp?: number
  work_ExpPaid?: number
}

export interface UpdateWorkWorkExpenseInput {
  idd?: number
  idPaid?: number
  idLogin?: number
  idCashier?: number
  idSupplier?: number
  expDescription?: string | null
  work_Exp?: number
  work_ExpPaid?: number
}

export interface WorkProductDTO {
  idWorkProduct: number
  idWork: number
  idProduct: number
  qty: number
  pRate: number
  mRate: number
  pAmount: number
}

export interface CreateWorkProductInput {
  idWork: number
  idProduct: number
  qty?: number
  pRate?: number
  mRate?: number
  pAmount?: number
}

export interface UpdateWorkProductInput {
  idWork?: number
  idProduct?: number
  qty?: number
  pRate?: number
  mRate?: number
  pAmount?: number
}

export interface WorkPaymentDTO {
  idWorkPayment: number
  idWork: number
  idd: number
  idPaid: number
  idLogin: number
  idCashier: number
  paymentType: string | null
  description: string | null
  cashIN: number
  paid: number
}

export interface CreateWorkPaymentInput {
  idWork: number
  idd: number
  idPaid: number
  idLogin?: number
  idCashier?: number
  paymentType?: string | null
  description?: string | null
  cashIN?: number
  paid?: number
}

export interface UpdateWorkPaymentInput {
  idd?: number
  idPaid?: number
  idLogin?: number
  idCashier?: number
  paymentType?: string | null
  description?: string | null
  cashIN?: number
  paid?: number
}

// ══════════════════════════════════════════════════════════════════════════════
// View Types (no Work* equivalents)
// ══════════════════════════════════════════════════════════════════════════════

export interface MainWorkMainWorkIDMainDTO {
  IDDate: number
  WDay: string
  Month: string
  formattedDate?: string
}

export interface MainWorkMainFinalDTO {
  IDDate: number
  WDay: string
  Month: string
  Work_Work: number
  Work_WorkVat: number
  Work_WorkPaid: number
  Work_WorkExp: number
  Work_WorkExpPaid: number
  Work_WorkCost: number
  formattedDate?: string
}

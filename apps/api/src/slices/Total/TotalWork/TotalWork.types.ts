//#region apps/api/src/slices/Total/TotalWork/TotalWork.types.ts
/**
 * Work-specific type definitions extracted from Total.types.ts.
 * Includes work order DTOs, work sub-item DTOs, and CRUD input types.
 */
//#endregion

// ── Day Detail DTOs ──────

/**
 * Work order summary - one row from Work_Work for a given day.
 * Field names match SQL column names in camelCase (project convention).
 * Includes the generated `sAmount` column (computed as TAM - Discount).
 * Includes formatted dates and lookup names for display.
 */
export interface WorkOrderSummaryDTO {
  idWork: number
  idDate: number
  idDateFormatted: string
  idCustomer: number
  customerName: string
  idProducer: number
  producerName: string
  idDirector: number
  directorName: string
  idStatus: number
  idStage: number
  workAmount: number
  discount: number
  sAmount: number
  workPaid: number
  cashIN: number
  vatAmount: number
  prodAmount: number
  workExp: number
  workExpPaid: number
  finalized: number
  dateOrder: number
  dateOrderFormatted: string
}

/**
 * Day detail DTO - one day with all work orders for that day.
 * `idDate` is the YYYYMMDD integer primary key; `date` and `wDay` are pre-formatted text.
 */
export interface DayDetailDTO {
  idDate: number
  date: string
  wDay: string
  workOrders: WorkOrderSummaryDTO[]
}

// ── Work Order Detail DTOs ──────

/**
 * Work sub-item DTO - one row from Work_WorkSub.
 * Includes the generated `svAmountSub` column (computed as (Amount - Discount) + VAmountSub).
 * Includes categoryName from Work_Category lookup.
 */
export interface WorkSubDetailDTO {
  idWorkSub: number
  idWork: number
  idCategory: number
  categoryName: string
  description: string
  qty: number
  rate: number
  amount: number
  discount: number
  pAmount: number
  vat: number
  vAmountSub: number
  svAmountSub: number
  workExp: number
  workExpPaid: number
}

/**
 * Work order detail DTO - one work order paired with all its sub-items.
 */
export interface WorkOrderDetailDTO {
  workOrder: WorkOrderSummaryDTO
  subItems: WorkSubDetailDTO[]
}

// ── Update/Create Input ──────

/**
 * Update Work Order Input - editable fields for PUT /api/total/work-order/:idWork.
 * All fields are optional; only provided fields will be updated.
 */
export interface UpdateWorkOrderInput {
  idStatus?: number
  idStage?: number
  workAmount?: number
  discount?: number
  cashIN?: number
  workPaid?: number
  vatAmount?: number
  prodAmount?: number
  workExp?: number
  workExpPaid?: number
  finalized?: number
}

/**
 * Update Work Sub Input - editable fields for PATCH /api/total/work-sub/:idWorkSub.
 * All fields are optional; only provided fields will be updated.
 */
export interface UpdateWorkSubInput {
  idCategory?: number
  description?: string | null
  qty?: number
  rate?: number
  amount?: number
  discount?: number
  pAmount?: number
  vat?: number
  vAmountSub?: number
}

/**
 * Create Work Sub Input - fields for POST /api/total/work-sub.
 */
export interface CreateWorkSubInput {
  idWork: number
  idCategory: number
  description?: string | null
  qty?: number
  rate?: number
  amount?: number
  discount?: number
  pAmount?: number
  vat?: number
  vAmountSub?: number
}

//#region apps/web/src/features/Work/Work.types.ts
/**
 * Consolidated type definitions for the Work feature.
 * Merged from WorkLookups.types.ts, WorkMain.types.ts, and WorkOrder.types.ts.
 */
//#endregion

import type { ComResourceDTO } from '../Com/Resources/Resources.types'
import type { ComSupplierDTO } from '../Com/Supplier/Supplier.types'

// ── Lookup DTOs ────────────────────────────────────────────────────────────────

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

// ── Lookup Row Types (WorkLookups only) ────────────────────────────────────────

export type WorkLookupType = 'status' | 'stage' | 'category' | 'description'

export type WorkStatusRow = WorkStatusDTO & {
  isEditing: boolean
  hasChanges: boolean
  isNew: boolean
  originalLabel: string
  originalDescription: string | null
  originalSortOrder: number
}

export type WorkStageRow = WorkStageDTO & {
  isEditing: boolean
  hasChanges: boolean
  isNew: boolean
  originalLabel: string
  originalDescription: string | null
  originalSortOrder: number
}

export type WorkCategoryRow = WorkCategoryDTO & {
  isEditing: boolean
  hasChanges: boolean
  isNew: boolean
  originalCategory: string
  originalSortOrder: number
}

export type WorkDescriptionRow = WorkDescriptionDTO & {
  isEditing: boolean
  hasChanges: boolean
  isNew: boolean
  originalDescription: string
  originalSortOrder: number
}

// ── Work IDMain DTO ────────────────────────────────────────────────────────────

export interface WorkIDMainDTO {
  IDDate: number
  WDay: string
  Month: string
  SDate?: string
  formattedDate?: string
}

// ── Work MainFinal DTO ─────────────────────────────────────────────────────────

export interface WorkMainFinalDTO {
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

// ── Core Work DTO ──────────────────────────────────────────────────────────────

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
  tam: number
  discount: number
  cashIN: number
  paid: number
  vAmount: number
  pAmount: number
  work_Exp: number
  work_ExpPaid: number
  lock: number
  dateOrder: number
  timeOrder: number
  pending: number
  refunded: number
  finalized: number
  pay: number
  sAmount: number
  cashOut: number
  profit: number
  svAmount: number
  credit: number

  // ── API-accurate amount names ────────────────────────────────────────────────
  // The Worker returns these names (see apps/api/src/slices/Work/Work.types.ts
  // WorkWorkDTO) — the legacy `tam`/`paid`/`vAmount`/`pAmount`/`credit` keys above
  // are kept only because Work.utils.ts still reads them. Optional here so the
  // rows stay assignable from either shape while the two converge.
  workAmount?: number
  workPaid?: number
  vatAmount?: number
  prodAmount?: number
  finalAmount?: number
  workCredit?: number
}

export type WorkWorkActiveDTO = WorkWorkDTO

// ── Work Create / Update Inputs ────────────────────────────────────────────────

export interface CreateWorkWorkInput {
  billNo?: string | null
  idd: number
  idPaid: number
  idLogin: number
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

// ── Work Query Params ──────────────────────────────────────────────────────────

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

// ── Work Cash DTO ──────────────────────────────────────────────────────────────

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

// ── Work Sub DTO ───────────────────────────────────────────────────────────────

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
  // legacy aliases (deprecated, kept for compat)
  amount?: number
  discount?: number
  vat?: number
  svAmountSub?: number
  pAmount?: number
  work_Exp?: number
  work_ExpPaid?: number
}

export interface CreateWorkSubInput {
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
  pAmount?: number
}

export interface UpdateWorkSubInput {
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
  pAmount?: number
}

// ── Work Sub Expense DTO ───────────────────────────────────────────────────────

export interface WorkWorkSubExpenseDTO {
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

export interface CreateWorkSubExpenseInput {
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

export interface UpdateWorkSubExpenseInput {
  idd?: number
  idPaid?: number
  idLogin?: number
  idCashier?: number
  idSupplier?: number
  expDescription?: string | null
  work_Exp?: number
  work_ExpPaid?: number
}

// ── Work Product DTO ───────────────────────────────────────────────────────────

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

// ── Work Payment DTO ───────────────────────────────────────────────────────────

export interface WorkPaymentDTO {
  idWorkPayment?: number
  idWork: number
  idd: number
  idPaid: number
  idLogin?: number
  idCashier?: number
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

// ── Work Customer DTO ──────────────────────────────────────────────────────────

export interface WorkCustomerDTO {
  idCustomer: number
  customerName: string
  phone1: string | null
  phone2: string | null
  city: string | null
  address: string | null
  locLatitude?: string | null
  locLongitude?: string | null
  idDirector?: number | null
}

// ── Lookup Data ────────────────────────────────────────────────────────────────

export interface LookupData {
  statuses: WorkStatusDTO[]
  stages: WorkStageDTO[]
  categories: WorkCategoryDTO[]
  descriptions: WorkDescriptionDTO[]
  idMain: WorkIDMainDTO[]
  workCustomers: WorkCustomerDTO[]
  allResources: ComResourceDTO[]
  producers: ComResourceDTO[]
  directors: ComResourceDTO[]
  executors: ComResourceDTO[]
  suppliers: ComSupplierDTO[]
}

// ── WorkMain UI Types ──────────────────────────────────────────────────────────

export interface WorkOrderRow extends WorkWorkDTO {
  idd: number
  idLogin: number
  idCustomer: number
  idProducer: number
  idDirector: number
  idExecutor: number
  idHelper: number
  idStatus: number
  idStage: number
  workAmount: number
  workPaid: number
  vatAmount: number
  prodAmount: number
  workCredit: number
  isEditing: boolean
  hasChanges: boolean
  isNew: boolean
  originalIdd: number
  originalIdLogin: number
  originalIdCashier: number
  originalIdCustomer: number
  originalIdProducer: number
  originalIdDirector: number
  originalIdExecutor: number
  originalIdHelper: number
  originalIdStatus: number
  originalIdStage: number
  originalTam: number
  originalDiscount: number
  originalCashIN: number
  originalPaid: number
  originalVAmount: number
  originalPAmount: number
  originalWork_Exp: number
  originalWork_ExpPaid: number
  originalLock: number
  originalDateOrder: number
  originalTimeOrder: number
  originalPending: number
  originalPay: number
}

export interface WorkOrderDateGroup {
  idd: number
  idDate?: number
  date: string
  dayName: string
  workOrders: WorkOrderRow[]
  totalCredit: number
  workMainFinalWork: number
  workMainFinalVat: number
  workMainFinalPaid: number
  workMainFinalExp: number
  workMainFinalExpPaid: number
  workMainFinalCost: number
}

export interface ParentViewState {
  expandedGroups: Set<number>
  selectedGroup: number | null
}

export interface SortOptions {
  field: keyof WorkOrderRow
  direction: 'asc' | 'desc'
}

export interface SubTableData {
  workSubs: WorkWorkSubDTO[]
  WorkSubExpenses: WorkWorkSubExpenseDTO[]
  WorkProducts: WorkProductDTO[]
  WorkPayments: WorkPaymentDTO[]
}

export interface WorkOrderProps {
  dateGroups: WorkOrderDateGroup[]
  loading: boolean
  parentViewState: ParentViewState
  setParentViewState: (state: Partial<ParentViewState>) => void
  sortOptions: SortOptions
  onSortChange: (field: keyof WorkOrderRow) => void
  onEdit: (order: WorkOrderRow) => void
  onDelete: (id: number) => void
  onSave: (id: number, data: any) => void
  onCancel: () => void
  onAddNewOrder?: (parentId: number, data?: Partial<WorkOrderRow>) => void
  lookupData: LookupData
  subTableDataMap: Map<number, SubTableData>
  expandedWorkOrders: Set<number>
  onToggleExpand: (workOrderId: number, expanded: boolean) => void
  onUpdateWorkSub: (id: number, data: any) => void
  onCreateWorkSub: (data: any) => void
  onDeleteWorkSub: (id: number) => void
  onUpdateMainWorkSubExpense: (id: number, data: any) => void
  onCreateMainWorkSubExpense: (data: any) => void
  onDeleteMainWorkSubExpense: (id: number) => void
  onUpdateMainWorkProduct: (id: number, data: any) => void
  onCreateMainWorkProduct: (data: any) => void
  onDeleteMainWorkProduct: (id: number) => void
  onUpdateMainWorkPayment: (id: number, data: any) => void
  onCreateMainWorkPayment: (data: any) => void
  onDeleteMainWorkPayment: (id: number) => void
}

// ── Type Aliases (WorkMain) ────────────────────────────────────────────────────

export type WorkMainStatusDTO = WorkStatusDTO
export type WorkMainStageDTO = WorkStageDTO
export type WorkMainCategoryDTO = WorkCategoryDTO
export type WorkMainDescriptionDTO = WorkDescriptionDTO
export type WorkMainIDMainDTO = WorkIDMainDTO

// ── WorkOrder UI Types ─────────────────────────────────────────────────────────

export interface WorkWorkRow extends WorkWorkActiveDTO {
  isEditing: boolean
  hasChanges: boolean
  isNew: boolean
  originalIdd: number
  originalIdLogin: number
  originalIdCashier: number
  originalIdCustomer: number
  originalIdProducer: number
  originalIdDirector: number
  originalIdExecutor: number
  originalIdHelper: number
  originalIdStatus: number
  originalIdStage: number
  originalTam: number
  originalDiscount: number
  originalCashIN: number
  originalPaid: number
  originalVAmount: number
  originalPAmount: number
  originalWork_Exp: number
  originalWork_ExpPaid: number
  originalLock: number
  originalDateOrder: number
  originalTimeOrder: number
  originalPending: number
  originalPay: number
}

export interface WorkWorkOrderProps {
  workOrders: WorkWorkRow[]
  loading: boolean
  lookupData: LookupData
  onEdit: (order: WorkWorkRow) => void
  onSave: (id: number, data: any) => void
  onDelete: (id: number) => void
  subTableDataMap: Map<number, OrderSubTableData>
  expandedWorkOrders: Set<number>
  onToggleExpand: (workOrderId: number, expanded: boolean) => void
  onUpdateWorkSub: (id: number, data: any) => void
  onCreateWorkSub: (data: any) => void
  onDeleteWorkSub: (id: number) => void
  onUpdateWorkWorkSubExpense: (id: number, data: any) => void
  onCreateWorkWorkSubExpense: (data: any) => void
  onDeleteWorkWorkSubExpense: (id: number) => void
  onUpdateWorkProduct: (id: number, data: any) => void
  onCreateWorkProduct: (data: any) => void
  onDeleteWorkProduct: (id: number) => void
  onUpdateWorkPayment: (id: number, data: any) => void
  onCreateWorkPayment: (data: any) => void
  onDeleteWorkPayment: (id: number) => void
}

export interface OrderSortOptions {
  field: keyof WorkWorkRow
  direction: 'asc' | 'desc'
}

export type OrderSubTableData = SubTableData

// ── WorkOrder Batch Form Types ─────────────────────────────────────────────────

export interface WorkWorkFormRow {
  idd: number
  idLogin: number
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
  work_Exp: number
  work_ExpPaid: number
  lock: number
  dateOrder: number
  timeOrder: number
  pending: number
  refunded: number
  finalized: number
  pay: number
}

export interface WorkWorkSubRow {
  idWork: number
  idCategory: number | undefined
  description: string
  qty: number
  rate: number
  amountSub: number
  discountSub: number
  vatSub: number
  vAmountSub: number
  tAmountSub: number | null
  // legacy
  amount?: number
  discount?: number
  vat?: number
  svAmountSub?: number
}

export interface WorkWorkPaymentRow {
  idWork: number
  idd: number
  idPaid: number
  idCashier: number
  paymentType: string
  description: string
  cashIN: number
  paid: number
}

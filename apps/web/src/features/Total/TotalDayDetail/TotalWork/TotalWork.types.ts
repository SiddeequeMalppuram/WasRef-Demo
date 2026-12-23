//#region apps/web/src/features/Total/TotalDayDetail/TotalWork/TotalWork.types.ts
/**
 * Work-specific type definitions extracted from Total.types.ts.
 * Includes work order DTOs, sub-item DTOs, product/expense/payment types, and column defs.
 */
//#endregion

// ── Day Detail Types ──────

export interface WorkOrderSummaryDTO {
  idWork: number
  idd: number
  iddFormatted: string
  idCustomer: number
  customerName: string
  idProducer: number
  producerName: string
  idDirector: number
  directorName: string
  idExecutor: number
  executorName: string
  idStatus: number
  idStage: number
  tam: number
  discount: number
  sAmount: number
  paid: number
  cashIN: number
  vAmount: number
  pAmount: number
  workExp: number
  workExpPaid: number
  finalized: number
  dateOrder: number
  dateOrderFormatted: string
}

export interface DayDetailDTO {
  idDate: number
  date: string
  wDay: string
  workOrders: WorkOrderSummaryDTO[]
}

// ── Work Sub Detail Types ──────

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
  workExp: number
  workExpPaid: number
  vat: number
  vAmountSub: number
  svAmountSub: number
}

export interface WorkOrderDetailDTO {
  workOrder: WorkOrderSummaryDTO
  subItems: WorkSubDetailDTO[]
}

// ── Update/Create Input ──────

export interface UpdateWorkOrderInput {
  idStatus?: number
  idStage?: number
  tam?: number
  discount?: number
  cashIN?: number
  paid?: number
  vAmount?: number
  pAmount?: number
  workExp?: number
  workExpPaid?: number
  finalized?: number
}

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

// ── Work Sub Expense Types ──────

export interface WorkSubExpenseDTO {
  idWorkSubExp: number
  idWorkSub: number
  expDescription: string | null
  work_Exp: number
  work_ExpPaid: number
}

export interface CreateWorkSubExpenseInput {
  idWorkSub: number
  expDescription?: string | null
  work_Exp?: number
  work_ExpPaid?: number
}

export interface UpdateWorkSubExpenseInput {
  expDescription?: string | null
  work_Exp?: number
  work_ExpPaid?: number
}

// ── Work Sub Product Types ──────

export interface WorkSubProductDTO {
  idWorkProduct: number
  idWorkSub: number
  idProduct: number
  productName?: string
  qty: number
  pRate: number
  pAmount: number
}

export interface CreateWorkSubProductInput {
  idWorkSub: number
  idProduct: number
  qty?: number
  pRate?: number
  pAmount?: number
}

export interface UpdateWorkSubProductInput {
  idProduct?: number
  qty?: number
  pRate?: number
  pAmount?: number
}

// ── Work Payment Types ──────

export interface WorkPaymentDTO {
  idWorkPayment: number
  idWork: number
  idPaid: number
  paymentType: string | null
  description: string | null
  cashIN: number
  paid: number
}

export interface CreateWorkPaymentInput {
  idWork: number
  idPaid: number
  paymentType?: string | null
  description?: string | null
  cashIN?: number
  paid?: number
}

export interface UpdateWorkPaymentInput {
  idPaid?: number
  paymentType?: string | null
  description?: string | null
  cashIN?: number
  paid?: number
}

// ── Modal State ──────

export interface WorkOrderDetailModalState {
  isOpen: boolean
  idWork: number | null
  loading: boolean
  error: string | null
}

// ── Column Definitions ──────

export interface WorkOrderColumnDef {
  key: string
  label: string
  align: 'left' | 'center' | 'right'
}

export interface WorkSubColumnDef {
  key: string
  label: string
  align: 'left' | 'right'
}

export const WORK_ORDER_COLUMNS: WorkOrderColumnDef[] = [
  { key: 'idWork',          label: '#',          align: 'left' },
  { key: 'iddFormatted',     label: 'IDD',        align: 'center' },
  { key: 'customerName',    label: 'Customer',   align: 'left' },
  { key: 'directorName',    label: 'Director',    align: 'left' },
  { key: 'tam',             label: 'TAM',         align: 'right' },
  { key: 'discount',        label: 'Disc',        align: 'right' },
  { key: 'sAmount',         label: 'Subtotal',    align: 'right' },
  { key: 'paid',            label: 'Paid',        align: 'right' },
  { key: 'vAmount',         label: 'VAT',         align: 'right' },
  { key: 'finalized',       label: 'Final',       align: 'right' },
]

export const WORK_SUB_COLUMNS: WorkSubColumnDef[] = [
  { key: 'action',        label: 'Action',    align: 'left' },
  { key: 'idWorkSub',     label: 'idSub',     align: 'right' },
  { key: 'categoryName',  label: 'Category',  align: 'left' },
  { key: 'description',   label: 'Description', align: 'left' },
  { key: 'amount',        label: 'Amount',    align: 'right' },
  { key: 'qty',           label: 'Qty',       align: 'right' },
  { key: 'rate',          label: 'Rate',      align: 'right' },
  { key: 'workExp',       label: 'Exp',       align: 'right' },
  { key: 'workExpPaid',   label: 'ExpPaid',   align: 'right' },
  { key: 'pAmount',       label: 'pAmt',      align: 'right' },
  { key: 'discount',      label: 'Disc',      align: 'right' },
  { key: 'vat',           label: 'VAT',       align: 'right' },
  { key: 'vAmountSub',    label: 'vAmt',      align: 'right' },
  { key: 'svAmountSub',   label: 'svAmt',     align: 'right' },
]

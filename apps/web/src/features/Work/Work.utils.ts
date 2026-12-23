//#region apps/web/src/features/Work/Work.utils.ts
/**
 * Consolidated utility functions for the Work feature.
 * Merged from WorkMain.utils.ts, WorkOrder.utils.ts, and WorkLookupsEdit.utils.ts.
 * Unified twins: loadLookupData, loadSubTableData, loadAllSubTableData, filterWorkOrders,
 * sortWorkOrders, calculateWorkTotals.
 */
//#endregion

import { parseIDD, formatIDDDateShort, getDayNameFromIDD } from '@/core/lib/Aib.utils'

import type {
  WorkOrderRow,
  WorkWorkRow,
  LookupData,
  SortOptions,
  OrderSortOptions,
  ParentViewState,
  SubTableData,
  WorkOrderDateGroup,
  WorkWorkSubDTO,
  WorkWorkSubExpenseDTO,
  WorkProductDTO,
  WorkPaymentDTO,
  WorkWorkDTO,
  WorkMainFinalDTO,
  WorkIDMainDTO,
  WorkWorkFormRow,
  WorkWorkSubRow,
  WorkWorkPaymentRow,
  CreateWorkWorkInput,
  UpdateWorkWorkInput,
  WorkStatusRow,
  WorkStageRow,
  WorkCategoryRow,
  WorkDescriptionRow,
} from './Work.types'
import type { User } from '../Auth'
import {
  getWorkWorks,
  getActiveWorkWorks,
  getWorkStatuses,
  getWorkStages,
  getWorkCategories,
  getWorkDescriptions,
  getIDMain,
  getAllWorkWorkSubs,
  getAllWorkWorkSubExpenses,
  getAllWorkProducts,
  getAllWorkPayments,
  getWorkWorkSubs,
  getWorkWorkExpenses,
  getWorkProducts,
  getWorkPayments,
  createWorkStatus,
  updateWorkStatus,
  deleteWorkStatus,
  createWorkStage,
  updateWorkStage,
  deleteWorkStage,
  createWorkCategory,
  updateWorkCategory,
  deleteWorkCategory,
  createWorkDescription,
  updateWorkDescription,
  deleteWorkDescription,
} from './Work.api'
import { getWorkCustomers } from '../Com/Customer/Customer.api'
import { getComResources } from '../Com/Resources/Resources.api'
import { getComSuppliers } from '../Com/Supplier/Supplier.api'

// ── Form Helpers (WorkMain) ───────────────────────────────────────────────────────────────

/** Label of the Work_Stage that a brand-new work order starts on. */
export const DEFAULT_WORK_STAGE_LABEL = 'Active'

export const WORK_FILTER_STORAGE_KEY = 'work-filter-options.v1'

export function readPersistedWorkFilters(fallback: Record<string, any> = {}): Record<string, any> {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(WORK_FILTER_STORAGE_KEY)
    if (!raw) return fallback
    const saved = JSON.parse(raw)
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return fallback
    return { ...fallback, ...saved }
  } catch {
    return fallback
  }
}

export function writePersistedWorkFilters(filters: Record<string, any>): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(WORK_FILTER_STORAGE_KEY, JSON.stringify(filters))
  } catch {
    // Ignore unavailable or blocked browser storage.
  }
}

/**
 * Resolve the default Stage for a brand-new work order.
 *
 * Preference order:
 *   1. the stage whose label is "Active" (case/whitespace-insensitive) — the normal
 *      working stage, independent of its IDStage / SortOrder;
 *   2. the first stage in lookup order (so a database without "Active" still works);
 *   3. `1` when the lookup list has not loaded yet.
 *
 * Never hardcodes an IDStage: Work_Stage is user-editable, so the ID behind "Active"
 * differs between local, dev and prod databases.
 */
export function resolveDefaultStageId(
  stages: Array<{ idStage: number; label?: string | null }> | null | undefined
): number {
  const list = stages ?? []
  const active = list.find(
    (s) => (s.label ?? '').trim().toLowerCase() === DEFAULT_WORK_STAGE_LABEL.toLowerCase()
  )
  return active?.idStage ?? list[0]?.idStage ?? 1
}

/**
 * Resolve the default Director for a brand-new work order.
 *
 * The logged-in cashier (the "Cash:" picker in the switchboard user panel → `user.idCashier`)
 * is the operator entering the order, so the order is credited to them by default.
 *
 * Preference order:
 *   1. `user.idCashier` — current cashier;
 *   2. `user.idDirector` — the director stored on the account;
 *   3. the resource named "Shop";
 *   4. the first director in lookup order;
 *   5. `10` (the project-wide default resource id) when the lookup list is still empty.
 *
 * Like the stage helper this is lookup-driven, never a hardcoded list index.
 */
export function resolveDefaultDirectorId(
  user: { idCashier?: number | null; idDirector?: number | null } | null | undefined,
  lookupData: Pick<LookupData, 'allResources' | 'directors'>
): number {
  if (user?.idCashier) return user.idCashier
  const shopDirector = lookupData.allResources.find((d) => d.resourceName === 'Shop')
  return user?.idDirector || shopDirector?.idResources || lookupData.directors[0]?.idResources || 10
}

export function createInitialMainWorkFormData(): Partial<WorkOrderRow> {
  return {
    idd: 20260419,
    idLogin: 1,
    idCashier: 1,
    idCustomer: 1002,
    idProducer: 11,
    idDirector: 10,
    idExecutor: 10,
    idHelper: 10,
    idStatus: 1,
    idStage: 1,
    tam: 0.0,
    discount: 0.0,
    cashIN: 0.0,
    paid: 0.0,
    vAmount: 0.0,
    pAmount: 0.0,
    work_Exp: 0.0,
    work_ExpPaid: 0.0,
    lock: 0,
    dateOrder: 0,
    timeOrder: 0,
    pending: 0,
    pay: 0,
    isEditing: false,
    hasChanges: false,
    isNew: false,
    originalIdd: 20260419,
    originalIdLogin: 1,
    originalIdCashier: 1,
    originalIdCustomer: 1002,
    originalIdProducer: 11,
    originalIdDirector: 10,
    originalIdExecutor: 10,
    originalIdHelper: 10,
    originalIdStatus: 1,
    originalIdStage: 1,
    originalTam: 0,
    originalDiscount: 0,
    originalCashIN: 0,
    originalPaid: 0,
    originalVAmount: 0,
    originalPAmount: 0,
    originalWork_Exp: 0,
    originalWork_ExpPaid: 0,
    originalLock: 0,
    originalDateOrder: 0,
    originalTimeOrder: 0,
    originalPending: 0,
    originalPay: 0,
  }
}

// ── Row Conversion ────────────────────────────────────────────────────────────────────────

export function convertToWorkWorkRow(dto: WorkWorkDTO): WorkWorkRow {
  return {
    ...dto,
    isEditing: false,
    hasChanges: false,
    isNew: false,
    originalIdd: dto.idd,
    originalIdLogin: dto.idLogin,
    originalIdCashier: dto.idCashier,
    originalIdCustomer: dto.idCustomer,
    originalIdProducer: dto.idProducer,
    originalIdDirector: dto.idDirector,
    originalIdExecutor: dto.idExecutor,
    originalIdHelper: dto.idHelper,
    originalIdStatus: dto.idStatus,
    originalIdStage: dto.idStage,
    originalTam: dto.tam,
    originalDiscount: dto.discount,
    originalCashIN: dto.cashIN,
    originalPaid: dto.paid,
    originalVAmount: dto.vAmount,
    originalPAmount: dto.pAmount,
    originalWork_Exp: dto.work_Exp,
    originalWork_ExpPaid: dto.work_ExpPaid,
    originalLock: dto.lock,
    originalDateOrder: dto.dateOrder,
    originalTimeOrder: dto.timeOrder,
    originalPending: dto.pending,
    originalPay: dto.pay,
  }
}

export function convertToMainWorkOrderRow(dto: WorkWorkDTO): WorkOrderRow {
  return {
    ...dto,
    isEditing: false,
    hasChanges: false,
    isNew: false,
    originalIdd: dto.idd,
    originalIdLogin: dto.idLogin,
    originalIdCashier: dto.idCashier,
    originalIdCustomer: dto.idCustomer,
    originalIdProducer: dto.idProducer,
    originalIdDirector: dto.idDirector,
    originalIdExecutor: dto.idExecutor,
    originalIdHelper: dto.idHelper,
    originalIdStatus: dto.idStatus,
    originalIdStage: dto.idStage,
    originalTam: dto.tam,
    originalDiscount: dto.discount,
    originalCashIN: dto.cashIN,
    originalPaid: dto.paid,
    originalVAmount: dto.vAmount,
    originalPAmount: dto.pAmount,
    originalWork_Exp: dto.work_Exp,
    originalWork_ExpPaid: dto.work_ExpPaid,
    originalLock: dto.lock,
    originalDateOrder: dto.dateOrder,
    originalTimeOrder: dto.timeOrder,
    originalPending: dto.pending,
    originalPay: dto.pay,
  }
}

// ── Data Loading Helpers ─────────────────────────────────────────────────────────────────

export async function loadMainWorkOrders(): Promise<WorkOrderRow[]> {
  try {
    const workOrders = await getWorkWorks()
    return workOrders.map(convertToMainWorkOrderRow)
  } catch (error) {
    console.error('Error loading main work orders:', error)
    throw error
  }
}

export async function loadWorkWorkOrders(): Promise<WorkWorkRow[]> {
  try {
    const workOrders = await getActiveWorkWorks()
    return workOrders.map(convertToWorkWorkRow)
  } catch (error) {
    console.error('Error loading order work orders:', error)
    throw error
  }
}

// Unified lookup loader (merged from loadMainLookupData + loadOrderLookupData)
export async function loadLookupData(): Promise<LookupData> {
  const safeFetch = async <T>(fetchFn: () => Promise<T>, name: string, fallback: T): Promise<T> => {
    try {
      const result = await fetchFn()
      return result
    } catch (error) {
      console.error(`Error loading ${name}:`, error)
      return fallback
    }
  }

  const [statuses, stages, categories, descriptions, idMain, workCustomers, allResources, suppliers] = await Promise.all([
    safeFetch(() => getWorkStatuses(), 'work statuses', []),
    safeFetch(() => getWorkStages(), 'work stages', []),
    safeFetch(() => getWorkCategories(), 'work categories', []),
    safeFetch(() => getWorkDescriptions(), 'work descriptions', []),
    safeFetch(() => getIDMain(), 'ID main', []),
    safeFetch(() => getWorkCustomers(), 'work customers', []),
    safeFetch(() => getComResources(), 'com resources', []),
    safeFetch(() => getComSuppliers(), 'com suppliers', []),
  ])

  const producers = allResources.filter((r) => r.Producer === 1)
  const directors = allResources.filter((r) => r.Director === 1)
  const executors = allResources.filter((r) => r.Executor === 1)

  return {
    statuses,
    stages,
    categories,
    descriptions,
    idMain,
    workCustomers,
    allResources,
    producers,
    directors,
    executors,
    suppliers,
  }
}

/**
 * Load sub-table data for a single work order (lazy loading).
 * Only fetches data related to the specified work order.
 */
export async function loadSubTableData(workOrderId: number): Promise<SubTableData> {
  try {
    const [workSubs, payments, WorkSubExpenses, WorkProducts] = await Promise.all([
      getWorkWorkSubs(workOrderId),
      getWorkPayments(workOrderId),
      getWorkWorkExpenses(workOrderId),
      getWorkProducts(workOrderId),
    ])

    return { workSubs, WorkSubExpenses, WorkProducts, WorkPayments: payments }
  } catch (error) {
    console.error(`Error loading sub-table data for work order ${workOrderId}:`, error)
    return { workSubs: [], WorkSubExpenses: [], WorkProducts: [], WorkPayments: [] }
  }
}

/**
 * Load sub-table data for a list of work orders (bulk loading).
 * Uses the bulk getAll* endpoints for targeted fetching.
 */
export async function loadAllSubTableData(workOrderIds: number[]): Promise<Map<number, SubTableData>> {
  const subTableDataMap = new Map<number, SubTableData>()

  try {
    const [allSubs, allExpenses, allProducts, allPayments] = await Promise.all([
      getAllWorkWorkSubs(),
      getAllWorkWorkSubExpenses(),
      getAllWorkProducts(),
      getAllWorkPayments(),
    ])

    const subsByWork = new Map<number, WorkWorkSubDTO[]>()
    for (const sub of allSubs) {
      const subs = subsByWork.get(sub.idWork) || []
      subs.push(sub)
      subsByWork.set(sub.idWork, subs)
    }

    const expensesByWork = new Map<number, WorkWorkSubExpenseDTO[]>()
    for (const expense of allExpenses) {
      const expenses = expensesByWork.get(expense.idWork) || []
      expenses.push(expense)
      expensesByWork.set(expense.idWork, expenses)
    }

    const productsByWork = new Map<number, WorkProductDTO[]>()
    for (const product of allProducts) {
      const products = productsByWork.get(product.idWork) || []
      products.push(product)
      productsByWork.set(product.idWork, products)
    }

    const paymentsByWork = new Map<number, WorkPaymentDTO[]>()
    for (const payment of allPayments) {
      const payments = paymentsByWork.get(payment.idWork) || []
      payments.push(payment)
      paymentsByWork.set(payment.idWork, payments)
    }

    for (const idWork of workOrderIds) {
      const workSubs = subsByWork.get(idWork) || []
      const payments = paymentsByWork.get(idWork) || []

      const allExpensesForWork = expensesByWork.get(idWork) || []
      const allProductsForWork = productsByWork.get(idWork) || []

      subTableDataMap.set(idWork, {
        workSubs,
        WorkSubExpenses: allExpensesForWork,
        WorkProducts: allProductsForWork,
        WorkPayments: payments,
      })
    }
  } catch (error) {
    console.error('Error loading sub-table data:', error)
    for (const idWork of workOrderIds) {
      subTableDataMap.set(idWork, {
        workSubs: [],
        WorkSubExpenses: [],
        WorkProducts: [],
        WorkPayments: [],
      })
    }
  }

  return subTableDataMap
}

// ── Card tone by status (very light tint per Work_Status label) ────────────────────────────

export interface WorkStatusCardTone {
  /** Card root background token (very light tint; white when the status is unknown). */
  card: string
  /** Idle card root border token matching the tint. */
  border: string
}

const WORK_STATUS_CARD_TONES: { keywords: string[]; tone: WorkStatusCardTone }[] = [
  // Finished / done statuses — light green
  { keywords: ['finish', 'done', 'complete', 'closed'], tone: { card: 'bg-green-100', border: 'border-green-300' } },
  // Delayed / overdue / hold — light red
  { keywords: ['delay', 'late', 'overdue', 'hold', 'wait'], tone: { card: 'bg-red-100', border: 'border-red-300' } },
  // Attended / active / in progress — light yellow-green (lime)
  { keywords: ['attend', 'active', 'progress', 'ongoing', 'working'], tone: { card: 'bg-lime-50', border: 'border-lime-200' } },
  // Shop / office work — light purple (violet)
  { keywords: ['shop', 'office'], tone: { card: 'bg-violet-50', border: 'border-violet-200' } },
  // Site work — light yellow (amber)
  { keywords: ['site', 'field'], tone: { card: 'bg-amber-50', border: 'border-amber-200' } },
  // Vehicle / delivery — light orange
  { keywords: ['vehicle', 'deliver', 'van', 'drive'], tone: { card: 'bg-orange-50', border: 'border-orange-200' } },
  // Scheduled / booked / new / pending — light blue (sky)
  { keywords: ['schedul', 'book', 'new', 'pending', 'plan'], tone: { card: 'bg-sky-50', border: 'border-sky-200' } },
  // Cancelled / rejected — light pink (fuchsia)
  { keywords: ['cancel', 'reject'], tone: { card: 'bg-fuchsia-50', border: 'border-fuchsia-200' } },
]

/**
 * Resolves the very light card background/border for a Work status label.
 * Work_Status is a user-editable lookup, so the tone is matched by label keywords
 * (case-insensitive) and falls back to white for custom statuses.
 */
export function workStatusCardTone(statusLabel: string | null | undefined): WorkStatusCardTone {
  const label = (statusLabel ?? '').toLowerCase()
  if (label) {
    for (const entry of WORK_STATUS_CARD_TONES) {
      if (entry.keywords.some((keyword) => label.includes(keyword))) return entry.tone
    }
  }
  return { card: 'bg-white', border: 'border-slate-200' }
}

// ── Filtering (merged: search from WorkMain + status/stage/director from both) ────────────

export function filterWorkOrders<T extends WorkOrderRow | WorkWorkRow>(
  workOrders: T[],
  filterOptions: any,
  lookupData: LookupData
): T[] {
  const { searchTerm, dateFilter, statusFilter, stageFilter, directorFilter } = filterOptions || {}

  return workOrders.filter((order) => {
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase()
      const customer = lookupData.workCustomers.find((c) => c.idCustomer === order.idCustomer)
      const status = lookupData.statuses.find((s) => s.idStatus === order.idStatus)
      const matchesSearch =
        String(order.idWork).includes(searchLower) ||
        String(order.idd).includes(searchLower) ||
        customer?.customerName.toLowerCase().includes(searchLower) ||
        status?.label.toLowerCase().includes(searchLower) ||
        (customer?.phone1 && customer.phone1.includes(searchLower))

      if (!matchesSearch) return false
    }

    if (dateFilter && order.idd !== dateFilter) {
      return false
    }

    if (statusFilter && order.idStatus !== statusFilter) {
      return false
    }

    if (stageFilter && order.idStage !== stageFilter) {
      return false
    }

    if (directorFilter && order.idDirector !== directorFilter) {
      return false
    }

    return true
  })
}

// ── Sorting / Totals (byte-identical twins, generic) ──────────────────────────────────────

export function sortWorkOrders<T extends WorkOrderRow | WorkWorkRow>(
  workOrders: T[],
  sort: SortOptions | OrderSortOptions
): T[] {
  return [...workOrders].sort((a, b) => {
    const aVal = a[sort.field as keyof T]
    const bVal = b[sort.field as keyof T]
    const comparison = aVal < bVal ? -1 : aVal > bVal ? 1 : 0
    return sort.direction === 'asc' ? comparison : -comparison
  })
}

export function calculateWorkTotals<T extends WorkOrderRow | WorkWorkRow>(workOrders: T[]) {
  return {
    totalTam: workOrders.reduce((sum, order) => sum + order.tam, 0),
    totalPaid: workOrders.reduce((sum, order) => sum + order.paid, 0),
    totalCredit: workOrders.reduce((sum, order) => sum + order.credit, 0),
    totalProfit: workOrders.reduce((sum, order) => sum + order.profit, 0),
  }
}

// ── Grouping (WorkMain) ──────────────────────────────────────────────────────────────────

export function groupWorkOrdersByDateWithComMain(
  workOrders: WorkOrderRow[],
  idMain: WorkIDMainDTO[],
  workMainFinalData: WorkMainFinalDTO[]
): WorkOrderDateGroup[] {
  const groups = new Map<number, WorkOrderDateGroup>()

  const seenDates = new Set<number>()
  const uniqueWorkMainFinalData = workMainFinalData.filter((w) => {
    const idd = Number(w.IDDate)
    if (seenDates.has(idd)) return false
    seenDates.add(idd)
    return true
  })

  uniqueWorkMainFinalData.forEach((w) => {
    const idd = Number(w.IDDate)
    const idMainRecord = idMain.find((i) => Number(i.IDDate) === idd)
    groups.set(idd, {
      idd: idd,
      idDate: idd,
      date: idMainRecord?.formattedDate || formatIDDDateShort(idd),
      dayName: idMainRecord?.WDay || getDayNameFromIDD(idd),
      workOrders: [],
      totalCredit: 0,
      workMainFinalWork: w.Work_Work || 0,
      workMainFinalVat: w.Work_WorkVat || 0,
      workMainFinalPaid: w.Work_WorkPaid || 0,
      workMainFinalExp: w.Work_WorkExp || 0,
      workMainFinalExpPaid: w.Work_WorkExpPaid || 0,
      workMainFinalCost: w.Work_WorkCost || 0,
    })
  })

  workOrders.forEach((order) => {
    const orderIdd = Number(order.idd)
    if (!groups.has(orderIdd)) {
      const idMainRecord = idMain.find((i) => Number(i.IDDate) === orderIdd)
      groups.set(orderIdd, {
        idd: orderIdd,
        idDate: orderIdd,
        date: idMainRecord?.formattedDate || formatIDDDateShort(orderIdd),
        dayName: idMainRecord?.WDay || getDayNameFromIDD(orderIdd),
        workOrders: [],
        totalCredit: 0,
        workMainFinalWork: 0,
        workMainFinalVat: 0,
        workMainFinalPaid: 0,
        workMainFinalExp: 0,
        workMainFinalExpPaid: 0,
        workMainFinalCost: 0,
      })
    }

    const group = groups.get(orderIdd)!
    group.workOrders.push(order)
    group.totalCredit += order.credit
  })

  return Array.from(groups.values()).sort((a, b) => b.idd - a.idd)
}

// ── State Helpers (WorkMain) ─────────────────────────────────────────────────────────────

export function createInitialParentViewState(): ParentViewState {
  return {
    expandedGroups: new Set<number>(),
    selectedGroup: null,
  }
}

// ── LapWorkOrderBatch helpers ──────────────────────────────────────────────────────────────

export function todayIDD(): number {
  const t = new Date()
  return t.getFullYear() * 10000 + (t.getMonth() + 1) * 100 + t.getDate()
}

export function nowTimeNum(): number {
  const t = new Date()
  return t.getHours() * 10000 + Math.floor(t.getMinutes() / 15) * 15 * 100
}

// ── Date / time conversion helpers (Lap + Tab forms and chip pickers) ─────────────────────

/** `YYYYMMDD` → `<input type="date">` value (`YYYY-MM-DD`); `0`/empty → `''`. */
export function numToISODate(val: number): string {
  if (!val) return ''
  const s = String(val)
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`
}

/** `<input type="date">` value (`YYYY-MM-DD`) → `YYYYMMDD`; `''` → `0`. */
export function isoDateToNum(val: string): number {
  if (!val) return 0
  const [y, m, d] = val.split('-')
  return Number(`${y}${m}${d}`)
}

/** `HHMM00` → select value `HH:MM`; `0`/empty → `''`. */
export function numToTimeSelect(val: number): string {
  if (!val) return ''
  const s = String(val).padStart(6, '0')
  return `${s.slice(0, 2)}:${s.slice(2, 4)}`
}

/** Select value `HH:MM` → `HHMM00`; `''` → `0`. */
export function timeSelectToNum(val: string): number {
  if (!val) return 0
  const [h, m] = val.split(':')
  return Number(`${h}${m}00`)
}

/** Hourly work-order time slots: 07:00-12:00 and 16:00-21:00. */
export function buildTimeOptions(): { value: string; label: string }[] {
  const opts: { value: string; label: string }[] = []
  const addRange = (fromH: number, fromM: number, toH: number, toM: number) => {
    for (let h = fromH; h <= toH; h++) {
      const startM = h === fromH ? fromM : 0
      const endM = h === toH ? toM : 0
      for (let m = startM; m <= endM; m += 60) {
        const hh = String(h).padStart(2, '0')
        const mm = String(m).padStart(2, '0')
        opts.push({ value: `${hh}:${mm}`, label: `${hh}:${mm}` })
      }
    }
  }
  addRange(7, 0, 12, 0)
  addRange(16, 0, 21, 0)
  return opts
}

/**
 * Fresh blank master form for a new LapWorkOrderBatch entry, defaulted from the
 * logged-in user and the first available lookup values.
 */
export function createDefaultWorkWorkForm(user: User | null, lookupData: LookupData): WorkWorkFormRow {
  const defaultStatus = lookupData.statuses[0]?.idStatus || 1
  // New orders start on the "Active" stage (falls back to the first stage, then 1)
  const defaultStage = resolveDefaultStageId(lookupData.stages)
  const defaultCustomer = lookupData.workCustomers[0]?.idCustomer || 1002

  return {
    idd: user?.idd || todayIDD(),
    idLogin: user?.idLogin || 1,
    idCustomer: user?.idCustomerWork || defaultCustomer,
    idProducer: 11,
    // Director defaults to the current cashier (falls back to the account director, then Shop)
    idDirector: resolveDefaultDirectorId(user, lookupData),
    idExecutor: 10,
    idHelper: 10,
    idStatus: defaultStatus,
    idStage: defaultStage,
    workAmount: 0,
    discount: 0,
    cashIN: 0,
    workPaid: 0,
    vatAmount: 0,
    prodAmount: 0,
    work_Exp: 0,
    work_ExpPaid: 0,
    lock: 0,
    dateOrder: todayIDD(),
    timeOrder: nowTimeNum(),
    pending: 0,
    refunded: 0,
    finalized: 0,
    pay: 0,
  }
}

/**
 * Build POST /work-works payload from the form row.
 */
export function buildCreateWorkWorkPayload(form: WorkWorkFormRow): CreateWorkWorkInput {
  return {
    idd: form.idd || todayIDD(),
    idLogin: form.idLogin || 1,
    idCustomer: form.idCustomer || 1002,
    idProducer: form.idProducer || 11,
    idDirector: form.idDirector || 10,
    idExecutor: form.idExecutor || 10,
    idHelper: form.idHelper || 10,
    idStatus: form.idStatus || 1,
    idStage: form.idStage || 1,
    workAmount: form.workAmount || 0,
    discount: form.discount || 0,
    cashIN: form.cashIN || 0,
    workPaid: form.workPaid || 0,
    vatAmount: form.vatAmount || 0,
    prodAmount: form.prodAmount || 0,
    work_Exp: form.work_Exp || 0,
    work_ExpPaid: form.work_ExpPaid || 0,
    lock: form.lock || 0,
    dateOrder: form.dateOrder || todayIDD(),
    timeOrder: form.timeOrder || nowTimeNum(),
    pending: form.pending || 0,
    refunded: form.refunded || 0,
    finalized: form.finalized || 0,
    pay: form.pay || 0,
  }
}

/**
 * Build PATCH /work-works/:id payload from the form row.
 */
export function buildUpdateWorkWorkPayload(form: WorkWorkFormRow): UpdateWorkWorkInput {
  return {
    idd: form.idd,
    idLogin: form.idLogin,
    idCustomer: form.idCustomer,
    idProducer: form.idProducer,
    idDirector: form.idDirector,
    idExecutor: form.idExecutor,
    idHelper: form.idHelper,
    idStatus: form.idStatus,
    idStage: form.idStage,
    workAmount: form.workAmount,
    discount: form.discount,
    cashIN: form.cashIN,
    workPaid: form.workPaid,
    vatAmount: form.vatAmount,
    prodAmount: form.prodAmount,
    work_Exp: form.work_Exp,
    work_ExpPaid: form.work_ExpPaid,
    lock: form.lock,
    dateOrder: form.dateOrder,
    timeOrder: form.timeOrder,
    pending: form.pending,
    refunded: form.refunded,
    finalized: form.finalized,
    pay: form.pay,
  }
}

/**
 * Blank Work_WorkSub add-row template for the batch sub table.
 */
export function createWorkWorkDefaultSub(idWork: number): WorkWorkSubRow {
  return {
    idWork,
    idCategory: undefined,
    description: '',
    qty: 1,
    rate: 0,
    amountSub: 0,
    discountSub: 0,
    vatSub: 0,
    vAmountSub: 0,
    tAmountSub: 0,
    // legacy aliases
    amount: 0,
    discount: 0,
    vat: 0,
    svAmountSub: 0,
  }
}

/**
 * Blank Work_Payment add-row template for the batch payment table.
 * Defaults idPaid to the operator's current IDP date (user.idp) via the
 * batch sheet's defaultIdPaid prop; defaults idCashier to user.idCashier.
 */
export function createWorkWorkDefaultPayment(
  idWork: number,
  idMain: LookupData['idMain'],
  idPaid?: number,
  idCashier?: number
): WorkWorkPaymentRow {
  return {
    idWork,
    idd: idPaid ?? (idMain.length > 0 ? idMain[0].IDDate : 0),
    idPaid: idPaid ?? (idMain.length > 0 ? idMain[0].IDDate : 0),
    idCashier: idCashier ?? 0,
    paymentType: 'Cash',
    description: '_',
    cashIN: 0,
    paid: 0,
  }
}

// ── WorkLookups editor helpers ─────────────────────────────────────────────────────────────

type WorkRowWithChanges = {
  hasChanges?: boolean
  isNew?: boolean
}

/**
 * Check if any row in an array has unsaved changes.
 */
export function hasWorkUnsavedChanges<T extends WorkRowWithChanges>(items: T[]): boolean {
  return items.some((item) => item.hasChanges === true)
}

/**
 * Load work statuses from the API.
 */
export function loadStatuses(
  setLoading: (loading: boolean) => void,
  setError: (error: string | null) => void,
  setStatuses: (statuses: WorkStatusRow[]) => void
) {
  setLoading(true)
  setError(null)
  getWorkStatuses()
    .then((data) => {
      setStatuses(
        data.map((status) => ({
          ...status,
          isEditing: false,
          hasChanges: false,
          isNew: false,
          originalLabel: status.label,
          originalDescription: status.description,
          originalSortOrder: status.sortOrder,
        }))
      )
    })
    .catch((err) => {
      setError(err instanceof Error ? err.message : 'Failed to load statuses')
    })
    .finally(() => setLoading(false))
}

/**
 * Delete a work status.
 */
export function deleteStatus(
  id: number,
  setStatuses: React.Dispatch<React.SetStateAction<WorkStatusRow[]>>
) {
  deleteWorkStatus(id)
    .then(() => {
      setStatuses((prev) => prev.filter((s) => s.idStatus !== id))
    })
    .catch((err) => {
      console.error('Failed to delete status:', err)
      alert('Failed to delete status. Please try again.')
    })
}

/**
 * Save a work status (create or update).
 */
export function saveStatus(
  status: WorkStatusRow,
  setStatuses: React.Dispatch<React.SetStateAction<WorkStatusRow[]>>,
  setValidationErrors: React.Dispatch<React.SetStateAction<{ [key: string]: any }>>
): Promise<void> {
  const { isNew, idStatus, ...data } = status

  if (isNew) {
    return createWorkStatus({
      label: data.label,
      description: data.description,
      sortOrder: data.sortOrder,
    })
      .then((created) => {
        setStatuses((prev) =>
          prev.map((s) =>
            s.idStatus === idStatus
              ? {
                  ...created,
                  isEditing: false,
                  hasChanges: false,
                  isNew: false,
                  originalLabel: created.label,
                  originalDescription: created.description,
                  originalSortOrder: created.sortOrder,
                }
              : s
          )
        )
      })
      .catch((err) => {
        setValidationErrors((prev) => ({
          ...prev,
          [idStatus.toString()]: {
            ...prev[idStatus.toString()],
            label: err instanceof Error ? err.message : 'Failed to create status',
          },
        }))
        throw err
      })
  } else {
    return updateWorkStatus(idStatus, {
      label: data.label,
      description: data.description,
      sortOrder: data.sortOrder,
    })
      .then((updated) => {
        if (updated) {
          setStatuses((prev) =>
            prev.map((s) =>
              s.idStatus === idStatus
                ? {
                    ...updated,
                    isEditing: false,
                    hasChanges: false,
                    isNew: false,
                    originalLabel: updated.label,
                    originalDescription: updated.description,
                    originalSortOrder: updated.sortOrder,
                  }
                : s
            )
          )
        }
      })
      .catch((err) => {
        setValidationErrors((prev) => ({
          ...prev,
          [idStatus.toString()]: {
            ...prev[idStatus.toString()],
            label: err instanceof Error ? err.message : 'Failed to update status',
          },
        }))
        throw err
      })
  }
}

/**
 * Load work stages from the API.
 */
export function loadStages(
  setLoading: (loading: boolean) => void,
  setError: (error: string | null) => void,
  setStages: (stages: WorkStageRow[]) => void
) {
  setLoading(true)
  setError(null)
  getWorkStages()
    .then((data) => {
      setStages(
        data.map((stage) => ({
          ...stage,
          isEditing: false,
          hasChanges: false,
          isNew: false,
          originalLabel: stage.label,
          originalDescription: stage.description,
          originalSortOrder: stage.sortOrder,
        }))
      )
    })
    .catch((err) => {
      setError(err instanceof Error ? err.message : 'Failed to load stages')
    })
    .finally(() => setLoading(false))
}

/**
 * Delete a work stage.
 */
export function deleteStage(
  id: number,
  setStages: React.Dispatch<React.SetStateAction<WorkStageRow[]>>
) {
  deleteWorkStage(id)
    .then(() => {
      setStages((prev) => prev.filter((s) => s.idStage !== id))
    })
    .catch((err) => {
      console.error('Failed to delete stage:', err)
      alert('Failed to delete stage. Please try again.')
    })
}

/**
 * Save a work stage (create or update).
 */
export function saveStage(
  stage: WorkStageRow,
  setStages: React.Dispatch<React.SetStateAction<WorkStageRow[]>>,
  setValidationErrors: React.Dispatch<React.SetStateAction<{ [key: string]: any }>>
): Promise<void> {
  const { isNew, idStage, ...data } = stage

  if (isNew) {
    return createWorkStage({
      label: data.label,
      description: data.description,
      sortOrder: data.sortOrder,
    })
      .then((created) => {
        setStages((prev) =>
          prev.map((s) =>
            s.idStage === idStage
              ? {
                  ...created,
                  isEditing: false,
                  hasChanges: false,
                  isNew: false,
                  originalLabel: created.label,
                  originalDescription: created.description,
                  originalSortOrder: created.sortOrder,
                }
              : s
          )
        )
      })
      .catch((err) => {
        setValidationErrors((prev) => ({
          ...prev,
          [idStage.toString()]: {
            ...prev[idStage.toString()],
            label: err instanceof Error ? err.message : 'Failed to create stage',
          },
        }))
        throw err
      })
  } else {
    return updateWorkStage(idStage, {
      label: data.label,
      description: data.description,
      sortOrder: data.sortOrder,
    })
      .then((updated) => {
        if (updated) {
          setStages((prev) =>
            prev.map((s) =>
              s.idStage === idStage
                ? {
                    ...updated,
                    isEditing: false,
                    hasChanges: false,
                    isNew: false,
                    originalLabel: updated.label,
                    originalDescription: updated.description,
                    originalSortOrder: updated.sortOrder,
                  }
                : s
            )
          )
        }
      })
      .catch((err) => {
        setValidationErrors((prev) => ({
          ...prev,
          [idStage.toString()]: {
            ...prev[idStage.toString()],
            label: err instanceof Error ? err.message : 'Failed to update stage',
          },
        }))
        throw err
      })
  }
}

/**
 * Load work categories from the API.
 */
export function loadCategories(
  setLoading: (loading: boolean) => void,
  setError: (error: string | null) => void,
  setCategories: (categories: WorkCategoryRow[]) => void
) {
  setLoading(true)
  setError(null)
  getWorkCategories()
    .then((data) => {
      setCategories(
        data.map((category) => ({
          ...category,
          isEditing: false,
          hasChanges: false,
          isNew: false,
          originalCategory: category.category,
          originalSortOrder: category.sortOrder,
        }))
      )
    })
    .catch((err) => {
      setError(err instanceof Error ? err.message : 'Failed to load categories')
    })
    .finally(() => setLoading(false))
}

/**
 * Delete a work category.
 */
export function deleteCategory(
  id: number,
  setCategories: React.Dispatch<React.SetStateAction<WorkCategoryRow[]>>
) {
  deleteWorkCategory(id)
    .then(() => {
      setCategories((prev) => prev.filter((c) => c.idCategory !== id))
    })
    .catch((err) => {
      console.error('Failed to delete category:', err)
      alert('Failed to delete category. Please try again.')
    })
}

/**
 * Save a work category (create or update).
 */
export function saveCategory(
  category: WorkCategoryRow,
  setCategories: React.Dispatch<React.SetStateAction<WorkCategoryRow[]>>,
  setValidationErrors: React.Dispatch<React.SetStateAction<{ [key: string]: any }>>
): Promise<void> {
  const { isNew, idCategory, ...data } = category

  if (isNew) {
    return createWorkCategory({
      category: data.category,
      sortOrder: data.sortOrder,
    })
      .then((created) => {
        setCategories((prev) =>
          prev.map((c) =>
            c.idCategory === idCategory
              ? {
                  ...created,
                  isEditing: false,
                  hasChanges: false,
                  isNew: false,
                  originalCategory: created.category,
                  originalSortOrder: created.sortOrder,
                }
              : c
          )
        )
      })
      .catch((err) => {
        setValidationErrors((prev) => ({
          ...prev,
          [idCategory.toString()]: {
            ...prev[idCategory.toString()],
            category: err instanceof Error ? err.message : 'Failed to create category',
          },
        }))
        throw err
      })
  } else {
    return updateWorkCategory(idCategory, {
      category: data.category,
      sortOrder: data.sortOrder,
    })
      .then((updated) => {
        if (updated) {
          setCategories((prev) =>
            prev.map((c) =>
              c.idCategory === idCategory
                ? {
                    ...updated,
                    isEditing: false,
                    hasChanges: false,
                    isNew: false,
                    originalCategory: updated.category,
                    originalSortOrder: updated.sortOrder,
                  }
                : c
            )
          )
        }
      })
      .catch((err) => {
        setValidationErrors((prev) => ({
          ...prev,
          [idCategory.toString()]: {
            ...prev[idCategory.toString()],
            category: err instanceof Error ? err.message : 'Failed to update category',
          },
        }))
        throw err
      })
  }
}

/**
 * Load work descriptions from the API.
 */
export function loadDescriptions(
  setLoading: (loading: boolean) => void,
  setError: (error: string | null) => void,
  setDescriptions: (descriptions: WorkDescriptionRow[]) => void
) {
  setLoading(true)
  setError(null)
  getWorkDescriptions()
    .then((data) => {
      setDescriptions(
        data.map((description) => ({
          ...description,
          isEditing: false,
          hasChanges: false,
          isNew: false,
          originalDescription: description.description,
          originalSortOrder: description.sortOrder,
        }))
      )
    })
    .catch((err) => {
      setError(err instanceof Error ? err.message : 'Failed to load descriptions')
    })
    .finally(() => setLoading(false))
}

/**
 * Delete a work description.
 */
export function deleteDescription(
  id: number,
  setDescriptions: React.Dispatch<React.SetStateAction<WorkDescriptionRow[]>>
) {
  deleteWorkDescription(id)
    .then(() => {
      setDescriptions((prev) => prev.filter((d) => d.idDescription !== id))
    })
    .catch((err) => {
      console.error('Failed to delete description:', err)
      alert('Failed to delete description. Please try again.')
    })
}

/**
 * Save a work description (create or update).
 */
export function saveDescription(
  description: WorkDescriptionRow,
  setDescriptions: React.Dispatch<React.SetStateAction<WorkDescriptionRow[]>>,
  setValidationErrors: React.Dispatch<React.SetStateAction<{ [key: string]: any }>>
): Promise<void> {
  const { isNew, idDescription, ...data } = description

  if (isNew) {
    return createWorkDescription({
      description: data.description,
      sortOrder: data.sortOrder,
    })
      .then((created) => {
        setDescriptions((prev) =>
          prev.map((d) =>
            d.idDescription === idDescription
              ? {
                  ...created,
                  isEditing: false,
                  hasChanges: false,
                  isNew: false,
                  originalDescription: created.description,
                  originalSortOrder: created.sortOrder,
                }
              : d
          )
        )
      })
      .catch((err) => {
        setValidationErrors((prev) => ({
          ...prev,
          [idDescription.toString()]: {
            ...prev[idDescription.toString()],
            description: err instanceof Error ? err.message : 'Failed to create description',
          },
        }))
        throw err
      })
  } else {
    return updateWorkDescription(idDescription, {
      description: data.description,
      sortOrder: data.sortOrder,
    })
      .then((updated) => {
        if (updated) {
          setDescriptions((prev) =>
            prev.map((d) =>
              d.idDescription === idDescription
                ? {
                    ...updated,
                    isEditing: false,
                    hasChanges: false,
                    isNew: false,
                    originalDescription: updated.description,
                    originalSortOrder: updated.sortOrder,
                  }
                : d
            )
          )
        }
      })
      .catch((err) => {
        setValidationErrors((prev) => ({
          ...prev,
          [idDescription.toString()]: {
            ...prev[idDescription.toString()],
            description: err instanceof Error ? err.message : 'Failed to update description',
          },
        }))
        throw err
      })
  }
}

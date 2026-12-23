//#region web/src/features/Work/index.ts
/**
 * Work feature exports
 */
//#endregion

// ── WorkLookups ──────────────────────────────────────────────────────────────

export { WorkLookupEdit } from './WorkLookups/WorkLookupsEdit'

// ── WorkMain: components ─────────────────────────────────────────────────────

export { WorkMain as MainWorkOrder } from './WorkMain/WorkMain'
export { WorkMainPage as MainWorkOrderPage } from './WorkMain/WorkMainPage'
export { WorkMainListItem as MainWorkOrderListItem } from './WorkMain/WorkMainModel/WorkMainModel'
export { WorkSubListView } from './WorkMain/WorkMainModel/WorkMainSub/WorkMainSubModel'
export { MainMainWorkPaymentListView } from './WorkMain/WorkMainModel/WorkMainSub/WorkMainPaymentModel'

// ── WorkMain: API ────────────────────────────────────────────────────────────

export {
  getWorkStatuses,
  getWorkStages,
  getWorkCategories,
  getWorkDescriptions,
  getIDMain,
  getWorkWorks,
  getWorkWork,
  createWorkWork,
  updateWorkWork,
  deleteWorkWork,
  getWorkWorkSubs,
  getWorkProducts,
  getWorkPayments,
  getWorkMainFinal,
} from './Work.api'

// ── WorkMain: utils ──────────────────────────────────────────────────────────

export {
  loadMainWorkOrders,
  loadLookupData,
  loadAllSubTableData,
  filterWorkOrders,
  sortWorkOrders,
  createInitialParentViewState,
  groupWorkOrdersByDateWithComMain,
  calculateWorkTotals,
  convertToMainWorkOrderRow,
} from './Work.utils'

export {
  exportToCSV as mainExportToCSV,
  downloadCSV as mainDownloadCSV,
} from './WorkMain/utils/csv'

export { workOrderCache } from './WorkMain/utils/cache'

// ── WorkMain: types ──────────────────────────────────────────────────────────

export type {
  WorkOrderProps,
  WorkOrderRow as MainWorkOrderRow,
  LookupData as MainWorkLookupData,
  SortOptions as MainWorkSortOptions,
  SubTableData as MainWorkSubTableData,
  ParentViewState,
  WorkOrderDateGroup,
  WorkWorkDTO,
  WorkWorkSubDTO,
  WorkProductDTO,
  WorkPaymentDTO,
  WorkMainStatusDTO,
  WorkMainStageDTO,
  WorkMainCategoryDTO,
  WorkMainDescriptionDTO,
  WorkMainIDMainDTO,
  WorkStageDTO as MainWorkStageDTO,
  WorkCategoryDTO as MainWorkCategoryDTO,
  WorkDescriptionDTO as MainWorkDescriptionDTO,
  WorkIDMainDTO,
  WorkMainFinalDTO,
  CreateWorkWorkInput,
  UpdateWorkWorkInput,
} from './Work.types'

// ── WorkOrder: components ────────────────────────────────────────────────────

export { LapWorkOrder as OrderWorkOrder } from './WorkOrder/Lap/LapWorkOrderModel'
export { LapWorkOrder as OrderWorkOrderPage } from './WorkOrder/Lap/LapWorkOrderModel'
export { LapWorkOrderListItem as OrderWorkOrderListItem } from './WorkOrder/Lap/LapWorkOrderModel'
export { LapWorkOrderExpandListView as OrderWorkSubListView } from './WorkOrder/Lap/LapWorkOrderExpand/LapWorkOrderExpandModel'
export { LapWorkOrderPaymentListView as OrderWorkPaymentListView } from './WorkOrder/Lap/LapWorkOrderPayment/LapWorkOrderPaymentModel'

// ── WorkOrder: API ───────────────────────────────────────────────────────────

export {
  getWorkStatuses as orderGetWorkStatuses,
  getWorkStages as orderGetWorkStages,
  getWorkCategories as orderGetWorkCategories,
  getWorkDescriptions as orderGetWorkDescriptions,
  getIDMain as orderGetIDMain,
  getActiveWorkWorks,
  getActiveWorkWork,
  createWorkWork as orderCreateWorkWork,
  updateWorkWork as orderUpdateWorkWork,
  deleteWorkWork as orderDeleteWorkWork,
  getAllWorkWorkSubs as orderGetAllWorkSubs,
  createWorkWorkSub as orderCreateWorkSub,
  updateWorkWorkSub as orderUpdateWorkSub,
  deleteWorkWorkSub as orderDeleteWorkSub,
  getAllWorkWorkSubExpenses as orderGetAllWorkSubExpenses,
  createWorkWorkSubExpense as orderCreateWorkSubExpense,
  updateWorkWorkSubExpense as orderUpdateWorkSubExpense,
  deleteWorkWorkSubExpense as orderDeleteWorkSubExpense,
  getAllWorkProducts as orderGetAllWorkProducts,
  createWorkProduct as orderCreateWorkProduct,
  updateWorkProduct as orderUpdateWorkProduct,
  deleteWorkProduct as orderDeleteWorkProduct,
  getAllWorkPayments as orderGetAllWorkPayments,
  createWorkPayment as orderCreateWorkPayment,
  updateWorkPayment as orderUpdateWorkPayment,
  deleteWorkPayment as orderDeleteWorkPayment,
} from './Work.api'

// ── WorkOrder: utils ─────────────────────────────────────────────────────────

export {
  loadWorkWorkOrders,
  convertToWorkWorkRow,
} from './Work.utils'

export {
  formatDecimal as mainFormatDecimal,
  formatDecimal as orderFormatDecimal,
  formatDecimal,
  parseIDD as mainParseIDD,
  parseIDD as orderParseIDD,
  parseIDD,
  formatIDDDateShort as mainFormatIDDDateShort,
  formatIDDDateShort as orderFormatIDDDateShort,
  formatIDDDateShort,
  getDayNameFromIDD as mainGetDayNameFromIDD,
  getDayNameFromIDD as orderGetDayNameFromIDD,
  getDayNameFromIDD,
  generateLookupCode,
} from '@/core/lib/Aib.utils'

export {
  lapWorkOrderExportToCSV as orderExportToCSV,
  lapWorkOrderDownloadCSV as orderDownloadCSV,
} from './WorkOrder/Lap/LapWorkOrder.csv'

export { lapWorkOrderCache } from './WorkOrder/Lap/LapWorkOrder.cache'

// ── WorkOrder: types ─────────────────────────────────────────────────────────

export type {
  WorkWorkRow as OrderWorkRow,
  LookupData as OrderWorkLookupData,
  OrderSortOptions as OrderWorkSortOptions,
  OrderSubTableData as OrderWorkSubTableData,
  WorkCustomerDTO,
  WorkWorkOrderProps as OrderWorkOrderProps,
  WorkWorkActiveDTO as OrderWorkActiveDTO,
  WorkWorkSubDTO as OrderWorkSubDTO,
  WorkProductDTO as OrderWorkProductDTO,
  WorkPaymentDTO as OrderWorkPaymentDTO,
  WorkStatusDTO as OrderWorkStatusDTO,
  WorkStageDTO as OrderWorkStageDTO,
  WorkCategoryDTO as OrderWorkCategoryDTO,
  WorkDescriptionDTO as OrderWorkDescriptionDTO,
  WorkIDMainDTO as OrderWorkIDMainDTO,
  CreateWorkWorkInput as CreateOrderWorkInput,
  UpdateWorkWorkInput as UpdateOrderWorkInput,
} from './Work.types'

// ── LapWorkOrderBatch: components ────────────────────────────────────────────────

export { LapWorkOrderBatchSheet } from './WorkOrder/Lap/LapWorkOrderBatch/LapWorkOrderBatchSheet'
export { LapWorkOrderBatchSubTable } from './WorkOrder/Lap/LapWorkOrderBatch/LapWorkOrderBatchSubTable'
export { LapWorkOrderBatchPaymentTable } from './WorkOrder/Lap/LapWorkOrderBatch/LapWorkOrderBatchPaymentTable'

// ── LapWorkOrderBatch: utils ─────────────────────────────────────────────────────

export {
  createDefaultWorkWorkForm,
  buildCreateWorkWorkPayload,
  buildUpdateWorkWorkPayload,
  createWorkWorkDefaultSub,
  createWorkWorkDefaultPayment,
  todayIDD as orderTodayIDD,
  nowTimeNum as orderNowTimeNum,
} from './Work.utils'

// ── LapWorkOrderBatch: types ─────────────────────────────────────────────────────

export type {
  WorkWorkFormRow as OrderWorkFormRow,
  WorkWorkSubRow as OrderWorkSubRow,
  WorkWorkPaymentRow as OrderWorkPaymentRow,
} from './Work.types'

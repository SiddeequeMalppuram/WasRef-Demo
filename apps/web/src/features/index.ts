//#region web/src/features/index.ts
/**
 * This file provides a centralized export point for all features in the application. 
 * It organizes and re-exports components, hooks, API functions, and types related to each feature. 
 * This structure promotes modularity and makes it easier to manage imports across the application. 
 * Each feature is grouped together, allowing for clear separation of concerns and easier maintenance. 
 */
//#endregion
// Auth slice
export { useAuthStore } from './Auth'
export type { User, LoginRequest, LoginResponse } from './Auth'

// Auth slice
export { Login, UserEdit } from './Auth'
export type { UserRow, UserEditState, UserEditSetters } from './Auth'

// Switchboard slice
export {
  LapSwitchboard,
  TabSwitchboard,
  SwitchboardEdit,
  useSwitchboardStore,
  getSwMenuTree,
  getSwMenuItems,
  getItem,
  createItem,
  updateItem,
  deleteItem,
  reorderItems,
} from './Sw'

// Network status slice
export { NetworkStatus } from '../core/offline/network/NetworkStatus'
export type {
  SwMenuGroupTreeDTO,
  SwMenuItemDTO,
  SwMenuItemSubDTO,
  CreateSwMenuItemInput,
  UpdateSwMenuItemInput,
  CreateSwMenuItemSubInput,
  UpdateSwMenuItemSubInput,
} from './Sw'

// Product slice
export { ProductEdit } from './Prod'
export type { ProductRow, ProductEditState, ProductEditSetters } from './Prod'

// Bulk Product slice
export { BulkProdCategoryEdit } from './Bulk_Prod'
export type { CategoryRow, ItemRow, BulkProdProductRow } from './Bulk_Prod'

// Work slice
export { WorkLookupEdit } from './Work'

// WorkMain sub-feature
export {
  MainWorkOrder,
  MainWorkOrderPage,
  workOrderCache,
  MainWorkOrderListItem,
  WorkSubListView,
  MainMainWorkPaymentListView,
  loadMainWorkOrders,
  loadLookupData,
  loadAllSubTableData,
  filterWorkOrders,
  sortWorkOrders,
  createInitialParentViewState,
  groupWorkOrdersByDateWithComMain,
  calculateWorkTotals,
  convertToMainWorkOrderRow,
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
} from './Work'

export type {
  WorkOrderProps,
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
  WorkIDMainDTO,
  WorkMainFinalDTO,
  CreateWorkWorkInput,
  UpdateWorkWorkInput,
} from './Work'

// WorkOrder sub-feature
export {
  OrderWorkOrder,
  OrderWorkOrderPage,
  lapWorkOrderCache,
  OrderWorkOrderListItem,
  OrderWorkSubListView,
  OrderWorkPaymentListView,
  loadWorkWorkOrders,
  convertToWorkWorkRow,
  orderGetWorkStatuses,
  orderGetWorkStages,
  orderGetWorkCategories,
  orderGetWorkDescriptions,
  orderGetIDMain,
  getActiveWorkWorks,
  getActiveWorkWork,
  orderCreateWorkWork,
  orderUpdateWorkWork,
  orderDeleteWorkWork,
  orderGetAllWorkSubs,
  orderCreateWorkSub,
  orderUpdateWorkSub,
  orderDeleteWorkSub,
  orderGetAllWorkSubExpenses,
  orderCreateWorkSubExpense,
  orderUpdateWorkSubExpense,
  orderDeleteWorkSubExpense,
  orderGetAllWorkProducts,
  orderCreateWorkProduct,
  orderUpdateWorkProduct,
  orderDeleteWorkProduct,
  orderGetAllWorkPayments,
  orderCreateWorkPayment,
  orderUpdateWorkPayment,
  orderDeleteWorkPayment,
} from './Work'

export type {
  OrderWorkRow,
  WorkCustomerDTO,
  OrderWorkOrderProps,
  OrderWorkActiveDTO,
  OrderWorkSubDTO,
  OrderWorkProductDTO,
  OrderWorkPaymentDTO,
  OrderWorkStatusDTO,
  OrderWorkStageDTO,
  OrderWorkCategoryDTO,
  OrderWorkDescriptionDTO,
  OrderWorkIDMainDTO,
  CreateOrderWorkInput,
  UpdateOrderWorkInput,
} from './Work'

// Total_Cash slice
export { TotalCashPage } from './Total_Cash'
export {
  TotalCashDayDetailModal,
  TotalCashWorkSheet,
  TotalCashSaleSheet,
  TotalCashBulkSaleSheet,
  TotalCashExpDailySheet,
  TotalCashExpMonthlySheet,
  TotalCashExpYearlySheet,
  TotalCashCapAssetSheet,
  TotalCashCapEquitySheet,
  TotalCashCapExpenseSheet,
  TotalCashPurchSheet,
  TotalCashPurchBulkSheet,
  TotalCashProdOpenStockSheet,
  TotalCashProdDamageSheet,
  TotalCashProdCorrectionSheet,
  TotalCashBulkProdOpenStockSheet,
  TotalCashBulkProdCorrectionSheet,
} from './Total_Cash'

// Opencode slice
export {
  OpencodeSessions,
  getOpencodeSessions,
  getOpencodeSession,
  getOpencodeSessionMessages,
  getOpencodeStats,
} from './Opencode'
export type {
  OpencodeSessionDTO,
  OpencodeMessageDTO,
  OpencodeStats,
} from './Opencode'

// Cap slice (capital)
export { CapPage } from './Cap'
export {
  getCapitalsDayDetail,
  getCapAssetByDay, getCapAssetDetail, createCapAsset, updateCapAsset, deleteCapAsset,
  getCapAssetSubs, createCapAssetSub, updateCapAssetSub, deleteCapAssetSub,
  getCapAssetCategories, createCapAssetCategory, updateCapAssetCategory,
  getCapAssetDescriptionSubs, createCapAssetDescriptionSub, updateCapAssetDescriptionSub,
  getCapExpenseByDay, getCapExpenseDetail, createCapExpense, updateCapExpense, deleteCapExpense,
  getCapExpenseSubs, createCapExpenseSub, updateCapExpenseSub, deleteCapExpenseSub,
  getCapExpenseCategories, createCapExpenseCategory, updateCapExpenseCategory,
  getCapExpenseDescriptionSubs, createCapExpenseDescriptionSub, updateCapExpenseDescriptionSub,
  getCapDepositByDay, getCapDepositDetail, createCapDeposit, updateCapDeposit, deleteCapDeposit,
  getCapIncomeByDay, getCapIncomeDetail, createCapIncome, updateCapIncome, deleteCapIncome,
  getCapIncomeSubs, createCapIncomeSub, updateCapIncomeSub, deleteCapIncomeSub,
  getCapIncomeCategories, createCapIncomeCategory, updateCapIncomeCategory,
  getCapIncomeDescriptionSubs, createCapIncomeDescriptionSub, updateCapIncomeDescriptionSub,
  getCapCreditByDay, getCapCreditDetail, createCapCredit, updateCapCredit, deleteCapCredit,
  getCapCreditIncomes, createCapCreditIncome, updateCapCreditIncome, deleteCapCreditIncome,
  getCapCreditPayments, createCapCreditPayment, updateCapCreditPayment, deleteCapCreditPayment,
  getCapCreditCategories, createCapCreditCategory, updateCapCreditCategory,
  getCapDebitByDay, getCapDebitDetail, createCapDebit, updateCapDebit, deleteCapDebit,
  getCapDebitExpenses, createCapDebitExpense, updateCapDebitExpense, deleteCapDebitExpense,
  getCapDebitPayments, createCapDebitPayment, updateCapDebitPayment, deleteCapDebitPayment,
  getCapDebitCategories, createCapDebitCategory, updateCapDebitCategory,
  getCapStakeByDay, getCapStakeDetail, createCapStake, updateCapStake, deleteCapStake,
  getCapStakePaidByDay, createCapStakePaid, updateCapStakePaid, deleteCapStakePaid,
  getCapStakeInvestByDay, createCapStakeInvest, updateCapStakeInvest, deleteCapStakeInvest,
} from './Cap'

// Exp slice (expenses)
export {
  getExpensesDayDetail,
  getExpDailyByDay, getExpDailyDetail, createExpDaily, updateExpDaily, deleteExpDaily,
  getExpDailySubs, createExpDailySub, updateExpDailySub, deleteExpDailySub,
  getExpDailyCash, createExpDailyCash, updateExpDailyCash, deleteExpDailyCash,
  getExpYearlyDetail, createExpYearly, updateExpYearly, deleteExpYearly,
  getExpYearlySubs, createExpYearlySub, updateExpYearlySub, deleteExpYearlySub,
  getExpYearlyCash, createExpYearlyCash, updateExpYearlyCash, deleteExpYearlyCash,
  getExpEmployeesByDay, getExpEmployeeDetail, createExpEmployee, updateExpEmployee, deleteExpEmployee,
  getExpEmpSalariesByDay, getExpEmpSalaryDetail, createExpEmpSalary, updateExpEmpSalary, deleteExpEmpSalary,
  getExpEmpOverTimesByDay, getExpEmpOverTimeDetail, createExpEmpOverTime, updateExpEmpOverTime, deleteExpEmpOverTime,
  getExpEmpPaidsByDay, getExpEmpPaidDetail, createExpEmpPaid, updateExpEmpPaid, deleteExpEmpPaid,
  getExpEmployeeCash, createExpEmployeeCash, updateExpEmployeeCash, deleteExpEmployeeCash,
  getExpEmployeeIDDs,
  getExpDailyCategories, createExpDailyCategory, updateExpDailyCategory,
  getExpDailyDescriptionSubs, createExpDailyDescriptionSub, updateExpDailyDescriptionSub,
  getExpYearlyCategories, createExpYearlyCategory, updateExpYearlyCategory,
  getExpYearlyDescriptionSubs, createExpYearlyDescriptionSub, updateExpYearlyDescriptionSub,
} from './Exp'

// Quotation slice
export { QuotationPage, QuotationPrint, QuotationFormSheet, QuotationHistorySheet, QuotationSettingsSheet } from './Quotation'
export type {
  QuotationDTO,
  QuotationSettingsDTO,
  QuotationStatusDTO,
  QuotationItemDTO,
  QuotationItemInput,
  QuotationItemRow,
  QuotationTotals,
  CreateQuotationInput,
  UpdateQuotationInput,
  QuotationQueryParams,
} from './Quotation'

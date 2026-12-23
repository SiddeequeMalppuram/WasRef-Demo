//#region web/src/features/Work/WorkMain/WorkMain.tsx
/**
 * WorkMain component - Unified view combining Parent + List views.
 *
 * Displays work orders grouped by date (IDD) with a table layout.
 * Parent rows come from Work_IDMainFinal view (Com_Main daily summaries).
 * Child rows come from Work_Work table linked by IDD = IDD.
 *
 * Features:
 * - Parent rows from Work_IDMainFinal view
 * - Child work orders from Work_Work table linked by IDD = IDD
 * - Date group headers as collapsible rows in the table
 * - Shows date summary (IDD, formatted date, day name, credit)
 * - Summary totals per date group (TAM, Paid, Credit, Profit)
 * - Inline editing via comboboxes for IDD, Customer, Status, Director
 * - Expandable sub-tables for WorkSub, Products, Payments
 * - Inline add new work order to date groups
 */
//#endregion

import { useState, Fragment } from 'react'
import { ChevronDown, ChevronUp, Calendar, DollarSign, TrendingUp, CreditCard, Plus } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Loader2 } from 'lucide-react'
import type {
  WorkOrderRow,
  ParentViewState,
  SortOptions,
  LookupData,
  SubTableData,
  WorkOrderDateGroup,
  WorkOrderProps,
} from '../Work.types'
import { formatDecimal } from '@/core/lib/Aib.utils'
import { resolveDefaultDirectorId, resolveDefaultStageId } from '../Work.utils'
import { useAuthStore } from '@/features/Auth/Auth.store'
import { WorkMainListItem } from './WorkMainModel/WorkMainModel'

export function WorkMain({
  dateGroups,
  loading,
  parentViewState,
  setParentViewState,
  sortOptions,
  onSortChange,
  onEdit,
  onDelete,
  onSave,
  onCancel,
  onAddNewOrder,
  lookupData,
  subTableDataMap,
  expandedWorkOrders,
  onToggleExpand,
  onUpdateWorkSub,
  onCreateWorkSub,
  onDeleteWorkSub,
  onUpdateMainWorkSubExpense,
  onCreateMainWorkSubExpense,
  onDeleteMainWorkSubExpense,
  onUpdateMainWorkProduct,
  onCreateMainWorkProduct,
  onDeleteMainWorkProduct,
  onUpdateMainWorkPayment,
  onCreateMainWorkPayment,
  onDeleteMainWorkPayment,
}: WorkOrderProps) {
  // Current cashier — used as the Director default for rows added from this view
  const { user } = useAuthStore()

  const [groupSortStates, setGroupSortStates] = useState<Map<number, { field: keyof WorkOrderRow; direction: 'asc' | 'desc' }>>(new Map())
  
  const [addingToGroupId, setAddingToGroupId] = useState<number | null>(null)
  const [newWorkOrderData, setNewWorkOrderData] = useState<Partial<WorkOrderRow>>({})

  const handleToggleWorkOrderExpanded = (id: number) => {
    const expanded = !expandedWorkOrders.has(id)
    onToggleExpand(id, expanded)
  }

  const handleToggleGroup = (groupId: number) => {
    const newExpanded = new Set(parentViewState.expandedGroups)
    if (newExpanded.has(groupId)) {
      newExpanded.delete(groupId)
    } else {
      newExpanded.add(groupId)
    }
    setParentViewState({ expandedGroups: newExpanded })
  }

  const handleAddToGroup = (groupId: number) => {
    handleStartAddToGroup(groupId)
  }

  const handleGroupSort = (groupId: number, field: keyof WorkOrderRow) => {
    const currentSort = groupSortStates.get(groupId)
    const newDirection = currentSort?.field === field && currentSort.direction === 'asc' ? 'desc' : 'asc'
    const newSortStates = new Map(groupSortStates)
    newSortStates.set(groupId, { field, direction: newDirection })
    setGroupSortStates(newSortStates)
  }

  const getSortedGroupOrders = (group: WorkOrderDateGroup): WorkOrderRow[] => {
    const groupSort = groupSortStates.get((group as any).idd ?? (group as any).idDate)
    if (groupSort) {
      return sortWorkOrders(group.workOrders, groupSort)
    }
    return group.workOrders
  }

  const getSortIcon = (groupId: number, field: keyof WorkOrderRow) => {
    const groupSort = groupSortStates.get(groupId)
    if (!groupSort || groupSort.field !== field) return null
    return groupSort.direction === 'asc' ? '↑' : '↓'
  }

  const handleInlineSaveWrapper = (id: number, data: any) => {
    onSave(id, data)
  }

  const handleStartAddToGroup = (groupId: number) => {
    const defaultStatus = lookupData.statuses[0]?.idStatus || 1
    // New orders start on the "Active" stage (falls back to the first stage, then 1)
    const defaultStage = resolveDefaultStageId(lookupData.stages)
    const defaultCustomer = lookupData.workCustomers[0]?.idCustomer || 1002
    // Director defaults to the current cashier (falls back to the account director, then Shop)
    const defaultDirector = resolveDefaultDirectorId(user, lookupData)
    
    setAddingToGroupId(groupId)
    setNewWorkOrderData({
      idd: groupId,
      idLogin: 1,
      idCustomer: defaultCustomer,
      idProducer: 11,
      idDirector: defaultDirector,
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
      dateOrder: 0,
      timeOrder: 0,
      pending: 0,
      pay: 0,
    })
  }

  const handleCancelAdd = () => {
    setAddingToGroupId(null)
    setNewWorkOrderData({})
  }

  const handleSaveNew = () => {
    if (addingToGroupId && ((newWorkOrderData as any).idd ?? (newWorkOrderData as any).idDate)) {
      if (onAddNewOrder) {
        onAddNewOrder(addingToGroupId, newWorkOrderData)
      }
      handleCancelAdd()
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        {/* Icon for Loading */}
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    )
  }

  if (dateGroups.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        <p className="text-lg font-medium">No work orders found</p>
        <p className="text-sm mt-2">Try adjusting your filters or add a new work order</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Card for  Work Orders */}
      <Card>
        <CardContent className="pt-0 px-0 pb-0 rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full" style={{ tableLayout: 'fixed' }}>
              <thead>
                <tr className="bg-blue-50 border-b border-blue-200  ">
                  {/* Table Headers */}
                  <th className="px-1 py-1 text-left text-sm font-semibold text-gray-700" style={{ width: '40px' }}>
                    Expand
                  </th>
                  <th className="px-1 py-1 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" style={{ width: '40px' }} onClick={() => onSortChange('idWork')}>
                    <div className="flex items-center gap-1">
                      ID
                      <span className="text-xs text-gray-400">{sortOptions.field === 'idWork' ? (sortOptions.direction === 'asc' ? '↑' : '↓') : null}</span>
                    </div>
                  </th>
                  <th className="px-1 py-1 text-left text-xs font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" style={{ width: '100px', minWidth: '100px' }} onClick={() => onSortChange('idd')}>
                    <div className="flex items-center gap-1">
                      Date
                      <span className="text-xs text-gray-400">{sortOptions.field === 'idd' ? (sortOptions.direction === 'asc' ? '↑' : '↓') : null}</span>
                    </div>
                  </th>
                  <th className="px-1 py-1 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" style={{ width: '250px', minWidth: '350px' }} onClick={() => onSortChange('idCustomer')}>
                    <div className="flex items-center gap-1">
                      Customer
                      <span className="text-xs text-gray-400">{sortOptions.field === 'idCustomer' ? (sortOptions.direction === 'asc' ? '↑' : '↓') : null}</span>
                    </div>
                  </th>
                  <th className="px-1 py-1 text-left text-xs font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" style={{ width: '100px', minWidth: '100px' }} onClick={() => onSortChange('idStatus')}>
                    <div className="flex items-center gap-1">
                      Status
                      <span className="text-xs text-gray-400">{sortOptions.field === 'idStatus' ? (sortOptions.direction === 'asc' ? '↑' : '↓') : null}</span>
                    </div>
                  </th>
                  <th className="px-1 py-1 text-left text-xs font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" style={{ width: '160px', minWidth: '160px' }} onClick={() => onSortChange('idDirector')}>
                    <div className="flex items-center gap-1">
                      Director
                      <span className="text-xs text-gray-400">{sortOptions.field === 'idDirector' ? (sortOptions.direction === 'asc' ? '↑' : '↓') : null}</span>
                    </div>
                  </th>
                  <th className="px-1 py-1 text-left text-xs font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" style={{ width: '160px', minWidth: '160px' }} onClick={() => onSortChange('idExecutor')}>
                    <div className="flex items-center gap-1">
                      Executor
                      <span className="text-xs text-gray-400">{sortOptions.field === 'idExecutor' ? (sortOptions.direction === 'asc' ? '↑' : '↓') : null}</span>
                    </div>
                  </th>
                  <th className="px-1 py-1 text-right text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" style={{ width: '80px', minWidth: '80px' }} onClick={() => onSortChange('tam')}>
                    <div className="flex items-center gap-1 justify-end">
                      Amount
                      <span className="text-xs text-gray-400">{sortOptions.field === 'tam' ? (sortOptions.direction === 'asc' ? '↑' : '↓') : null}</span>
                    </div>
                  </th>
                  <th className="px-1 py-1 text-right text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" style={{ width: '70px', minWidth: '70px' }} onClick={() => onSortChange('paid')}>
                    <div className="flex items-center gap-1 justify-end">
                      Paid
                      <span className="text-xs text-gray-400">{sortOptions.field === 'paid' ? (sortOptions.direction === 'asc' ? '↑' : '↓') : null}</span>
                    </div>
                  </th>
                  <th className="px-1 py-1 text-right text-sm font-semibold text-gray-700" style={{ width: '80px', minWidth: '80px' }}>
                    Credit
                  </th>
                  <th className="px-1 py-1 text-center text-sm font-semibold text-gray-700" style={{ width: '60px', minWidth: '60px' }}>
                    Fin
                  </th>
                  <th className="px-1 py-1 text-left text-sm font-semibold text-gray-700" style={{ width: '80px', minWidth: '80px' }}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {dateGroups.map((group) => {
                  const gid = (group as any).idd ?? (group as any).idDate
                  const isExpanded = parentViewState.expandedGroups.has(gid)
                  const credit = group.totalCredit
                  const sortedOrders = getSortedGroupOrders(group)

                  return (
                    <Fragment key={`group-${gid}`}>
                      {/* Date group row */}
                      <tr 
                        key={`group-${gid}`}
                        className="bg-blue-50  border-b border-slate-200 py-1 cursor-pointer hover:bg-muted/50 transition-colors"
                        onClick={() => handleToggleGroup(gid)}
                      >
                        <td className="px-1 py-2" style={{ width: '40px' }}>
                          {isExpanded ? (
                            // Icon for Expand 
                            <ChevronUp className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            // Icon for Expand 
                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                          )}
                        </td>
                        <td colSpan={2} className="px-1 py-2" style={{ width: '140px' }}>
                          <div className="flex items-center gap-1">
                            {/* Icon for Date */}
                            <Calendar className="h-3 w-3 text-muted-foreground" />
                            <span className="text-xs font-semibold font-black ">IDD:</span>
                            <span className="text-xs font-semibold">{gid}</span>
                            
                          </div>
                        </td>
                        <td colSpan={3} className="px-1 py-2">
                          <span className="text-xs text-black">{group.dayName}</span>
                        </td>
                        <td className="px-1 py-2 text-right" style={{ width: '80px' }}>
                          <div className="flex items-center gap-1 justify-end">
                            <span className="text-sm font-medium">{formatDecimal(group.workMainFinalWork)}</span>
                          </div>
                        </td>
                        <td className="px-1 py-2 text-right" style={{ width: '70px' }}>
                          <div className="flex items-center gap-1 justify-end">
                            <span className="text-sm font-medium">{formatDecimal(group.workMainFinalPaid)}</span>
                          </div>
                        </td>
                        <td className="px-1 py-2 text-right" style={{ width: '80px' }}>
                          <div className="flex items-center gap-1 justify-end">
                            <TrendingUp className={`h-3 w-3 ${credit > 0 ? 'text-red-500' : 'text-green-500'}`} />
                            <span className={`text-sm font-medium ${credit > 0 ? 'text-red-500' : 'text-green-500'}`}>
                              {formatDecimal(credit)}
                            </span>
                          </div>
                        </td>
                        <td style={{ width: '60px' }}></td>
                        <td className="px-1 py-2" style={{ width: '80px' }}>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">
                              {group.workOrders.length}
                            </span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                handleAddToGroup(gid)
                              }}
                              className="text-xs text-primary hover:text-primary/80 transition-colors"
                            >
                              + Add
                            </button>
                          </div>
                        </td>
                      </tr>

                      {isExpanded && addingToGroupId === gid && (
                        <tr key={`add-new-${gid}`} className="border-b bg-blue-50 hover:bg-blue-100">
                           {/* Icon for Add */}
                           <td className="px-1 py-2"><Plus className="w-4 h-4 text-blue-600" /></td>
                          <td className="px-1 py-2 text-sm text-muted-foreground" colSpan={2}>New Work Order</td>
                          <td className="px-1 py-2">
                             {/* Select for Customer */}
                             <select
                               className="w-full px-1 py-0.5 border rounded text-xs"
                               value={newWorkOrderData.idCustomer ?? ''}
                              onChange={(e) => setNewWorkOrderData({ ...newWorkOrderData, idCustomer: Number(e.target.value) })}
                            >
                              <option value="">Select Customer...</option>
                               {lookupData.workCustomers.map((c) => (
                                 <option key={c.idCustomer} value={c.idCustomer}>{c.customerName} - {c.idCustomer}</option>
                               ))}
                            </select>
                          </td>
                          <td className="px-1 py-2">
                             {/* Select for Status */}
                             <select
                               className="w-full px-1 py-0.5 border rounded text-xs"
                               value={newWorkOrderData.idStatus ?? ''}
                              onChange={(e) => setNewWorkOrderData({ ...newWorkOrderData, idStatus: Number(e.target.value) })}
                            >
                              {lookupData.statuses.map((s) => (
                                <option key={s.idStatus} value={s.idStatus}>{s.label}</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-1 py-2">
                             {/* Select for Director */}
                             <select
                               className="w-full px-1 py-0.5 border rounded text-xs"
                               value={newWorkOrderData.idDirector ?? ''}
                              onChange={(e) => setNewWorkOrderData({ ...newWorkOrderData, idDirector: Number(e.target.value) })}
                            >
                              {lookupData.directors.map((d) => (
                                <option key={d.idResources} value={d.idResources}>{d.resourceName}</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-1 py-2">
                             {/* Select for Executor */}
                             <select
                               className="w-full px-1 py-0.5 border rounded text-xs"
                               value={newWorkOrderData.idExecutor ?? ''}
                              onChange={(e) => setNewWorkOrderData({ ...newWorkOrderData, idExecutor: Number(e.target.value) })}
                            >
                              {lookupData.executors.map((d) => (
                                <option key={d.idResources} value={d.idResources}>{d.resourceName}</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-1 py-2 text-right text-sm font-semibold text-gray-900">
                            {formatDecimal(newWorkOrderData.workAmount ?? 0)}
                          </td>
                          <td className="px-1 py-2 text-right text-sm text-gray-900">
                            {formatDecimal(newWorkOrderData.workPaid ?? 0)}
                          </td>
                          <td className="px-1 py-2 text-sm text-muted-foreground">-</td>
                          <td style={{ width: '60px' }}></td>
                          <td className="px-1 py-2">
                          <div className="flex gap-1">
                             {/* Button for Save */}
                             <button
                               onClick={handleSaveNew}
                              className="px-2 py-1 text-xs font-medium text-green-700 bg-green-50 hover:bg-green-100 border border-green-200 rounded"
                              title="Save"
                            >
                              Save
                            </button>
                             {/* Button for Cancel */}
                             <button
                               onClick={handleCancelAdd}
                              className="px-2 py-1 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded"
                              title="Cancel"
                            >
                              Cancel
                            </button>
                          </div>
                          </td>
                        </tr>
                      )}

                      {isExpanded && sortedOrders.map((order) => {
                        const isWorkOrderExpanded = expandedWorkOrders.has(order.idWork)
                        
                        return (
                          <WorkMainListItem
                            key={order.idWork}
                            workOrder={order}
                            onEdit={() => onEdit(order)}
                            onDelete={() => onDelete(order.idWork)}
                            onSave={handleInlineSaveWrapper}
                            showExpanded={isWorkOrderExpanded}
                            onToggleExpanded={() => handleToggleWorkOrderExpanded(order.idWork)}
                            subTableData={subTableDataMap.get(order.idWork) || null}
                            lookupData={lookupData}
                            onUpdateWorkSub={onUpdateWorkSub}
                            onCreateWorkSub={onCreateWorkSub}
                            onDeleteWorkSub={onDeleteWorkSub}
                            onUpdateMainWorkSubExpense={onUpdateMainWorkSubExpense}
                            onCreateMainWorkSubExpense={onCreateMainWorkSubExpense}
                            onDeleteMainWorkSubExpense={onDeleteMainWorkSubExpense}
                            onUpdateMainWorkProduct={onUpdateMainWorkProduct}
                            onCreateMainWorkProduct={onCreateMainWorkProduct}
                            onDeleteMainWorkProduct={onDeleteMainWorkProduct}
                            onUpdateMainWorkPayment={onUpdateMainWorkPayment}
                            onCreateMainWorkPayment={onCreateMainWorkPayment}
                            onDeleteMainWorkPayment={onDeleteMainWorkPayment}
                            onAddNewOrder={onAddNewOrder}
                          />
                        )
                      })}

                      {isExpanded && (
                        <tr key={`group-footer-${gid}`} className="bg-blue-50/50 border-t-2 border-blue-200">
                          <td colSpan={2} className="px-1 py-1.5 text-xs font-semibold text-gray-600 text-right">
                            Summary:
                          </td>
                          <td className="px-1 py-1.5 text-xs text-gray-500" colSpan={3}>
                            <span className="font-medium text-gray-700">Work: </span>
                            <span className="text-green-700 font-semibold">{formatDecimal(group.workMainFinalWork)}</span>
                          </td>
                          <td className="px-1 py-1.5 text-xs text-gray-500">
                            <span className="font-medium text-gray-700">VAT: </span>
                            <span className="text-orange-700 font-semibold">{formatDecimal(group.workMainFinalVat)}</span>
                          </td>
                          <td className="px-1 py-1.5 text-xs text-gray-500">
                            <span className="font-medium text-gray-700">Paid: </span>
                            <span className="text-green-700 font-semibold">{formatDecimal(group.workMainFinalPaid)}</span>
                          </td>
                          <td className="px-1 py-1.5 text-xs text-gray-500">
                            <span className="font-medium text-gray-700">Exp: </span>
                            <span className="text-red-700 font-semibold">{formatDecimal(group.workMainFinalExp)}</span>
                          </td>
                          <td className="px-1 py-1.5 text-xs text-gray-500">
                            <span className="font-medium text-gray-700">ExpPaid: </span>
                            <span className="text-red-700 font-semibold">{formatDecimal(group.workMainFinalExpPaid)}</span>
                          </td>
                          <td className="px-1 py-1.5 text-xs text-gray-500">
                            <span className="font-medium text-gray-700">Cost: </span>
                            <span className="text-purple-700 font-semibold">{formatDecimal(group.workMainFinalCost)}</span>
                          </td>
                        </tr>
                      )}

                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function sortWorkOrders(orders: WorkOrderRow[], sort: { field: keyof WorkOrderRow; direction: 'asc' | 'desc' }): WorkOrderRow[] {
  return [...orders].sort((a, b) => {
    const aVal = a[sort.field]
    const bVal = b[sort.field]
    const comparison = aVal < bVal ? -1 : aVal > bVal ? 1 : 0
    return sort.direction === 'asc' ? comparison : -comparison
  })
}
//#region web/src/features/Work/WorkOrder/Tab/TabWorkOrderList.tsx
/**
 * TabWorkOrderList — Mobile card list view for active work orders.
 * Replaces the desktop table render (LapWorkOrderModel) when useIsTab() is true.
 * All state, polling, and CRUD handlers stay in the parent WorkOrder component;
 * this component owns only the mobile edit/add sheet state.
 * Hosts TabWorkOrderCard + TabWorkOrderEditSheet + TabWorkOrderAddSheet.
 * Payment (TabWorkOrderPaymentSheet) sheets are opened via onOpenPayments and
 * rendered by the parent (shared with desktop).
 *
 * Hierarchy:
 *   Shell (work-orders-shell-bleed)
 *     ├─ Cards scroll area (own scroll; header pinned inside)
 *     │   ├─ Sticky header → Title + Filter grid (Date | Director | Status | Stage)
 *     │   └─ Card list → TabWorkOrderCard per order (or Empty state)
 *     │       └─ single tap Date/Director/Status/Stage chip, Customer, Due date/time, Executor or Helper → picker (saves via onSave);
 *     │          in the Status / Stage picker, a double-tap on its header Pencil → status / stage lookup sheet;
 *     │          Phone 1 / Phone 2 tap → dialer (tel:), MapPin → Google Maps location (or add location)
 *     ├─ Footer actions (one line) → Expense (→ /expenses) + Add Work Order (grows) + Add New Customer
 *     ├─ Edit Work Order sheet
 *     ├─ Add Work Order sheet
 *     ├─ Status lookup sheet (TabWorkOrderStatusSheet)
 *     └─ Stage lookup sheet (TabWorkOrderStageSheet)
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Receipt } from 'lucide-react'
import { formatIDDDateShortYY } from '@/core/lib/Aib.utils'
import type { WorkWorkRow, LookupData, OrderSubTableData, WorkStatusDTO, WorkStageDTO, WorkCategoryDTO, WorkDescriptionDTO } from '../../Work.types'
import { TabWorkOrderCard } from './TabWorkOrderCard'
import { TabWorkOrderEditSheet } from './TabWorkOrderEdit/TabWorkOrderEditSheet'
import { TabWorkOrderAddSheet } from './TabWorkOrderAddSheet'
import { TabWorkOrderStatusSheet } from './TabWorkOrderStatusSheet'
import { TabWorkOrderStageSheet } from './TabWorkOrderStageSheet'

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface TabWorkOrderListProps {
  workOrders: WorkWorkRow[]
  lookupData: LookupData
  loading: boolean
  saving: boolean
  filterOptions: any
  onFilterChange: (field: string, value: any) => void
  dateOptions?: number[]
  onCreate: (data: any) => void
  onSave: (id: number, data: any) => void
  activeWorkOrderId?: number | null
  subTableDataMap?: Map<number, OrderSubTableData>
  onEnsureSubData?: (workOrderId: number) => Promise<void> | void
  onUpdateWorkSub: (id: number, data: any) => void
  onCreateWorkSub: (data: any) => void
  onDeleteWorkSub: (id: number) => void
  onUpdateWorkPayment: (id: number, data: any) => void
  onCreateWorkPayment: (data: any) => void
  onDeleteWorkPayment: (id: number) => void
  onOpenPayments: (workOrderId: number) => void
  onOpenWorkExp: (workOrderId: number) => void
  onOpenSubItems: (workOrderId: number) => void
  onCreateCustomer?: (firstname: string) => void
  onEditCustomer?: (customerId: number) => void
  /** Fired after the status lookup sheet creates/renames Work statuses. */
  onStatusesChanged?: (statuses: WorkStatusDTO[]) => void
  /** Fired after the stage lookup sheet creates/renames Work stages. */
  onStagesChanged?: (stages: WorkStageDTO[]) => void
  /** Fired after a new description is created via the combobox "Create" row. */
  onDescriptionCreated?: (description: WorkDescriptionDTO) => void
  onCategoryCreated?: (category: WorkCategoryDTO) => void
}

// -------------------------------------------------------------------------------
// -- TabWorkOrderList ------------------------------------------------------------
// -------------------------------------------------------------------------------

export function TabWorkOrderList({
  workOrders,
  lookupData,
  loading,
  saving,
  filterOptions,
  onFilterChange,
  dateOptions = [],
  onCreate,
  onSave,
  activeWorkOrderId,
  subTableDataMap,
  onEnsureSubData,
  onUpdateWorkSub,
  onCreateWorkSub,
  onDeleteWorkSub,
  onUpdateWorkPayment,
  onCreateWorkPayment,
  onDeleteWorkPayment,
  onOpenPayments,
  onOpenWorkExp,
  onOpenSubItems,
  onCreateCustomer,
  onEditCustomer,
  onStatusesChanged,
  onStagesChanged,
  onDescriptionCreated,
  onCategoryCreated,
}: TabWorkOrderListProps) {
  const navigate = useNavigate()

  // -----------------------------------------------------------------------------
  // -- Local state: edit/add sheets + sub-table loading --------------------------
  // -----------------------------------------------------------------------------

  const [editSheetOpen, setEditSheetOpen] = useState(false)
  const [editWorkOrder, setEditWorkOrder] = useState<WorkWorkRow | null>(null)
  const [addSheetOpen, setAddSheetOpen] = useState(false)
  const [subDataLoading, setSubDataLoading] = useState(false)
  // Status lookup sheet (opened by double-tapping the Status picker's header Pencil)
  const [statusSheetOpen, setStatusSheetOpen] = useState(false)
  const [statusSheetCurrentId, setStatusSheetCurrentId] = useState<number | null>(null)
  // Stage lookup sheet (opened by double-tapping the Stage picker's header Pencil)
  const [stageSheetOpen, setStageSheetOpen] = useState(false)
  const [stageSheetCurrentId, setStageSheetCurrentId] = useState<number | null>(null)

  // -----------------------------------------------------------------------------
  // -- Handlers: open/close edit sheet -------------------------------------------
  // -----------------------------------------------------------------------------

  const handleEdit = async (order: WorkWorkRow) => {
    setEditWorkOrder(order)
    setEditSheetOpen(true)
    if (onEnsureSubData) {
      setSubDataLoading(true)
      try {
        await onEnsureSubData(order.idWork)
      } finally {
        setSubDataLoading(false)
      }
    }
  }

  const handleCloseEdit = () => {
    setEditSheetOpen(false)
    setEditWorkOrder(null)
    setSubDataLoading(false)
  }

  // -----------------------------------------------------------------------------
  // -- Derived: active card + edit sub-data + shared select style ----------------
  // -----------------------------------------------------------------------------

  // Active card = the order whose edit/payment/expense/product/sub sheet is open
  const activeId = editSheetOpen && editWorkOrder ? editWorkOrder.idWork : activeWorkOrderId ?? null

  // Sub-table data for the order being edited (loaded via onEnsureSubData)
  const editSubData = editWorkOrder ? subTableDataMap?.get(editWorkOrder.idWork) : undefined

  const selectClass = 'w-full h-9 px-1.5 border border-slate-200 rounded-lg text-sm bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400'

  // Director filter options: the flagged directors plus the active filter value when it is
  // not one of them. The current Cashier (the default filter, seeded by the parent) often
  // has no Director flag, so without this the <select> would have no matching <option> and
  // render blank while the filter still applied.
  const directorFilterOptions = useMemo(() => {
    const base = lookupData.directors.map((d) => ({ idResources: d.idResources, resourceName: d.resourceName }))
    const selected = filterOptions.directorFilter
    if (selected && !base.some((d) => d.idResources === selected)) {
      const resource = lookupData.allResources.find((r) => r.idResources === selected)
      base.push({ idResources: selected, resourceName: resource?.resourceName ?? `#${selected}` })
    }
    return base
  }, [lookupData.directors, lookupData.allResources, filterOptions.directorFilter])

  const activeWorkOrders = workOrders.filter((order) => order.finalized === 0)

  return (
    /* Card for  Shell (work-orders-shell-bleed gives back the 1rem reserved for route padding) */
    <div className="flex flex-col gap-2 work-orders-shell work-orders-shell-bleed">
      {/* ======================================================================== */}
      {/* Cards scroll area — own scroll; sticky header is pinned inside it        */}
      {/* ======================================================================== */}
      <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin space-y-1.5">
        {/* Card for  Sticky header (title + filter grid; stays visible while cards scroll) */}
        <div className="sticky top-0 z-20 -mx-1 border-b border-slate-200 bg-slate-50/95 px-1 pb-1.5 pt-1 space-y-1.5 backdrop-blur">
          {/* Card for  Title row */}
          <div className="flex items-center justify-between gap-2">
            {/* Heading for  Active Work Orders */}
            <h1 className="text-lg font-bold tracking-tight text-slate-900">Tab Active Work Orders</h1>
            {/* Badge for  Active order count */}
            <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold tabular-nums text-indigo-700">
              {activeWorkOrders.length}
            </span>
          </div>

          {/* Card for  Filter grid (Date | Director | Status | Stage) */}
          <div className="grid grid-cols-4 gap-1">
            {/* Card for  Date filter */}
            <div>
              {/* Label for  Date Filter */}
              <label htmlFor="dateFilterMobile" className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-0.5">Date</label>
              {/* Select for  Date Filter */}
              <select
                id="dateFilterMobile"
                value={filterOptions.dateFilter ?? ''}
                onChange={(e) => onFilterChange('dateFilter', e.target.value ? Number(e.target.value) : undefined)}
                className={selectClass}
              >
                <option value="">All</option>
                {dateOptions.map((d) => <option key={d} value={d}>{formatIDDDateShortYY(d)}</option>)}
              </select>
            </div>
            {/* Card for  Director filter */}
            <div>
              {/* Label for  Director Filter */}
              <label htmlFor="directorFilterMobile" className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-0.5">Director</label>
              {/* Select for  Director Filter */}
              <select
                id="directorFilterMobile"
                value={filterOptions.directorFilter ?? ''}
                onChange={(e) => onFilterChange('directorFilter', e.target.value ? Number(e.target.value) : undefined)}
                className={selectClass}
              >
                <option value="">All</option>
                {directorFilterOptions.map((d) => <option key={d.idResources} value={d.idResources}>{d.resourceName}</option>)}
              </select>
            </div>
            {/* Card for  Status filter */}
            <div>
              {/* Label for  Status Filter */}
              <label htmlFor="statusFilterMobile" className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-0.5">Status</label>
              {/* Select for  Status Filter */}
              <select
                id="statusFilterMobile"
                value={filterOptions.statusFilter ?? ''}
                onChange={(e) => onFilterChange('statusFilter', e.target.value ? Number(e.target.value) : undefined)}
                className={selectClass}
              >
                <option value="">All</option>
                {lookupData.statuses.map((s) => <option key={s.idStatus} value={s.idStatus}>{s.label}</option>)}
              </select>
            </div>
            {/* Card for  Stage filter */}
            <div>
              {/* Label for  Stage Filter */}
              <label htmlFor="stageFilterMobile" className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-0.5">Stage</label>
              {/* Select for  Stage Filter */}
              <select
                id="stageFilterMobile"
                value={filterOptions.stageFilter ?? ''}
                onChange={(e) => onFilterChange('stageFilter', e.target.value ? Number(e.target.value) : undefined)}
                className={selectClass}
              >
                <option value="">All</option>
                {lookupData.stages.map((s) => <option key={s.idStage} value={s.idStage}>{s.label}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* ====================================================================== */}
        {/* Card list — TabWorkOrderCard per order (or Empty state)                */}
        {/* ====================================================================== */}
        {activeWorkOrders.length === 0 ? (
          /* Card for  Empty state (no active work orders) */
          <div className="text-center py-12 text-gray-500">
            <p className="text-base font-medium">No active work orders found</p>
            <p className="text-sm mt-2">Try adjusting your filters or add a new work order</p>
          </div>
        ) : (
          activeWorkOrders.map((order) => (
            /* Card for  Work Order card */
            <TabWorkOrderCard
              key={order.idWork}
              workOrder={order}
              lookupData={lookupData}
              onOpenPayments={onOpenPayments}
              onOpenWorkExp={onOpenWorkExp}
              onOpenSubItems={onOpenSubItems}
              isActive={activeId === order.idWork}
              onEdit={() => handleEdit(order)}
              onChangeDate={(idWork, idd) => onSave(idWork, { idd })}
              onChangeStatus={(idWork, idStatus) => onSave(idWork, { idStatus })}
              onEditStatuses={(idStatus) => {
                setStatusSheetCurrentId(idStatus)
                setStatusSheetOpen(true)
              }}
              onChangeDirector={(idWork, idDirector) => onSave(idWork, { idDirector })}
              onChangeStage={(idWork, idStage) => onSave(idWork, { idStage })}
              onEditStages={(idStage) => {
                setStageSheetCurrentId(idStage)
                setStageSheetOpen(true)
              }}
              onChangeDue={(idWork, dateOrder, timeOrder) => onSave(idWork, { dateOrder, timeOrder })}
              onChangeExecutor={(idWork, idExecutor) => onSave(idWork, { idExecutor })}
              onChangeHelper={(idWork, idHelper) => onSave(idWork, { idHelper })}
              onChangeCustomer={(idWork, idCustomer, idDirector) =>
                onSave(idWork, idDirector ? { idCustomer, idDirector } : { idCustomer })
              }
              onCreateCustomer={onCreateCustomer}
              onEditCustomer={onEditCustomer}
            />
          ))
        )}
      </div>

      {/* ======================================================================== */}
      {/* Footer actions — Expense | Add Work Order | Add New Customer on one line */}
      {/* ======================================================================== */}
      {/* Card for  Footer action row */}
      <div className="flex items-center gap-2">
        {/* Button for  Expense (navigates to the Expenses page to add daily/monthly expenses) */}
        <button
          onClick={() => navigate('/expenses')}
          disabled={loading || saving}
          className="shrink-0 h-12 inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-amber-300 bg-white px-2.5 text-sm font-semibold text-amber-600 shadow-md transition-colors active:bg-amber-50 disabled:opacity-50"
        >
          <Receipt className="w-4 h-4 shrink-0" /> Expense
        </button>

        {/* Button for Add Work Order (mobile) */}
        <button
          onClick={() => setAddSheetOpen(true)}
          disabled={loading || saving}
          className="flex-1 min-w-0 h-12 inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 text-base font-semibold text-white shadow-md active:from-indigo-700 active:to-blue-700 transition-colors disabled:opacity-50"
        >
          <Plus className="w-5 h-5 shrink-0" /> Add Order
        </button>

        {/* Button for  Add New Customer (opens the customer create sheet) */}
        {onCreateCustomer ? (
          <button
            onClick={() => onCreateCustomer('')}
            disabled={loading || saving}
            className="shrink-0 h-12 inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-emerald-300 bg-white px-2.5 text-sm font-semibold text-emerald-600 shadow-md transition-colors active:bg-emerald-50 disabled:opacity-50"
          >
            <Plus className="w-4 h-4 shrink-0" /> Add Customer
          </button>
        ) : null}
      </div>

      {/* ======================================================================== */}
      {/* Sheets — Edit + Add                                                      */}
      {/* ======================================================================== */}
      {/* Sheet for  Edit Work Order */}
      <TabWorkOrderEditSheet
        isOpen={editSheetOpen}
        onClose={handleCloseEdit}
        workOrder={editWorkOrder}
        lookupData={lookupData}
        saving={saving}
        onSave={onSave}
        onCreateCustomer={onCreateCustomer}
        onEditCustomer={onEditCustomer}
        workSubs={editSubData?.workSubs ?? []}
        payments={editSubData?.WorkPayments ?? []}
        subDataLoading={subDataLoading}
        onUpdateWorkSub={onUpdateWorkSub}
        onCreateWorkSub={onCreateWorkSub}
        onDeleteWorkSub={onDeleteWorkSub}
        onUpdateWorkPayment={onUpdateWorkPayment}
        onCreateWorkPayment={onCreateWorkPayment}
        onDeleteWorkPayment={onDeleteWorkPayment}
        onDescriptionCreated={onDescriptionCreated}
        onCategoryCreated={onCategoryCreated}
      />

      {/* Sheet for  Add Work Order */}
      <TabWorkOrderAddSheet
        isOpen={addSheetOpen}
        onClose={() => setAddSheetOpen(false)}
        lookupData={lookupData}
        saving={saving}
        onCreate={onCreate}
        onCreateCustomer={onCreateCustomer}
      />

      {/* Sheet for  Work Statuses (add / rename; opened by double-tapping the Status picker's Pencil) */}
      <TabWorkOrderStatusSheet
        isOpen={statusSheetOpen}
        onClose={() => setStatusSheetOpen(false)}
        currentStatusId={statusSheetCurrentId}
        onChanged={onStatusesChanged}
      />

      {/* Sheet for  Work Stages (add / rename; opened by double-tapping the Stage picker's Pencil) */}
      <TabWorkOrderStageSheet
        isOpen={stageSheetOpen}
        onClose={() => setStageSheetOpen(false)}
        currentStageId={stageSheetCurrentId}
        onChanged={onStagesChanged}
      />
    </div>
  )
}

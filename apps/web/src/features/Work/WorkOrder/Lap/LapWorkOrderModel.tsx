//#region web/src/features/Work/WorkOrder/Lap/LapWorkOrderModel.tsx
/**
 * LapWorkOrder — Active work orders flat list view (page + row components).
 * Manages state, data loading, lazy sub-table expansion, polling changes,
 * inline add, filtering, sorting, and CRUD operations.
 *
 * LapWorkOrderListItem — Single active work order row with expand.
 * Inline editable comboboxes for IDD, Customer, Status, Director.
 *
 * Hierarchy:
 *   LapWorkOrderPage
 *     └─ WorkMainPage + LapWorkOrder
 *         ├─ Loading branch   → spinner + sheets (sheets stay mounted)
 *         └─ Content
 *             ├─ Feedback     → AibCardError / AibCardSuccess
 *             ├─ Header & Filters
 *             │   ├─ Mobile   → TabWorkOrderList (card list owns its own header)
 *             │   └─ Desktop  → title + Date | Director | Status | Stage selects
 *             ├─ Toolbar      → Save Changes | Cancel | Add Work Order | Work Order Batch
 *             ├─ Table
 *             │   ├─ Table Headers  (Exp | ID | Date | Customer | Director | Executor |
 *             │   │                  Date Order | Time | Status | Stage | Amount | Paid |
 *             │   │                  Credit | Fin)
 *             │   ├─ Add row        (Date → Customer → Director → Executor → Date Order →
 *             │   │                  Time → Status → Stage → Save)
 *             │   └─ Work order rows → LapWorkOrderListItem
 *             │       ├─ Cells      (expand | ID | Date | Customer | Director | Executor |
 *             │       │               Date Order | Time | Status | Stage | Amount | Paid |
 *             │       │               Credit | Finalized)
 *             │       └─ Expanded   → financial summary + LapWorkOrderExpandListView
 *             │                      (subs / products / expenses) + LapWorkOrderPaymentListView
 *             └─ Sheets (mounted in both branches)
 *                 ├─ LapCustomerSheet / TabCustomerSheet      (create / edit customer)
 *                 ├─ LapWorkOrderSlideSheet                    (F8 → sub items + payments)
 *                 ├─ LapWorkOrderPaymentSheet / TabWorkOrderPaymentSheet (Paid / Alt+P)
 *                 ├─ TabWorkOrderWorkExpSheet                  (Work Exp tile, mobile)
 *                 ├─ TabWorkOrderSub                            (Amount tile, mobile)
 *                 └─ LapWorkOrderBatchSheet                    (Alt+B → batch entry)
 *
 * Enter chain (LapWorkOrderListItem, edit mode):
 *   Date → Customer → Director → Executor → Date Order → Time → Status → Stage
 *   (Stage then jumps to the NEXT row's Director, so entry continues down the list)
 *   Finalized → this row's expand button
 *   Amount cell → Enter opens Sub Items & Payments; ArrowUp / ArrowDown move between rows
 *
 * Enter chain (inline add row):
 *   Date → Customer → Director → Executor → Date Order → Time → Status → Stage → Save
 *
 * Shortcuts:
 *   F2       focus the Date select (add row, or the active row after collapsing its sub-table)
 *   F4       focus Save (add row) / Director (active row)
 *   F8       open the sub items & payments sheet (saves pending edits first)
 *   F9       focus the Amount cell of the active row
 *   Alt+S    save the active row changes
 *   Alt+R    reload orders + lookups
 *   Alt+N    start a new order and focus Date / focus Date when already adding
 *   Alt+C    cancel add mode or the active row edit
 *   Alt+P    open the payment sheet
 *   Alt+B    open the batch entry sheet
 *   Alt+E    (Customer cell) edit the selected customer
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useState, useEffect, useMemo, useCallback, useRef, Fragment } from 'react'
import { ChevronDown, ChevronUp, Loader2, Plus, X } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { AibCardError, AibCardSuccess } from '@/core/AibComponents/AibCard'
import { AibLabel } from '@/core/AibComponents/Aiblabel'
import { useAuthStore } from '../../../Auth'
import type { AibComboCustomerOption } from '@/core/AibComponents/AibCombobox'
import { AibComboCustomer } from '@/core/AibComponents/AibCombobox'

import type {
  WorkWorkRow,
  OrderSortOptions,
  LookupData,
  OrderSubTableData,
  WorkWorkSubDTO,
  WorkWorkSubExpenseDTO,
  WorkProductDTO,
  WorkCategoryDTO,
  WorkDescriptionDTO,
  WorkStatusDTO,
  WorkStageDTO,
} from '../../Work.types'
import type { WorkWorkActiveDTO } from '../../Work.types'

import {
  updateWorkWork,
  createWorkWork,
  updateWorkWorkSub,
  createWorkWorkSub,
  deleteWorkWorkSub,
  updateWorkWorkSubExpense,
  createWorkWorkSubExpense,
  deleteWorkWorkSubExpense,
  updateWorkProduct,
  createWorkProduct,
  deleteWorkProduct,
  updateWorkPayment,
  createWorkPayment,
  deleteWorkPayment,
  getActiveWorkWork,
} from '../../Work.api'

import { getComCustomer, updateComCustomer } from '../../../Com/Customer/Customer.api'
import type { ComCustomerDTO } from '../../../Com/Customer/Customer.types'

import {
  loadWorkWorkOrders,
  loadLookupData,
  loadSubTableData,
  convertToWorkWorkRow,
  filterWorkOrders,
  sortWorkOrders,
  buildTimeOptions,
  isoDateToNum,
  numToISODate,
  numToTimeSelect,
  timeSelectToNum,
  resolveDefaultDirectorId,
  resolveDefaultStageId,
  readPersistedWorkFilters,
  writePersistedWorkFilters,
} from '../../Work.utils'

import { formatDecimal, formatIDDDateShortYY } from '@/core/lib/Aib.utils'
import { useLapWorkOrderPollChanges } from './LapWorkOrder.usePollChanges'
import { lapWorkOrderCache } from './LapWorkOrder.cache'
import { LapWorkOrderExpandListView } from './LapWorkOrderExpand/LapWorkOrderExpandModel'
import { LapWorkOrderPaymentListView } from './LapWorkOrderPayment/LapWorkOrderPaymentModel'
import { LapCustomerSheet as CustomerSheet } from '../../../Com/Customer/Lap/LapCustomerSheet/LapCustomerSheet'
import { TabCustomerSheet } from '../../../Com/Customer/Tab/TabCustomerSheet/TabCustomerSheet'
import { LapWorkOrderSlideSheet } from './LapWorkOrderSlide/LapWorkOrderSlideSheet'
import { LapWorkOrderPaymentSheet } from './LapWorkOrderPayment/LapWorkOrderPaymentSheet'
import { LapWorkOrderBatchSheet } from './LapWorkOrderBatch/LapWorkOrderBatchSheet'
import { WorkMainPage } from '../../WorkMain/WorkMainPage'
import { useIsTab } from '@/core/hooks/useIsTab'
import { TabWorkOrderList } from '../Tab/TabWorkOrderList'
import { TabWorkOrderPaymentSheet } from '../Tab/TabWorkOrderPaymentSheet'
import { TabWorkOrderWorkExpSheet } from '../Tab/TabWorkOrderWorkExpSheet'
import { TabWorkOrderSub } from '../Tab/TabWorkOrderSub/TabWorkOrderSub'

// -------------------------------------------------------------------------------
// -- Props: LapWorkOrderListItem ------------------------------------------------
// -------------------------------------------------------------------------------

interface LapWorkOrderListItemProps {
  workOrder: WorkWorkRow
  onEdit: () => void
  onSave: (id: number, data: any) => void
  subTableData: OrderSubTableData | null
  lookupData: LookupData
  onToggleExpand?: (workOrderId: number, expanded: boolean) => void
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
  onCreateCustomer?: (firstname: string) => void
  onEditCustomer?: (customerId: number) => void
  onRowClick?: (workOrderId: number) => void
  onPendingChangesChange?: (changes: Partial<WorkWorkRow>) => void
  onCancelEdit?: () => void
  onAmountDoubleClick?: () => void
  onPaidDoubleClick?: () => void
  onSaveActiveRowBeforeNav?: () => Promise<void>
  assignedCustomerId?: number
}

// -------------------------------------------------------------------------------
// -- LapWorkOrderListItem -------------------------------------------------------
// -------------------------------------------------------------------------------

export function LapWorkOrderListItem({
  workOrder,
  onEdit,
  onSave,
  subTableData,
  lookupData,
  onUpdateWorkSub,
  onCreateWorkSub,
  onDeleteWorkSub,
  onUpdateWorkWorkSubExpense,
  onCreateWorkWorkSubExpense,
  onDeleteWorkWorkSubExpense,
  onUpdateWorkProduct,
  onCreateWorkProduct,
  onDeleteWorkProduct,
  onUpdateWorkPayment,
  onCreateWorkPayment,
  onDeleteWorkPayment,
  onCreateCustomer,
  onEditCustomer,
  onToggleExpand,
  onRowClick,
  onPendingChangesChange,
  onCancelEdit,
  onAmountDoubleClick,
  onPaidDoubleClick,
  onSaveActiveRowBeforeNav,
  assignedCustomerId,
}: LapWorkOrderListItemProps) {
  // -----------------------------------------------------------------------------
  // -- Local state: expansion, refs, pending changes ----------------------------
  // -----------------------------------------------------------------------------

  const [showExpanded, setShowExpanded] = useState(false)
  const statusRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLSelectElement>(null)
  const expandRef = useRef<HTMLButtonElement>(null)
  const finRef = useRef<HTMLInputElement>(null)
  const timeSelectRef = useRef<HTMLSelectElement>(null)
  const rowRef = useRef<HTMLTableRowElement>(null)
  const dateOrderRef = useRef<HTMLInputElement>(null)
  const dateOrderSpanRef = useRef<HTMLSpanElement>(null)
  const shouldFocusSubRef = useRef(false)
  const amountRef = useRef<HTMLTableCellElement>(null)
  const directorRef = useRef<HTMLSelectElement>(null)
  const [pendingChanges, setPendingChanges] = useState<Partial<WorkWorkRow>>({})
  const isEditing = Object.keys(pendingChanges).length > 0

  // -----------------------------------------------------------------------------
  // -- Derived: inline values + credit ------------------------------------------
  // -----------------------------------------------------------------------------

  const inlineIDD = (workOrder as any).idd ?? (workOrder as any).idDate
  const inlineCustomer = workOrder.idCustomer
  const inlineStatus = workOrder.idStatus
  const inlineStage = workOrder.idStage
  const inlineDirector = workOrder.idDirector
  const inlineExecutor = workOrder.idExecutor

  const credit = workOrder.workCredit

  const [pendingIdd, setPendingIdd] = useState<number | null>(null)
  const effectiveIdd = pendingIdd !== null ? pendingIdd : inlineIDD

  // -----------------------------------------------------------------------------
  // -- Options: customers / directors / executors / status / stage --------------
  // -----------------------------------------------------------------------------

  // Map work customers to combobox options; add current customer if not in lookup list
  const customerOptions = useMemo(() => {
    const base = lookupData.workCustomers.map((customer) => ({
      value: customer.idCustomer,
      label: `${customer.customerName} - ${customer.idCustomer}`,
      data: {
        ...customer,
      } as AibComboCustomerOption['data']
    }))

    if (inlineCustomer && !base.some((opt) => opt.value === inlineCustomer)) {
      const name = workOrder.customerName || `Customer #${inlineCustomer}`
      base.push({
        value: inlineCustomer,
        label: name,
        data: {
          idCustomer: inlineCustomer,
          customerName: name,
          phone1: null,
          phone2: null,
          city: null,
          address: null,
          idDirector: null,
        } as AibComboCustomerOption['data']
      })
    }

    return base
  }, [lookupData.workCustomers, inlineCustomer, workOrder.customerName])

  const directorOptions = useMemo(() => {
    const base = lookupData.directors.map((director) => ({
      value: director.idResources,
      label: director.resourceName,
      data: {
        ...director,
        fullLabel: `${director.resourceName} | ${director.phone1 || '-'} | ${director.phone2 || '-'}`
      } as Record<string, unknown>
    }))

    if (inlineDirector && !base.some((opt) => opt.value === inlineDirector)) {
      const current = lookupData.allResources.find((r) => r.idResources === inlineDirector)
      if (current) {
        base.push({
          value: current.idResources,
          label: current.resourceName,
          data: {
            ...current,
            fullLabel: `${current.resourceName} | ${current.phone1 || '-'} | ${current.phone2 || '-'}`
          } as Record<string, unknown>
        })
      }
    }

    return base
  }, [lookupData.directors, lookupData.allResources, inlineDirector])

  const executorOptions = useMemo(() => {
    const base = lookupData.executors.map((executor) => ({
      value: executor.idResources,
      label: executor.resourceName,
      data: {
        ...executor,
        fullLabel: `${executor.resourceName} | ${executor.phone1 || '-'} | ${executor.phone2 || '-'}`
      } as Record<string, unknown>
    }))

    if (inlineExecutor && !base.some((opt) => opt.value === inlineExecutor)) {
      const current = lookupData.allResources.find((r) => r.idResources === inlineExecutor)
      if (current) {
        base.push({
          value: current.idResources,
          label: current.resourceName,
          data: {
            ...current,
            fullLabel: `${current.resourceName} | ${current.phone1 || '-'} | ${current.phone2 || '-'}`
          } as Record<string, unknown>
        })
      }
    }

    return base
  }, [lookupData.executors, lookupData.allResources, inlineExecutor])

  const statusOptions = lookupData.statuses.map((s) => ({ value: s.idStatus, label: s.label }))

  const stageOptions = lookupData.stages.map((s) => ({ value: s.idStage, label: s.label }))

  // -----------------------------------------------------------------------------
  // -- Helpers: date / display formatting ---------------------------------------
  // -----------------------------------------------------------------------------

  const numToDDD = (val: number) => {
    if (!val) return ''
    const iso = numToISODate(val)
    if (!iso) return ''
    const date = new Date(iso + 'T00:00:00')
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    return dayNames[date.getDay()]
  }

  const numToDisplayDate = (val: number) => {
    if (!val) return ''
    const s = String(val)
    const ddd = numToDDD(val)
    return `${ddd} ${s.slice(6, 8)}-${s.slice(4, 6)}-${s.slice(0, 4)}`
  }

  // Generate 1h intervals for two shifts: 07:00-12:00 and 16:00-21:00
  const timeOptions = useMemo(() => buildTimeOptions(), [])

  // -----------------------------------------------------------------------------
  // -- Focus helpers for Enter chain: Date → Customer → Director → Executor →
  // -- Date Order → Time → Status → Stage → (next row) Director -----------------
  // -----------------------------------------------------------------------------

  // ArrowDown opens the native dropdown, Enter advances to the next field
  const handleStatusKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      ;(e.target as HTMLSelectElement).showPicker()
    } else if (e.key === 'Enter') {
      e.preventDefault()
      stageRef.current?.focus()
    }
  }

  const handleStageKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      ;(e.target as HTMLSelectElement).showPicker()
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const currentRow = e.currentTarget.closest('tr')
      const nextRow = currentRow?.nextElementSibling as HTMLTableRowElement
      if (nextRow) {
        const nextDirector = nextRow.querySelector('td:nth-child(5) select') as HTMLSelectElement
        nextDirector?.focus()
      }
    }
  }

  // -----------------------------------------------------------------------------
  // -- Effects: focus the sub-table after expand / apply the assigned customer
  // -----------------------------------------------------------------------------

  // Focus into work sub after expand via keyboard navigation
  useEffect(() => {
    if (shouldFocusSubRef.current && subTableData && showExpanded) {
      shouldFocusSubRef.current = false
      const nextRow = rowRef.current?.nextElementSibling as HTMLTableRowElement
      if (nextRow) {
        const firstFocusable = nextRow.querySelector('input:not([type="checkbox"][class*="opacity-0"]), select, button:not([class*="chevron"])') as HTMLElement
        firstFocusable?.focus()
      }
    }
  }, [subTableData, showExpanded])

  // Apply customer created from "not found" in the combobox (edit mode)
  useEffect(() => {
    if (assignedCustomerId !== undefined &&
        assignedCustomerId !== (pendingChanges.idCustomer ?? inlineCustomer)) {
      const next = { ...pendingChanges, idCustomer: assignedCustomerId }
      setPendingChanges(next)
      onPendingChangesChange?.(next)
    }
  }, [assignedCustomerId])

  // -----------------------------------------------------------------------------
  // -- Render -------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  return (
    <>
      <tr ref={rowRef} className="border-b border-gray-200 hover:bg-gray-50 transition-colors" data-work-id={workOrder.idWork} onClick={() => onRowClick?.(workOrder.idWork)}>
        {/* Card for  Expand / Collapse cell */}
        <td className="px-1 py-1" style={{ width: '40px' }}>
          {/* Button for  Expand / Collapse (Enter also opens the sub-table and focuses it) */}
          <button
            ref={expandRef}
            onClick={() => {
              const newExpanded = !showExpanded
              setShowExpanded(newExpanded)
              onToggleExpand?.(workOrder.idWork, newExpanded)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                const newExpanded = !showExpanded
                if (newExpanded) {
                  shouldFocusSubRef.current = true
                }
                setShowExpanded(newExpanded)
                onToggleExpand?.(workOrder.idWork, newExpanded)
              }
            }}
            className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
            title={showExpanded ? 'Collapse' : 'Expand'}
          >
            {showExpanded ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        </td>

        {/* Label for  Work Order ID */}
        <td className="px-1 py-1 text-sm font-medium text-gray-900 whitespace-nowrap" style={{ width: '60px', minWidth: '60px' }}>
          {workOrder.idWork}
        </td>

        {/* Card for  Date cell (IDD) */}
        <td className="px-1 py-1" style={{ width: '90px', minWidth: '90px', maxWidth: '90px' }}>
          {/* Select for  Date (IDD) */}
          <select
            value={effectiveIdd}
            onChange={(e) => {
              const val = Number(e.target.value)
              setPendingIdd(val)
              const next = { ...pendingChanges, idd: val }
              setPendingChanges(next)
              onPendingChangesChange?.(next)
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                ;(e.target as HTMLSelectElement).showPicker()
              } else if (e.key === 'Enter') {
                e.preventDefault()
                const customerInput = e.currentTarget.closest('tr')?.querySelector('td:nth-child(4) input') as HTMLInputElement
                customerInput?.focus()
              }
            }}
            className="w-full h-6 text-xs px-1 border border-gray-200 rounded cursor-pointer"
          >
            {lookupData.idMain.map(idMain => {
              const s = String(idMain.IDDate)
              return <option key={idMain.IDDate} value={idMain.IDDate}>{s.slice(6,8)}/{s.slice(4,6)}/{s.slice(2,4)}</option>
            })}
          </select>
        </td>

        {/* Card for  Customer cell (double-click edits the selected customer) */}
        <td className="px-1 py-1" style={{ width: '200px', minWidth: '200px' }} onDoubleClick={() => {
          const targetId = pendingChanges.idCustomer ?? inlineCustomer
          if (targetId) onEditCustomer?.(targetId)
        }}>
          {/* AibCombobox for  Customer Edit row */}
          <AibComboCustomer
            value={pendingChanges.idCustomer ?? inlineCustomer}
            onChange={(val) => {
              const selectedCustomer = customerOptions.find(c => c.value === val)
              const next = {
                ...pendingChanges,
                idCustomer: val,
                idDirector: selectedCustomer?.data?.idDirector ?? (pendingChanges.idDirector ?? inlineDirector),
              }
              setPendingChanges(next)
              onPendingChangesChange?.(next)
            }}
            options={customerOptions}
            placeholder="Search customer..."
            className="w-full"
            onCreateCustomer={onCreateCustomer}
            openOnFocus={false}
            openOnClick={true}
            onKeyDown={(e) => {
              if (e.altKey && e.key.toLowerCase() === 'e') {
                e.preventDefault()
                const targetId = pendingChanges.idCustomer ?? inlineCustomer
                if (targetId) onEditCustomer?.(targetId)
              }
            }}
            onSelect={() => {
              directorRef.current?.focus()
            }}
          />
        </td>

        {/* Card for  Director cell */}
        <td className="px-1 py-1" style={{ width: '90px', minWidth: '90px' }}>
          {/* Select for  Director */}
          <select
            ref={directorRef}
            value={pendingChanges.idDirector ?? inlineDirector}
            onChange={(e) => {
              const val = Number(e.target.value)
              if (val) {
                const next = { ...pendingChanges, idDirector: val }
                setPendingChanges(next)
                onPendingChangesChange?.(next)
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                ;(e.target as HTMLSelectElement).showPicker()
              } else if (e.key === 'Enter') {
                e.preventDefault()
                const executorSelect = e.currentTarget.closest('tr')?.querySelector('td:nth-child(6) select') as HTMLSelectElement
                executorSelect?.focus()
              }
            }}
            className="w-full h-6 text-xs px-1 border border-gray-200 rounded cursor-pointer"
          >
            {directorOptions.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
        </td>

        {/* Card for  Executor cell */}
        <td className="px-1 py-1" style={{ width: '90px', minWidth: '90px' }}>
          {/* Select for  Executor */}
          <select
            value={pendingChanges.idExecutor ?? inlineExecutor}
            onChange={(e) => {
              const val = Number(e.target.value)
              const next = { ...pendingChanges, idExecutor: val }
              setPendingChanges(next)
              onPendingChangesChange?.(next)
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                ;(e.target as HTMLSelectElement).showPicker()
              } else if (e.key === 'Enter') {
                e.preventDefault()
                dateOrderSpanRef.current?.focus()
              }
            }}
            className="w-full h-6 text-xs px-1 border border-gray-200 rounded cursor-pointer"
          >
            {executorOptions.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
        </td>

        {/* Card for  Date Order cell (hidden native date input + visible label) */}
        <td className="px-1 py-1" style={{ width: '120px', minWidth: '120px' }}>
          <div className="relative">
            {/* Input for  Date Order (transparent native picker) */}
            <input
              ref={dateOrderRef}
              type="date"
              value={numToISODate(pendingChanges.dateOrder ?? workOrder.dateOrder)}
              onChange={(e) => {
                const next = { ...pendingChanges, dateOrder: isoDateToNum(e.target.value) }
                setPendingChanges(next)
                onPendingChangesChange?.(next)
              }}
              className="absolute opacity-0 inset-0 w-full h-full cursor-pointer"
            />
            <span
              ref={dateOrderSpanRef}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault()
                  dateOrderRef.current?.showPicker()
                } else if (e.key === 'Enter') {
                  e.preventDefault()
                  timeSelectRef.current?.focus()
                }
              }}
              className="block h-6 text-xs px-1 border border-gray-200 rounded leading-6 text-gray-700 cursor-pointer"
            >
              {numToDisplayDate(pendingChanges.dateOrder ?? workOrder.dateOrder) || 'Pick date'}
            </span>
          </div>
        </td>

        {/* Card for  Time Order cell */}
        <td className="px-1 py-1" style={{ width: '90px', minWidth: '90px' }}>
          {/* Select for  Time Order */}
          <select
            ref={timeSelectRef}
            value={numToTimeSelect(pendingChanges.timeOrder ?? workOrder.timeOrder)}
            onChange={(e) => {
              const next = { ...pendingChanges, timeOrder: timeSelectToNum(e.target.value) }
              setPendingChanges(next)
              onPendingChangesChange?.(next)
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                ;(e.target as HTMLSelectElement).showPicker()
              } else if (e.key === 'Enter') {
                e.preventDefault()
                const select = statusRef.current?.querySelector('select') as HTMLSelectElement
                select?.focus()
              }
            }}
            className="w-full h-6 text-xs px-1 border border-gray-200 rounded cursor-pointer"
          >
            <option value="">--:--</option>
            {timeOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </td>

        {/* Card for  Status cell */}
        <td ref={statusRef} className="px-1 py-1" style={{ width: '90px', minWidth: '90px', maxWidth: '90px' }}>
          {/* Select for  Status */}
          <select
            value={pendingChanges.idStatus ?? inlineStatus}
            onChange={(e) => {
              const val = Number(e.target.value)
              if (val) {
                const next = { ...pendingChanges, idStatus: val }
                setPendingChanges(next)
                onPendingChangesChange?.(next)
              }
            }}
            onKeyDown={handleStatusKeyDown}
            className="w-full h-6 text-xs px-1 border border-gray-200 rounded cursor-pointer"
          >
            {statusOptions.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </td>

        {/* Card for  Stage cell */}
        <td className="px-1 py-1" style={{ width: '80px', minWidth: '80px', maxWidth: '80px' }}>
          {/* Select for  Stage */}
          <select
            ref={stageRef}
            value={pendingChanges.idStage ?? inlineStage}
            onChange={(e) => {
              const val = Number(e.target.value)
              if (val) {
                const next = { ...pendingChanges, idStage: val }
                setPendingChanges(next)
                onPendingChangesChange?.(next)
              }
            }}
            onKeyDown={handleStageKeyDown}
            className="w-full h-6 text-xs px-1 border border-gray-200 rounded cursor-pointer"
          >
            {stageOptions.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </td>

        {/* Card for  Amount cell (Enter / double-click opens Sub Items & Payments) */}
        <td
          ref={amountRef}
          className="px-1 py-1 text-right text-sm text-gray-900 font-semibold whitespace-nowrap cursor-pointer"
          style={{ width: '80px', minWidth: '80px' }}
          data-col="amount"
          tabIndex={-1}
          onDoubleClick={onAmountDoubleClick}
          onKeyDown={async (e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              onAmountDoubleClick?.()
            } else if (e.key === 'ArrowDown') {
              e.preventDefault()
              let nextRow = rowRef.current?.nextElementSibling as HTMLTableRowElement
              // Skip expanded sub-table row
              if (nextRow && nextRow.querySelector('td[colSpan]')) {
                nextRow = nextRow.nextElementSibling as HTMLTableRowElement
              }
              if (nextRow) {
                const nextId = Number(nextRow.getAttribute('data-work-id'))
                if (nextId) {
                  await onSaveActiveRowBeforeNav?.()
                  const nextAmount = nextRow.querySelector('td[data-col="amount"]') as HTMLElement
                  nextAmount?.focus()
                  onRowClick?.(nextId)
                }
              }
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              let prevRow = rowRef.current?.previousElementSibling as HTMLTableRowElement
              // Skip expanded sub-table row
              if (prevRow && prevRow.querySelector('td[colSpan]')) {
                prevRow = prevRow.previousElementSibling as HTMLTableRowElement
              }
              if (prevRow) {
                const prevId = Number(prevRow.getAttribute('data-work-id'))
                if (prevId) {
                  await onSaveActiveRowBeforeNav?.()
                  const prevAmount = prevRow.querySelector('td[data-col="amount"]') as HTMLElement
                  prevAmount?.focus()
                  onRowClick?.(prevId)
                }
              }
            }
          }}
          title="F9 to focus � Enter or Double-click to open Sub Items & Payments"
        >
          {formatDecimal(workOrder.workAmount)}
        </td>

        {/* Card for  Paid cell (double-click opens Payments) */}
        <td
          className="px-1 py-1 text-right text-sm text-gray-900 whitespace-nowrap cursor-pointer"
          style={{ width: '70px', minWidth: '70px' }}
          data-col="paid"
          tabIndex={-1}
          onDoubleClick={onPaidDoubleClick}
          title="Double-click to open Payments"
        >
          {formatDecimal(workOrder.workPaid)}
        </td>

        {/* Card for  Credit cell (rose when unpaid, emerald when settled) */}
        <td
          className={`px-1 py-1 text-right text-sm font-semibold whitespace-nowrap ${credit > 0 ? 'text-red-600' : 'text-green-600'}`}
          style={{ width: '70px', minWidth: '70px' }}
        >
          {formatDecimal(credit)}
        </td>

        {/* Card for  Finalized cell (also syncs the Com_Customer director) */}
        <td className="px-1 py-1 text-center" style={{ width: '60px', minWidth: '60px' }}>
          {/* Checkbox for  Finalized */}
          <input
            ref={finRef}
            type="checkbox"
              checked={!!(pendingChanges.finalized ?? workOrder.finalized)}
            onChange={(e) => {
              const finalized = e.target.checked ? 1 : 0
              const next = { ...pendingChanges, finalized }
              if (finalized === 1) {
                const customerId = pendingChanges.idCustomer ?? inlineCustomer
                const effectiveDirector = pendingChanges.idDirector ?? inlineDirector
                if (customerId) {
                  updateComCustomer(customerId, { idDirector: effectiveDirector })
                    .catch((err) => console.error('Failed to update Com_Customer director:', err))
                }
              }
              setPendingChanges(next)
              onPendingChangesChange?.(next)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                expandRef.current?.focus()
              }
            }}
            className="w-4 h-4 accent-blue-600 cursor-pointer"
            title="Finalized"
          />
        </td>
      </tr>

      {/* ======================================================================== */}
      {/* Expanded sub-table — financial summary + sub items + payments            */}
      {/* ======================================================================== */}
      {/* Card for  Expanded Sub-Table */}
      {showExpanded && subTableData && (
        <tr>
          <td colSpan={13} className="px-1 py-4 bg-gray-50">
            <div className="space-y-2">
              {/* Card for  Financial Summary */}
              <div className="bg-white rounded border p-2">
                <div className="grid grid-cols-9 gap-3 text-xs">
                  {/* Card for  Amount tile */}
                  <div className="text-center">
                    {/* Label for  Amount caption */}
                    <div className="text-gray-500 font-medium">Amount</div>
                    {/* Label for  Amount value */}
                    <div className="font-semibold text-gray-900">{formatDecimal(workOrder.workAmount)}</div>
                  </div>

                  {/* Card for  Discount tile */}
                  <div className="text-center">
                    {/* Label for  Discount caption */}
                    <div className="text-gray-500 font-medium">Discount</div>
                    {/* Label for  Discount value */}
                    <div className="text-gray-900">{formatDecimal(workOrder.discount)}</div>
                  </div>

                  {/* Card for  Vat tile */}
                  <div className="text-center">
                    {/* Label for  Vat caption */}
                    <div className="text-gray-500 font-medium">Vat</div>
                    {/* Label for  Vat value */}
                    <div className="text-gray-900">{formatDecimal(workOrder.vatAmount)}</div>
                  </div>

                  {/* Card for  Paid tile */}
                  <div className="text-center">
                    {/* Label for  Paid caption */}
                    <div className="text-gray-500 font-medium">Paid</div>
                    {/* Label for  Paid value */}
                    <div className="text-gray-900">{formatDecimal(workOrder.workPaid)}</div>
                  </div>

                  {/* Card for  Credit tile */}
                  <div className="text-center">
                    {/* Label for  Credit caption */}
                    <div className="text-gray-500 font-medium">Credit</div>
                    {/* Label for  Credit value */}
                    <div className={`font-semibold ${credit > 0 ? 'text-red-600' : 'text-green-600'}`}>{formatDecimal(credit)}</div>
                  </div>

                  {/* Card for  Product tile */}
                  <div className="text-center">
                    {/* Label for  Product caption */}
                    <div className="text-gray-500 font-medium">Product</div>
                    {/* Label for  Product value */}
                    <div className="text-gray-900">{formatDecimal(workOrder.prodAmount)}</div>
                  </div>

                  {/* Card for  Exp tile */}
                  <div className="text-center">
                    {/* Label for  Exp caption */}
                    <div className="text-gray-500 font-medium">Exp</div>
                    {/* Label for  Exp value */}
                    <div className="text-gray-900">{formatDecimal(workOrder.work_Exp)}</div>
                  </div>

                  {/* Card for  ExpPaid tile */}
                  <div className="text-center">
                    {/* Label for  ExpPaid caption */}
                    <div className="text-gray-500 font-medium">ExpPaid</div>
                    {/* Label for  ExpPaid value */}
                    <div className="text-gray-900">{formatDecimal(workOrder.work_ExpPaid)}</div>
                  </div>
                </div>
              </div>

              {/* Card for  Sub Orders / Products / Expenses */}
              <div className="bg-white rounded border">
                <LapWorkOrderExpandListView
                  workOrderId={workOrder.idWork}
                  idd={workOrder.idd}
                  idPaid={workOrder.idPaid}
                  workSubs={subTableData.workSubs as WorkWorkSubDTO[]}
                  products={subTableData.WorkProducts as WorkProductDTO[]}
                  expenses={subTableData.WorkSubExpenses as WorkWorkSubExpenseDTO[]}
                  onUpdateWorkSub={onUpdateWorkSub}
                  onCreateWorkSub={onCreateWorkSub}
                  onDeleteWorkSub={onDeleteWorkSub}
                  onUpdateWorkWorkSubExpense={onUpdateWorkWorkSubExpense}
                  onCreateWorkWorkSubExpense={onCreateWorkWorkSubExpense}
                  onDeleteWorkWorkSubExpense={onDeleteWorkWorkSubExpense}
                  onUpdateWorkProduct={onUpdateWorkProduct}
                  onCreateWorkProduct={onCreateWorkProduct}
                  onDeleteWorkProduct={onDeleteWorkProduct}
                  lookupData={lookupData}
                />
              </div>

              {/* Card for  Payments */}
              <div className="bg-white rounded border">
                <LapWorkOrderPaymentListView
                  workOrderId={workOrder.idWork}
                  payments={subTableData.WorkPayments}
                  idMain={lookupData.idMain}
                  onUpdateWorkPayment={onUpdateWorkPayment}
                  onCreateWorkPayment={onCreateWorkPayment}
                  onDeleteWorkPayment={onDeleteWorkPayment}
                />
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  )
}

// -------------------------------------------------------------------------------
// -- LapWorkOrder ---------------------------------------------------------------
// -------------------------------------------------------------------------------

export function LapWorkOrder() {
  const { user } = useAuthStore()
  const updateUserField = useAuthStore((s) => s.updateUserField)
  const isTab = useIsTab()

  // On mobile, lock the Ionic app shell to the viewport and stop the outer page from
  // scrolling; the order-cards area handles its own scrolling.
  useEffect(() => {
    if (!isTab) return
    const app = document.querySelector<HTMLElement>('ion-app')
    const main = document.getElementById('main-content')
    if (!app || !main) return

    const appStyle = app.style
    const mainStyle = main.style
    const prevApp = {
      height: appStyle.height,
      minHeight: appStyle.minHeight,
      overflow: appStyle.overflow,
    }
    const prevMain = {
      flex: mainStyle.flex,
      minHeight: mainStyle.minHeight,
      overflowY: mainStyle.overflowY,
    }

    // `dvh` needs Chrome 108+; assigning it on an older WebView (e.g. Chrome 101)
    // silently leaves ion-app without a height, while the scrolling removed below
    // would then clip the last cards and the "+ Add Work Order" bar. Detect and
    // fall back to `vh` so the list still gets a bounded scroll area.
    const viewportUnit =
      typeof CSS !== 'undefined' && CSS.supports?.('height', '100dvh') ? 'dvh' : 'vh'
    appStyle.height = `100${viewportUnit}`
    appStyle.minHeight = `100${viewportUnit}`
    appStyle.overflow = 'hidden'
    mainStyle.flex = '1'
    mainStyle.minHeight = '0'
    mainStyle.overflowY = 'hidden'

    return () => {
      appStyle.height = prevApp.height
      appStyle.minHeight = prevApp.minHeight
      appStyle.overflow = prevApp.overflow
      mainStyle.flex = prevMain.flex
      mainStyle.minHeight = prevMain.minHeight
      mainStyle.overflowY = prevMain.overflowY
    }
  }, [isTab])

  // -----------------------------------------------------------------------------
  // -- Local state: data, filters, sort, sheets ---------------------------------
  // -----------------------------------------------------------------------------

  const [workOrders, setWorkOrders] = useState<WorkWorkRow[]>([])
  const [lookupData, setLookupData] = useState<LookupData>({
    statuses: [],
    stages: [],
    categories: [],
    descriptions: [],
    idMain: [],
    workCustomers: [],
    allResources: [],
    producers: [],
    directors: [],
    executors: [],
    suppliers: [],
  })

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const [selectedWorkOrder, setSelectedWorkOrder] = useState<WorkWorkRow | null>(null)

  const [filterOptions, setFilterOptions] = useState<any>(() => readPersistedWorkFilters())
  const [sortOptions, setOrderSortOptions] = useState<OrderSortOptions>({
    field: 'idWork',
    direction: 'desc',
  })

  const [subTableDataMap, setOrderSubTableDataMap] = useState<Map<number, OrderSubTableData>>(new Map())

  // Inline add-mode state
  const [isAdding, setIsAdding] = useState(false)
  const [newWorkOrderData, setNewWorkOrderData] = useState<Partial<WorkWorkRow>>({})
  const [newWorkOrderCustomer, setNewWorkOrderCustomer] = useState<{ idCustomer: number; customerName: string } | null>(null)

  // -----------------------------------------------------------------------------
  // -- Refs: expansion / add-row focus / last created id ------------------------
  // -----------------------------------------------------------------------------

  const expandedRef = useRef<Set<number>>(new Set())
  const customerSelectRef = useRef<HTMLDivElement>(null)
  const changesCommittedRef = useRef(false)
  const focusIdDateRef = useRef(false)
  const [activeRowId, setActiveRowId] = useState<number | null>(null)
  const [activeRowPendingChanges, setActiveRowPendingChanges] = useState<Partial<WorkWorkRow>>({})
  const hasActiveRowPendingChanges = activeRowId !== null && Object.keys(activeRowPendingChanges).length > 0

  // Add-row refs for Enter key navigation
  const addDateRef = useRef<HTMLSelectElement>(null)
  const addDirectorRef = useRef<HTMLSelectElement>(null)
  const addExecutorRef = useRef<HTMLSelectElement>(null)
  const addDateOrderRef = useRef<HTMLDivElement>(null)
  const addDateInputRef = useRef<HTMLInputElement>(null)
  const addTimeRef = useRef<HTMLSelectElement>(null)
  const addStatusRef = useRef<HTMLSelectElement>(null)
  const addStageRef = useRef<HTMLSelectElement>(null)
  const addSaveBtnRef = useRef<HTMLButtonElement>(null)

  // Customer sheet state
  const [customerSheetOpen, setCustomerSheetOpen] = useState(false)
  const [customerSheetFirstname, setCustomerSheetFirstname] = useState('')
  const [customerSheetCustomer, setCustomerSheetCustomer] = useState<ComCustomerDTO | null>(null)

  // Route created customer to the active row (edit mode)
  const [pendingRowCustomer, setPendingRowCustomer] = useState<{ idWork: number; idCustomer: number } | null>(null)

  // Sub sheet state (F8)
  const [subSheetOpen, setSubSheetOpen] = useState(false)
  const [subSheetWorkOrderId, setSubSheetWorkOrderId] = useState<number | null>(null)
  const lastCreatedWorkIdRef = useRef<number | null>(null)

  // Payment sheet state (Paid double-click)
  const [paymentSheetOpen, setPaymentSheetOpen] = useState(false)
  const [paymentSheetWorkOrderId, setPaymentSheetWorkOrderId] = useState<number | null>(null)

  // Work Exp sheet state (Work Exp tile double-tap; products + expenses)
  const [workExpSheetOpen, setWorkExpSheetOpen] = useState(false)
  const [workExpSheetWorkOrderId, setWorkExpSheetWorkOrderId] = useState<number | null>(null)

  // Work sub items sheet state (Amount tap → amount view, Paid tap → paid view)
  const [wsubSheetOpen, setWsubSheetOpen] = useState(false)
  const [wsubSheetWorkOrderId, setWsubSheetWorkOrderId] = useState<number | null>(null)
  const [wsubSheetInitialView, setWsubSheetInitialView] = useState<'amount' | 'paid'>('amount')

  // Work Order Batch Entry sheet state (Alt+B)
  const [batchSheetOpen, setBatchSheetOpen] = useState(false)

  // Route created/updated customer to the batch sheet form (bump tick each time)
  const [customerSync, setCustomerSync] = useState<{ id: number | null; tick: number }>({ id: null, tick: 0 })

  // -----------------------------------------------------------------------------
  // -- Effect: initial load (orders + lookups) ----------------------------------
  // -----------------------------------------------------------------------------

  useEffect(() => { loadInitialData() }, [])

  // -----------------------------------------------------------------------------
  // -- Edit Mode — Keyboard Navigation (F2/F4, Alt+S/R/N) -----------------------
  // -----------------------------------------------------------------------------
  useEffect(() => {
    // Collapse expanded sub-table if the row is open
    const collapseIfExpanded = (workOrderId: number) => {
      const row = document.querySelector(`tr[data-work-id="${workOrderId}"]`)
      if (!row) return
      const nextRow = row.nextElementSibling as HTMLTableRowElement
      // Expanded sub-table is a <tr> with colSpan=13
      if (nextRow?.querySelector('td[colSpan="13"]')) {
        const btn = row.querySelector('td:first-child button') as HTMLButtonElement
        btn?.click()
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      // While the Batch Entry sheet is open, defer all shortcuts to the sheet
      if (batchSheetOpen) return

      // Mobile card view is tap-driven — skip desktop keyboard shortcuts
      if (isTab) return

      // Alt+S: Save Changes
      if (e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault()
        if (hasActiveRowPendingChanges) {
          handleSaveActiveRow()
        }
        return
      }

      // Alt+R: Reload Data
      if (e.altKey && e.key.toLowerCase() === 'r') {
        e.preventDefault()
        loadInitialData()
        return
      }

      // Alt+N: Add New Work Order (focus IDD)
      if (e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault()
        if (isAdding) {
          // Already adding — focus the IDD select directly
          const idDateSelect = document.querySelector('tr[data-add-row] td:nth-child(3) select') as HTMLSelectElement
          idDateSelect?.focus()
        } else {
          handleStartAdd()
          // focusIdDateRef signals the useEffect below to focus after render
          focusIdDateRef.current = true
        }
        return
      }

      // Alt+C: Cancel (add mode or edit mode)
      if (e.altKey && e.key.toLowerCase() === 'c') {
        e.preventDefault()
        if (isAdding) {
          handleCancelAdd()
        } else if (activeRowId !== null) {
          handleCancelActiveRow()
        }
        return
      }

      // F2: focus Date (IDD) select
      if (e.key === 'F2') {
        e.preventDefault()
        // If adding a new order, focus the IDD select
        if (isAdding) {
          addDateRef.current?.focus()
          return
        }
        // If a row is active, collapse expanded sub-table then focus Date
        if (activeRowId !== null) {
          collapseIfExpanded(activeRowId)
          const row = document.querySelector(`tr[data-work-id="${activeRowId}"]`)
          if (row) {
            const dateSelect = row.querySelector('td:nth-child(3) select') as HTMLSelectElement
            dateSelect?.focus()
          }
        }
      }
      // F4: focus Director select (edit) or Save button (add)
      if (e.key === 'F4') {
        e.preventDefault()
        // If adding a new order, focus the Save button
        if (isAdding) {
          addSaveBtnRef.current?.focus()
          return
        }
        if (activeRowId !== null) {
          collapseIfExpanded(activeRowId)
          const row = document.querySelector(`tr[data-work-id="${activeRowId}"]`)
          if (row) {
            const directorSelect = row.querySelector('td:nth-child(5) select') as HTMLSelectElement
            directorSelect?.focus()
          }
        }
      }
      // F8: Open Work Sub Sheet (save first if needed)
      if (e.key === 'F8') {
        e.preventDefault()
        openSubSheet()
        return
      }
      // Alt+P: Open Payment Sheet (same as Paid double-click)
      if (e.altKey && e.key.toLowerCase() === 'p') {
        e.preventDefault()
        openPaymentSheet()
        return
      }
      // Alt+B: Open Work Order Batch Entry Sheet
      if (e.altKey && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        setBatchSheetOpen(true)
        return
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isAdding, activeRowId, hasActiveRowPendingChanges, batchSheetOpen, isTab])

  // Clear pending changes when switching to a different row
  useEffect(() => {
    if (changesCommittedRef.current) {
      changesCommittedRef.current = false
      return // changes were set in the same event batch � don't clear
    }
    setActiveRowPendingChanges({})
  }, [activeRowId])

  // Focus IDD select after add row renders (triggered by Alt+N via focusIdDateRef)
  useEffect(() => {
    if (isAdding && focusIdDateRef.current) {
      focusIdDateRef.current = false
      addDateRef.current?.focus()
    }
  }, [isAdding])

  // F9 ? focus Amount cell of the active row (skip when SubSheet or PaymentSheet is open)
  useEffect(() => {
    const handleF9 = (e: KeyboardEvent) => {
      if (e.key === 'F9') {
        e.preventDefault()
        if (isTab) return // tap-driven on mobile
        if (subSheetOpen || paymentSheetOpen || batchSheetOpen) return // let the Sheet handle it
        if (activeRowId !== null) {
          const amountCell = document.querySelector(
            `tr[data-work-id="${activeRowId}"] td[data-col="amount"]`
          ) as HTMLElement
          amountCell?.focus()
        }
      }
    }
    document.addEventListener('keydown', handleF9)
    return () => document.removeEventListener('keydown', handleF9)
  }, [activeRowId, subSheetOpen, paymentSheetOpen, batchSheetOpen, isTab])

  // Parallel fetch of orders + lookup data, then populate cache
  const loadInitialData = async (_forceRefresh?: boolean) => {
    try {
      setLoading(true)
      setError(null)
      const [orders, lookups] = await Promise.all([
        loadWorkWorkOrders(),
        loadLookupData(),
      ])
      setWorkOrders(orders)
      setLookupData(lookups)
      lapWorkOrderCache.setWorkOrders(orders)
      lapWorkOrderCache.setLookupData(lookups)
      setOrderSubTableDataMap(new Map())
      lapWorkOrderCache.invalidateSubTableData()
    } catch (err) {
      console.error('Error loading initial data:', err)
      setError('Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  /**
   * Silent refresh of the work orders list — no `loading` flip.
   * Used by the batch sheet's onSaved so the parent never re-renders into the
   * full-screen loading branch (which would unmount/remount the sheets and
   * break the post-save auto-focus on the sub Category field).
   */
  const refreshWorkOrders = useCallback(async () => {
    try {
      const orders = await loadWorkWorkOrders()
      setWorkOrders(orders)
      lapWorkOrderCache.setWorkOrders(orders)
    } catch (err) {
      console.error('Error refreshing work orders:', err)
    }
  }, [])

  // -- Filter / Sort ------------------------------------------------------------

  // Seed the Stage filter with "Active" once the stage lookup arrives, so the page
  // opens on the working set instead of every stage. Runs a single time and only when
  // the filter is still untouched — a manual pick (including "All") is never overridden.
  const stageFilterSeededRef = useRef(false)
  useEffect(() => {
    if (stageFilterSeededRef.current) return
    if (!lookupData.stages.length) return
    stageFilterSeededRef.current = true
    const activeStageId = resolveDefaultStageId(lookupData.stages)
    setFilterOptions(prev => (prev.stageFilter === undefined ? { ...prev, stageFilter: activeStageId } : prev))
  }, [lookupData.stages])

  // Seed the Director filter with the current Cashier (the user panel's "Cash:" pick) once
  // the resource lookup arrives, so the page opens on the orders this operator is running.
  // Same one-shot + untouched-only guard as the Stage seed: picking "All" or another
  // director sticks, and a user without a cashier stays on "All".
  const directorFilterSeededRef = useRef(false)
  useEffect(() => {
    if (directorFilterSeededRef.current) return
    if (!lookupData.directors.length) return
    directorFilterSeededRef.current = true
    const cashierId = user?.idCashier
    if (!cashierId) return
    setFilterOptions(prev => (prev.directorFilter === undefined ? { ...prev, directorFilter: cashierId } : prev))
  }, [lookupData.directors, user?.idCashier])

  // Director filter options: the flagged directors plus the active filter value when it is
  // not one of them. The current Cashier (the default filter) often has no Director flag,
  // so without this the <select> would have no matching <option> and render blank while the
  // filter still applied — the list would look unfiltered-but-empty.
  const directorFilterOptions = useMemo(() => {
    const base = lookupData.directors.map(d => ({ idResources: d.idResources, resourceName: d.resourceName }))
    const selected = filterOptions.directorFilter
    if (selected && !base.some(d => d.idResources === selected)) {
      const resource = lookupData.allResources.find(r => r.idResources === selected)
      base.push({ idResources: selected, resourceName: resource?.resourceName ?? `#${selected}` })
    }
    return base
  }, [lookupData.directors, lookupData.allResources, filterOptions.directorFilter])

  const handleFilterChange = (field: string, value: any) => {
    setFilterOptions(prev => {
      const next = { ...prev, [field]: value ?? null }
      writePersistedWorkFilters(next)
      return next
    })
  }

  const handleSortChange = (field: keyof WorkWorkRow) => {
    setOrderSortOptions(prev => ({
      field,
      direction: prev.field === field && prev.direction === 'asc' ? 'desc' : 'asc',
    }))
  }

  // -----------------------------------------------------------------------------
  // -- Edit Mode — Inline Edit / Save -------------------------------------------
  // -----------------------------------------------------------------------------

  const handleEditWorkOrder = (order: WorkWorkRow) => {
    setSelectedWorkOrder(order)
  }

  const handleInlineSave = async (id: number, data: any) => {
    try {
      setSaving(true)
      setError(null)
      setSuccess(false)

      setWorkOrders(prev => prev.map(o => (o.idWork === id ? { ...o, ...data } : o)))
      const updated = await updateWorkWork(id, data)
      setWorkOrders(prev => prev.map(o => (o.idWork === id ? { ...o, ...updated } : o)))

      lapWorkOrderCache.invalidateWorkOrders()
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err) {
      console.error('Error saving work order:', err)
      setError('Failed to save work order')
      loadInitialData()
    } finally {
      setSaving(false)
    }
  }

  const handleSaveActiveRow = async () => {
    if (!activeRowId || Object.keys(activeRowPendingChanges).length === 0) return
    await handleInlineSave(activeRowId, activeRowPendingChanges)
    setActiveRowId(null)
    setActiveRowPendingChanges({})
  }

  const handleCancelActiveRow = () => {
    setActiveRowId(null)
    setActiveRowPendingChanges({})
  }

  // -----------------------------------------------------------------------------
  // -- Open sheets: sub / payment / work exp / sub items ------------------------
  // -----------------------------------------------------------------------------

  const openSubSheet = async (workOrderId?: number) => {
    // Amount double-click: specific row targeted
    if (workOrderId !== undefined) {
      if (activeRowId === workOrderId && hasActiveRowPendingChanges) {
        await handleSaveActiveRow()
      }
      setSubSheetWorkOrderId(workOrderId)
      setSubSheetOpen(true)
      return
    }

    // F8 key: determine which work order
    if (activeRowId !== null) {
      const targetId = activeRowId
      if (hasActiveRowPendingChanges) {
        await handleSaveActiveRow()
      }
      setSubSheetWorkOrderId(targetId)
      setSubSheetOpen(true)
    } else if (isAdding) {
      if (Object.keys(newWorkOrderData).length > 0) {
        await handleSaveNew()
      }
      if (lastCreatedWorkIdRef.current !== null) {
        setSubSheetWorkOrderId(lastCreatedWorkIdRef.current)
        setSubSheetOpen(true)
      }
    }
  }

  // -- Open Payment Sheet: save first if needed, then open ----------------------

  const openPaymentSheet = async (workOrderId?: number) => {
    // Paid double-click: specific row targeted
    if (workOrderId !== undefined) {
      if (activeRowId === workOrderId && hasActiveRowPendingChanges) {
        await handleSaveActiveRow()
      }
      // Ensure sub-table data is loaded for this work order
      if (!subTableDataMap.has(workOrderId)) {
        await handleToggleExpand(workOrderId, true)
      }
      setPaymentSheetWorkOrderId(workOrderId)
      setPaymentSheetOpen(true)
      return
    }

    // F-key: determine which work order
    if (activeRowId !== null) {
      const targetId = activeRowId
      if (hasActiveRowPendingChanges) {
        await handleSaveActiveRow()
      }
      if (!subTableDataMap.has(targetId)) {
        await handleToggleExpand(targetId, true)
      }
      setPaymentSheetWorkOrderId(targetId)
      setPaymentSheetOpen(true)
    } else if (isAdding) {
      if (Object.keys(newWorkOrderData).length > 0) {
        await handleSaveNew()
      }
      if (lastCreatedWorkIdRef.current !== null) {
        const newId = lastCreatedWorkIdRef.current
        if (!subTableDataMap.has(newId)) {
          await handleToggleExpand(newId, true)
        }
        setPaymentSheetWorkOrderId(newId)
        setPaymentSheetOpen(true)
      }
    }
  }

  // -- Open Work Exp Sheet (products + expenses): save first if needed, then open

  const openWorkExpSheet = async (workOrderId?: number) => {
    // Work Exp tile double-tap: specific row targeted
    if (workOrderId !== undefined) {
      if (activeRowId === workOrderId && hasActiveRowPendingChanges) {
        await handleSaveActiveRow()
      }
      // Ensure sub-table data is loaded for this work order
      if (!subTableDataMap.has(workOrderId)) {
        await handleToggleExpand(workOrderId, true)
      }
      setWorkExpSheetWorkOrderId(workOrderId)
      setWorkExpSheetOpen(true)
      return
    }

    // F-key: determine which work order
    if (activeRowId !== null) {
      const targetId = activeRowId
      if (hasActiveRowPendingChanges) {
        await handleSaveActiveRow()
      }
      if (!subTableDataMap.has(targetId)) {
        await handleToggleExpand(targetId, true)
      }
      setWorkExpSheetWorkOrderId(targetId)
      setWorkExpSheetOpen(true)
    }
  }

  // -- Open Work Sub Items Sheet: save first if needed, then open ---------------

  const openSubItemsSheet = async (workOrderId?: number, view: 'amount' | 'paid' = 'amount') => {
    // Amount / Paid tile: specific row targeted
    if (workOrderId !== undefined) {
      if (activeRowId === workOrderId && hasActiveRowPendingChanges) {
        await handleSaveActiveRow()
      }
      // Ensure sub-table data is loaded for this work order
      if (!subTableDataMap.has(workOrderId)) {
        await handleToggleExpand(workOrderId, true)
      }
      setWsubSheetInitialView(view)
      setWsubSheetWorkOrderId(workOrderId)
      setWsubSheetOpen(true)
      return
    }

    // F-key: determine which work order
    if (activeRowId !== null) {
      const targetId = activeRowId
      if (hasActiveRowPendingChanges) {
        await handleSaveActiveRow()
      }
      if (!subTableDataMap.has(targetId)) {
        await handleToggleExpand(targetId, true)
      }
      setWsubSheetInitialView(view)
      setWsubSheetWorkOrderId(targetId)
      setWsubSheetOpen(true)
    }
  }

  // -----------------------------------------------------------------------------
  // -- Customer sheet handlers --------------------------------------------------
  // -----------------------------------------------------------------------------

  const focusCustomerCombobox = () => {
    setTimeout(() => {
      const input = customerSelectRef.current?.querySelector('input') as HTMLInputElement | null
      input?.focus()
    }, 50)
  }

  const handleOpenCustomerSheet = (firstname: string) => {
    setCustomerSheetFirstname(firstname)
    setCustomerSheetCustomer(null) // Create mode
    setCustomerSheetOpen(true)
  }

  const handleEditCustomer = async (customerId: number) => {
    try {
      const customerData = await getComCustomer(customerId)
      setCustomerSheetCustomer(customerData)
      setCustomerSheetOpen(true)
    } catch (err) {
      console.error('Failed to load customer:', err)
      setError('Failed to load customer data')
    }
  }

  const handleCustomerCreated = async (newCustomerId: number) => {
    const refreshedLookups = await loadLookupData()
    setLookupData(refreshedLookups)
    try {
      await updateUserField('idCustomerWork', newCustomerId)
    } catch (err) {
      console.error('Failed to update user idCustomerWork:', err)
    }
    // Fetch customer name and store for combobox fallback; select it in the add row
    try {
      const customer = await getComCustomer(newCustomerId)
      const customerName = [customer.firstname, customer.lastname].filter(Boolean).join(' ').trim()
      setNewWorkOrderCustomer({ idCustomer: customer.idCustomer, customerName })
      if (batchSheetOpen) {
        setCustomerSync(prev => ({ id: customer.idCustomer, tick: prev.tick + 1 }))
      } else if (isAdding) {
        setNewWorkOrderData(prev => ({ ...prev, idCustomer: customer.idCustomer }))
      } else if (activeRowId !== null) {
        setPendingRowCustomer({ idWork: activeRowId, idCustomer: customer.idCustomer })
        setTimeout(() => {
          const input = document.querySelector(
            `tr[data-work-id="${activeRowId}"] td:nth-child(4) input`
          ) as HTMLInputElement | null
          input?.focus()
          input?.select()
        }, 100)
      }
    } catch (err) {
      console.error('Failed to fetch created customer for combobox:', err)
    }
    if (isAdding) focusCustomerCombobox()
  }

  const handleCategoryCreated = async (_category: WorkCategoryDTO) => {
    const refreshedLookups = await loadLookupData()
    setLookupData(refreshedLookups)
    lapWorkOrderCache.setLookupData(refreshedLookups)
  }

  const handleDescriptionCreated = async (_description: WorkDescriptionDTO) => {
    const refreshedLookups = await loadLookupData()
    setLookupData(refreshedLookups)
    lapWorkOrderCache.setLookupData(refreshedLookups)
  }

  const handleStatusesChanged = (statuses: WorkStatusDTO[]) => {
    // Status edits only touch Work_Status, so patch the cached lookup list in place
    // instead of re-fetching every lookup endpoint (the mobile sheet passes the
    // refreshed list from its own getWorkStatuses call).
    const refreshedLookups = { ...lookupData, statuses }
    setLookupData(refreshedLookups)
    lapWorkOrderCache.setLookupData(refreshedLookups)
  }

  const handleStagesChanged = (stages: WorkStageDTO[]) => {
    // Stage edits only touch Work_Stage, so patch the cached lookup list in place
    // instead of re-fetching every lookup endpoint (the mobile sheet passes the
    // refreshed list from its own getWorkStages call).
    const refreshedLookups = { ...lookupData, stages }
    setLookupData(refreshedLookups)
    lapWorkOrderCache.setLookupData(refreshedLookups)
  }

  const handleCustomerUpdated = async (customerId: number) => {
    const refreshedLookups = await loadLookupData()
    setLookupData(refreshedLookups)
    setCustomerSheetCustomer(null)
    try {
      await updateUserField('idCustomerWork', customerId)
    } catch (err) {
      console.error('Failed to update user idCustomerWork:', err)
    }
    // Update cached name for combobox fallback
    try {
      const customer = await getComCustomer(customerId)
      const customerName = [customer.firstname, customer.lastname].filter(Boolean).join(' ').trim()
      setNewWorkOrderCustomer({ idCustomer: customer.idCustomer, customerName })
    } catch (err) {
      console.error('Failed to fetch updated customer for combobox:', err)
    }
    if (batchSheetOpen) {
      setCustomerSync(prev => ({ id: null, tick: prev.tick + 1 }))
    } else if (isAdding) focusCustomerCombobox()
    else if (activeRowId !== null) {
      setTimeout(() => {
        const input = document.querySelector(
          `tr[data-work-id="${activeRowId}"] td:nth-child(4) input`
        ) as HTMLInputElement | null
        input?.focus()
        input?.select()
      }, 100)
    }
  }

  // -----------------------------------------------------------------------------
  // -- Add New Mode — Inline Add ------------------------------------------------
  // -----------------------------------------------------------------------------

  // Resolve a preferred customer id against the lookup list; fall back to first customer / 1002
  const resolveDefaultCustomer = (preferred?: number | null) =>
    preferred && lookupData.workCustomers.some(c => c.idCustomer === preferred)
      ? preferred
      : lookupData.workCustomers[0]?.idCustomer || 1002

  // Default new work order from today's date and user context (IDD, login, customer, director)
  const handleStartAdd = () => {
    const today = new Date()
    const todayIDD = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate()
    const defaultStatus = lookupData.statuses[0]?.idStatus || 1
    // New orders start on the "Active" stage (falls back to the first stage, then 1)
    const defaultStage = resolveDefaultStageId(lookupData.stages)
    // Director defaults to the current cashier (falls back to the account director, then Shop)
    const defaultDirector = resolveDefaultDirectorId(user, lookupData)

    setIsAdding(true)
    setNewWorkOrderCustomer(null)
    setNewWorkOrderData({
      // today's date IDD, current user login
      idd: user?.idd, idLogin: user?.idLogin,
      // customer from user context — validate against lookup list, fall back if not found
      idCustomer: resolveDefaultCustomer(user?.idCustomerWork),
      // producer default 11
      idProducer: 11,
      // director from user or Shop fallback, executor defaults to 10, helper 10
      idDirector: defaultDirector, idExecutor: 10, idHelper: 10,
      // first status/stage from lookups
      idStatus: defaultStatus, idStage: defaultStage,
      workAmount: 0, discount: 0, cashIN: 0, workPaid: 0,
      vatAmount: 0, prodAmount: 0, work_Exp: 0, work_ExpPaid: 0,
      lock: 0, dateOrder: 0, timeOrder: 0, pending: 0, pay: 0,
    })
  }

  const handleCancelAdd = () => {
    setIsAdding(false)
    setNewWorkOrderData({})
  }

  // -- Create work order (shared by desktop inline add + mobile add sheet) ------

  const handleCreateWorkOrder = async (data: any) => {
    try {
      setSaving(true)
      setError(null)

      const created = await createWorkWork(data)
      if (created) {
        lastCreatedWorkIdRef.current = created.idWork
        lapWorkOrderCache.invalidateWorkOrders()
        lapWorkOrderCache.invalidateSubTableData()
        await loadInitialData()
        setSuccess(true)
        setTimeout(() => setSuccess(false), 3000)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create work order')
      console.error('Error creating work order:', err)
    } finally {
      setSaving(false)
    }
  }

  const handleSaveNew = async () => {
    if (!newWorkOrderData) return

    const t = new Date()
    const todayIDD = t.getFullYear() * 10000 + (t.getMonth() + 1) * 100 + t.getDate()
    const nowTime = t.getHours() * 10000 + Math.floor(t.getMinutes() / 15) * 15 * 100

    const data = {
      idd: (newWorkOrderData as any).idd ?? (newWorkOrderData as any).idDate ?? user?.idd ?? todayIDD,
      idLogin: newWorkOrderData.idLogin || user?.idLogin,
      idCustomer: resolveDefaultCustomer(newWorkOrderData.idCustomer ?? user?.idCustomerWork),
      idProducer: newWorkOrderData.idProducer || 11,
      idDirector: newWorkOrderData.idDirector || lookupData.directors[0]?.idResources || 10,
      idExecutor: newWorkOrderData.idExecutor || 10,
      idHelper: newWorkOrderData.idHelper || 10,
      idStatus: newWorkOrderData.idStatus || lookupData.statuses[0]?.idStatus || 1,
      idStage: newWorkOrderData.idStage || lookupData.stages[0]?.idStage || 1,
      workAmount: newWorkOrderData.workAmount || 0,
      discount: newWorkOrderData.discount || 0,
      cashIN: newWorkOrderData.cashIN || 0,
      workPaid: newWorkOrderData.workPaid || 0,
      vatAmount: newWorkOrderData.vatAmount || 0,
      prodAmount: newWorkOrderData.prodAmount || 0,
      work_Exp: newWorkOrderData.work_Exp || 0,
      work_ExpPaid: newWorkOrderData.work_ExpPaid || 0,
      lock: newWorkOrderData.lock || 0,
      dateOrder: newWorkOrderData.dateOrder || todayIDD,
      timeOrder: newWorkOrderData.timeOrder || nowTime,
      pending: newWorkOrderData.pending || 0,
      pay: newWorkOrderData.pay || 0,
    }

    try {
      await handleCreateWorkOrder(data)
    } finally {
      setIsAdding(false)
      setNewWorkOrderData({})
    }
  }

  // -----------------------------------------------------------------------------
  // -- Expand / sub-table -------------------------------------------------------
  // -----------------------------------------------------------------------------

  const handleToggleExpand = useCallback(async (workOrderId: number, expanded: boolean) => {
    const next = new Set(expandedRef.current)
    if (expanded) next.add(workOrderId)
    else next.delete(workOrderId)
    expandedRef.current = next

    if (expanded) {
      const data = await loadSubTableData(workOrderId)
      setOrderSubTableDataMap(prev => new Map(prev).set(workOrderId, data))
    }
  }, [])

  const refreshExpandedSubTables = useCallback(async () => {
    const expanded = Array.from(expandedRef.current)
    if (expanded.length === 0) return
    const results = await Promise.all(expanded.map(id => loadSubTableData(id)))
    setOrderSubTableDataMap(prev => {
      const next = new Map(prev)
      expanded.forEach((id, idx) => next.set(id, results[idx]))
      return next
    })
  }, [])

  // -----------------------------------------------------------------------------
  // -- CRUD handlers: sub / expense / product / payment -------------------------
  // -----------------------------------------------------------------------------

  // Wrap any sub-table CRUD call with saving/error/success state management
  // Sub-item mutations change the parent order's trigger-maintained totals
  // (Work_Amount / Discount / Vat_Amount / Work_Paid), so the order rows must be
  // re-read as well — refreshing only the sub-table leaves the Amount / Paid /
  // Credit headings showing the pre-save values.
  const wrapSubCRUD = (fn: (...args: any[]) => Promise<any>) => async (...args: any[]) => {
    try { setSaving(true); setError(null); await fn(...args); await Promise.all([refreshExpandedSubTables(), refreshWorkOrders()]); setSuccess(true); setTimeout(() => setSuccess(false), 3000) }
    catch (err: any) { setError(err.message || 'Operation failed'); console.error(err) }
    finally { setSaving(false) }
  }

  const handleUpdateWorkSub = wrapSubCRUD(updateWorkWorkSub)
  const handleCreateWorkSub = wrapSubCRUD(createWorkWorkSub)
  const handleDeleteWorkSub = wrapSubCRUD(deleteWorkWorkSub)
  const handleUpdateWorkWorkSubExpense = wrapSubCRUD(updateWorkWorkSubExpense)
  const handleCreateWorkWorkSubExpense = wrapSubCRUD(createWorkWorkSubExpense)
  const handleDeleteWorkWorkSubExpense = wrapSubCRUD(deleteWorkWorkSubExpense)
  const handleUpdateWorkProduct = wrapSubCRUD(updateWorkProduct)
  const handleCreateWorkProduct = wrapSubCRUD(createWorkProduct)
  const handleDeleteWorkProduct = wrapSubCRUD(deleteWorkProduct)
  const handleUpdateWorkPayment = wrapSubCRUD(updateWorkPayment)
  const handleCreateWorkPayment = async (data: any) => {
    const idWork = data.idWork !== undefined && data.idWork !== 0 ? data.idWork : selectedWorkOrder?.idWork
    if (!idWork) { setError('Cannot create payment: no work order selected'); return }
    try { setSaving(true); setError(null); await createWorkPayment({ ...data, idWork, idd: data.idd ?? data.idPaid }); await Promise.all([refreshExpandedSubTables(), refreshWorkOrders()]); setSuccess(true); setTimeout(() => setSuccess(false), 3000) }
    catch (err: any) { setError(err.message || 'Failed to create work payment'); console.error(err) }
    finally { setSaving(false) }
  }
  const handleDeleteWorkPayment = wrapSubCRUD(deleteWorkPayment)

  // -----------------------------------------------------------------------------
  // -- Polling: 10s changed-since merge + expanded sub-table refresh ------------
  // -----------------------------------------------------------------------------

  // 10s poll: merge changed rows into state, refresh any expanded sub-tables
  useLapWorkOrderPollChanges({
    intervalMs: 10000,
    enabled: true,
    onChangesDetected: useCallback((changedOrders: WorkWorkActiveDTO[]) => {
      setWorkOrders(prev => {
        const next = [...prev]
        let changed = false
        for (const dto of changedOrders) {
          const row = convertToWorkWorkRow(dto)
          const idx = next.findIndex(o => o.idWork === dto.idWork)
          if (idx >= 0) next[idx] = row
          else next.push(row)
          changed = true
        }
        return changed ? next : prev
      })
      for (const dto of changedOrders) {
        if (expandedRef.current.has(dto.idWork)) {
          loadSubTableData(dto.idWork).then(data => {
            setOrderSubTableDataMap(prev => new Map(prev).set(dto.idWork, data))
          })
        }
      }
    }, []),
  })

  // -----------------------------------------------------------------------------
  // -- Derived data: filtered / sorted rows + date filter options ---------------
  // -----------------------------------------------------------------------------

  const filteredWorkOrders = useMemo(() => filterWorkOrders(workOrders, filterOptions, lookupData), [workOrders, filterOptions, lookupData])
  const sortedWorkOrders = useMemo(() => sortWorkOrders(filteredWorkOrders, sortOptions), [filteredWorkOrders, sortOptions])

  // Date filter options: distinct IDD values from the unfiltered list (newest first),
  // so the dropdown keeps its options while a date is selected.
  const dateOptions = useMemo(
    () => Array.from(new Set(workOrders.map((order) => Number(order.idd)))).filter((idd) => idd > 0).sort((a, b) => b - a),
    [workOrders]
  )

  // -- Sheets (rendered in BOTH loading & normal branches so they never
  //    unmount — unmounting on loadInitialData would lose sheet state and
  //    break post-save auto-focus, e.g. Finalized Enter -> sub Category). --
  const sheets = (
    <>
      {/* Sheet for  Customer Create/Edit */}
      {isTab ? (
        <TabCustomerSheet
          isOpen={customerSheetOpen}
          onClose={() => { setCustomerSheetOpen(false); setCustomerSheetCustomer(null) }}
          onCreated={(saved) => handleCustomerCreated(saved.idCustomer)}
          onUpdated={(saved) => handleCustomerUpdated(saved.idCustomer)}
          initialFirstname={customerSheetFirstname}
          customer={customerSheetCustomer}
          allowDelete={false}
          onEditCustomer={handleEditCustomer}
        />
      ) : (
        <CustomerSheet
          isOpen={customerSheetOpen}
          onClose={() => { setCustomerSheetOpen(false); setCustomerSheetCustomer(null) }}
          onCreated={handleCustomerCreated}
          onUpdated={handleCustomerUpdated}
          initialFirstname={customerSheetFirstname}
          customer={customerSheetCustomer}
        />
      )}

      {/* Sheet for  Work Sub Items & Payments */}
      <LapWorkOrderSlideSheet
        isOpen={subSheetOpen}
        onClose={() => { setSubSheetOpen(false); setSubSheetWorkOrderId(null) }}
        workOrderId={subSheetWorkOrderId}
        idd={workOrders.find(o => o.idWork === subSheetWorkOrderId)?.idd}
        idPaid={workOrders.find(o => o.idWork === subSheetWorkOrderId)?.idPaid}
        lookupData={lookupData}
        onUpdateWorkSub={handleUpdateWorkSub}
        onCreateWorkSub={handleCreateWorkSub}
        onDeleteWorkSub={handleDeleteWorkSub}
        onUpdateWorkWorkSubExpense={handleUpdateWorkWorkSubExpense}
        onCreateWorkWorkSubExpense={handleCreateWorkWorkSubExpense}
        onDeleteWorkWorkSubExpense={handleDeleteWorkWorkSubExpense}
        onUpdateWorkProduct={handleUpdateWorkProduct}
        onCreateWorkProduct={handleCreateWorkProduct}
        onDeleteWorkProduct={handleDeleteWorkProduct}
        onUpdateWorkPayment={handleUpdateWorkPayment}
        onCreateWorkPayment={handleCreateWorkPayment}
        onDeleteWorkPayment={handleDeleteWorkPayment}
        workAmount={(() => {
          if (!subSheetWorkOrderId) return 0
          const row = workOrders.find(o => o.idWork === subSheetWorkOrderId)
          return row?.workAmount ?? 0
        })()}
        discount={(() => {
          if (!subSheetWorkOrderId) return 0
          const row = workOrders.find(o => o.idWork === subSheetWorkOrderId)
          return row?.discount ?? 0
        })()}
        vatAmount={(() => {
          if (!subSheetWorkOrderId) return 0
          const row = workOrders.find(o => o.idWork === subSheetWorkOrderId)
          return row?.vatAmount ?? 0
        })()}
        workPaid={(() => {
          if (!subSheetWorkOrderId) return 0
          const row = workOrders.find(o => o.idWork === subSheetWorkOrderId)
          return row?.workPaid ?? 0
        })()}
        credit={(() => {
          if (!subSheetWorkOrderId) return 0
          const row = workOrders.find(o => o.idWork === subSheetWorkOrderId)
          return row ? (row.workAmount - row.workPaid) : 0
        })()}
        prodAmount={(() => {
          if (!subSheetWorkOrderId) return 0
          const row = workOrders.find(o => o.idWork === subSheetWorkOrderId)
          return row?.prodAmount ?? 0
        })()}
        workExp={(() => {
          if (!subSheetWorkOrderId) return 0
          const row = workOrders.find(o => o.idWork === subSheetWorkOrderId)
          return row?.work_Exp ?? 0
        })()}
        workExpPaid={(() => {
          if (!subSheetWorkOrderId) return 0
          const row = workOrders.find(o => o.idWork === subSheetWorkOrderId)
          return row?.work_ExpPaid ?? 0
        })()}
        customerName={(() => {
          if (!subSheetWorkOrderId) return ''
          const row = workOrders.find(o => o.idWork === subSheetWorkOrderId)
          if (!row) return ''
          const customer = lookupData.workCustomers.find(c => c.idCustomer === row.idCustomer)
          return customer?.customerName ?? ''
        })()}
        onCategoryCreated={handleCategoryCreated}
        onDescriptionCreated={handleDescriptionCreated}
        onCloseAndReturnFocus={() => {
          const currentId = subSheetWorkOrderId
          setSubSheetOpen(false)
          setSubSheetWorkOrderId(null)
          if (currentId) {
            setTimeout(() => {
              const amountCell = document.querySelector(`tr[data-work-id="${currentId}"] td[data-col="amount"]`) as HTMLElement
              amountCell?.focus()
            }, 100)
          }
        }}
      />

      {/* Sheet for  Payments */}
      {isTab ? (
        <TabWorkOrderPaymentSheet
          isOpen={paymentSheetOpen}
          onClose={() => { setPaymentSheetOpen(false); setPaymentSheetWorkOrderId(null) }}
          workOrderId={paymentSheetWorkOrderId}
          customerName={(() => {
            if (!paymentSheetWorkOrderId) return ''
            const row = workOrders.find(o => o.idWork === paymentSheetWorkOrderId)
            if (!row) return ''
            const customer = lookupData.workCustomers.find(c => c.idCustomer === row.idCustomer)
            return customer?.customerName ?? ''
          })()}
          onOpenAmount={() => {
            const id = paymentSheetWorkOrderId
            if (!id) return
            setPaymentSheetOpen(false)
            setPaymentSheetWorkOrderId(null)
            setWsubSheetWorkOrderId(id)
            setWsubSheetOpen(true)
          }}
          onOpenWorkExp={() => {
            const id = paymentSheetWorkOrderId
            if (!id) return
            setPaymentSheetOpen(false)
            setPaymentSheetWorkOrderId(null)
            setWorkExpSheetWorkOrderId(id)
            setWorkExpSheetOpen(true)
          }}
          payments={(() => {
            if (!paymentSheetWorkOrderId) return []
            return subTableDataMap.get(paymentSheetWorkOrderId)?.WorkPayments ?? []
          })()}
          idMain={lookupData.idMain}
          allResources={lookupData.allResources}
          onUpdateWorkPayment={handleUpdateWorkPayment}
          onCreateWorkPayment={handleCreateWorkPayment}
          onDeleteWorkPayment={handleDeleteWorkPayment}
        />
      ) : (
        <LapWorkOrderPaymentSheet
          isOpen={paymentSheetOpen}
          onClose={() => { setPaymentSheetOpen(false); setPaymentSheetWorkOrderId(null) }}
          workOrderId={paymentSheetWorkOrderId}
          payments={(() => {
            if (!paymentSheetWorkOrderId) return []
            return subTableDataMap.get(paymentSheetWorkOrderId)?.WorkPayments ?? []
          })()}
          idMain={lookupData.idMain}
          onUpdateWorkPayment={handleUpdateWorkPayment}
          onCreateWorkPayment={handleCreateWorkPayment}
          onDeleteWorkPayment={handleDeleteWorkPayment}
          onSaveAndReturnFocus={() => {
            const currentId = paymentSheetWorkOrderId
            setPaymentSheetOpen(false)
            setPaymentSheetWorkOrderId(null)
            if (currentId) {
              setTimeout(() => {
                const amountCell = document.querySelector(`tr[data-work-id="${currentId}"] td[data-col="amount"]`) as HTMLElement
                amountCell?.focus()
              }, 100)
            }
          }}
        />
      )}

      {/* Sheet for  Work Exp */}
      {isTab && (
        <TabWorkOrderWorkExpSheet
          isOpen={workExpSheetOpen}
          onClose={() => { setWorkExpSheetOpen(false); setWorkExpSheetWorkOrderId(null) }}
          workOrderId={workExpSheetWorkOrderId}
          customerName={(() => {
            if (!workExpSheetWorkOrderId) return ''
            const row = workOrders.find(o => o.idWork === workExpSheetWorkOrderId)
            if (!row) return ''
            const customer = lookupData.workCustomers.find(c => c.idCustomer === row.idCustomer)
            return customer?.customerName ?? ''
          })()}
          onOpenAmount={() => {
            const id = workExpSheetWorkOrderId
            if (!id) return
            setWorkExpSheetOpen(false)
            setWorkExpSheetWorkOrderId(null)
            setWsubSheetWorkOrderId(id)
            setWsubSheetOpen(true)
          }}
          onOpenPayment={() => {
            const id = workExpSheetWorkOrderId
            if (!id) return
            setWorkExpSheetOpen(false)
            setWorkExpSheetWorkOrderId(null)
            setPaymentSheetWorkOrderId(id)
            setPaymentSheetOpen(true)
          }}
          products={(() => {
            if (!workExpSheetWorkOrderId) return []
            return (subTableDataMap.get(workExpSheetWorkOrderId)?.WorkProducts ?? []) as WorkProductDTO[]
          })()}
          expenses={(() => {
            if (!workExpSheetWorkOrderId) return []
            return (subTableDataMap.get(workExpSheetWorkOrderId)?.WorkSubExpenses ?? []) as WorkWorkSubExpenseDTO[]
          })()}
          idMain={lookupData.idMain}
          allResources={lookupData.allResources}
          suppliers={lookupData.suppliers}
          onUpdateWorkProduct={handleUpdateWorkProduct}
          onCreateWorkProduct={handleCreateWorkProduct}
          onDeleteWorkProduct={handleDeleteWorkProduct}
          onUpdateWorkWorkSubExpense={handleUpdateWorkWorkSubExpense}
          onCreateWorkWorkSubExpense={handleCreateWorkWorkSubExpense}
          onDeleteWorkWorkSubExpense={handleDeleteWorkWorkSubExpense}
        />
      )}

      {/* Sheet for  Work Sub Items */}
      {isTab && (
        <TabWorkOrderSub
          isOpen={wsubSheetOpen}
          onClose={() => { setWsubSheetOpen(false); setWsubSheetWorkOrderId(null); setWsubSheetInitialView('amount') }}
          workOrderId={wsubSheetWorkOrderId}
          initialView={wsubSheetInitialView}
          customerName={(() => {
            if (!wsubSheetWorkOrderId) return ''
            const row = workOrders.find(o => o.idWork === wsubSheetWorkOrderId)
            if (!row) return ''
            const customer = lookupData.workCustomers.find(c => c.idCustomer === row.idCustomer)
            return customer?.customerName ?? ''
          })()}
          amount={(() => {
            const row = workOrders.find(o => o.idWork === wsubSheetWorkOrderId)
            return row?.workAmount ?? 0
          })()}
          paid={(() => {
            const row = workOrders.find(o => o.idWork === wsubSheetWorkOrderId)
            return row?.workPaid ?? 0
          })()}
          credit={(() => {
            const row = workOrders.find(o => o.idWork === wsubSheetWorkOrderId)
            return row?.workCredit ?? ((row?.workAmount ?? 0) - (row?.workPaid ?? 0))
          })()}
          defaultIdPaid={workOrders.find(o => o.idWork === wsubSheetWorkOrderId)?.idd}
          workSubs={(() => {
            if (!wsubSheetWorkOrderId) return []
            return (subTableDataMap.get(wsubSheetWorkOrderId)?.workSubs ?? []) as WorkWorkSubDTO[]
          })()}
          payments={(() => {
            if (!wsubSheetWorkOrderId) return []
            return subTableDataMap.get(wsubSheetWorkOrderId)?.WorkPayments ?? []
          })()}
          categories={lookupData.categories}
          descriptions={lookupData.descriptions}
          idMain={lookupData.idMain}
          allResources={lookupData.allResources}
          onUpdateWorkSub={handleUpdateWorkSub}
          onCreateWorkSub={handleCreateWorkSub}
          onDeleteWorkSub={handleDeleteWorkSub}
          onUpdateWorkPayment={handleUpdateWorkPayment}
          onCreateWorkPayment={handleCreateWorkPayment}
          onDeleteWorkPayment={handleDeleteWorkPayment}
          onCategoryCreated={handleCategoryCreated}
          onDescriptionCreated={handleDescriptionCreated}
        />
      )}

      {/* Sheet for  Work Order Batch Entry */}
      <LapWorkOrderBatchSheet
        isOpen={batchSheetOpen}
        onClose={() => setBatchSheetOpen(false)}
        lookupData={lookupData}
        onSaved={() => refreshWorkOrders()}
        onCreateCustomer={handleOpenCustomerSheet}
        onEditCustomer={handleEditCustomer}
        customerSync={customerSync}
        onCategoryCreated={handleCategoryCreated}
        onDescriptionCreated={handleDescriptionCreated}
      />
    </>
  )

  // -----------------------------------------------------------------------------
  // -- Loading state ------------------------------------------------------------
  // -----------------------------------------------------------------------------

  if (loading) {
    return (
      <>
        <div className="flex items-center justify-center min-h-screen">
          <div className="w-8 h-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
        {sheets}
      </>
    )
  }

  // -----------------------------------------------------------------------------
  // -- Render -------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  return (
    <div
      className={
        // Mobile goes full-bleed: the negative margin cancels the shell's route padding
        // (`p-2 sm:p-3 md:p-4` in IonicRouteFrame) so the card list uses the whole screen
        // instead of sitting inside a grey gutter.
        isTab
          ? '-m-2 sm:-m-3 md:-m-4 flex flex-col gap-2 bg-gray-50'
          : 'container mx-auto p-1 space-y-2 bg-gray-50'
      }
    >

      {/* AibCard for  Error */}
      {error && <AibCardError error={error} />}
      {/* AibCard for  Success */}
      {success && <AibCardSuccess message="Operation completed successfully" />}

      {/* Card for  Header & Filters */}
      <Card className={isTab ? 'flex-1 rounded-none border-0 shadow-none' : 'flex-1'}>
        {isTab ? (
          // Inline style (not a utility class): Ionic's `ion-card-content` ships a component
          // stylesheet with `padding: 13px 16px` that is injected after the app CSS and wins
          // over `p-0.5`, leaving a 16px gutter on both sides. Inline beats it.
          <CardContent style={{ padding: 2 }}>
            {/* Card for  Mobile card list view */}
            <TabWorkOrderList
              workOrders={sortedWorkOrders}
              lookupData={lookupData}
              loading={loading}
              saving={saving}
              filterOptions={filterOptions}
              onFilterChange={handleFilterChange}
              dateOptions={dateOptions}
              onCreate={handleCreateWorkOrder}
              onSave={handleInlineSave}
              activeWorkOrderId={
                paymentSheetOpen ? paymentSheetWorkOrderId
                  : workExpSheetOpen ? workExpSheetWorkOrderId
                    : wsubSheetOpen ? wsubSheetWorkOrderId
                      : null
              }
              subTableDataMap={subTableDataMap}
              onEnsureSubData={(workOrderId) => handleToggleExpand(workOrderId, true)}
              onUpdateWorkSub={handleUpdateWorkSub}
              onCreateWorkSub={handleCreateWorkSub}
              onDeleteWorkSub={handleDeleteWorkSub}
              onUpdateWorkPayment={handleUpdateWorkPayment}
              onCreateWorkPayment={handleCreateWorkPayment}
              onDeleteWorkPayment={handleDeleteWorkPayment}
              onOpenPayments={(workOrderId) => openSubItemsSheet(workOrderId, 'paid')}
              onOpenWorkExp={(workOrderId) => openWorkExpSheet(workOrderId)}
              onOpenSubItems={(workOrderId) => openSubItemsSheet(workOrderId)}
              onCreateCustomer={handleOpenCustomerSheet}
              onEditCustomer={handleEditCustomer}
              onStatusesChanged={handleStatusesChanged}
              onStagesChanged={handleStagesChanged}
              onCategoryCreated={handleCategoryCreated}
              onDescriptionCreated={handleDescriptionCreated}
            />
          </CardContent>
        ) : (
        <>
        {/* Card for  Header & Filters content */}
        <CardContent className="pt-1 justify-center items-center">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-16">
                <div className="  gap-5">
                  {/* Label for  Page title */}
                  <h1 className="text-3xl font-bold text-gray-900">Active Work Orders</h1>
                </div>
              </div>
            </div>

            <div className="flex justify-center items-center gap-2 mt-2">
              <div>
                {/* AibLabel for  Date */}
                <AibLabel htmlFor="dateFilter">Date</AibLabel>
                {/* Select for  Date */}
                <select id="dateFilter" title="Filter by date" className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" value={filterOptions.dateFilter || ''} onChange={e => handleFilterChange('dateFilter', e.target.value ? Number(e.target.value) : undefined)}>
                  <option value="">All Dates</option>
                  {dateOptions.map(d => <option key={d} value={d}>{formatIDDDateShortYY(d)}</option>)}
                </select>
              </div>
              <div>
                {/* AibLabel for  Director */}
                <AibLabel htmlFor="directorFilter">Director</AibLabel>
                {/* Select for  Director */}
                <select id="directorFilter" title="Filter by director" className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" value={filterOptions.directorFilter || ''} onChange={e => handleFilterChange('directorFilter', e.target.value ? Number(e.target.value) : undefined)}>
                  <option value="">All Directors</option>
                  {directorFilterOptions.map(d => <option key={d.idResources} value={d.idResources}>{d.resourceName}</option>)}
                </select>
              </div>
              <div>
                {/* AibLabel for  Status */}
                <AibLabel htmlFor="statusFilter">Status</AibLabel>
                {/* Select for  Status */}
                <select id="statusFilter" title="Filter by status" className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" value={filterOptions.statusFilter || ''} onChange={e => handleFilterChange('statusFilter', e.target.value ? Number(e.target.value) : undefined)}>
                  <option value="">All Statuses</option>
                  {lookupData.statuses.map(s => <option key={s.idStatus} value={s.idStatus}>{s.label}</option>)}
                </select>
              </div>
              <div>
                {/* AibLabel for  Stage */}
                <AibLabel htmlFor="stageFilter">Stage</AibLabel>
                {/* Select for  Stage */}
                <select id="stageFilter" title="Filter by stage" className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" value={filterOptions.stageFilter || ''} onChange={e => handleFilterChange('stageFilter', e.target.value ? Number(e.target.value) : undefined)}>
                  <option value="">All Stages</option>
                  {lookupData.stages.map(s => <option key={s.idStage} value={s.idStage}>{s.label}</option>)}
                </select>
              </div>
            </div>
          </div>
        </CardContent>

        {/* Card for  Table content */}
        <CardContent className="pt-0 px-0 pb-0">

          {/* ======================================================================== */}
          {/* Table — toolbar + headers + add row + work order rows                    */}
          {/* ======================================================================== */}
          <div className="space-y-4">
            {!isAdding && (
              <div className="flex justify-end px-3 gap-2">
                {hasActiveRowPendingChanges && (
                  <>
                    {/* Button for Save Changes */}
                    <button
                      onClick={handleSaveActiveRow}
                      disabled={saving}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white text-sm rounded-md hover:bg-green-700 transition-colors disabled:opacity-50"
                    >
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>

                    {/* Button for Cancel Changes */}
                    <button
                      onClick={handleCancelActiveRow}
                      disabled={saving}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-gray-400 text-white text-sm rounded-md hover:bg-gray-500 transition-colors disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  </>
                )}

                {/* Button for Add Work Order */}
                <button onClick={() => { handleStartAdd(); focusIdDateRef.current = true }} className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors">
                  <Plus className="w-4 h-4" /> Add Work Order
                </button>

                {/* Button for Work Order Batch */}
                <button onClick={() => setBatchSheetOpen(true)} className="inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-600 text-white text-sm rounded-md hover:bg-indigo-700 transition-colors" title="Alt+B - batch entry">
                  <Plus className="w-4 h-4" /> Work Order Batch
                </button>
              </div>
            )}

            {sortedWorkOrders.length === 0 && !isAdding ? (
              /* Card for  Empty state */
              <div className="text-center py-12 text-gray-500">
                {/* Label for  Empty state message */}
                <p className="text-lg font-medium">No active work orders found</p>
                <p className="text-sm mt-2">Try adjusting your filters or add a new work order</p>
                {/* Button for Add Work Order */}
                <button onClick={() => { handleStartAdd(); focusIdDateRef.current = true }} className="mt-4 inline-flex items-center gap-1 px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors">
                  <Plus className="w-4 h-4" /> Add Work Order
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full" style={{ tableLayout: 'fixed' }}>

                  <thead>
                    <tr className="bg-blue-50 border-b border-blue-200">
                      {/* Table Headers */}
                      {/* Table Header for  Expand */}
                      <th className="px-1 py-1 text-left text-sm font-semibold text-gray-700" style={{ width: '40px' }}>Exp.</th>
                      {/* Table Header for  ID */}
                      <th className="px-1 py-1 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" style={{ width: '60px' }} onClick={() => handleSortChange('idWork')}>
                        <div className="flex items-center gap-1">ID<span className="text-xs text-gray-400">{sortOptions.field === 'idWork' ? (sortOptions.direction === 'asc' ? '?' : '?') : null}</span></div>
                      </th>
                      {/* Table Header for  Date */}
                      <th className="px-1 py-1 text-left text-xs font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" style={{ width: '90px', minWidth: '90px' }} onClick={() => handleSortChange('idd')}>
                        <div className="flex items-center gap-1">Date<span className="text-xs text-gray-400">{sortOptions.field === 'idd' ? (sortOptions.direction === 'asc' ? '?' : '?') : null}</span></div>
                      </th>
                      {/* Table Header for  Customer */}
                      <th className="px-1 py-1 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" style={{ width: '200px', minWidth: '200px' }} onClick={() => handleSortChange('idCustomer')}>
                        <div className="flex items-center gap-1">Customer<span className="text-xs text-gray-400">{sortOptions.field === 'idCustomer' ? (sortOptions.direction === 'asc' ? '?' : '?') : null}</span></div>
                      </th>
                      {/* Table Header for  Director */}
                      <th className="px-1 py-1 text-left text-xs font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" style={{ width: '90px', minWidth: '90px' }} onClick={() => handleSortChange('idDirector')}>
                        <div className="flex items-center gap-1">Director<span className="text-xs text-gray-400">{sortOptions.field === 'idDirector' ? (sortOptions.direction === 'asc' ? '?' : '?') : null}</span></div>
                      </th>
                      {/* Table Header for  Executor */}
                      <th className="px-1 py-1 text-left text-xs font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" style={{ width: '90px', minWidth: '90px' }} onClick={() => handleSortChange('idExecutor')}>
                        <div className="flex items-center gap-1">Executor<span className="text-xs text-gray-400">{sortOptions.field === 'idExecutor' ? (sortOptions.direction === 'asc' ? '?' : '?') : null}</span></div>
                      </th>
                      {/* Table Header for  Date Order */}
                      <th className="px-1 py-1 text-left text-xs font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" style={{ width: '120px', minWidth: '120px' }} onClick={() => handleSortChange('dateOrder')}>
                        <div className="flex items-center gap-1">Date Order<span className="text-xs text-gray-400">{sortOptions.field === 'dateOrder' ? (sortOptions.direction === 'asc' ? '?' : '?') : null}</span></div>
                      </th>
                      {/* Table Header for  Time */}
                      <th className="px-1 py-1 text-left text-xs font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" style={{ width: '70px', minWidth: '70px' }} onClick={() => handleSortChange('timeOrder')}>
                        <div className="flex items-center gap-1">Time<span className="text-xs text-gray-400">{sortOptions.field === 'timeOrder' ? (sortOptions.direction === 'asc' ? '?' : '?') : null}</span></div>
                      </th>
                      {/* Table Header for  Status */}
                      <th className="px-1 py-1 text-left text-xs font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" style={{ width: '90px', minWidth: '90px' }} onClick={() => handleSortChange('idStatus')}>
                        <div className="flex items-center gap-1">Status<span className="text-xs text-gray-400">{sortOptions.field === 'idStatus' ? (sortOptions.direction === 'asc' ? '?' : '?') : null}</span></div>
                      </th>
                      {/* Table Header for  Stage */}
                      <th className="px-1 py-1 text-left text-xs font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" style={{ width: '80px', minWidth: '80px' }} onClick={() => handleSortChange('idStage')}>
                        <div className="flex items-center gap-1">Stage<span className="text-xs text-gray-400">{sortOptions.field === 'idStage' ? (sortOptions.direction === 'asc' ? '?' : '?') : null}</span></div>
                      </th>
                      {/* Table Header for  Amount */}
                      <th className="px-1 py-1 text-right text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" style={{ width: '80px', minWidth: '80px' }} onClick={() => handleSortChange('tam')}>
                        <div className="flex items-center gap-1 justify-end">Amount<span className="text-xs text-gray-400">{sortOptions.field === 'workAmount' ? (sortOptions.direction === 'asc' ? '?' : '?') : null}</span></div>
                      </th>
                      {/* Table Header for  Paid */}
                      <th className="px-1 py-1 text-right text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-200" style={{ width: '70px', minWidth: '70px' }} onClick={() => handleSortChange('paid')}>
                        <div className="flex items-center gap-1 justify-end">Paid<span className="text-xs text-gray-400">{sortOptions.field === 'paid' ? (sortOptions.direction === 'asc' ? '?' : '?') : null}</span></div>
                      </th>
                      {/* Table Header for  Credit */}
                      <th className="px-1 py-1 text-right text-sm font-semibold text-gray-700" style={{ width: '70px', minWidth: '70px' }}>Credit</th>
                      {/* Table Header for  Finalized */}
                      <th className="px-1 py-1 text-center text-sm font-semibold text-gray-700" style={{ width: '60px', minWidth: '60px' }}>Fin</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* ==================================================================== */}
                    {/* Add row — Date | Customer | Director | Executor | Date | Time       */}
                    {/* ==================================================================== */}
                    {isAdding && (
                      <tr data-add-row className="border-b bg-blue-50 hover:bg-blue-100">
                        <td className="px-1 py-2" style={{ width: '40px' }}>
                          <div className="flex items-center gap-0.5">
                            {/* Button for Save Add Row */}
                            <button ref={addSaveBtnRef} onClick={handleSaveNew} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSaveNew() } }} className="px-1.5 py-0.5 text-xs font-medium text-green-700 bg-green-50 hover:bg-green-100 border border-green-200 rounded whitespace-nowrap" title="Save">Save</button>
                            {/* Button for Cancel Add Row */}
                            <button onClick={handleCancelAdd} className="p-0.5 text-red-600 hover:bg-red-50 rounded" title="Cancel"><X className="w-3.5 h-3.5" /></button>
                          </div>
                        </td>
                        {/* Add: ID */}
                        <td className="px-1 py-2 text-sm text-muted-foreground" style={{ width: '40px' }}></td>
                        {/* Add: Date ? Enter ? Customer */}
                        <td className="px-1 py-2" style={{ width: '140px', minWidth: '140px', maxWidth: '140px' }}>
                          {/* Select for  Add Date */}
                          <select ref={addDateRef} className="w-full h-6 text-xs px-1 border border-gray-200 rounded cursor-pointer" value={(newWorkOrderData as any).idd ?? (newWorkOrderData as any).idDate ?? ''} onChange={e => setNewWorkOrderData({ ...newWorkOrderData, idd: Number(e.target.value) } as any)} onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); (e.target as HTMLSelectElement).showPicker() } else if (e.key === 'Enter') { e.preventDefault(); (customerSelectRef.current?.querySelector('input') as HTMLInputElement)?.focus() } }}>
                            {lookupData.idMain.map(idMain => { const s = String(idMain.IDDate); return <option key={idMain.IDDate} value={idMain.IDDate}>{s.slice(6,8)}/{s.slice(4,6)}/{s.slice(2,4)}</option> })}
                          </select>
                        </td>
                        {/* Add: Customer ? Enter ? Director */}
                        <td className="px-1 py-2" ref={customerSelectRef} onDoubleClick={() => newWorkOrderData.idCustomer && handleEditCustomer(newWorkOrderData.idCustomer)}>
                          {/* AibCombobox for  Customer Add row */}
                          <AibComboCustomer
                            value={newWorkOrderData.idCustomer ?? 0}
                            onChange={(val) => {
                              const selectedCustomer = lookupData.workCustomers.find((c) => c.idCustomer === val)
                              setNewWorkOrderData({
                                ...newWorkOrderData,
                                idCustomer: val,
                                idDirector: selectedCustomer?.idDirector ?? newWorkOrderData.idDirector,
                              })
                            }}
                            options={(() => {
                              const base = lookupData.workCustomers.map((c) => ({
                                value: c.idCustomer,
                                label: `${c.customerName} - ${c.idCustomer}`,
                                data: { ...c } as AibComboCustomerOption['data']
                              }))
                              // Add current customer if not in lookup list (e.g. just created/edited)
                              if (newWorkOrderData.idCustomer && !base.some(o => o.value === newWorkOrderData.idCustomer)) {
                                const name = newWorkOrderCustomer?.idCustomer === newWorkOrderData.idCustomer
                                  ? newWorkOrderCustomer.customerName
                                  : `Customer #${newWorkOrderData.idCustomer}`
                                base.push({
                                  value: newWorkOrderData.idCustomer,
                                  label: name,
                                  data: { idCustomer: newWorkOrderData.idCustomer, customerName: name, phone1: null, phone2: null, city: null, address: null, idDirector: null } as AibComboCustomerOption['data']
                                })
                              }
                              return base
                            })()}
                            placeholder="Search customer..."
                            className="w-full"
                            onCreateCustomer={handleOpenCustomerSheet}
                            openOnFocus={false}
                            openOnClick={true}
                            onKeyDown={(e) => {
                              if (e.altKey && e.key.toLowerCase() === 'e') {
                                e.preventDefault()
                                if (newWorkOrderData.idCustomer) handleEditCustomer(newWorkOrderData.idCustomer)
                              }
                            }}
                            onSelect={() => {
                              addDirectorRef.current?.focus()
                            }}
                          />
                        </td>
                        {/* Add: Director ? Enter ? Executor */}
                        <td className="px-1 py-2">
                          {/* Select for  Add Director */}
                          <select ref={addDirectorRef} className="w-full px-1 py-0.5 border rounded text-xs" value={newWorkOrderData.idDirector??''} onChange={e=>setNewWorkOrderData({...newWorkOrderData,idDirector:Number(e.target.value)})} onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); (e.target as HTMLSelectElement).showPicker() } else if (e.key === 'Enter') { e.preventDefault(); addExecutorRef.current?.focus() } }}>{lookupData.directors.map(d=><option key={d.idResources} value={d.idResources}>{d.resourceName}</option>)}</select>
                        </td>
                        {/* Add: Executor ? Enter ? Date Order */}
                        <td className="px-1 py-2">
                          {/* Select for  Add Executor */}
                          <select ref={addExecutorRef} className="w-full px-1 py-0.5 border rounded text-xs" value={newWorkOrderData.idExecutor??''} onChange={e=>setNewWorkOrderData({...newWorkOrderData,idExecutor:Number(e.target.value)})} onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); (e.target as HTMLSelectElement).showPicker() } else if (e.key === 'Enter') { e.preventDefault(); addDateOrderRef.current?.focus() } }}>{lookupData.executors.map(d=><option key={d.idResources} value={d.idResources}>{d.resourceName}</option>)}</select>
                        </td>
                        {/* Add: Date Order ? Enter ? Time */}
                        <td className="px-1 py-2">
                          <div className="relative">
                            {/* Input for  Add Date Order */}
                            <input ref={addDateInputRef} type="date" className="absolute opacity-0 inset-0 w-full h-full cursor-pointer"
                              value={(() => { const v = newWorkOrderData.dateOrder; if (!v) { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}` }; const s = String(v); return `${s.slice(0,4)}-${s.slice(4,6)}-${s.slice(6,8)}` })()}
                              onChange={e => { if (!e.target.value) return; const [y,m,d] = e.target.value.split('-'); setNewWorkOrderData({ ...newWorkOrderData, dateOrder: Number(`${y}${m}${d}`) }) }} />
                            <span ref={addDateOrderRef} tabIndex={0} className="block h-6 text-xs px-1 border rounded leading-6 text-gray-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500" onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); addDateInputRef.current?.showPicker() } else if (e.key === 'Enter') { e.preventDefault(); addTimeRef.current?.focus() } }}>
                              {(() => { const v = newWorkOrderData.dateOrder; if (!v) { const t = new Date(); const dn = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']; return `${dn[t.getDay()]} ${String(t.getDate()).padStart(2,'0')}-${String(t.getMonth()+1).padStart(2,'0')}-${t.getFullYear()}` }; const s = String(v); const iso = `${s.slice(0,4)}-${s.slice(4,6)}-${s.slice(6,8)}`; const d = new Date(iso+'T00:00:00'); const dn = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']; return `${dn[d.getDay()]} ${s.slice(6,8)}-${s.slice(4,6)}-${s.slice(0,4)}` })()}
                            </span>
                          </div>
                        </td>
                        {/* Add: Time ? Enter ? Status */}
                        <td className="px-1 py-2">
                          {/* Select for  Add Time */}
                          <select ref={addTimeRef} className="w-full h-6 text-xs px-1 border rounded" value={(() => { const v=newWorkOrderData.timeOrder; if(!v){const t=new Date();return `${String(t.getHours()).padStart(2,'0')}:${String(Math.floor(t.getMinutes()/10)*10).padStart(2,'0')}`}; const s=String(v).padStart(6,'0'); return `${s.slice(0,2)}:${s.slice(2,4)}` })()} onChange={e => {const [h,m]=e.target.value.split(':'); setNewWorkOrderData({...newWorkOrderData,timeOrder:Number(`${h}${m}00`)})}} onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); (e.target as HTMLSelectElement).showPicker() } else if (e.key === 'Enter') { e.preventDefault(); addStatusRef.current?.focus() } }}>
                            {(() => { const r: JSX.Element[]=[]; const ar=(fh:number,fm:number,th:number,tm:number)=>{for(let h=fh;h<=th;h++){const sm=h===fh?fm:0; const em=h===th?tm:45; for(let mi=sm;mi<=em;mi+=60){const hh=String(h).padStart(2,'0'),mm=String(mi).padStart(2,'0'); r.push(<option key={`${hh}:${mm}`} value={`${hh}:${mm}`}>{hh}:{mm}</option>)}}}; ar(7,0,12,30); ar(16,0,21,30); return r })()}
                          </select>
                        </td>
                        {/* Add: Status ? Enter ? Stage */}
                        <td className="px-1 py-2">
                          {/* Select for  Add Status */}
                          <select ref={addStatusRef} className="w-full px-1 py-0.5 border rounded text-xs" value={newWorkOrderData.idStatus??''} onChange={e=>setNewWorkOrderData({...newWorkOrderData,idStatus:Number(e.target.value)})} onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); (e.target as HTMLSelectElement).showPicker() } else if (e.key === 'Enter') { e.preventDefault(); addStageRef.current?.focus() } }}>{lookupData.statuses.map(s=><option key={s.idStatus} value={s.idStatus}>{s.label}</option>)}</select>
                        </td>
                        {/* Add: Stage ? Enter ? Save */}
                        <td className="px-1 py-2">
                          {/* Select for  Add Stage */}
                          <select ref={addStageRef} className="w-full px-1 py-0.5 border rounded text-xs" value={newWorkOrderData.idStage??''} onChange={e=>setNewWorkOrderData({...newWorkOrderData,idStage:Number(e.target.value)})} onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); (e.target as HTMLSelectElement).showPicker() } else if (e.key === 'Enter') { e.preventDefault(); addSaveBtnRef.current?.focus() } }}>{lookupData.stages.map(s=><option key={s.idStage} value={s.idStage}>{s.label}</option>)}</select>
                        </td>
                        {/* Add: Amount */}
                        <td className="px-1 py-2 text-right text-sm font-semibold text-gray-900">{formatDecimal(newWorkOrderData.workAmount??0)}</td>
                        {/* Add: Paid */}
                        <td className="px-1 py-2 text-right text-sm text-gray-900">{formatDecimal(newWorkOrderData.workPaid??0)}</td>
                        {/* Add: Credit */}
                        <td className="px-1 py-2 text-sm text-muted-foreground">-</td>
                        {/* Add: Finalized */}
                        <td className="px-1 py-2"></td>
                      </tr>
                    )}

                    {/* ---------- Work order rows ---------- */}
                    {sortedWorkOrders.map(order => (
                      <LapWorkOrderListItem
                        key={order.idWork}
                        workOrder={order}
                        onEdit={() => handleEditWorkOrder(order)}
                        onSave={handleInlineSave}
                        subTableData={subTableDataMap.get(order.idWork) || null}
                        lookupData={lookupData}
                        onToggleExpand={handleToggleExpand}
                        onUpdateWorkSub={handleUpdateWorkSub}
                        onCreateWorkSub={handleCreateWorkSub}
                        onDeleteWorkSub={handleDeleteWorkSub}
                        onUpdateWorkWorkSubExpense={handleUpdateWorkWorkSubExpense}
                        onCreateWorkWorkSubExpense={handleCreateWorkWorkSubExpense}
                        onDeleteWorkWorkSubExpense={handleDeleteWorkWorkSubExpense}
                        onUpdateWorkProduct={handleUpdateWorkProduct}
                        onCreateWorkProduct={handleCreateWorkProduct}
                        onDeleteWorkProduct={handleDeleteWorkProduct}
                        onUpdateWorkPayment={handleUpdateWorkPayment}
                        onCreateWorkPayment={handleCreateWorkPayment}
                        onDeleteWorkPayment={handleDeleteWorkPayment}
                        onCreateCustomer={handleOpenCustomerSheet}
                        onEditCustomer={handleEditCustomer}
                        onRowClick={(idWork) => setActiveRowId(idWork)}
                        onPendingChangesChange={(changes) => { changesCommittedRef.current = true; setActiveRowPendingChanges(changes) }}
                        onCancelEdit={handleCancelActiveRow}
                        onAmountDoubleClick={() => openSubSheet(order.idWork)}
                        onPaidDoubleClick={() => openPaymentSheet(order.idWork)}
                        onSaveActiveRowBeforeNav={async () => {
                          if (activeRowId !== null && hasActiveRowPendingChanges) {
                            await handleSaveActiveRow()
                          }
                        }}
                        assignedCustomerId={pendingRowCustomer?.idWork === order.idWork ? pendingRowCustomer.idCustomer : undefined}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </CardContent>
        </>
        )}
      </Card>

      {sheets}
    </div>
  )
}

// -------------------------------------------------------------------------------
// -- LapWorkOrderPage (page wrapper) --------------------------------------------
// -------------------------------------------------------------------------------

/**
 * LapWorkOrderPage — Main page for the Work feature.
 * Wraps the two work order views (Main + Order).
 */
export function LapWorkOrderPage() {
  return (
    <div className="space-y-6">
      <WorkMainPage />
      <LapWorkOrder />
    </div>
  )
}

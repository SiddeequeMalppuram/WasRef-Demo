//#region web/src/features/Work/WorkMain/WorkMainModel/WorkMainModel.tsx
/**
 * WorkMainListItem component - Displays a single work order as a table row.
 *
 * Features:
 * - Shows key work order information in a compact row
 * - Editable comboboxes for IDD, Customer, Status, Director
 * - Expandable rows with sub-tables (WorkSub, MainWorkProduct, MainWorkPayment)
 * - Color-coded credit indicator
 */
//#endregion

import { useMemo, useState } from 'react'
import { ChevronDown, ChevronUp, Trash2 } from 'lucide-react'
import type { ComboboxOption, AibComboboxIDDOption, AibComboCustomerOption } from '@/core/AibComponents/AibCombobox'
import { AibCombobox, AibComboboxIDD, AibComboCustomer } from '@/core/AibComponents/AibCombobox'
import { WorkSubListView } from './WorkMainSub/WorkMainSubModel'
import { MainMainWorkPaymentListView } from './WorkMainSub/WorkMainPaymentModel'
import type { WorkOrderRow, SubTableData, LookupData, WorkWorkSubDTO, WorkWorkSubExpenseDTO, WorkProductDTO } from '../../Work.types'
import { formatDecimal } from '@/core/lib/Aib.utils'

interface WorkMainListItemProps {
  workOrder: WorkOrderRow
  onEdit: () => void
  onDelete: () => void
  onSave: (id: number, data: any) => void
  showExpanded: boolean
  onToggleExpanded: () => void
  subTableData: SubTableData | null
  lookupData: LookupData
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
  onAddNewOrder?: (parentId: number, data?: Partial<WorkOrderRow>) => void
}

export function WorkMainListItem({
  workOrder,
  onEdit,
  onDelete,
  onSave,
  showExpanded,
  onToggleExpanded,
  subTableData,
  lookupData,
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
  onAddNewOrder,
}: WorkMainListItemProps) {
  const inlineIDD = (workOrder as any).idd ?? (workOrder as any).idDate
  const inlineCustomer = workOrder.idCustomer
  const inlineStatus = workOrder.idStatus
  const inlineDirector = workOrder.idDirector
  const inlineExecutor = workOrder.idExecutor

  const credit = workOrder.workCredit

  const [pendingIdd, setPendingIdd] = useState<number | null>(null)
  const effectiveIdd = pendingIdd !== null ? pendingIdd : inlineIDD

  const iddOptions = useMemo(() => {
    const optionMap = new Map<string, AibComboboxIDDOption>()
    
    lookupData.idMain.forEach((idMain) => {
      const idDateStr = String(idMain.IDDate)
      const year = idDateStr.slice(0, 4)
      const month = idDateStr.slice(4, 6)
      const day = idDateStr.slice(6, 8)
      const formattedDate = `${day}/${month}/${year}`

      const key = `${idMain.IDDate}-${idMain.WDay || ''}`
      if (!optionMap.has(key)) {
        optionMap.set(key, {
          value: Number(idMain.IDDate),
          label: formattedDate,
          data: {
            ...idMain,
            formattedDate,
          } as Record<string, unknown>
        })
      }
    })

    if (effectiveIdd && !Array.from(optionMap.values()).some(opt => opt.value === effectiveIdd)) {
      const idDateStr = String(effectiveIdd)
      const year = idDateStr.slice(0, 4)
      const month = idDateStr.slice(4, 6)
      const day = idDateStr.slice(6, 8)
      const formattedDate = `${day}/${month}/${year}`

      optionMap.set(`${effectiveIdd}-current`, {
        value: effectiveIdd,
        label: formattedDate,
        data: { formattedDate, WDay: '' } as Record<string, unknown>
      })
    }

    return Array.from(optionMap.values())
  }, [lookupData.idMain, effectiveIdd])

  const customerOptions = useMemo(() => lookupData.workCustomers.map((customer) => ({
    value: customer.idCustomer,
    label: customer.customerName,
    data: {
      ...customer,
    } as AibComboCustomerOption['data']
  })), [lookupData.workCustomers])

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

  return (
    <>
      <tr className="border-b border-gray-200 hover:bg-gray-50 transition-colors">
        <td className="px-1 py-1" style={{ width: '40px' }}></td>

        <td className="px-1 py-1 text-sm font-medium text-gray-900 whitespace-nowrap">
          #{workOrder.idWork}
        </td>

        <td className="px-1 py-1" style={{ width: '140px', minWidth: '140px', maxWidth: '140px' }}>
          {/* AibCombobox for  Date View row */}
          <AibComboboxIDD
            value={effectiveIdd}
            onChange={(val) => {
              setPendingIdd(val)
              onSave(workOrder.idWork, { idd: val })
            }}
            options={iddOptions}
            placeholder="Date"
            className="w-full"
          />
        </td>

        <td className="px-1 py-1" style={{ width: '350px', minWidth: '350px' }}>
          {/* AibCombobox for  Customer View row */}
          <AibComboCustomer
            value={inlineCustomer}
            onChange={(val) => {
              const selectedCustomer = customerOptions.find(c => c.value === val)
              onSave(workOrder.idWork, {
                idCustomer: val,
                idDirector: selectedCustomer?.data?.idDirector ?? undefined,
              })
            }}
            options={customerOptions}
            placeholder="Search customer..."
            className="w-full"
            openOnFocus={false}
          />
        </td>

        <td className="px-1 py-1" style={{ width: '80px', minWidth: '80px', maxWidth: '80px' }}>
          {/* AibCombobox for  Status View row */}
          <AibCombobox<number>
            key={`status-${workOrder.idWork}-${workOrder.idStatus}`}
            value={inlineStatus}
            onChange={(val) => {
              if (typeof val === 'number') {
                onSave(workOrder.idWork, { idStatus: val })
              }
            }}
            options={statusOptions}
            placeholder="Status"
            allowClear={false}
            className="w-full"
            inputClassName="h-6 text-xs py-0.5 px-1"
            dropdownClassName="text-xs"
          />
        </td>

        <td className="px-1 py-1" style={{ width: '160px', minWidth: '160px' }}>
          {/* AibCombobox for  Director View row */}
          <AibCombobox<number>
            key={`director-${workOrder.idWork}-${inlineDirector}`}
            value={inlineDirector}
            onChange={(val) => {
              if (typeof val === 'number') {
                onSave(workOrder.idWork, { idDirector: val })
              }
            }}
            options={directorOptions}
            placeholder="Search director..."
            allowClear={false}
            className="w-full"
            inputClassName="h-6 text-xs py-0.5 px-1"
            dropdownClassName="text-xs"
            renderOption={(option) => {
              const director = option.data as unknown as typeof lookupData.directors[0]
              return (
                <div className="flex flex-col">
                  <span className="font-medium text-xs">{director.resourceName}</span>
                  
                </div>
              )
            }}
            customFilter={(option, searchTerm): boolean => {
              const director = option.data as unknown as typeof lookupData.directors[0]
              if (!director) return false
              const searchLower = searchTerm.toLowerCase()
              const matchesName = director.resourceName.toLowerCase().includes(searchLower)
              const matchesId = String(director.idResources).includes(searchLower)
              const matchesPhone1 = director.phone1 ? director.phone1.toLowerCase().includes(searchLower) : false
              const matchesPhone2 = director.phone2 ? director.phone2.toLowerCase().includes(searchLower) : false
              return matchesName || matchesId || matchesPhone1 || matchesPhone2
            }}
          />
        </td>

        <td className="px-1 py-1" style={{ width: '160px', minWidth: '160px' }}>
          {/* AibCombobox for  Executor View row */}
          <AibCombobox<number>
            key={`executor-${workOrder.idWork}-${inlineExecutor}`}
            value={inlineExecutor}
            onChange={(val) => {
              if (typeof val === 'number') {
                onSave(workOrder.idWork, { idExecutor: val })
              }
            }}
            options={executorOptions}
            placeholder="Search executor..."
            allowClear={false}
            className="w-full"
            inputClassName="h-6 text-xs py-0.5 px-1"
            dropdownClassName="text-xs"
            renderOption={(option) => {
              const executor = option.data as unknown as typeof lookupData.executors[0]
              return (
                <div className="flex flex-col">
                  <span className="font-medium text-xs">{executor.resourceName}</span>
                </div>
              )
            }}
            customFilter={(option, searchTerm): boolean => {
              const executor = option.data as unknown as typeof lookupData.executors[0]
              if (!executor) return false
              const searchLower = searchTerm.toLowerCase()
              const matchesName = executor.resourceName.toLowerCase().includes(searchLower)
              const matchesId = String(executor.idResources).includes(searchLower)
              const matchesPhone1 = executor.phone1 ? executor.phone1.toLowerCase().includes(searchLower) : false
              const matchesPhone2 = executor.phone2 ? executor.phone2.toLowerCase().includes(searchLower) : false
              return matchesName || matchesId || matchesPhone1 || matchesPhone2
            }}
          />
        </td>

        <td className="px-1 py-1 text-right text-sm text-gray-900 font-semibold whitespace-nowrap" style={{ width: '80px', minWidth: '80px' }}>
          {formatDecimal(workOrder.workAmount)}
        </td>

        <td className="px-1 py-1 text-right text-sm text-gray-900 whitespace-nowrap" style={{ width: '70px', minWidth: '70px' }}>
          {formatDecimal(workOrder.workPaid)}
        </td>

        <td className={`px-1 py-1 text-right text-sm font-semibold whitespace-nowrap ${credit > 0 ? 'text-red-600' : 'text-green-600'}`} style={{ width: '80px', minWidth: '80px' }}>
          {formatDecimal(credit)}
        </td>

        <td className="px-1 py-1 text-center" style={{ width: '60px', minWidth: '60px' }}>
          {/* Input for Finalized */}
          <input
            type="checkbox"
            checked={!!workOrder.finalized}
            onChange={(e) => onSave(workOrder.idWork, { finalized: e.target.checked ? 1 : 0 })}
            className="w-4 h-4 accent-blue-600 cursor-pointer"
            title="Finalized"
          />
        </td>

        <td className="px-1 py-1" style={{ width: '80px', minWidth: '80px' }}>
          <div className="flex items-center gap-1">
            {/* Button for Expand/Collapse */}
            <button
              onClick={onToggleExpanded}
              className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
              title={showExpanded ? 'Collapse' : 'Expand'}
            >
              {showExpanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
            {/* Button for Delete */}
            <button
              onClick={onDelete}
              className="p-1.5 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
              title="Delete work order"
            >
              {/* Icon for Delete */}
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </td>
      </tr>

      {showExpanded && subTableData && (
        <tr>
          <td colSpan={10} className="px-1 py-4 bg-gray-50">
            <div className="space-y-4">
              <div className="bg-white rounded border p-2">
                              <div className="grid grid-cols-9 gap-3 text-xs">
                                <div className="text-center">
                                 <div className="text-gray-500 font-medium">Amount</div>
                                 <div className="font-semibold text-gray-900">{formatDecimal(workOrder.workAmount)}</div>
                                </div>
                                
                                <div className="text-center">
                                  <div className="text-gray-500 font-medium">Discount</div>
                                  <div className="text-gray-900">{formatDecimal(workOrder.discount)}</div>
                                </div>
                                
                                <div className="text-center">
                                  <div className="text-gray-500 font-medium">Vat</div>
                                  <div className="text-gray-900">{formatDecimal(workOrder.vatAmount)}</div>
                                </div>
                                <div className="text-center">
                                  <div className="text-gray-500 font-medium">Paid</div>
                                  <div className="text-gray-900">{formatDecimal(workOrder.workPaid)}</div>
                                </div>
                                <div className="text-center">
                                  <div className="text-gray-500 font-medium">Credit</div>
                                  <div className={`font-semibold ${credit > 0 ? 'text-red-600' : 'text-green-600'}`}>{formatDecimal(credit)}</div>
                                </div>
                                
                                <div className="text-center">
                                  <div className="text-gray-500 font-medium">Product</div>
                                  <div className="text-gray-900">{formatDecimal(workOrder.prodAmount)}</div>
                                </div>
                                <div className="text-center">
                                  <div className="text-gray-500 font-medium">Exp</div>
                                  <div className="text-gray-900">{formatDecimal(workOrder.work_Exp)}</div>
                                </div>
                                <div className="text-center">
                                  <div className="text-gray-500 font-medium">ExpPaid</div>
                                  <div className="text-gray-900">{formatDecimal(workOrder.work_ExpPaid)}</div>
                                </div>
                              </div>
                            </div>

              <div className="bg-white rounded border">
                
                {/* WorkSubListView for work sub items */}
                <WorkSubListView
                  workOrderId={workOrder.idWork}
                  idd={workOrder.idd}
                  idPaid={workOrder.idPaid}
                  workSubs={subTableData.workSubs as WorkWorkSubDTO[]}
                  products={subTableData.WorkProducts as WorkProductDTO[]}
                  expenses={subTableData.WorkSubExpenses as WorkWorkSubExpenseDTO[]}
                  onUpdateWorkSub={onUpdateWorkSub}
                  onCreateWorkSub={onCreateWorkSub}
                  onDeleteWorkSub={onDeleteWorkSub}
                  onUpdateMainWorkSubExpense={onUpdateMainWorkSubExpense}
                  onCreateMainWorkSubExpense={onCreateMainWorkSubExpense}
                  onDeleteMainWorkSubExpense={onDeleteMainWorkSubExpense}
                  onUpdateMainWorkProduct={onUpdateMainWorkProduct}
                  onCreateMainWorkProduct={onCreateMainWorkProduct}
                  onDeleteMainWorkProduct={onDeleteMainWorkProduct}
                  lookupData={lookupData}
                />
              </div>

              <div className="bg-white rounded border">
                {/* MainMainWorkPaymentListView for payments */}
                <MainMainWorkPaymentListView
                  workOrderId={workOrder.idWork}
                  payments={subTableData.WorkPayments}
                  idMain={lookupData.idMain}
                  onUpdateMainWorkPayment={onUpdateMainWorkPayment}
                  onCreateMainWorkPayment={onCreateMainWorkPayment}
                  onDeleteMainWorkPayment={onDeleteMainWorkPayment}
                />
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  )
}
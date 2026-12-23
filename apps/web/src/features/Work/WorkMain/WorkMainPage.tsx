//#region web/src/features/Work/WorkMain/WorkMainPage.tsx
/**
 * WorkMainPage component - Container for WorkMain with data management.
 *
 * This component manages all state, data loading, and handlers for the WorkMain view.
 */
//#endregion

import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { AibCardError, AibCardSuccess } from '@/core/AibComponents/AibCard'
import { AibButtonRefresh } from '@/core/AibComponents/AibButton'
import { AibLabel } from '@/core/AibComponents/Aiblabel'
import { Input } from '@/components/ui/input'
import { WorkMain } from './WorkMain'
import {
  updateWorkWork,
  createWorkWork,
  updateWorkWorkSub,
  createWorkWorkSub,
  deleteWorkWorkSub,
  getWorkWorks,
  getWorkMainFinal,
  updateWorkPayment,
  createWorkPayment,
  deleteWorkPayment,
  updateWorkProduct,
  createWorkProduct,
  deleteWorkProduct,
  updateWorkWorkSubExpense,
  createWorkWorkSubExpense,
  deleteWorkWorkSubExpense,
  getWorkWork,
} from '../Work.api'
import type {
  WorkOrderRow,
  LookupData,
  SortOptions,
  ParentViewState,
  WorkOrderDateGroup,
  SubTableData,
} from '../Work.types'
import type { WorkWorkDTO, WorkMainFinalDTO } from '../Work.types'
import {
  loadMainWorkOrders,
  loadLookupData,
  loadSubTableData,
  filterWorkOrders,
  sortWorkOrders,
  createInitialParentViewState,
  groupWorkOrdersByDateWithComMain,
  calculateWorkTotals,
  convertToMainWorkOrderRow,
  resolveDefaultDirectorId,
  resolveDefaultStageId,
  readPersistedWorkFilters,
  writePersistedWorkFilters,
} from '../Work.utils'
import { formatDecimal } from '@/core/lib/Aib.utils'
import { workOrderCache } from './utils/cache'
import { usePollChanges } from './hooks/usePollChanges'
import { useAuthStore } from '@/features/Auth/Auth.store'

export function WorkMainPage() {
  // Current cashier — used as the Director default for newly created orders
  const { user } = useAuthStore()

  const [workOrders, setWorkOrders] = useState<WorkOrderRow[]>([])
  const [workMainFinalData, setWorkMainFinalData] = useState<WorkMainFinalDTO[]>([])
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
  const [cacheHit, setCacheHit] = useState(false)

  const [selectedWorkOrder, setSelectedWorkOrder] = useState<WorkOrderRow | null>(null)
  const [formMode, setFormMode] = useState<'edit' | 'add'>('edit')
  const [formDirty, setFormDirty] = useState(false)
  const [formData, setFormData] = useState<Partial<WorkOrderRow>>({})
  const [formOpen, setFormOpen] = useState(false)

  const [filterOptions, setFilterOptions] = useState<any>(() =>
    readPersistedWorkFilters({ searchTerm: '' })
  )
  const [sortOptions, setSortOptions] = useState<SortOptions>({
    field: 'idWork',
    direction: 'desc',
  })

  const [parentViewState, setParentViewState] = useState<ParentViewState>(createInitialParentViewState())
  const [subTableDataMap, setSubTableDataMap] = useState<Map<number, SubTableData>>(new Map())

  const expandedRef = useRef<Set<number>>(new Set())
  const [expandedWorkOrders, setExpandedWorkOrders] = useState<Set<number>>(new Set())

  useEffect(() => {
    loadInitialData()
  }, [])

  const loadInitialData = async (forceRefresh: boolean = false) => {
    try {
      setLoading(true)
      setError(null)

      const [workOrdersResult, lookupDataResult, workMainFinalResult] = await Promise.all([
        loadMainWorkOrders(),
        loadLookupData(),
        getWorkMainFinal(),
      ])

      console.log('[WorkMainPage] Data loaded - descriptions:', lookupDataResult.descriptions?.length, 'items')
      console.log('[WorkMainPage] First 3 descriptions:', lookupDataResult.descriptions?.slice(0, 3))

      setWorkOrders(workOrdersResult)
      setLookupData(lookupDataResult)
      setWorkMainFinalData(workMainFinalResult)

      workOrderCache.setWorkOrders(workOrdersResult)
      workOrderCache.setLookupData(lookupDataResult)
    } catch (error) {
      console.error('Error loading initial data:', error)
      setError('Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  const handleFilterChange = (field: string, value: any) => {
    setFilterOptions((prev) => {
      const next = { ...prev, [field]: value ?? null }
      writePersistedWorkFilters(next)
      return next
    })
  }

  // Seed the Stage filter with "Active" once the stage lookup arrives, so the page
  // opens on the working set instead of every stage. Runs a single time and only when
  // the filter is still untouched — a manual pick (including "All") is never overridden.
  const stageFilterSeededRef = useRef(false)
  useEffect(() => {
    if (stageFilterSeededRef.current) return
    if (!lookupData.stages.length) return
    stageFilterSeededRef.current = true
    const activeStageId = resolveDefaultStageId(lookupData.stages)
    setFilterOptions((prev) => (prev.stageFilter === undefined ? { ...prev, stageFilter: activeStageId } : prev))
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
    setFilterOptions((prev) => (prev.directorFilter === undefined ? { ...prev, directorFilter: cashierId } : prev))
  }, [lookupData.directors, user?.idCashier])

  const handleSortChange = (field: keyof WorkOrderRow) => {
    setSortOptions((prev) => ({
      field,
      direction: prev.field === field && prev.direction === 'asc' ? 'desc' : 'asc',
    }))
  }

  const handleEditWorkOrder = (order: WorkOrderRow) => {
    setFormMode('edit')
    setFormData({ ...order })
    setFormDirty(false)
    setSelectedWorkOrder(order)
    setFormOpen(true)
  }

  const handleDeleteWorkOrder = async (id: number) => {
    if (!confirm('Are you sure you want to delete this work order?')) {
      return
    }

    try {
      setSaving(true)
      setError(null)
      setSuccess(false)

      setWorkOrders((prev) => prev.filter((order) => order.idWork !== id))
      workOrderCache.invalidateWorkOrders()
      workOrderCache.invalidateWorkOrderSubTable(id)

      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (error) {
      console.error('Error deleting work order:', error)
      setError('Failed to delete work order')
    } finally {
      setSaving(false)
    }
  }

  const saveTimersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map())

  const handleInlineSave = async (id: number, data: any) => {
    const existingTimer = saveTimersRef.current.get(id)
    if (existingTimer) {
      clearTimeout(existingTimer)
    }

    setWorkOrders((prev) =>
      prev.map((order) =>
        order.idWork === id
          ? { ...order, ...data }
          : order
      )
    )

    const timer = setTimeout(async () => {
      try {
        setSaving(true)
        setError(null)
        setSuccess(false)

        const updatedOrder = await updateWorkWork(id, data)

        setWorkOrders((prev) =>
          prev.map((order) =>
            order.idWork === id
              ? { ...order, ...updatedOrder }
              : order
          )
        )
        workOrderCache.invalidateWorkOrders()

        setSuccess(true)
        setTimeout(() => setSuccess(false), 3000)
      } catch (error) {
        console.error('Error saving work order:', error)
        setError('Failed to save work order')
        loadInitialData(true)
      } finally {
        setSaving(false)
        saveTimersRef.current.delete(id)
      }
    }, 500)

    saveTimersRef.current.set(id, timer)
  }

  const handleAddNewOrder = async (parentId: number, data?: Partial<WorkOrderRow>) => {
    if (data) {
      try {
        setSaving(true)
        setError(null)
        
        const defaultStatus = lookupData.statuses[0]?.idStatus || 1
        // New orders start on the "Active" stage (falls back to the first stage, then 1)
        const defaultStage = resolveDefaultStageId(lookupData.stages)
        const defaultCustomer = lookupData.workCustomers[0]?.idCustomer || 1002
        // Director defaults to the current cashier (falls back to the account director, then Shop)
        const defaultDirector = resolveDefaultDirectorId(user, lookupData)
        
        const workOrderData = {
          idd: (data as any).idd ?? (data as any).idDate ?? parentId,
          idLogin: data.idLogin || 1,
          idCustomer: data.idCustomer || defaultCustomer,
          idProducer: data.idProducer || 11,
          idDirector: data.idDirector || defaultDirector,
          idExecutor: data.idExecutor || 10,
          idHelper: data.idHelper || 10,
          idStatus: data.idStatus || defaultStatus,
          idStage: data.idStage || defaultStage,
          workAmount: data.workAmount || 0,
          discount: data.discount || 0,
          cashIN: data.cashIN || 0,
          workPaid: data.workPaid || 0,
          vatAmount: data.vatAmount || 0,
          prodAmount: data.prodAmount || 0,
          work_Exp: data.work_Exp || 0,
          work_ExpPaid: data.work_ExpPaid || 0,
          lock: data.lock || 0,
          dateOrder: data.dateOrder || 0,
          timeOrder: data.timeOrder || 0,
          pending: data.pending || 0,
          pay: data.pay || 0,
        }
        
        const created = await createWorkWork(workOrderData)
        
        if (created) {
          workOrderCache.invalidateWorkOrders()
          workOrderCache.invalidateSubTableData()
          await loadInitialData(true)
          setSuccess(true)
          setTimeout(() => setSuccess(false), 3000)
        }
      } catch (error) {
        setError(error instanceof Error ? error.message : 'Failed to create work order')
        console.error('Error creating work order:', error)
      } finally {
        setSaving(false)
      }
    }
  }

  const handleRefresh = () => {
    loadInitialData(true)
  }

  // ── Lazy loading for expanded work orders ──────────────────────────────────────────

  const handleToggleExpand = useCallback(async (workOrderId: number, expanded: boolean) => {
    const newExpanded = new Set(expandedRef.current)
    if (expanded) {
      newExpanded.add(workOrderId)
      try {
        const data = await loadSubTableData(workOrderId)
        setSubTableDataMap(prev => {
          const next = new Map(prev)
          next.set(workOrderId, data)
          return next
        })
      } catch (err) {
        console.error(`Error loading sub-table data for work order ${workOrderId}:`, err)
      }
    } else {
      newExpanded.delete(workOrderId)
    }
    expandedRef.current = newExpanded
    setExpandedWorkOrders(newExpanded)
  }, [])

  const refreshExpandedSubTables = useCallback(async () => {
    const expandedIds = Array.from(expandedRef.current)
    if (expandedIds.length === 0) return

    const results = await Promise.allSettled(
      expandedIds.map(id => loadSubTableData(id))
    )

    setSubTableDataMap(prev => {
      const next = new Map(prev)
      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          next.set(expandedIds[index], result.value)
        }
      })
      return next
    })
  }, [])

  // ── Polling for changes ────────────────────────────────────────────────────────────

  usePollChanges({
    intervalMs: 10000,
    onChangesDetected: useCallback((changedOrders: WorkWorkDTO[]) => {
      setWorkOrders(prev => {
        const updated = [...prev]
        for (const changed of changedOrders) {
          const idx = updated.findIndex(o => o.idWork === changed.idWork)
          if (idx >= 0) {
            updated[idx] = { ...updated[idx], ...changed }
          }
        }
        return updated
      })
      refreshExpandedSubTables()
    }, [refreshExpandedSubTables]),
    enabled: true,
  })

  // ── Sub-item CRUD Handlers ───────────────────────────────────────────────────────────

  const handleUpdateWorkSub = async (id: number, data: any) => {
    try {
      setSaving(true)
      setError(null)
      const workSubData = {
        idCategory: data.idCategory,
        description: data.description,
        qty: data.qty,
        rate: data.rate,
        amount: data.amount,
        discount: data.discount,
        pAmount: data.pAmount,
        vat: data.vat,
        vAmountSub: data.vAmountSub,
      }
      const updated = await updateWorkWorkSub(id, workSubData)
      if (updated) {
        workOrderCache.invalidateSubTableData()
        await refreshExpandedSubTables()
        setSuccess(true)
        setTimeout(() => setSuccess(false), 3000)
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to update work sub')
      console.error('Error updating work sub:', error)
    } finally {
      setSaving(false)
    }
  }

  const handleCreateWorkSub = async (data: any) => {
    try {
      setSaving(true)
      setError(null)
      const workSubData = {
        idWork: data.idWork || selectedWorkOrder?.idWork,
        idCategory: data.idCategory,
        description: data.description,
        qty: data.qty,
        rate: data.rate,
        amount: data.amount,
        discount: data.discount,
        pAmount: data.pAmount,
        vat: data.vat,
        vAmountSub: data.vAmountSub,
      }
      const created = await createWorkWorkSub(workSubData)
      if (created) {
        workOrderCache.invalidateSubTableData()
        await refreshExpandedSubTables()
        setSuccess(true)
        setTimeout(() => setSuccess(false), 3000)
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to create work sub')
      console.error('Error creating work sub:', error)
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteWorkSub = async (id: number) => {
    try {
      setSaving(true)
      setError(null)
      const deleted = await deleteWorkWorkSub(id)
      if (deleted) {
        workOrderCache.invalidateSubTableData()
        await refreshExpandedSubTables()
        setSuccess(true)
        setTimeout(() => setSuccess(false), 3000)
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to delete work sub')
      console.error('Error deleting work sub:', error)
    } finally {
      setSaving(false)
    }
  }

  const handleUpdateMainWorkProduct = async (id: number, data: any) => {
    try {
      setSaving(true)
      setError(null)
      const updated = await updateWorkProduct(id, data)
      if (updated) {
        workOrderCache.invalidateSubTableData()
        await refreshExpandedSubTables()
        setSuccess(true)
        setTimeout(() => setSuccess(false), 3000)
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to update work product')
      console.error('Error updating work product:', error)
    } finally {
      setSaving(false)
    }
  }

  const handleCreateMainWorkProduct = async (data: any) => {
    try {
      setSaving(true)
      setError(null)
      const created = await createWorkProduct(data)
      if (created) {
        workOrderCache.invalidateSubTableData()
        await refreshExpandedSubTables()
        setSuccess(true)
        setTimeout(() => setSuccess(false), 3000)
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to create work product')
      console.error('Error creating work product:', error)
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteMainWorkProduct = async (id: number) => {
    try {
      setSaving(true)
      setError(null)
      const deleted = await deleteWorkProduct(id)
      if (deleted) {
        workOrderCache.invalidateSubTableData()
        await refreshExpandedSubTables()
        setSuccess(true)
        setTimeout(() => setSuccess(false), 3000)
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to delete work product')
      console.error('Error deleting work product:', error)
    } finally {
      setSaving(false)
    }
  }

  const handleUpdateMainWorkPayment = async (id: number, data: any) => {
    try {
      setSaving(true)
      setError(null)
      const paymentData = {
        idWork: data.idWork,
        idPaid: data.idPaid,
        paymentType: data.paymentType,
        description: data.description,
        cashIN: data.cashIN,
        paid: data.paid,
      }
      const updated = await updateWorkPayment(id, paymentData)
      if (updated) {
        workOrderCache.invalidateSubTableData()
        await refreshExpandedSubTables()
        setSuccess(true)
        setTimeout(() => setSuccess(false), 3000)
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to update work payment')
      console.error('Error updating work payment:', error)
    } finally {
      setSaving(false)
    }
  }

  const handleCreateMainWorkPayment = async (data: any) => {
    try {
      setSaving(true)
      setError(null)
      
      const idWork = data.idWork !== undefined && data.idWork !== 0 ? data.idWork : selectedWorkOrder?.idWork
      
      if (!idWork) {
        setError('Cannot create payment: no work order selected')
        setSaving(false)
        return
      }
      
      const paymentData = {
        idWork,
        idd: data.idd ?? data.idPaid,
        idPaid: data.idPaid,
        paymentType: data.paymentType,
        description: data.description,
        cashIN: data.cashIN,
        paid: data.paid,
      }
      const created = await createWorkPayment(paymentData)
      if (created) {
        workOrderCache.invalidateSubTableData()
        await refreshExpandedSubTables()
        setSuccess(true)
        setTimeout(() => setSuccess(false), 3000)
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to create work payment')
      console.error('Error creating work payment:', error)
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteMainWorkPayment = async (id: number) => {
    try {
      setSaving(true)
      setError(null)
      const deleted = await deleteWorkPayment(id)
      if (deleted) {
        workOrderCache.invalidateSubTableData()
        await refreshExpandedSubTables()
        setSuccess(true)
        setTimeout(() => setSuccess(false), 3000)
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to delete work payment')
      console.error('Error deleting work payment:', error)
    } finally {
      setSaving(false)
    }
  }

  // ── Work Sub Expense CRUD Handlers ───────────────────────────────────────────────────────

  const handleUpdateMainWorkSubExpense = async (id: number, data: any) => {
    try {
      setSaving(true)
      setError(null)
      const expenseData = {
        idSupplier: data.idSupplier,
        expDescription: data.expDescription,
        work_Exp: data.work_Exp,
        work_ExpPaid: data.work_ExpPaid,
      }
      const updated = await updateWorkWorkSubExpense(id, expenseData)
      if (updated) {
        workOrderCache.invalidateSubTableData()
        await refreshExpandedSubTables()
        setSuccess(true)
        setTimeout(() => setSuccess(false), 3000)
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to update work sub expense')
      console.error('Error updating work sub expense:', error)
    } finally {
      setSaving(false)
    }
  }

  const handleCreateMainWorkSubExpense = async (data: any) => {
    try {
      setSaving(true)
      setError(null)
      const created = await createWorkWorkSubExpense(data)
      if (created) {
        workOrderCache.invalidateSubTableData()
        await refreshExpandedSubTables()
        setSuccess(true)
        setTimeout(() => setSuccess(false), 3000)
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to create work sub expense')
      console.error('Error creating work sub expense:', error)
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteMainWorkSubExpense = async (id: number) => {
    try {
      setSaving(true)
      setError(null)
      const deleted = await deleteWorkWorkSubExpense(id)
      if (deleted) {
        workOrderCache.invalidateSubTableData()
        await refreshExpandedSubTables()
        setSuccess(true)
        setTimeout(() => setSuccess(false), 3000)
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to delete work sub expense')
      console.error('Error deleting work sub expense:', error)
    } finally {
      setSaving(false)
    }
  }

  const filteredWorkOrders = useMemo(() => {
    return filterWorkOrders(workOrders, filterOptions, lookupData)
  }, [workOrders, filterOptions, lookupData])

  const sortedWorkOrders = useMemo(() => {
    return sortWorkOrders(filteredWorkOrders, sortOptions)
  }, [filteredWorkOrders, sortOptions])

  const totals = useMemo(() => {
    return calculateWorkTotals(sortedWorkOrders)
  }, [sortedWorkOrders])

  const dateGroups = useMemo(() => {
    return groupWorkOrdersByDateWithComMain(sortedWorkOrders, lookupData.idMain, workMainFinalData)
  }, [sortedWorkOrders, lookupData.idMain, workMainFinalData])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    )
  }
  return (
    <div className="container mx-auto p-3 space-y-6 bg-gray-50">
      
      {/* AibCard for  Error */}
      {error && <AibCardError error={error} />}
      {/* AibCard for  Success */}
      {success && <AibCardSuccess message="Operation completed successfully" />}
      {/* Card for  Work Orders */}
      <Card className="flex-1">
        <CardContent className="pt-1   justify-center items-center ">
        <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Work Orders (Main)</h1>
          {cacheHit && (
            <p className="text-sm text-green-600 mt-1 flex items-center gap-1">
              <span className="inline-block w-2 h-2 bg-green-500 rounded-full"></span>
              Loaded from cache
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {/* AibButton for  Refresh */}
          <AibButtonRefresh onClick={handleRefresh} loading={loading} additionalDisabled={saving} />
        </div>
        </div>
          <div className="flex justify-center items-center gap-2 ">
            <div>
              {/* AibLabel for  Search */}
              <AibLabel htmlFor="search">Search</AibLabel>
              {/* Input for  Search */}
              <Input
                id="search"
                type="text"
                placeholder="Search work orders..."
                value={filterOptions.searchTerm}
                onChange={(e) => handleFilterChange('searchTerm', e.target.value)}
              />
              
            </div>

            <div>
              {/* AibLabel for  Status */}
              <AibLabel htmlFor="statusFilter">Status</AibLabel>
              {/* Select for Status Filter */}
              <select
                id="statusFilter"
                title="Filter by status"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={filterOptions.statusFilter || ''}
                onChange={(e) => handleFilterChange('statusFilter', e.target.value ? Number(e.target.value) : undefined)}
              >
                <option value="">All Statuses</option>
                {lookupData.statuses.map((status) => (
                  <option key={status.idStatus} value={status.idStatus}>
                    {status.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              {/* AibLabel for  Stage */}
              <AibLabel htmlFor="stageFilter">Stage</AibLabel>
              {/* Select for Stage Filter */}
              <select
                id="stageFilter"
                title="Filter by stage"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={filterOptions.stageFilter || ''}
                onChange={(e) => handleFilterChange('stageFilter', e.target.value ? Number(e.target.value) : undefined)}
              >
                <option value="">All Stages</option>
                {lookupData.stages.map((stage) => (
                  <option key={stage.idStage} value={stage.idStage}>
                    {stage.label}
                  </option>
                ))}
              </select>
          </div>
          </div>
        </CardContent>
        
        <CardContent className="pt-0 px-0 pb-0">
          {/* WorkMain for work order list */}
          <WorkMain
            dateGroups={dateGroups}
            loading={loading}
            parentViewState={parentViewState}
            setParentViewState={(state) => setParentViewState((prev) => ({ ...prev, ...state }))}
            sortOptions={sortOptions}
            onSortChange={handleSortChange}
            onEdit={handleEditWorkOrder}
            onDelete={handleDeleteWorkOrder}
            onSave={handleInlineSave}
            onCancel={() => {}}
            onAddNewOrder={handleAddNewOrder}
            lookupData={lookupData}
            subTableDataMap={subTableDataMap}
            expandedWorkOrders={expandedWorkOrders}
            onToggleExpand={handleToggleExpand}
            onUpdateWorkSub={handleUpdateWorkSub}
            onCreateWorkSub={handleCreateWorkSub}
            onDeleteWorkSub={handleDeleteWorkSub}
            onUpdateMainWorkSubExpense={handleUpdateMainWorkSubExpense}
            onCreateMainWorkSubExpense={handleCreateMainWorkSubExpense}
            onDeleteMainWorkSubExpense={handleDeleteMainWorkSubExpense}
            onUpdateMainWorkProduct={handleUpdateMainWorkProduct}
            onCreateMainWorkProduct={handleCreateMainWorkProduct}
            onDeleteMainWorkProduct={handleDeleteMainWorkProduct}
            onUpdateMainWorkPayment={handleUpdateMainWorkPayment}
            onCreateMainWorkPayment={handleCreateMainWorkPayment}
            onDeleteMainWorkPayment={handleDeleteMainWorkPayment}
          />
        </CardContent>
      </Card> 
       
    </div>
  )
}

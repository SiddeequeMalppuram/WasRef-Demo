//#region apps/web/src/features/Total/TotalDayDetail/TotalWork/TotalWorkSheet.tsx
/**
 * WorkOrderDetailModal � Sheet-based drill-down for a single Work_Work order.
 *
 * Opens from the right, shows an editable summary section (key header fields)
 * and a sub-items table with expandable Expense/Product rows.
 * Sub-item editing via WorkSubEditSheet. Expense/Product CRUD inline in expanded rows.
 */
//#endregion

import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import { Pencil, Plus, Trash2, Check, X } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import { getWorkOrderDetail, updateWorkOrder } from './TotalWork.api'
import {
  WORK_SUB_COLUMNS,
  type WorkOrderDetailDTO,
  type WorkOrderSummaryDTO,
  type WorkSubDetailDTO,
  type WorkPaymentDTO,
  type UpdateWorkOrderInput,
  type UpdateWorkSubInput,
} from './TotalWork.types'
import { formatNumber } from '../../Total.utils'
import { getWorkStatuses, getWorkStages, getWorkCategories, getWorkDescriptions } from '../../../Work/Work.api'
import type { WorkStatusDTO, WorkStageDTO, WorkCategoryDTO, WorkDescriptionDTO } from '../../../Work/Work.types'
import { getComCustomers } from '../../../Com/Customer/Customer.api'
import type { ComCustomerDTO } from '../../../Com/Customer/Customer.types'
import { getComResources } from '../../../Com/Resources/Resources.api'
import type { ComResourceDTO } from '../../../Com/Resources/Resources.types'
import { AibInput } from '@/core/AibComponents/AibInput'
import { AibCombobox, AibComboboxIDD } from '@/core/AibComponents/AibCombobox'
import type { AibComboboxIDDOption } from '@/core/AibComponents/AibCombobox'
import {
  AibSelect,
  AibSelectTrigger,
  AibSelectValue,
  AibSelectContent,
  AibSelectItem,
} from '@/core/AibComponents/AibSelect'
import { WorkSubEditSheet } from './TotalWorkSub/TotalWorkSubSheet'
import {
  getWorkPayments,
  createWorkPayment,
  updateWorkPayment,
  deleteWorkPayment,
} from './TotalWork.api'

// -- Props ------

interface WorkOrderDetailModalProps {
  isOpen: boolean
  onClose: () => void
  idWork: number | null
}

// -- Field Definitions ------

/**
 * Editable numeric fields with their labels and DTO keys.
 * These map 1:1 to UpdateWorkOrderInput fields.
 */
const EDITABLE_NUMERIC_FIELDS: { key: keyof UpdateWorkOrderInput; label: string }[] = [
  { key: 'tam', label: 'Amount' },
  { key: 'discount', label: 'Discount' },
  { key: 'paid', label: 'Paid' },
  { key: 'vAmount', label: 'VAT' },
  { key: 'pAmount', label: 'Cost' },
  { key: 'workExp', label: 'Exp' },
  { key: 'workExpPaid', label: 'Exp Paid' },
]

/**
 * Display-only fields shown as static text.
 * These are system-generated or require complex lookups (Customer, Producer, Director).
 */
  const DISPLAY_FIELDS: { key: keyof WorkOrderSummaryDTO; label: string }[] = []

// -- Form State Type ------

interface FormState {
  idWork: string
  idd: number
  idCustomer: number
  customerName: string
  idProducer: number
  producerName: string
  idDirector: number
  directorName: string
  idExecutor: number
  executorName: string
  iddFormatted: string
  dateOrderFormatted: string
  idStatus: number
  idStage: number
  tam: string
  discount: string
  paid: string
  vAmount: string
  pAmount: string
  workExp: string
  workExpPaid: string
  finalized: boolean
}

/** Convert a WorkOrderSummaryDTO to initial form state. */
function detailToForm(wo: WorkOrderSummaryDTO): FormState {
  return {
    idWork: String(wo.idWork),
    idd: wo.idDate,
    idCustomer: wo.idCustomer,
    customerName: wo.customerName,
    idProducer: wo.idProducer,
    producerName: wo.producerName,
    idDirector: wo.idDirector,
    directorName: wo.directorName,
    idExecutor: wo.idExecutor,
    executorName: wo.executorName,
    iddFormatted: wo.idDateFormatted,
    dateOrderFormatted: wo.dateOrderFormatted,
    idStatus: wo.idStatus,
    idStage: wo.idStage,
    tam: String(wo.workAmount),
    discount: String(wo.discount),
    paid: String(wo.workPaid),
    vAmount: String(wo.vatAmount),
    pAmount: String(wo.prodAmount),
    workExp: String(wo.workExp),
    workExpPaid: String(wo.workExpPaid),
    finalized: wo.finalized !== 0,
  }
}

/** Build UpdateWorkOrderInput from form state + original values (dirty-only). */
function buildPatch(form: FormState, original: WorkOrderSummaryDTO): UpdateWorkOrderInput | null {
  const patch: UpdateWorkOrderInput = {}

  if (form.idStatus !== original.idStatus) patch.idStatus = form.idStatus
  if (form.idStage !== original.idStage) patch.idStage = form.idStage

  const numericFields: { key: keyof FormState; origKey: keyof WorkOrderSummaryDTO; patchKey: keyof UpdateWorkOrderInput }[] = [
    { key: 'tam', origKey: 'workAmount', patchKey: 'workAmount' },
    { key: 'discount', origKey: 'discount', patchKey: 'discount' },
    { key: 'paid', origKey: 'workPaid', patchKey: 'workPaid' },
    { key: 'vAmount', origKey: 'vatAmount', patchKey: 'vatAmount' },
    { key: 'pAmount', origKey: 'prodAmount', patchKey: 'prodAmount' },
    { key: 'workExp', origKey: 'workExp', patchKey: 'workExp' },
    { key: 'workExpPaid', origKey: 'workExpPaid', patchKey: 'workExpPaid' },
  ]

  for (const { key, origKey, patchKey } of numericFields) {
    const parsed = parseFloat(form[key] as string)
    if (Number.isNaN(parsed)) return null // validation failed
    if (parsed !== original[origKey]) patch[patchKey] = parsed
  }

  const newFinalized = form.finalized ? 1 : 0
  if (newFinalized !== original.finalized) patch.finalized = newFinalized

  return patch
}

// -- Component ------

export function WorkOrderDetailModal({
  isOpen,
  onClose,
  idWork,
}: WorkOrderDetailModalProps) {
  const [detail, setDetail] = useState<WorkOrderDetailDTO | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Form state
  const [form, setForm] = useState<FormState | null>(null)
  const [original, setOriginal] = useState<WorkOrderSummaryDTO | null>(null)

  // Save state
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState(false)

  // Lookup data for dropdowns
  const [statuses, setStatuses] = useState<WorkStatusDTO[]>([])
  const [stages, setStages] = useState<WorkStageDTO[]>([])
  const [categories, setCategories] = useState<WorkCategoryDTO[]>([])
  const [descriptions, setDescriptions] = useState<WorkDescriptionDTO[]>([])
  const [customers, setCustomers] = useState<ComCustomerDTO[]>([])
  const [producers, setProducers] = useState<ComResourceDTO[]>([])
  const [directors, setDirectors] = useState<ComResourceDTO[]>([])
  const [executors, setExecutors] = useState<ComResourceDTO[]>([])

  // Sub-item edit sheet state
  const [subEditSheet, setSubEditSheet] = useState<{ isOpen: boolean; sub: WorkSubDetailDTO | null }>({ isOpen: false, sub: null })

  // Payment state
  const [payments, setPayments] = useState<WorkPaymentDTO[]>([])
  const [paymentsLoaded, setPaymentsLoaded] = useState(false)
  const [paymentEditingId, setPaymentEditingId] = useState<number | null>(null)
  const [paymentEditData, setPaymentEditData] = useState<Partial<WorkPaymentDTO>>({})
  const [isAddingPayment, setIsAddingPayment] = useState(false)
  const [newPaymentData, setNewPaymentData] = useState<Partial<WorkPaymentDTO>>({})

  // -- Derived: dirty state ------

  const isDirty = useMemo(() => {
    if (!form || !original) return false
    const patch = buildPatch(form, original)
    return patch !== null && Object.keys(patch).length > 0
  }, [form, original])

  // -- Validation errors ------

  const validationErrors = useMemo(() => {
    if (!form) return {}
    const errors: Record<string, string> = {}
    for (const { key, label } of EDITABLE_NUMERIC_FIELDS) {
      const value = form[key as keyof FormState] as string
      if (value === '') {
        errors[key] = `${label} is required`
      } else if (Number.isNaN(parseFloat(value))) {
        errors[key] = `${label} must be a valid number`
      }
    }
    return errors
  }, [form])

  const hasValidationErrors = Object.keys(validationErrors).length > 0

  // IDD options for AibComboboxIDD
  const iddOptions = useMemo((): AibComboboxIDDOption[] => {
    if (!form) return []
    const s = String(form.idd).padStart(8, '0')
    const year = s.slice(0, 4)
    const month = s.slice(4, 6)
    const day = s.slice(6, 8)
    return [{ value: form.idd, label: `${day}/${month}/${year}` }]
  }, [form?.idd])

  // -- Fetch on open ------

  useEffect(() => {
    if (!isOpen || idWork === null) {
      setDetail(null)
      setForm(null)
      setOriginal(null)
      setError(null)
      setSaveError(null)
      setSaveSuccess(false)
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)
    setSaveError(null)
    setSaveSuccess(false)

    Promise.all([
      getWorkOrderDetail(idWork),
      getWorkStatuses(),
      getWorkStages(),
      getWorkCategories(),
      getWorkDescriptions(),
      getComCustomers({}),
      getComResources({}),
    ])
      .then(([data, statusData, stageData, categoryData, descriptionData, customerData, resourceData]) => {
        if (!cancelled) {
          setDetail(data)
          setForm(detailToForm(data.workOrder))
          setOriginal(data.workOrder)
          setStatuses(statusData)
          setStages(stageData)
          setCategories(categoryData)
          setDescriptions(descriptionData)
          setCustomers(customerData)
          setProducers(resourceData.filter((r) => r.Producer === 1))
          setDirectors(resourceData.filter((r) => r.Director === 1))
          setExecutors(resourceData.filter((r) => r.Executor === 1))
          setLoading(false)
          // Load payments after work order detail is set
          loadPayments(idWork)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load work order detail')
          setLoading(false)
        }
      })

    return () => { cancelled = true }
  }, [isOpen, idWork])

  // -- Retry Handler ------

  const handleRetry = () => {
    if (idWork === null) return
    setLoading(true)
    setError(null)
    Promise.all([
      getWorkOrderDetail(idWork),
      getWorkStatuses(),
      getWorkStages(),
      getWorkCategories(),
      getWorkDescriptions(),
      getComCustomers({}),
      getComResources({}),
    ])
      .then(([data, statusData, stageData, categoryData, descriptionData, customerData, resourceData]) => {
        setDetail(data)
        setForm(detailToForm(data.workOrder))
        setOriginal(data.workOrder)
        setStatuses(statusData)
        setStages(stageData)
        setCategories(categoryData)
        setDescriptions(descriptionData)
        setCustomers(customerData)
        setProducers(resourceData.filter((r) => r.Producer === 1))
        setDirectors(resourceData.filter((r) => r.Director === 1))
        setLoading(false)
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load work order detail')
        setLoading(false)
      })
  }

  // -- Form Handlers ------

  const handleTextChange = useCallback((key: keyof FormState, value: string) => {
    setForm((prev) => prev ? { ...prev, [key]: value } : prev)
  }, [])


  const handleStatusChange = useCallback((value: string) => {
    setForm((prev) => prev ? { ...prev, idStatus: parseInt(value, 10) } : prev)
  }, [])

  const handleStageChange = useCallback((value: string) => {
    setForm((prev) => prev ? { ...prev, idStage: parseInt(value, 10) } : prev)
  }, [])

  const handleFinalizedChange = useCallback((checked: boolean) => {
    setForm((prev) => prev ? { ...prev, finalized: checked } : prev)
  }, [])

  // -- Save Handler ------

  const handleSave = async () => {
    if (!form || !original || idWork === null) return

    const patch = buildPatch(form, original)
    if (!patch || Object.keys(patch).length === 0) return

    setSaving(true)
    setSaveError(null)
    setSaveSuccess(false)

    try {
      const updatedWorkOrder = await updateWorkOrder(idWork, patch)
      // Update local state with the server response
      setOriginal(updatedWorkOrder)
      setForm(detailToForm(updatedWorkOrder))
      // Also update the detail's workOrder so display fields stay in sync
      setDetail((prev) => prev ? { ...prev, workOrder: updatedWorkOrder } : prev)
      setSaveSuccess(true)
      // Auto-clear success message after 3 seconds
      setTimeout(() => setSaveSuccess(false), 3000)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save changes')
    } finally {
      setSaving(false)
    }
  }

  // -- Cancel Handler ------

  const handleCancel = () => {
    if (original) {
      setForm(detailToForm(original))
    }
    setSaveError(null)
    setSaveSuccess(false)
  }

  // -- Sub Edit Sheet Handlers ------

  const handleOpenSubEdit = useCallback((sub: WorkSubDetailDTO) => {
    setSubEditSheet({ isOpen: true, sub })
  }, [])

  const handleCloseSubEdit = useCallback(() => {
    setSubEditSheet({ isOpen: false, sub: null })
  }, [])

  const handleSubSaved = useCallback((updatedSub: WorkSubDetailDTO) => {
    setDetail((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        subItems: prev.subItems.map((s) =>
          s.idWorkSub === updatedSub.idWorkSub ? updatedSub : s
        ),
      }
    })
  }, [])

  // -- Payment Handlers ------

  const loadPayments = useCallback(async (workId: number) => {
    try {
      const data = await getWorkPayments(workId)
      setPayments(data)
      setPaymentsLoaded(true)
    } catch (err) {
      console.error('Failed to load payments:', err)
    }
  }, [])

  const handlePaymentStartEdit = (payment: WorkPaymentDTO) => {
    setPaymentEditingId(payment.idWorkPayment)
    setPaymentEditData({ ...payment })
  }

  const handlePaymentCancelEdit = () => {
    setPaymentEditingId(null)
    setPaymentEditData({})
  }

  const handlePaymentSave = async () => {
    if (paymentEditingId === null) return
    const patch: { idPaid?: number; paymentType?: string | null; description?: string | null; paid?: number } = {}
    if (paymentEditData.idPaid !== undefined) patch.idPaid = paymentEditData.idPaid
    if (paymentEditData.paymentType !== undefined) patch.paymentType = paymentEditData.paymentType
    if (paymentEditData.description !== undefined) patch.description = paymentEditData.description
    if (paymentEditData.paid !== undefined) patch.paid = paymentEditData.paid

    if (Object.keys(patch).length === 0) { handlePaymentCancelEdit(); return }

    try {
      const updated = await updateWorkPayment(paymentEditingId, patch)
      if (updated) {
        setPayments(prev => prev.map(p => p.idWorkPayment === paymentEditingId ? { ...p, ...updated } : p))
      }
      handlePaymentCancelEdit()
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save payment')
    }
  }

  const handlePaymentStartAdd = () => {
    setIsAddingPayment(true)
    setNewPaymentData({ idWork: detail?.workOrder.idWork, idPaid: 0, paymentType: 'Cash', description: '', paid: 0 })
  }

  const handlePaymentCancelAdd = () => {
    setIsAddingPayment(false)
    setNewPaymentData({})
  }

  const handlePaymentSaveNew = async () => {
    if (!detail?.workOrder.idWork) return
    try {
      const created = await createWorkPayment({
        idWork: detail.workOrder.idWork,
        idPaid: newPaymentData.idPaid ?? 0,
        paymentType: newPaymentData.paymentType ?? 'Cash',
        description: newPaymentData.description ?? '',
        paid: newPaymentData.paid ?? 0,
      })
      setPayments(prev => [...prev, created as unknown as WorkPaymentDTO])
      handlePaymentCancelAdd()
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to create payment')
    }
  }

  const handlePaymentDelete = async (payment: WorkPaymentDTO) => {
    if (!confirm('Delete this payment?')) return
    try {
      await deleteWorkPayment(payment.idWorkPayment)
      setPayments(prev => prev.filter(p => p.idWorkPayment !== payment.idWorkPayment))
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to delete payment')
    }
  }

  // -- Render ------

  return (
    <>
    {/* Sheet for  Work Order Detail */}
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent side="right" className="w-full sm:max-w-4xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>
            {detail
              ? `Total Work - #${detail.workOrder.idWork}`
              : 'Work Order Detail'}
          </SheetTitle>
        </SheetHeader>

        {/* -- Loading ------ */}
        {loading && (
          <div className="py-8 text-center text-muted-foreground italic">
            Loading work order�
          </div>
        )}

        {/* -- Error ------ */}
        {error && !loading && (
          <div className="flex flex-col items-center gap-4 py-8">
            <p className="text-destructive text-sm">{error}</p>
            <button
              type="button"
              className="text-sm text-primary underline underline-offset-4 hover:text-primary/80"
              onClick={handleRetry}
            >
              Retry
            </button>
          </div>
        )}

        {/* -- Detail content ------ */}
        {!loading && !error && detail && form && (
          <>
            {/* -- Display-only fields ------ */}
            <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
              {DISPLAY_FIELDS.map(({ key, label }) => {
                const value = detail.workOrder[key]
                return (
                  <div key={key} className="flex justify-between border-b border-border/40 py-1">
                    <span className="text-muted-foreground">{label}</span>
                    <span className="font-medium">{String(value ?? '�')}</span>
                  </div>
                )
                    })}
            </div>

               {/* -- Editable fields ------ */}
               <div className="mt-6">
                 <div className="grid grid-cols-4 gap-x-4 gap-y-3">
                   {/* -- Row 1: Date | Customer | Producer | Director ------ */}
                    <div className="space-y-1">
                      {/* Label for  Date */}
                      <Label htmlFor="wo-idd" className="text-xs text-center w-full block">Date</Label>
                      {/* AibCombobox for  Date */}
                      <AibComboboxIDD
                        value={form.idd}
                        onChange={(val) => setForm(prev => prev ? {...prev, idd: val} : prev)}
                        options={iddOptions}
                        placeholder="Date"
                        className="w-full"
                      />
                    </div>
                   <div className="space-y-1">
                     {/* Label for  Customer */}
                     <Label htmlFor="wo-customer" className="text-xs text-center w-full block">Customer</Label>
                     {/* Select for  Customer */}
                     <Select
                       value={String(form.idCustomer)}
                       onValueChange={(v) => setForm(prev => prev ? {...prev, idCustomer: parseInt(v)} : prev)}
                     >
                       <SelectTrigger id="wo-customer" className="h-8 text-sm bg-white">
                         <SelectValue placeholder="Select customer" />
                       </SelectTrigger>
                       <SelectContent>
                         {customers.map((c) => (
                           <SelectItem key={c.idCustomer} value={String(c.idCustomer)}>
                             {c.firstname} {c.lastname ?? ''}
                           </SelectItem>
                         ))}
                       </SelectContent>
                     </Select>
                   </div>
                   <div className="space-y-1">
                     {/* Label for  Producer */}
                     <Label htmlFor="wo-producer" className="text-xs text-center w-full block">Producer</Label>
                     {/* Select for  Producer */}
                     <Select
                       value={String(form.idProducer)}
                       onValueChange={(v) => setForm(prev => prev ? {...prev, idProducer: parseInt(v)} : prev)}
                     >
                       <SelectTrigger id="wo-producer" className="h-8 text-sm bg-white">
                         <SelectValue placeholder="Select producer" />
                       </SelectTrigger>
                       <SelectContent>
                         {producers.map((r) => (
                           <SelectItem key={r.idResources} value={String(r.idResources)}>
                             {r.resourceName}
                           </SelectItem>
                         ))}
                       </SelectContent>
                     </Select>
                    </div>
                    <div className="space-y-1">
                      {/* Label for  Director */}
                      <Label htmlFor="wo-director" className="text-xs text-center w-full block">Director</Label>
                      {/* Select for  Director */}
                      <Select
                        value={String(form.idDirector)}
                        onValueChange={(v) => setForm(prev => prev ? {...prev, idDirector: parseInt(v)} : prev)}
                      >
                        <SelectTrigger id="wo-director" className="h-8 text-sm bg-white">
                          <SelectValue placeholder="Select director" />
                        </SelectTrigger>
                        <SelectContent>
                          {directors.map((r) => (
                            <SelectItem key={r.idResources} value={String(r.idResources)}>
                              {r.resourceName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      {/* Label for  Executor */}
                      <Label htmlFor="wo-executor" className="text-xs text-center w-full block">Executor</Label>
                      {/* Select for  Executor */}
                      <Select
                        value={String(form.idExecutor ?? 0)}
                        onValueChange={(v) => setForm(prev => prev ? {...prev, idExecutor: parseInt(v)} : prev)}
                      >
                        <SelectTrigger id="wo-executor" className="h-8 text-sm bg-white">
                          <SelectValue placeholder="Select executor" />
                        </SelectTrigger>
                        <SelectContent>
                          {executors.map((r) => (
                            <SelectItem key={r.idResources} value={String(r.idResources)}>
                              {r.resourceName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* -- Row 2: Delivery Date | Status | Stage | Finalized ------ */}
                   <div className="space-y-1">
                     {/* Label for  Delivery Date */}
                     <Label htmlFor="wo-dateOrderFormatted" className="text-xs text-center w-full block">Delivery Date</Label>
                     {/* Input for  Delivery Date */}
                     <Input
                       id="wo-dateOrderFormatted"
                       type="date"
                       className="h-8 text-sm"
                       value={form.dateOrderFormatted}
                       onChange={(e) => handleTextChange('dateOrderFormatted', e.target.value)}
                     />
                   </div>

                   <div className="space-y-1">
                     {/* Label for  Status */}
                     <Label htmlFor="wo-status" className="text-xs text-center w-full block">Status</Label>
                     {/* Select for  Status */}
                     <Select
                       value={String(form.idStatus)}
                       onValueChange={handleStatusChange}
                     >
                        <SelectTrigger id="wo-status" className="h-8 text-sm bg-white">
                         <SelectValue placeholder="Select status" />
                       </SelectTrigger>
                       <SelectContent>
                         {statuses.map((s) => (
                           <SelectItem key={s.idStatus} value={String(s.idStatus)}>
                             {s.label}
                           </SelectItem>
                         ))}
                       </SelectContent>
                     </Select>
                   </div>

                   <div className="space-y-1">
                     {/* Label for  Stage */}
                     <Label htmlFor="wo-stage" className="text-xs text-center w-full block">Stage</Label>
                     {/* Select for  Stage */}
                     <Select
                       value={String(form.idStage)}
                       onValueChange={handleStageChange}
                     >
                        <SelectTrigger id="wo-stage" className="h-8 text-sm bg-white">
                         <SelectValue placeholder="Select stage" />
                       </SelectTrigger>
                       <SelectContent>
                         {stages.map((s) => (
                           <SelectItem key={s.idStage} value={String(s.idStage)}>
                             {s.label}
                           </SelectItem>
                         ))}
                       </SelectContent>
                     </Select>
                   </div>

                   <div className="flex items-end justify-center gap-2 h-full pb-px">
                      <div className="flex items-center gap-2 h-8 px-3 border rounded-md bg-white cursor-pointer" onClick={() => handleFinalizedChange(!form.finalized)}>
                        {/* Checkbox for  Finalized */}
                        <Checkbox
                          checked={form.finalized}
                         onCheckedChange={handleFinalizedChange}
                         id="wo-finalized"
                         className="pointer-events-none"
                       />
                       {/* Label for  Finalized */}
                       <Label htmlFor="wo-finalized" className="text-xs cursor-pointer">Finalized</Label>
                     </div>
                   </div>

                   {/* - Row 3: Amount | Discount | Paid | Credit ------ */}
                   <div className="space-y-1">
                     {/* Label for  Amount */}
                     <Label className="text-xs text-center w-full block">Amount</Label>
                     <div className="h-8 text-sm tabular-nums flex items-center justify-center border border-border rounded bg-white">
                       {formatNumber(Number(form.tam) || 0)}
                     </div>
                   </div>

                   <div className="space-y-1">
                     {/* Label for  Discount */}
                     <Label className="text-xs text-center w-full block">Discount</Label>
                     <div className="h-8 text-sm tabular-nums flex items-center justify-center border border-border rounded bg-white">
                       {formatNumber(Number(form.discount) || 0)}
                     </div>
                   </div>

                   <div className="space-y-1">
                     {/* Label for  Paid */}
                     <Label className="text-xs text-center w-full block">Paid</Label>
                     <div className="h-8 text-sm tabular-nums flex items-center justify-center border border-border rounded bg-white">
                       {formatNumber(Number(form.paid) || 0)}
                     </div>
                   </div>

                   <div className="space-y-1">
                     {/* Label for  Credit */}
                     <Label className="text-xs text-center w-full block">Credit</Label>
                     <div className="h-8 text-sm tabular-nums flex items-center justify-center border border-border rounded bg-white">
                       {formatNumber(
                         (Number(form.tam) || 0) -
                         ((Number(form.discount) || 0) + (Number(form.paid) || 0))
                       )}
                     </div>
                   </div>

                   {/* -- Row 4: Cost | Exp | Exp Paid | VAT ------ */}
                   <div className="space-y-1">
                     {/* Label for  Cost */}
                     <Label className="text-xs text-center w-full block">Cost</Label>
                     <div className="h-8 text-sm tabular-nums flex items-center justify-center border border-border rounded bg-white">
                       {formatNumber(Number(form.pAmount) || 0)}
                     </div>
                   </div>

                   <div className="space-y-1">
                     {/* Label for  Exp */}
                     <Label className="text-xs text-center w-full block">Exp</Label>
                     <div className="h-8 text-sm tabular-nums flex items-center justify-center border border-border rounded bg-white">
                       {formatNumber(Number(form.workExp) || 0)}
                     </div>
                   </div>

                   <div className="space-y-1">
                     {/* Label for  Exp Paid */}
                     <Label className="text-xs text-center w-full block">Exp Paid</Label>
                     <div className="h-8 text-sm tabular-nums flex items-center justify-center border border-border rounded bg-white">
                       {formatNumber(Number(form.workExpPaid) || 0)}
                     </div>
                   </div>

                   <div className="space-y-1">
                     {/* Label for  VAT */}
                     <Label className="text-xs text-center w-full block">VAT</Label>
                     <div className="h-8 text-sm tabular-nums flex items-center justify-center border border-border rounded bg-white">
                       {formatNumber(Number(form.vAmount) || 0)}
                     </div>
                   </div>
                 </div>
                </div>

              {/* -- Action buttons ------ */}
              <div className="mt-4 flex items-center gap-4">
                {/* Button for Save Changes */}
                <Button
                onClick={handleSave}
                disabled={!isDirty || hasValidationErrors || saving}
                size="sm"
              >
                {saving ? 'Saving�' : 'Save Changes'}
               </Button>
               {/* Button for Cancel */}
               <Button
                 variant="outline"
                 onClick={handleCancel}
                disabled={!isDirty || saving}
                size="sm"
              >
                Cancel
              </Button>
              {saveSuccess && (
                <span className="text-sm text-green-600 font-medium">Changes saved</span>
              )}
              {saveError && (
                <span className="text-sm text-destructive font-medium">{saveError}</span>
              )}
            </div>

            {/* -- Payments section ------ */}
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-sm font-semibold">Payments</h3>
                {/* Button for Action */}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 text-xs text-green-600"
                  onClick={handlePaymentStartAdd}
                >
                  {/* Icon for Add */}
                  <Plus className="w-3 h-3 mr-1" /> Add
                </Button>
              </div>

              {payments.length === 0 && !isAddingPayment ? (
                <p className="py-4 text-center text-muted-foreground text-sm">
                  No payments for this work order.
                </p>
              ) : (
                <div className="rounded-md border overflow-x-auto">
                  <table className="text-xs border" style={{ tableLayout: 'fixed', width: '100%' }}>
                    {/* Payments table: Type | Description | Date | Paid | Actions */}
                    <thead>
                      <tr className="bg-muted/40">
                        {/* Table Headers */}
                        <th className="border p-1 text-left" style={{ width: '80px' }}>Type</th>
                        <th className="border p-1 text-left" style={{ width: '120px' }}>Description</th>
                        <th className="border p-1 text-left" style={{ width: '100px' }}>Date</th>
                        <th className="border p-1 text-right" style={{ width: '60px' }}>Paid</th>
                        <th className="border p-1 text-center" style={{ width: '50px' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {/* Inline Add Row */}
                      {isAddingPayment && (
                        <tr className="bg-blue-50">
                          <td className="border p-1">
                            {/* Select for  Payment Type */}
                            <Select
                              value={newPaymentData.paymentType ?? 'Cash'}
                              onValueChange={(val) => setNewPaymentData(prev => ({ ...prev, paymentType: val }))}
                            >
                              <SelectTrigger className="h-6 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Cash">Cash</SelectItem>
                                <SelectItem value="Check">Check</SelectItem>
                                <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                                <SelectItem value="Credit Card">Credit Card</SelectItem>
                                <SelectItem value="Other">Other</SelectItem>
                              </SelectContent>
                            </Select>
                          </td>
                          <td className="border p-1">
                            {/* AibInput for  Description */}
                            <AibInput
                              type="text"
                              className="h-6 text-xs w-full"
                              value={newPaymentData.description ?? ''}
                              onChange={(e) => setNewPaymentData(prev => ({ ...prev, description: e.target.value }))}
                              autoFocus
                            />
                          </td>
                          <td className="border p-1">
                            {/* AibCombobox for  Paid Date */}
                            <AibComboboxIDD
                              value={newPaymentData.idPaid ?? 0}
                              onChange={(val) => setNewPaymentData(prev => ({ ...prev, idPaid: val }))}
                              options={[]}
                              placeholder="Select date�"
                              className="w-full"
                              inputClassName="h-6 text-xs"
                            />
                          </td>
                          <td className="border p-1">
                            {/* Input for Field */}
                            <AibInput
                              type="text"
                              inputMode="decimal"
                              className="h-6 text-xs w-14 text-right"
                              value={String(newPaymentData.paid ?? 0)}
                              onChange={(e) => setNewPaymentData(prev => ({ ...prev, paid: parseFloat(e.target.value) || 0 }))}
                            />
                          </td>
                          <td className="border p-1 text-center">
                            {/* Button for Save */}
                            <Button variant="ghost" size="icon" className="h-5 w-5 text-green-600" onClick={handlePaymentSaveNew}><Check className="w-3 h-3" /></Button>
                            <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handlePaymentCancelAdd}><X className="w-3 h-3" /></Button>
                          </td>
                        </tr>
                      )}
                      {payments.map((payment) => (
                        paymentEditingId === payment.idWorkPayment ? (
                          <tr key={payment.idWorkPayment} className="bg-yellow-50">
                            <td className="border p-1">
                              {/* Select for Field */}
                              <Select
                                value={paymentEditData.paymentType ?? 'Cash'}
                                onValueChange={(val) => setPaymentEditData(prev => ({ ...prev, paymentType: val }))}
                              >
                                <SelectTrigger className="h-6 text-xs">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="Cash">Cash</SelectItem>
                                  <SelectItem value="Check">Check</SelectItem>
                                  <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                                  <SelectItem value="Credit Card">Credit Card</SelectItem>
                                  <SelectItem value="Other">Other</SelectItem>
                                </SelectContent>
                              </Select>
                            </td>
                            <td className="border p-1">
                              {/* Input for Field */}
                              <AibInput
                                type="text"
                                className="h-6 text-xs w-full"
                                value={paymentEditData.description ?? ''}
                                onChange={(e) => setPaymentEditData(prev => ({ ...prev, description: e.target.value }))}
                                autoFocus
                              />
                            </td>
                            <td className="border p-1">
                              <AibComboboxIDD
                                value={paymentEditData.idPaid ?? 0}
                                onChange={(val) => setPaymentEditData(prev => ({ ...prev, idPaid: val }))}
                                options={[]}
                                placeholder="Select date�"
                                className="w-full"
                                inputClassName="h-6 text-xs"
                              />
                            </td>
                            <td className="border p-1">
                              {/* Input for Field */}
                              <AibInput
                                type="text"
                                inputMode="decimal"
                                className="h-6 text-xs w-14 text-right"
                                value={String(paymentEditData.paid ?? 0)}
                                onChange={(e) => setPaymentEditData(prev => ({ ...prev, paid: parseFloat(e.target.value) || 0 }))}
                              />
                            </td>
                            <td className="border p-1 text-center">
                              {/* Button for Save */}
                              <Button variant="ghost" size="icon" className="h-5 w-5 text-green-600" onClick={handlePaymentSave}><Check className="w-3 h-3" /></Button>
                              <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handlePaymentCancelEdit}><X className="w-3 h-3" /></Button>
                            </td>
                          </tr>
                        ) : (
                          <tr key={payment.idWorkPayment} className="hover:bg-muted/10">
                            <td className="border p-1">{payment.paymentType || '�'}</td>
                            <td className="border p-1">{payment.description || '�'}</td>
                            <td className="border p-1 text-xs">{payment.idPaid > 0 ? String(payment.idPaid) : '�'}</td>
                            <td className="border p-1 text-right tabular-nums">{formatNumber(payment.paid)}</td>
                            <td className="border p-1 text-center">
                              {/* Button for Action */}
                              <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => handlePaymentStartEdit(payment)}><Pencil className="w-2.5 h-2.5" /></Button>
                              <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={() => handlePaymentDelete(payment)}><Trash2 className="w-2.5 h-2.5" /></Button>
                            </td>
                          </tr>
                        )
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* -- Sub-items table (read-only, expandable) ------ */}
            {/* Columns: Action | idSub | Category/Description | Amount | Qty | Rate | Exp | ExpPaid | pAmt | Disc | VAT | vAmt | svAmt */}
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-sm font-semibold">Work Sub</h3>
                {/* Button for Action */}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 text-xs text-green-600"
                  onClick={() => {
                    // Open the WorkSubEditSheet with a new (empty) sub
                    setSubEditSheet({ isOpen: true, sub: {
                      idWorkSub: 0,
                      idWork: detail?.workOrder.idWork ?? 0,
                      idCategory: 0,
                      categoryName: '',
                      description: '',
                      qty: 1,
                      rate: 0,
                      amount: 0,
                      discount: 0,
                      pAmount: 0,
                      workExp: 0,
                      workExpPaid: 0,
                      vat: 5,
                      vAmountSub: 0,
                      svAmountSub: 0,
                    }})
                  }}
                >
                  {/* Icon for Add */}
                  <Plus className="w-3 h-3 mr-1" /> Add New
                </Button>
              </div>

              {detail.subItems.length === 0 ? (
                <p className="py-4 text-center text-muted-foreground text-sm">
                  No work sub items for this work order.
                </p>
              ) : (
                <div className="rounded-md border overflow-x-auto">
                  <table className="w-full border-collapse text-xs">
                    <thead className="sticky top-0 z-10 bg-muted/60">
                      <tr>
                        {WORK_SUB_COLUMNS.filter(col => col.key !== 'description').map((col) => (
                          <th
                            key={col.key}
                            className={`border-b border-r p-2 font-medium whitespace-nowrap ${
                              col.key === 'action'
                                ? 'sticky left-0 z-20 bg-muted/60 text-center w-14'
                                : col.align === 'left'
                                ? 'sticky left-0 z-20 bg-muted/60 text-left'
                                : 'text-right'
                            }`}
                          >
                            {col.key === 'categoryName' ? 'Category / Description' : col.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {detail.subItems.map((sub: WorkSubDetailDTO) => {
                        const isNumericKeys: Record<string, boolean> = {
                          idWorkSub: true, amount: true, qty: true, rate: true,
                          workExp: true, workExpPaid: true, pAmount: true,
                          discount: true, vat: true, vAmountSub: true, svAmountSub: true,
                        }

                        return (
                        <Fragment key={sub.idWorkSub}>
                          {/* Main row */}
                          <tr className="hover:bg-muted/20">
                            {WORK_SUB_COLUMNS.filter(col => col.key !== 'description').map((col) => {
                              if (col.key === 'action') {
                                return (
                                  <td key="action" className="border-b border-r p-1 text-center whitespace-nowrap sticky left-0 z-10 bg-background">
                                    {/* Button for Action */}
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-5 w-5"
                                      onClick={(e) => { e.stopPropagation(); handleOpenSubEdit(sub) }}
                                    >
                                      {/* Icon for Edit */}
                                      <Pencil className="h-3 w-3" />
                                    </Button>
                                  </td>
                                )
                              }
                              const value = sub[col.key as keyof WorkSubDetailDTO]
                              const isNumeric = isNumericKeys[col.key]
                              return (
                                <td
                                  key={col.key}
                                  className={`border-b border-r p-1 whitespace-nowrap ${
                                    col.align === 'left'
                                      ? 'sticky left-0 z-10 bg-background text-left'
                                      : 'text-right tabular-nums'
                                  }`}
                                >
                                  <span>
                                    {isNumeric
                                      ? formatNumber(value as number)
                                      : col.key === 'categoryName'
                                        ? <>{sub.categoryName} � {sub.description || '�'}</>
                                        : (value ?? '�')}
                                  </span>
                                </td>
                              )
                            })}
                          </tr>

                        </Fragment>
                      )})}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>

    {/* -- Work Sub Edit Sheet ------ */}
    <WorkSubEditSheet
      isOpen={subEditSheet.isOpen}
      onClose={handleCloseSubEdit}
      sub={subEditSheet.sub}
      categories={categories}
      descriptions={descriptions}
      onSaved={handleSubSaved}
    />
    </>
  )
}

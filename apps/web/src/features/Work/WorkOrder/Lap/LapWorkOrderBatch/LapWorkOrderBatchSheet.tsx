//#region web/src/features/Work/WorkOrder/Lap/LapWorkOrderBatch/LapWorkOrderBatchSheet.tsx
/**
 * LapWorkOrderBatchSheet - keyboard-first continuous batch entry for Work_Work
 * (master) with Work_WorkSub and Work_Payment (details), presented in a side
 * panel. Merges WorkBatchForm (master form) + WorkBatchPage (state/CRUD) and
 * targets the `/api/work-*` endpoints.
 *
 * Flow: fill master -> Alt+S (POST /work-works) -> add subs (Alt+W)
 * and payments (Alt+P) inline -> Alt+N starts the next entry.
 *
 * Enter chain:
 *   Date -> Customer -> Director -> Finalized -> Save (Finalized checkbox)
 *   Status -> Stage -> Finalized
 *
 * Global shortcuts (active while the sheet is open):
 *   Alt+S  save master (POST on new, PATCH when editing an existing one)
 *   Alt+N  new entry (reset master + details, focus Date)
 *   Alt+W  focus Work_WorkSub add row
 *   Alt+P  focus Work_Payment add row
 *   F2     focus Date
 *   F4     focus Director
 *   F8     focus Description combobox
 *   F9     close sheet
 *
 * Hierarchy:
 *   Sheet (right panel, max-w-6xl, scrollable)
 *     ├─ Error / Success  → AibCardError | AibCardSuccess
 *     ├─ Loading          → spinner (lookups not ready)
 *     ├─ Master card      → title + 8 financial tiles + New Entry / Save
 *     │                     Row: Date | Customer | Director | Status | Stage | Finalized
 *     ├─ Sub card         → LapWorkOrderBatchSubTable
 *     └─ Payment card     → LapWorkOrderBatchPaymentTable
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useEffect, useRef, useState, useCallback } from 'react'
import { Save, Plus, RefreshCw } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { AibCardError, AibCardSuccess } from '@/core/AibComponents/AibCard'
import { AibLabel } from '@/core/AibComponents/Aiblabel'
import { AibComboCustomer } from '@/core/AibComponents/AibCombobox'
import type { AibComboCustomerOption } from '@/core/AibComponents/AibCombobox'
import { useAuthStore } from '../../../../Auth'

import type {
  LookupData,
  WorkWorkFormRow,
  WorkWorkSubDTO,
  WorkWorkSubExpenseDTO,
  WorkProductDTO,
  WorkPaymentDTO,
  WorkCategoryDTO,
  WorkDescriptionDTO,
} from '../../../Work.types'
import {
  createWorkWork,
  updateWorkWork,
  getWorkWorkSubs,
  createWorkWorkSub,
  updateWorkWorkSub,
  deleteWorkWorkSub,
  getWorkWorkExpenses,
  createWorkWorkSubExpense,
  updateWorkWorkSubExpense,
  deleteWorkWorkSubExpense,
  getWorkProducts,
  createWorkProduct,
  updateWorkProduct,
  deleteWorkProduct,
  getWorkPayments,
  createWorkPayment,
  updateWorkPayment,
  deleteWorkPayment,
} from '../../../Work.api'
import {
  loadLookupData,
  createDefaultWorkWorkForm,
  buildCreateWorkWorkPayload,
  buildUpdateWorkWorkPayload,
} from '../../../Work.utils'
import { formatDecimal } from '@/core/lib/Aib.utils'
import { LapWorkOrderBatchSubTable, type LapWorkOrderBatchSubTableHandle } from './LapWorkOrderBatchSubTable'
import { LapWorkOrderBatchPaymentTable, type LapWorkOrderBatchPaymentTableHandle } from './LapWorkOrderBatchPaymentTable'

// -------------------------------------------------------------------------------
// -- Constants: empty lookups ---------------------------------------------------
// -------------------------------------------------------------------------------

const EMPTY_LOOKUPS: LookupData = {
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
}

// -------------------------------------------------------------------------------
// -- Props ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

interface LapWorkOrderBatchSheetProps {
  isOpen: boolean
  onClose: () => void
  /** Optional lookups from the parent page (skips internal loading). */
  lookupData?: LookupData
  /** Fired after the master work order is created/updated. */
  onSaved?: (idWork: number) => void
  /** Open customer create sheet (typed name not found). */
  onCreateCustomer?: (firstname: string) => void
  /** Open customer edit sheet (double-click / Alt+E). */
  onEditCustomer?: (customerId: number) => void
  /** Route a created/updated customer to the batch form + refocus combobox. */
  customerSync?: { id: number | null; tick: number }
  /** Fired after a new category is created via the combobox "Create" row. */
  onCategoryCreated?: (category: WorkCategoryDTO) => void
  /** Fired after a new description is created via the combobox "Create" row. */
  onDescriptionCreated?: (description: WorkDescriptionDTO) => void
}

// -------------------------------------------------------------------------------
// -- LapWorkOrderBatchSheet -----------------------------------------------------
// -------------------------------------------------------------------------------

export function LapWorkOrderBatchSheet({ isOpen, onClose, lookupData, onSaved, onCreateCustomer, onEditCustomer, customerSync, onCategoryCreated, onDescriptionCreated }: LapWorkOrderBatchSheetProps) {
  const { user } = useAuthStore()

  // -----------------------------------------------------------------------------
  // -- Local state: lookups / master form / saved details -----------------------
  // -----------------------------------------------------------------------------

  const [internalLookups, setInternalLookups] = useState<LookupData | null>(null)
  const [form, setForm] = useState<WorkWorkFormRow | null>(null)
  const [savedWorkId, setSavedWorkId] = useState<number | null>(null)
  const [workSubs, setWorkSubs] = useState<WorkWorkSubDTO[]>([])
  const [subExpenses, setSubExpenses] = useState<WorkWorkSubExpenseDTO[]>([])
  const [subProducts, setSubProducts] = useState<WorkProductDTO[]>([])
  const [payments, setPayments] = useState<WorkPaymentDTO[]>([])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const effectiveLookups = lookupData ?? internalLookups ?? EMPTY_LOOKUPS

  // -----------------------------------------------------------------------------
  // -- Refs: keyboard navigation ------------------------------------------------
  // -----------------------------------------------------------------------------

  const dateRef = useRef<HTMLSelectElement>(null)
  const customerRef = useRef<HTMLDivElement>(null)
  const directorRef = useRef<HTMLSelectElement>(null)
  const statusRef = useRef<HTMLSelectElement>(null)
  const stageRef = useRef<HTMLSelectElement>(null)
  const finalizedRef = useRef<HTMLInputElement>(null)
  const newEntryRef = useRef<HTMLButtonElement>(null)
  const subTableRef = useRef<LapWorkOrderBatchSubTableHandle>(null)
  const paymentTableRef = useRef<LapWorkOrderBatchPaymentTableHandle>(null)

  const savedWorkIdRef = useRef<number | null>(null)
  savedWorkIdRef.current = savedWorkId

  // -----------------------------------------------------------------------------
  // -- Effect: reset on open ----------------------------------------------------
  // -----------------------------------------------------------------------------

  // Reset only on the closed ? open transition. It must NOT re-run when the
  // parent refreshes its lookupData prop (onSaved ? loadInitialData) — that
  // would wipe savedWorkId/subs/payments mid-entry and break the post-save
  // auto-focus on the sub Category field.
  const wasOpenRef = useRef(false)
  useEffect(() => {
    if (isOpen) {
      if (wasOpenRef.current) return
      wasOpenRef.current = true

      setSavedWorkId(null)
      setWorkSubs([])
      setSubExpenses([])
      setSubProducts([])
      setPayments([])
      setError(null)
      setSuccess(false)

      if (lookupData) {
        setForm(createDefaultWorkWorkForm(user, lookupData))
        setLoading(false)
      } else {
        setLoading(true)
        let cancelled = false
        loadLookupData()
          .then((lookups) => {
            if (cancelled) return
            setInternalLookups(lookups)
            setForm(createDefaultWorkWorkForm(user, lookups))
          })
          .catch((err) => {
            console.error('Error loading LapWorkOrderBatch data:', err)
            if (!cancelled) setError('Failed to load data')
          })
          .finally(() => {
            if (!cancelled) setLoading(false)
          })
        return () => {
          cancelled = true
        }
      }
    } else {
      wasOpenRef.current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])

  // -----------------------------------------------------------------------------
  // -- Effect: initial focus ----------------------------------------------------
  // -----------------------------------------------------------------------------

  // Focus the "New Entry" button once when the sheet opens (after content
  //    renders) so the operator can immediately start / chain an entry. ------
  const didFocusNewEntryRef = useRef(false)
  useEffect(() => {
    if (!isOpen) {
      didFocusNewEntryRef.current = false
      return
    }
    if (didFocusNewEntryRef.current) return
    if (loading || !form) return
    didFocusNewEntryRef.current = true
    const t = setTimeout(() => newEntryRef.current?.focus(), 100)
    return () => clearTimeout(t)
  }, [isOpen, loading, form])

  // -----------------------------------------------------------------------------
  // -- Handlers: shared helpers -------------------------------------------------
  // -----------------------------------------------------------------------------

  const flashSuccess = useCallback(() => {
    setSuccess(true)
    setTimeout(() => setSuccess(false), 3000)
  }, [])

  // Category created in the sub-table: refresh internal lookups (standalone
  // mode without a lookupData prop) and notify the parent (LapWorkOrderModel).
  const handleCategoryCreated = useCallback(async (category: WorkCategoryDTO) => {
    onCategoryCreated?.(category)
    try {
      const refreshed = await loadLookupData()
      setInternalLookups(refreshed)
    } catch (err) {
      console.error('Failed to refresh lookups after category creation:', err)
    }
  }, [onCategoryCreated])

  // Description created in the sub-table: refresh internal lookups (standalone
  // mode without a lookupData prop) and notify the parent (LapWorkOrderModel).
  const handleDescriptionCreated = useCallback(async (description: WorkDescriptionDTO) => {
    onDescriptionCreated?.(description)
    try {
      const refreshed = await loadLookupData()
      setInternalLookups(refreshed)
    } catch (err) {
      console.error('Failed to refresh lookups after description creation:', err)
    }
  }, [onDescriptionCreated])

  const refreshSubs = useCallback(async (idWork: number) => {
    const subs = await getWorkWorkSubs(idWork)
    setWorkSubs(subs)
    // Fetch expenses + products for this work order (per-work, not per-sub).
    const [expenses, products] = await Promise.all([
      getWorkWorkExpenses(idWork),
      getWorkProducts(idWork),
    ])
    setSubExpenses(expenses)
    setSubProducts(products)
  }, [])

  const refreshPayments = useCallback(async (idWork: number) => {
    const pays = await getWorkPayments(idWork)
    setPayments(pays)
  }, [])

  // -----------------------------------------------------------------------------
  // -- Handlers: master save ----------------------------------------------------
  // -----------------------------------------------------------------------------

  const handleSaveMaster = async () => {
    if (!form) return
    try {
      setSaving(true)
      setError(null)
      const existingId = savedWorkIdRef.current
      if (existingId === null) {
        const created = await createWorkWork(buildCreateWorkWorkPayload(form))
        setSavedWorkId(created.idWork)
        setForm((prev) => (prev ? { ...prev, idWork: created.idWork } : prev))
        onSaved?.(created.idWork)
        // Focus sub add-row so the operator can immediately start sub entry
        setTimeout(() => subTableRef.current?.focusAddRow(), 150)
      } else {
        await updateWorkWork(existingId, buildUpdateWorkWorkPayload(form))
        onSaved?.(existingId)
        setTimeout(() => subTableRef.current?.focusAddRow(), 150)
      }
      flashSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save work order')
      console.error('Error saving work order:', err)
    } finally {
      setSaving(false)
    }
  }

  // -----------------------------------------------------------------------------
  // -- Handlers: new entry ------------------------------------------------------
  // -----------------------------------------------------------------------------

  const handleNewEntry = () => {
    setWorkSubs([])
    setSubExpenses([])
    setSubProducts([])
    setPayments([])
    setSavedWorkId(null)
    setError(null)
    setForm(createDefaultWorkWorkForm(user, effectiveLookups))
    setTimeout(() => dateRef.current?.focus(), 50)
  }

  // -----------------------------------------------------------------------------
  // -- Handlers: sub CRUD -------------------------------------------------------
  // -----------------------------------------------------------------------------

  const handleCreateWorkSub = async (data: any) => {
    try {
      setSaving(true)
      setError(null)
      await createWorkWorkSub(data)
      if (savedWorkIdRef.current !== null) {
        await refreshSubs(savedWorkIdRef.current)
      }
      flashSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create work sub')
      console.error('Error creating work sub:', err)
    } finally {
      setSaving(false)
    }
  }

  const handleUpdateWorkSub = async (id: number, data: any) => {
    try {
      setSaving(true)
      setError(null)
      await updateWorkWorkSub(id, data)
      if (savedWorkIdRef.current !== null) {
        await refreshSubs(savedWorkIdRef.current)
      }
      flashSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update work sub')
      console.error('Error updating work sub:', err)
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteWorkSub = async (id: number) => {
    try {
      setSaving(true)
      setError(null)
      await deleteWorkWorkSub(id)
      if (savedWorkIdRef.current !== null) {
        await refreshSubs(savedWorkIdRef.current)
      }
      flashSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete work sub')
      console.error('Error deleting work sub:', err)
    } finally {
      setSaving(false)
    }
  }

  // -----------------------------------------------------------------------------
  // -- Handlers: sub expense CRUD -----------------------------------------------
  // -----------------------------------------------------------------------------

  const handleCreateWorkSubExpense = async (data: any) => {
    try {
      setSaving(true)
      setError(null)
      await createWorkWorkSubExpense(data)
      if (savedWorkIdRef.current !== null) {
        await refreshSubs(savedWorkIdRef.current)
      }
      flashSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create sub expense')
      console.error('Error creating sub expense:', err)
    } finally {
      setSaving(false)
    }
  }

  const handleUpdateWorkSubExpense = async (id: number, data: any) => {
    try {
      setSaving(true)
      setError(null)
      await updateWorkWorkSubExpense(id, data)
      if (savedWorkIdRef.current !== null) {
        await refreshSubs(savedWorkIdRef.current)
      }
      flashSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update sub expense')
      console.error('Error updating sub expense:', err)
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteWorkSubExpense = async (id: number) => {
    try {
      setSaving(true)
      setError(null)
      await deleteWorkWorkSubExpense(id)
      if (savedWorkIdRef.current !== null) {
        await refreshSubs(savedWorkIdRef.current)
      }
      flashSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete sub expense')
      console.error('Error deleting sub expense:', err)
    } finally {
      setSaving(false)
    }
  }

  // -----------------------------------------------------------------------------
  // -- Handlers: product CRUD ---------------------------------------------------
  // -----------------------------------------------------------------------------

  const handleCreateWorkProduct = async (data: any) => {
    try {
      setSaving(true)
      setError(null)
      await createWorkProduct(data)
      if (savedWorkIdRef.current !== null) {
        await refreshSubs(savedWorkIdRef.current)
      }
      flashSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create product')
      console.error('Error creating product:', err)
    } finally {
      setSaving(false)
    }
  }

  const handleUpdateWorkProduct = async (id: number, data: any) => {
    try {
      setSaving(true)
      setError(null)
      await updateWorkProduct(id, data)
      if (savedWorkIdRef.current !== null) {
        await refreshSubs(savedWorkIdRef.current)
      }
      flashSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update product')
      console.error('Error updating product:', err)
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteWorkProduct = async (id: number) => {
    try {
      setSaving(true)
      setError(null)
      await deleteWorkProduct(id)
      if (savedWorkIdRef.current !== null) {
        await refreshSubs(savedWorkIdRef.current)
      }
      flashSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete product')
      console.error('Error deleting product:', err)
    } finally {
      setSaving(false)
    }
  }

  // -----------------------------------------------------------------------------
  // -- Handlers: payment CRUD ---------------------------------------------------
  // -----------------------------------------------------------------------------

  const handleCreateWorkPayment = async (data: any) => {
    try {
      setSaving(true)
      setError(null)
      await createWorkPayment(data)
      if (savedWorkIdRef.current !== null) {
        await refreshPayments(savedWorkIdRef.current)
      }
      flashSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create payment')
      console.error('Error creating payment:', err)
    } finally {
      setSaving(false)
    }
  }

  const handleUpdateWorkPayment = async (id: number, data: any) => {
    try {
      setSaving(true)
      setError(null)
      await updateWorkPayment(id, data)
      if (savedWorkIdRef.current !== null) {
        await refreshPayments(savedWorkIdRef.current)
      }
      flashSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update payment')
      console.error('Error updating payment:', err)
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteWorkPayment = async (id: number) => {
    try {
      setSaving(true)
      setError(null)
      await deleteWorkPayment(id)
      if (savedWorkIdRef.current !== null) {
        await refreshPayments(savedWorkIdRef.current)
      }
      flashSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete payment')
      console.error('Error deleting payment:', err)
    } finally {
      setSaving(false)
    }
  }

  // -----------------------------------------------------------------------------
  // -- Effect: global shortcuts -------------------------------------------------
  // -----------------------------------------------------------------------------

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      // Alt+S: save master
      if (e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault()
        handleSaveMaster()
        return
      }
      // Alt+N: new entry
      if (e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault()
        handleNewEntry()
        return
      }
      // Alt+W: focus sub add row
      if (e.altKey && e.key.toLowerCase() === 'w') {
        e.preventDefault()
        subTableRef.current?.focusAddRow()
        return
      }
      // Alt+P: focus payment add row
      if (e.altKey && e.key.toLowerCase() === 'p') {
        e.preventDefault()
        paymentTableRef.current?.focusAddRow()
        return
      }
      // F2: focus Date
      if (e.key === 'F2') {
        e.preventDefault()
        dateRef.current?.focus()
        return
      }
      // F4: focus Director
      if (e.key === 'F4') {
        e.preventDefault()
        directorRef.current?.focus()
        return
      }
      // F8: focus Description combobox
      if (e.key === 'F8') {
        e.preventDefault()
        subTableRef.current?.focusDesc()
        return
      }
      // F9: close sheet
      if (e.key === 'F9') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, handleSaveMaster, handleNewEntry, effectiveLookups, user])

  // -----------------------------------------------------------------------------
  // -- Derived: customer options ------------------------------------------------
  // -----------------------------------------------------------------------------

  const customerOptions = (() => {
    const base = effectiveLookups.workCustomers.map((c) => ({
      value: c.idCustomer,
      label: c.customerName,
      data: { ...c } as AibComboCustomerOption['data'],
    }))
    if (form?.idCustomer && !base.some((opt) => opt.value === form.idCustomer)) {
      base.push({
        value: form.idCustomer,
        label: `Customer #${form.idCustomer}`,
        data: {
          idCustomer: form.idCustomer,
          customerName: `Customer #${form.idCustomer}`,
          phone1: null,
          phone2: null,
          city: null,
          address: null,
          idDirector: null,
        } as AibComboCustomerOption['data'],
      })
    }
    return base
  })()

  // -----------------------------------------------------------------------------
  // -- Handlers: focus + customer sync ------------------------------------------
  // -----------------------------------------------------------------------------

  const focusCustomer = () => {
    const input = customerRef.current?.querySelector('input') as HTMLInputElement | null
    input?.focus()
    input?.select()
  }

  // Apply a customer created/edited via the customer sheet to the batch form and
  // refocus the combobox. Each parent notification bumps `tick` so edit-only
  // syncs (id unchanged) still re-fire.
  useEffect(() => {
    if (!customerSync || customerSync.tick === 0) return
    if (customerSync.id != null) {
      setForm((prev) => (prev ? { ...prev, idCustomer: customerSync.id! } : prev))
    }
    const t = setTimeout(() => {
      const input = customerRef.current?.querySelector('input') as HTMLInputElement | null
      input?.focus()
      input?.select()
    }, 50)
    return () => clearTimeout(t)

  }, [customerSync])

  const openPicker = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      ;(e.target as HTMLSelectElement).showPicker()
    }
  }

  // -----------------------------------------------------------------------------
  // -- Derived: totals ----------------------------------------------------------
  // -----------------------------------------------------------------------------

  const masterCredit = form ? (form.workAmount || 0) - (form.workPaid || 0) : 0

  const disabledDetails = savedWorkId === null

  // -----------------------------------------------------------------------------
  // -- Derived: cashier resources -----------------------------------------------
  // -----------------------------------------------------------------------------

  const cashierResources = effectiveLookups.allResources.filter((r) => r.Cashier === 1)

  // -----------------------------------------------------------------------------
  // -- Render -------------------------------------------------------------------
  // -----------------------------------------------------------------------------

  return (
    // ========================================================================
    // Sheet for  Work Order Batch Entry (right panel, max-w-6xl)
    // ========================================================================
        <Sheet
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      {/* Sheet for  Work Order Batch Entry (content) */}
      <SheetContent
        side="right"
        className="sm:max-w-6xl overflow-y-auto"
        onOpenAutoFocus={(e) => {
          // Radix auto-focuses the close button (first focusable element) when
          // the sheet opens. Override it so focus lands on the New Entry button
          // (or defers to the effect below if the button isn't rendered yet).
          e.preventDefault()
          if (newEntryRef.current) {
            newEntryRef.current?.focus()
          }
        }}
      >
        {/* Sheet for  Work Order Batch Entry (header) */}
        <SheetHeader>
          {/* Label for  Work Order Batch Entry title */}
          <SheetTitle>Work Order Batch Entry</SheetTitle>
        </SheetHeader>

        {/* ======================================================================== */}
        {/* Status — error / success banner                                          */}
        {/* ======================================================================== */}
        {/* AibCard for  Error */}
        {error && <AibCardError error={error} />}
        {/* AibCard for  Success */}
        {success && <AibCardSuccess message="Saved successfully" />}

        {/* ======================================================================== */}
        {/* Loading — lookup spinner                                                 */}
        {/* ======================================================================== */}
        {loading || !form ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {/* ======================================================================== */}
            {/* Master card — title + financial summary + actions                        */}
            {/* ======================================================================== */}
            {/* Card for  Master */}
            <Card>
              {/* Card for  Master content */}
              <CardContent className="pt-4">
                {/* ======================================================================== */}
                {/* Header — title + 8 tiles + New Entry / Save                              */}
                {/* ======================================================================== */}
                <div className="flex items-center justify-between gap-4">
                  {/* Label for  Work Order heading */}
                  <h3 className="text-lg font-semibold text-gray-800 whitespace-nowrap">
                    Work Order {savedWorkId !== null ? `#${savedWorkId}` : '(new)'}
                  </h3>
                  <div className="grid grid-cols-8 gap-3 text-sm">
                    {/* Card for  Amount summary */}
                    <div className="text-center">
                      {/* Label for  Amount caption */}
                      <div className="text-gray-500 font-medium">Amount</div>
                      {/* Label for  Amount value */}
                      <div className="font-semibold text-gray-900">{formatDecimal(form.workAmount || 0)}</div>
                    </div>
                    {/* Card for  Discount summary */}
                    <div className="text-center">
                      {/* Label for  Discount caption */}
                      <div className="text-gray-500 font-medium">Discount</div>
                      {/* Label for  Discount value */}
                      <div className="text-gray-900">{formatDecimal(form.discount || 0)}</div>
                    </div>
                    {/* Card for  Vat summary */}
                    <div className="text-center">
                      {/* Label for  Vat caption */}
                      <div className="text-gray-500 font-medium">Vat</div>
                      {/* Label for  Vat value */}
                      <div className="text-gray-900">{formatDecimal(form.vatAmount || 0)}</div>
                    </div>
                    {/* Card for  Paid summary */}
                    <div className="text-center">
                      {/* Label for  Paid caption */}
                      <div className="text-gray-500 font-medium">Paid</div>
                      {/* Label for  Paid value */}
                      <div className="text-gray-900">{formatDecimal(form.workPaid || 0)}</div>
                    </div>
                    {/* Card for  Credit summary */}
                    <div className="text-center">
                      {/* Label for  Credit caption */}
                      <div className="text-gray-500 font-medium">Credit</div>
                      {/* Label for  Credit value (red when unpaid, green when settled) */}
                      <div className={`font-semibold ${masterCredit > 0 ? 'text-red-600' : 'text-green-600'}`}>
                        {formatDecimal(masterCredit)}
                      </div>
                    </div>
                    {/* Card for  Product summary */}
                    <div className="text-center">
                      {/* Label for  Product caption */}
                      <div className="text-gray-500 font-medium">Product</div>
                      {/* Label for  Product value */}
                      <div className="text-gray-900">{formatDecimal(form.prodAmount || 0)}</div>
                    </div>
                    {/* Card for  Exp summary */}
                    <div className="text-center">
                      {/* Label for  Exp caption */}
                      <div className="text-gray-500 font-medium">Exp</div>
                      {/* Label for  Exp value */}
                      <div className="text-gray-900">{formatDecimal(form.work_Exp || 0)}</div>
                    </div>
                    {/* Card for  ExpPaid summary */}
                    <div className="text-center">
                      {/* Label for  ExpPaid caption */}
                      <div className="text-gray-500 font-medium">ExpPaid</div>
                      {/* Label for  ExpPaid value */}
                      <div className="text-gray-900">{formatDecimal(form.work_ExpPaid || 0)}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 whitespace-nowrap">
                    {/* Button for New Entry (Alt+N) */}
                    <Button variant="outline" size="sm" onClick={handleNewEntry} title="Alt+N - new entry" ref={newEntryRef}>
                      {/* Icon for Add */}
                      <Plus className="w-3 h-3 mr-1" /> New Entry
                    </Button>
                    {/* Button for Save */}
                    <Button size="sm" onClick={handleSaveMaster} disabled={saving} title="Alt+S - save">
                      {saving ? <RefreshCw className="w-3 h-3 mr-1 animate-spin" /> : <Save className="w-3 h-3 mr-1" />}
                      {savedWorkId !== null ? 'Update' : 'Save'}
                    </Button>
                  </div>
                </div>

                {/* ======================================================================== */}
                {/* Master row — Date | Customer | Director | Status | Stage | Finalized     */}
                {/* ======================================================================== */}
                <div className="mt-3 grid grid-cols-12 gap-2">
                  <div className="col-span-1">
                    {/* AibLabel for  Date */}
                    <AibLabel className="text-xs">Date</AibLabel>
                    {/* Select for  Date */}
                    <select
                      ref={dateRef}
                      value={(form as any).idd ?? (form as any).idDate}
                      onChange={(e) => setForm({ ...form, idd: Number(e.target.value) } as any)}
                      onKeyDown={(e) => {
                        openPicker(e)
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          focusCustomer()
                        }
                      }}
                      className="w-full h-8 text-xs px-1 border border-gray-200 rounded cursor-pointer"
                    >
                      {effectiveLookups.idMain.map((idMain) => {
                        const s = String(idMain.IDDate)
                        return (
                          <option key={idMain.IDDate} value={idMain.IDDate}>
                            {s.slice(6, 8)}/{s.slice(4, 6)}/{s.slice(2, 4)}
                          </option>
                        )
                      })}
                    </select>
                  </div>

                  <div className="col-span-3">
                    {/* AibLabel for  Customer */}
                    <AibLabel className="text-xs">Customer</AibLabel>
                    {/* Card for  Customer field (double-click → edit customer) */}
                    <div ref={customerRef} onDoubleClick={() => form.idCustomer && onEditCustomer?.(form.idCustomer)}>
                      {/* AibCombobox for  Customer */}
                      <AibComboCustomer
                        value={form.idCustomer}
                        onChange={(val) => {
                          const selected = customerOptions.find((c) => c.value === val)
                          setForm({
                            ...form,
                            idCustomer: val,
                            idDirector: selected?.data?.idDirector ?? form.idDirector,
                          })
                        }}
                        options={customerOptions}
                        placeholder="Search customer..."
                        onCreateCustomer={onCreateCustomer}
                        openOnFocus={false}
                        openOnClick={true}
                        onKeyDown={(e) => {
                          if (e.altKey && e.key.toLowerCase() === 'e') {
                            e.preventDefault()
                            if (form.idCustomer) onEditCustomer?.(form.idCustomer)
                          }
                        }}
                        onSelect={() => {
                          directorRef.current?.focus()
                        }}
                        className="w-full"
                      />
                    </div>
                  </div>

                  <div className="col-span-3">
                    {/* AibLabel for  Director */}
                    <AibLabel className="text-xs">Director</AibLabel>
                    {/* Select for  Director */}
                    <select
                      ref={directorRef}
                      value={form.idDirector}
                      onChange={(e) => setForm({ ...form, idDirector: Number(e.target.value) })}
                      onKeyDown={(e) => {
                        openPicker(e)
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          finalizedRef.current?.focus()
                        }
                      }}
                      className="w-full h-8 text-xs px-1 border border-gray-200 rounded cursor-pointer"
                    >
                      {effectiveLookups.directors.map((d) => (
                        <option key={d.idResources} value={d.idResources}>{d.resourceName}</option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-2">
                    {/* AibLabel for  Status */}
                    <AibLabel className="text-xs">Status</AibLabel>
                    {/* Select for  Status */}
                    <select
                      ref={statusRef}
                      value={form.idStatus}
                      onChange={(e) => setForm({ ...form, idStatus: Number(e.target.value) })}
                      onKeyDown={(e) => {
                        openPicker(e)
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          stageRef.current?.focus()
                        }
                      }}
                      className="w-full h-8 text-xs px-1 border border-gray-200 rounded cursor-pointer"
                    >
                      {effectiveLookups.statuses.map((s) => (
                        <option key={s.idStatus} value={s.idStatus}>{s.label}</option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-2">
                    {/* AibLabel for  Stage */}
                    <AibLabel className="text-xs">Stage</AibLabel>
                    {/* Select for  Stage */}
                    <select
                      ref={stageRef}
                      value={form.idStage}
                      onChange={(e) => setForm({ ...form, idStage: Number(e.target.value) })}
                      onKeyDown={(e) => {
                        openPicker(e)
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          finalizedRef.current?.focus()
                        }
                      }}
                      className="w-full h-8 text-xs px-1 border border-gray-200 rounded cursor-pointer"
                    >
                      {effectiveLookups.stages.map((s) => (
                        <option key={s.idStage} value={s.idStage}>{s.label}</option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-1 flex items-end pb-2">
                    {/* Label for  Finalized */}
                    <label className="flex items-center gap-1 text-xs cursor-pointer">
                      {/* Checkbox for  Finalized (Enter saves the master) */}
                      <input
                        ref={finalizedRef}
                        type="checkbox"
                        checked={!!form.finalized}
                        onChange={(e) => setForm({ ...form, finalized: e.target.checked ? 1 : 0 })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            handleSaveMaster()
                          }
                        }}
                        className="w-4 h-4 accent-blue-600 cursor-pointer"
                      />
                      Finalized
                    </label>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* ======================================================================== */}
            {/* Sub card — Work_WorkSub inline table                                     */}
            {/* ======================================================================== */}
            {/* Card for  Sub table */}
            <Card>
              {/* Card for  Sub table content */}
              <CardContent className="pt-4 pl-2 pr-2">
                {/* Card for  Work sub inline table */}
                <LapWorkOrderBatchSubTable
                  ref={subTableRef}
                  workOrderId={savedWorkId ?? 0}
                  idd={form?.idd ?? 0}
                  idPaid={form?.idd ?? 0}
                  workSubs={workSubs}
                  lookupData={effectiveLookups}
                  disabled={disabledDetails}
                  onUpdateWorkSub={handleUpdateWorkSub}
                  onCreateWorkSub={handleCreateWorkSub}
                  onDeleteWorkSub={handleDeleteWorkSub}
                  onDescEnterNoCategory={() => paymentTableRef.current?.focusAddRow()}
                  onCategoryCreated={handleCategoryCreated}
                  onDescriptionCreated={handleDescriptionCreated}
                  expenses={subExpenses}
                  onUpdateWorkSubExpense={handleUpdateWorkSubExpense}
                  onCreateWorkSubExpense={handleCreateWorkSubExpense}
                  onDeleteWorkSubExpense={handleDeleteWorkSubExpense}
                  products={subProducts}
                  onUpdateWorkProduct={handleUpdateWorkProduct}
                  onCreateWorkProduct={handleCreateWorkProduct}
                  onDeleteWorkProduct={handleDeleteWorkProduct}
                />
              </CardContent>
            </Card>

            {/* ======================================================================== */}
            {/* Payment card — Work_Payment inline table                                 */}
            {/* ======================================================================== */}
            {/* Card for  Payment table */}
            <Card>
              {/* Card for  Payment table content */}
              <CardContent className="pt-4 pl-2 pr-2">
                {/* Card for  Work payment inline table */}
                <LapWorkOrderBatchPaymentTable
                  ref={paymentTableRef}
                  workOrderId={savedWorkId ?? 0}
                  payments={payments}
                  idMain={effectiveLookups.idMain}
                  disabled={disabledDetails}
                  defaultIdPaid={user?.idp ?? effectiveLookups.idMain[0]?.IDDate}
                  defaultIdCashier={user?.idCashier ?? 0}
                  cashierResources={cashierResources}
                  onUpdateWorkPayment={handleUpdateWorkPayment}
                  onCreateWorkPayment={handleCreateWorkPayment}
                  onDeleteWorkPayment={handleDeleteWorkPayment}
                  onSaveNewEntry={handleNewEntry}
                />
              </CardContent>
            </Card>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}

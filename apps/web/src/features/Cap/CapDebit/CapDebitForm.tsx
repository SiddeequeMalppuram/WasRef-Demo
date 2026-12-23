//#region apps/web/src/features/Cap/CapDebit/CapDebitForm.tsx
/**
 * CapDebitForm — Master + two inline line-tables for Cap_Debit.
 *
 * Master: IDD / IDPaid / Category / Supplier + Debit + Finalized
 * Lines: DebitExpense (IDD / Cashier / Date Paid / Description / DebitExpense)
 *        + DebitPayment (Payment Type / Schedule Date / Schedule Amount / Cashier /
 *          Date Paid / Description / Paid — mirrors CapCreditPaymentTable; Paid
 *          auto-fills from Schedule Amount while it is 0)
 * Debit Expenses lives in CapDebitExpense/CapDebitExpenseTable.tsx and Debit Payments in
 *   CapDebitPayment/CapDebitPaymentTable.tsx — standalone editable AibTables (add/edit/delete
 *   in place) receiving the saved master id, lookups and reload/changed callbacks as props.
 *   Expenses is hidden behind a "Show Expenses" toggle in the master header (default hidden).
 *
 * Enter chain:
 *   Category → Supplier → Debit (if Supplier found & Debit <> 0 Then Save/Update
 *   else stay on Debit) → Save/Update (= form stays open in Update mode)
 *   (Total = Debit + DebitExpense, read-only)
 *
 * Shortcuts:
 *   Alt+S  save master
 *   Alt+N  new entry
 *   Alt+D / F9 close
 */
//#endregion

import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Plus, RefreshCw, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AibCardError } from '@/core/AibComponents/AibCard'
import { getComSuppliers } from '@/features/Com/Supplier/Supplier.api'
import type { ComSupplierDTO } from '@/features/Com/Supplier/Supplier.types'
import { getComResources } from '@/features/Com/Resources/Resources.api'
import type { ComResourceDTO } from '@/features/Com/Resources/Resources.types'
import { getIDMain } from '@/features/Work/Work.api'
import { useAuthStore } from '@/features/Auth'
import { formatDecimal } from '@/core/lib/Aib.utils'
import { AibDate360, type AibDate } from '@/core/AibFunction/AibDates'
import {
  createCapDebit,
  getCapDebitCategories,
  getCapDebitDetail,
  getCapDebitExpenses,
  getCapDebitPayments,
  updateCapDebit,
} from '@/features/Cap/Cap.api'
import type {
  CapDebitExpenseDetailDTO,
  CapDebitPaymentDetailDTO,
  CapLookup,
  CreateCapDebitInput,
  UpdateCapDebitInput,
} from '@/features/Cap/Cap.types'
import { CapDebitExpenseTable } from './CapDebitExpense/CapDebitExpenseTable'
import { CapDebitPaymentTable } from './CapDebitPayment/CapDebitPaymentTable'

// -- Props --------

interface CapDebitFormProps {
  idd: number
  initialDebitId?: number | null
  onSaved: () => void
  onClose: () => void
}

// -- Helpers --------

function parseNum(v: unknown): number {
  return Number(String(v ?? '').replace(/,/g, '')) || 0
}

// -- Component --------

export function CapDebitForm({ idd, initialDebitId, onSaved, onClose }: CapDebitFormProps) {
  const user = useAuthStore((s) => s.user)

  // Master working dates
  const [workingIdd, setWorkingIdd] = useState<number>(idd)
  const [idPaid, setIdPaid] = useState<number>(idd)
  const [idCashier, setIdCashier] = useState<number>(0)
  const [idCategory, setIdCategory] = useState<number>(0)
  const [idSupplier, setIdSupplier] = useState<number>(0)
  const [debit, setDebit] = useState('0.00')
  const [finalized, setFinalized] = useState(false)
  const [savedDebitId, setSavedDebitId] = useState<number | null>(initialDebitId ?? null)

  // Lines state
  const [expenses, setExpenses] = useState<CapDebitExpenseDetailDTO[]>([])
  const [payments, setPayments] = useState<CapDebitPaymentDetailDTO[]>([])

  // Lookups
  const [suppliers, setSuppliers] = useState<ComSupplierDTO[]>([])
  const [categories, setCategories] = useState<CapLookup[]>([])
  const [cashierResources, setCashierResources] = useState<ComResourceDTO[]>([])
  const [idMainData, setIdMainData] = useState<AibDate[]>([])

  // Schedule Date lookup: existing ID-main dates + future dates
  const scheduleDates = useMemo(() => AibDate360(idMainData), [idMainData])

  // UI state
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Debit Expenses section toggle (default hidden)
  const [expensesOpen, setExpensesOpen] = useState(false)

  // -- Focus helpers for Enter chain: Category → Supplier → Debit → Save/Update --------
  const categoryRef = useRef<HTMLButtonElement>(null)
  const supplierRef = useRef<HTMLButtonElement>(null)
  const debitRef = useRef<HTMLInputElement>(null)
  const saveRef = useRef<HTMLButtonElement>(null)
  const newEntryRef = useRef<HTMLButtonElement>(null)
  const focusCategory = () => categoryRef.current?.focus()
  const focusSupplier = () => supplierRef.current?.focus()
  const focusDebit = () => { debitRef.current?.focus(); debitRef.current?.select() }
  const focusSave = () => saveRef.current?.focus()

  // -- Load lookups + pre-load record if editing --------
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    Promise.all([getComSuppliers({}), getCapDebitCategories(), getComResources(), getIDMain()])
      .then(async ([supplierData, categoryData, resourceData, idMainRes]) => {
        if (cancelled) return
        setSuppliers(supplierData)
        setCategories(categoryData)
        const sortedRes = [...resourceData].sort((a, b) => a.resourceName.localeCompare(b.resourceName))
        setCashierResources(sortedRes.filter((r) => r.Cashier === 1))
        setIdMainData(idMainRes.map((item) => ({ ...item, IDDate: Number(item.IDDate) })) as AibDate[])

        if (initialDebitId) {
          try {
            const record = await getCapDebitDetail(initialDebitId)
            if (cancelled) return
            setSavedDebitId(record.idDebit)
            setWorkingIdd(record.idd)
            setIdPaid(record.idPaid)
            setIdCashier(record.idCashier)
            setIdCategory(record.idCategory ?? 0)
            setIdSupplier(record.idSupplier)
            setDebit(String(record.debit))
            setFinalized(record.finalized !== 0)
            const [expData, payData] = await Promise.all([
              getCapDebitExpenses(record.idDebit),
              getCapDebitPayments(record.idDebit),
            ])
            if (cancelled) return
            setExpenses(expData)
            setPayments(payData)
          } catch (err) {
            if (cancelled) return
            console.error('Failed to load debit for edit:', err)
            setError('Failed to load record for edit')
          }
        } else {
          setIdCashier(user?.idCashier ?? 0)
          setIdPaid(user?.idp ?? workingIdd)
        }
        setLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        console.error('Failed to load debit form lookups:', err)
        setError('Failed to load lookups')
        setLoading(false)
      })
    return () => { cancelled = true }
  }, [idd, initialDebitId])

  // -- Focus Category on Add New (new) vs New Entry on Edit --------
  const didFocusRef = useRef(false)
  useEffect(() => {
    if (didFocusRef.current || loading) return
    didFocusRef.current = true
    const t = setTimeout(() => {
      if (!initialDebitId) focusCategory()
      else newEntryRef.current?.focus()
    }, 100)
    return () => clearTimeout(t)
  }, [loading, initialDebitId])

  // When Model's Add New is clicked while form is already open (initialDebitId -> null), refocus Category
  useEffect(() => {
    if (loading) return
    if (initialDebitId == null && didFocusRef.current) {
      const t = setTimeout(() => focusCategory(), 100)
      return () => clearTimeout(t)
    }
  }, [initialDebitId, loading])

  const refreshLines = async (idDebit: number) => {
    try {
      const [expData, payData] = await Promise.all([getCapDebitExpenses(idDebit), getCapDebitPayments(idDebit)])
      setExpenses(expData)
      setPayments(payData)
    } catch (err) {
      console.error('Failed to refresh debit lines:', err)
    }
  }

  // -- New entry --------
  const handleNewEntry = () => {
    setSavedDebitId(null)
    setIdCategory(0)
    setIdSupplier(0)
    setDebit('0.00')
    setFinalized(false)
    setExpenses([])
    setPayments([])
    setError(null)
    setTimeout(() => focusCategory(), 50)
  }

  // -- Save master --------
  const handleSaveMaster = async () => {
    if (idSupplier === 0) {
      setError('Please select a supplier')
      focusSupplier()
      return
    }
    try {
      setSaving(true)
      setError(null)
      const total = parseNum(debit) + expenses.reduce((s, x) => s + Number(x.debitExpense), 0)
      if (savedDebitId !== null) {
        const patch: UpdateCapDebitInput = {
          idd: workingIdd,
          idPaid,
          idCashier,
          idCategory: idCategory || null,
          idSupplier,
          debit: parseNum(debit),
          total,
          finalized: finalized ? 1 : 0,
        }
        await updateCapDebit(savedDebitId, patch)
        toast.success('Saved successfully')
        onSaved()
      } else {
        const input: CreateCapDebitInput = {
          idd: workingIdd,
          idPaid,
          idLogin: user?.idLogin ?? user?.id ?? 1,
          idCashier,
          idCategory: idCategory || null,
          idSupplier,
          debit: parseNum(debit),
          total,
          finalized: finalized ? 1 : 0,
        }
        const created = await createCapDebit(input)
        setSavedDebitId(created.idDebit)
        toast.success('Saved successfully')
        onSaved()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save debit')
      console.error('Error saving debit:', err)
    } finally {
      setSaving(false)
    }
  }

  // -- Keyboard shortcuts --------
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault()
        handleSaveMaster()
        return
      }
      if (e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault()
        handleNewEntry()
        return
      }
      if ((e.altKey && e.key.toLowerCase() === 'd') || e.key === 'F9') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handleSaveMaster, handleNewEntry])

  const disabledLines = savedDebitId === null

  return (
    <div className="mt-2 mb-2 space-y-3 border-t pt-2 sm:pt-3">
      {/* AibCard for  Error */}
      {error && <AibCardError error={error} />}

      {loading ? (
        <div className="flex items-center justify-center py-8">
          <div className="w-8 h-8 animate-spin border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : (
        <div className="space-y-3">
          {/* Card for  Debit Master */}
          <Card>
            <CardContent className="pt-2 pb-2 sm:pt-3 sm:pb-3">
              <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
                <h3 className="flex flex-wrap items-center gap-2 text-base sm:text-lg">
                  {/* Button for  Show/Hide Expenses */}
                  <Button
                    variant={expensesOpen ? 'default' : 'outline'}
                    size="sm"
                    className="mr-1 h-7 text-xs"
                    onClick={() => setExpensesOpen((v) => !v)}
                    disabled={disabledLines}
                    title={disabledLines ? 'Save the master record first' : 'Toggle expenses section'}
                  >
                    {expensesOpen ? 'Hide Expenses' : 'Show Expenses'}
                  </Button>
                  <span className="inline-flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-blue-600">
                    {/* Label for  IDD */}
                    IDD :
                    {/* Select for  IDDate */}
                    <Select
                      value={workingIdd.toString()}
                      onValueChange={(value) => setWorkingIdd(Number(value))}
                      disabled={saving}
                    >
                      <SelectTrigger className="w-full sm:w-28 lg:w-32 h-7 text-xs">
                        <SelectValue placeholder="IDDate" />
                      </SelectTrigger>
                      <SelectContent className="max-h-72">
                        {idMainData.map((item) => (
                          <SelectItem key={item.IDDate} value={item.IDDate.toString()}>
                            {item.SDate}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {/* Label for  IDC */}
                    IDC :
                    {/* Select for  Cashier */}
                    <Select
                      value={idCashier.toString()}
                      onValueChange={(value) => setIdCashier(Number(value))}
                      disabled={saving}
                    >
                      <SelectTrigger className="w-full sm:w-28 lg:w-32 h-7 text-xs">
                        <SelectValue placeholder="Cashier" />
                      </SelectTrigger>
                      <SelectContent>
                        {cashierResources.map((r) => (
                          <SelectItem key={r.idResources} value={r.idResources.toString()}>
                            {r.resourceName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {/* Label for  IDP */}
                    IDP :
                    {/* Select for  IDPaid */}
                    <Select
                      value={idPaid.toString()}
                      onValueChange={(value) => setIdPaid(Number(value))}
                      disabled={saving}
                    >
                      <SelectTrigger className="w-full sm:w-28 lg:w-32 h-7 text-xs">
                        <SelectValue placeholder="Paid Date" />
                      </SelectTrigger>
                      <SelectContent className="max-h-72">
                        {idMainData.map((item) => (
                          <SelectItem key={item.IDDate} value={item.IDDate.toString()}>
                            {item.SDate}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </span>
                  <span className="ml-0 sm:ml-2 lg:ml-4 font-semibold text-gray-800 text-sm sm:text-base">
                    {/* Label for  ID */}
                    ID : {savedDebitId !== null ? `${savedDebitId}` : '(new)'}
                  </span>
                </h3>
                <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-2">
                  <label className="flex items-center gap-1 text-xs cursor-pointer">
                    {/* Checkbox for  Finalized */}
                    <input
                      type="checkbox"
                      className="accent-blue-600 cursor-pointer"
                      checked={finalized}
                      onChange={(e) => setFinalized(e.target.checked)}
                    />
                    Finalized
                  </label>
                  {/* Button for  New Entry */}
                  <Button ref={newEntryRef} variant="outline" size="sm" onClick={handleNewEntry} title="Alt+N - new entry" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleNewEntry() } }}>
                    <Plus className="w-3 h-3 mr-1" /> New Entry
                  </Button>
                  {/* Button for  Save / Update */}
                  <Button ref={saveRef} size="sm" onClick={handleSaveMaster} disabled={saving} title="Alt+S - save master" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSaveMaster() } }}>
                    {saving ? <RefreshCw className="w-3 h-3 mr-1 animate-spin" /> : <Save className="w-3 h-3 mr-1" />}
                    {savedDebitId !== null ? 'Update' : 'Save'}
                  </Button>
                  {/* Button for  Close */}
                  <Button variant="outline" size="sm" onClick={onClose} title="Alt+D / F9 - close">
                    Close
                  </Button>
                </div>
              </div>

              {/* Master fields */}
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-12 xl:gap-2">
                <div className="col-span-1 sm:col-span-2 md:col-span-2 lg:col-span-3 xl:col-span-3">
                  {/* Label for  Category */}
                  <Label className="text-xs">Category</Label>
                  {/* Select for  Category */}
                  <Select
                    value={idCategory > 0 ? idCategory.toString() : ''}
                    onValueChange={(value) => { setIdCategory(Number(value)); setTimeout(() => focusSupplier(), 50) }}
                    disabled={saving}
                  >
                    <SelectTrigger ref={categoryRef} className="w-full h-8 text-xs" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); focusSupplier() } }}>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((c) => (
                        <SelectItem key={c.idCategory} value={c.idCategory!.toString()}>
                          {c.category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-1 sm:col-span-2 md:col-span-2 lg:col-span-3 xl:col-span-3">
                  {/* Label for  Supplier */}
                  <Label className="text-xs">Supplier</Label>
                  {/* Select for  Supplier */}
                  <Select
                    value={idSupplier > 0 ? idSupplier.toString() : ''}
                    onValueChange={(value) => { setIdSupplier(Number(value)); setTimeout(() => focusDebit(), 50) }}
                    disabled={saving}
                  >
                    <SelectTrigger ref={supplierRef} className="w-full h-8 text-xs" onKeyDown={(e) => { if (e.key === 'Enter' && idSupplier !== 0) { e.preventDefault(); focusDebit() } }}>
                      <SelectValue placeholder="Select supplier" />
                    </SelectTrigger>
                    <SelectContent>
                      {suppliers.map((s) => (
                        <SelectItem key={s.idSupplier} value={s.idSupplier.toString()}>
                          {s.supplierName || `${s.firstName} ${s.lastName ?? ''}`.trim()}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-1 sm:col-span-1">
                  {/* Label for  Debit */}
                  <Label className="text-xs">Debit</Label>
                  {/* Input for  Debit */}
                  <Input
                    ref={debitRef}
                    className="w-full h-8 text-xs text-right"
                    inputMode="decimal"
                    value={debit}
                    onChange={(e) => setDebit(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        if (idSupplier !== 0 && parseNum(debit) !== 0) focusSave()
                      }
                    }}
                    placeholder="0.00"
                  />
                </div>
                <div className="col-span-1 sm:col-span-1">
                  {/* Label for  DebitExpense */}
                  <Label className="text-xs">Debit Expense</Label>
                  {/* Input for  DebitExpense (read-only, sum of expense lines) */}
                  <Input
                    readOnly
                    tabIndex={-1}
                    className="w-full h-8 text-xs text-right font-medium"
                    value={formatDecimal(expenses.reduce((s, x) => s + Number(x.debitExpense), 0))}
                  />
                </div>
                <div className="col-span-1 sm:col-span-1">
                  {/* Label for  Total */}
                  <Label className="text-xs">Total</Label>
                  {/* Input for  Total (read-only, Debit + DebitExpense) */}
                  <Input
                    readOnly
                    tabIndex={-1}
                    className="w-full h-8 text-xs text-right font-medium"
                    value={formatDecimal(parseNum(debit) + expenses.reduce((s, x) => s + Number(x.debitExpense), 0))}
                  />
                </div>
                <div className="col-span-1 sm:col-span-1">
                  {/* Label for  Paid */}
                  <Label className="text-xs">Paid</Label>
                  {/* Input for  Paid (read-only, sum of payment lines) */}
                  <Input
                    readOnly
                    tabIndex={-1}
                    className="w-full h-8 text-xs text-right font-medium"
                    value={formatDecimal(payments.reduce((s, x) => s + Number(x.paid), 0))}
                  />
                </div>
                <div className="col-span-1 sm:col-span-1">
                  {/* Label for  Balance */}
                  <Label className="text-xs">Balance</Label>
                  {/* Input for  Balance (read-only, Total - Paid) */}
                  <Input
                    readOnly
                    tabIndex={-1}
                    className="w-full h-8 text-xs text-right font-medium"
                    value={formatDecimal(
                      parseNum(debit) + expenses.reduce((s, x) => s + Number(x.debitExpense), 0) - payments.reduce((s, x) => s + Number(x.paid), 0),
                    )}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

  {/* Card for DebitPayment */}
          <Card>
            <CardContent className="pt-3 pb-3">
              {/* CapDebitPaymentTable for  Debit Payments (inline edit + add) */}
              <CapDebitPaymentTable
                key={savedDebitId ?? 'new'}
                savedDebitId={savedDebitId}
                payments={payments}
                workingIdd={workingIdd}
                idPaid={idPaid}
                idCashier={idCashier}
                cashierResources={cashierResources}
                idMainData={idMainData}
                scheduleDates={scheduleDates}
                onReload={refreshLines}
                onChanged={onSaved}
                onError={(message) => setError(message || null)}
              />
            </CardContent>
          </Card>

  {/* Card for DebitExpense (hidden until Show Expenses) */}
          {expensesOpen && (
          <Card>
            <CardContent className="pt-3 pb-3">
              {/* CapDebitExpenseTable for  Debit Expenses (inline edit + add) */}
              <CapDebitExpenseTable
                key={savedDebitId ?? 'new'}
                savedDebitId={savedDebitId}
                expenses={expenses}
                workingIdd={workingIdd}
                idPaid={idPaid}
                idCashier={idCashier}
                cashierResources={cashierResources}
                idMainData={idMainData}
                onReload={refreshLines}
                onChanged={onSaved}
                onError={(message) => setError(message || null)}
              />
            </CardContent>
          </Card>
          )}
        </div>
      )}
    </div>
  )
}

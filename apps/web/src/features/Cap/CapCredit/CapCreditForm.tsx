//#region apps/web/src/features/Cap/CapCredit/CapCreditForm.tsx
/**
 * CapCreditForm — Master + two inline line-tables for Cap_Credit.
 *
 * Master: IDD / IDPaid / Category / Customer + Credit
 * Lines: CreditIncome (Description / CreditIncome) + CreditPayment (Description / Paid)
 * Chaining: after master is saved, incomes POST via createCapCreditIncome.
 * Credit Payments lives in CapCreditPayment/CapCreditPaymentTable.tsx — a standalone
 *   editable AibTable (add/edit/delete in place) receiving the saved master id,
 *   lookups and reload/changed callbacks as props.
 *
 * Enter chain:
 *   Category → Customer → Credit (if Customer found & Credit <> 0 Then Save/Update
 *   else stay on Credit) → Save/Update (= form stays open in Update mode)
 *   (Total removed from Cap_Credit)
 *   Description → Amount (if Amount <> 0 Then Save else stay on Amount) → Add (= stays on Description)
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
import { getComCustomers } from '@/features/Com/Customer/Customer.api'
import type { ComCustomerDTO } from '@/features/Com/Customer/Customer.types'
import { getComResources } from '@/features/Com/Resources/Resources.api'
import type { ComResourceDTO } from '@/features/Com/Resources/Resources.types'
import { getIDMain } from '@/features/Work/Work.api'
import { useAuthStore } from '@/features/Auth'
import { formatDecimal } from '@/core/lib/Aib.utils'
import { AibDate360, type AibDate } from '@/core/AibFunction/AibDates'
import {
  createCapCredit,
  getCapCreditCategories,
  getCapCreditDetail,
  getCapCreditIncomes,
  getCapCreditPayments,
  updateCapCredit,
} from '@/features/Cap/Cap.api'
import type {
  CapCreditIncomeDetailDTO,
  CapCreditPaymentDetailDTO,
  CapLookup,
  CreateCapCreditInput,
  UpdateCapCreditInput,
} from '@/features/Cap/Cap.types'
import { CapCreditPaymentTable } from './CapCreditPayment/CapCreditPaymentTable'
import { CapCreditIncomeTable } from './CapCreditIncome/CapCreditIncomeTable'

// -- Props --------

interface CapCreditFormProps {
  idd: number
  initialCreditId?: number | null
  onSaved: () => void
  onClose: () => void
}

// -- Helpers --------

function parseNum(v: unknown): number {
  return Number(String(v ?? '').replace(/,/g, '')) || 0
}

// -- Component --------

export function CapCreditForm({ idd, initialCreditId, onSaved, onClose }: CapCreditFormProps) {
  const user = useAuthStore((s) => s.user)

  // Master working dates
  const [workingIdd, setWorkingIdd] = useState<number>(idd)
  const [idPaid, setIdPaid] = useState<number>(idd)
  const [idCashier, setIdCashier] = useState<number>(0)
  const [idCategory, setIdCategory] = useState<number>(0)
  const [idCustomer, setIdCustomer] = useState<number>(0)
  const [credit, setCredit] = useState('0.00')
  const [savedCreditId, setSavedCreditId] = useState<number | null>(initialCreditId ?? null)

  // Lines state
  const [incomes, setIncomes] = useState<CapCreditIncomeDetailDTO[]>([])
  const [payments, setPayments] = useState<CapCreditPaymentDetailDTO[]>([])

  // Lookups
  const [customers, setCustomers] = useState<ComCustomerDTO[]>([])
  const [categories, setCategories] = useState<CapLookup[]>([])
  const [cashierResources, setCashierResources] = useState<ComResourceDTO[]>([])
  const [idMainData, setIdMainData] = useState<AibDate[]>([])

  // Schedule Date lookup: existing ID-main dates + future dates
  const scheduleDates = useMemo(() => AibDate360(idMainData), [idMainData])

  // UI state
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Income From Credit section toggle (default hidden)
  const [incomeOpen, setIncomeOpen] = useState(false)

  // -- Focus helpers for Enter chain: Category → Customer → Credit → Save/Update --------
  const categoryRef = useRef<HTMLButtonElement>(null)
  const customerRef = useRef<HTMLButtonElement>(null)
  const creditRef = useRef<HTMLInputElement>(null)
  const saveRef = useRef<HTMLButtonElement>(null)
  const newEntryRef = useRef<HTMLButtonElement>(null)
  const focusCategory = () => categoryRef.current?.focus()
  const focusCustomer = () => customerRef.current?.focus()
  const focusCredit = () => { creditRef.current?.focus(); creditRef.current?.select() }
  const focusSave = () => saveRef.current?.focus()

  // -- Load lookups + pre-load record if editing --------
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    Promise.all([getComCustomers({}), getCapCreditCategories(), getComResources(), getIDMain()])
      .then(async ([customerData, categoryData, resourceData, idMainRes]) => {
        if (cancelled) return
        setCustomers(customerData as unknown as ComCustomerDTO[])
        setCategories(categoryData)
        const sortedRes = [...resourceData].sort((a, b) => a.resourceName.localeCompare(b.resourceName))
        setCashierResources(sortedRes.filter((r) => r.Cashier === 1))
        setIdMainData(idMainRes.map((item) => ({ ...item, IDDate: Number(item.IDDate) })) as AibDate[])

        if (initialCreditId) {
          try {
            const record = await getCapCreditDetail(initialCreditId)
            if (cancelled) return
            setSavedCreditId(record.idCredit)
            setWorkingIdd(record.idd)
            setIdPaid(record.idPaid)
            setIdCashier(record.idCashier)
            setIdCategory(record.idCategory ?? 0)
            setIdCustomer(record.idCustomer)
            setCredit(String(record.credit))
            const [incData, payData] = await Promise.all([
              getCapCreditIncomes(record.idCredit),
              getCapCreditPayments(record.idCredit),
            ])
            if (cancelled) return
            setIncomes(incData)
            setPayments(payData)
          } catch (err) {
            if (cancelled) return
            console.error('Failed to load credit for edit:', err)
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
        console.error('Failed to load credit form lookups:', err)
        setError('Failed to load lookups')
        setLoading(false)
      })
    return () => { cancelled = true }
  }, [idd, initialCreditId])

  // -- Focus Category on Add New (new) vs New Entry on Edit --------
  const didFocusRef = useRef(false)
  useEffect(() => {
    if (didFocusRef.current || loading) return
    didFocusRef.current = true
    const t = setTimeout(() => {
      if (!initialCreditId) focusCategory()
      else newEntryRef.current?.focus()
    }, 100)
    return () => clearTimeout(t)
  }, [loading, initialCreditId])

  // When Model's Add New is clicked while form is already open (initialCreditId -> null), refocus Category
  useEffect(() => {
    if (loading) return
    if (initialCreditId == null && didFocusRef.current) {
      const t = setTimeout(() => focusCategory(), 100)
      return () => clearTimeout(t)
    }
  }, [initialCreditId, loading])

  const refreshLines = async (idCredit: number) => {
    try {
      const [incData, payData] = await Promise.all([getCapCreditIncomes(idCredit), getCapCreditPayments(idCredit)])
      setIncomes(incData)
      setPayments(payData)
    } catch (err) {
      console.error('Failed to refresh credit lines:', err)
    }
  }

  // -- New entry --------
  const handleNewEntry = () => {
    setSavedCreditId(null)
    setIdCategory(0)
    setIdCustomer(0)
    setCredit('0.00')
    setIncomes([])
    setPayments([])
    setError(null)
    setTimeout(() => focusCategory(), 50)
  }

  // -- Save master --------
  const handleSaveMaster = async () => {
    if (idCustomer === 0) {
      setError('Please select a customer')
      focusCustomer()
      return
    }
    try {
      setSaving(true)
      setError(null)
      if (savedCreditId !== null) {
        const patch: UpdateCapCreditInput = {
          idd: workingIdd,
          idPaid,
          idCashier,
          idCategory: idCategory || null,
          idCustomer,
          credit: parseNum(credit),
        }
        await updateCapCredit(savedCreditId, patch)
        toast.success('Saved successfully')
        onSaved()
      } else {
        const input: CreateCapCreditInput = {
          idd: workingIdd,
          idPaid,
          idLogin: user?.idLogin ?? user?.id ?? 1,
          idCashier,
          idCategory: idCategory || null,
          idCustomer,
          credit: parseNum(credit),
        }
        const created = await createCapCredit(input)
        setSavedCreditId(created.idCredit)
        toast.success('Saved successfully')
        onSaved()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save credit')
      console.error('Error saving credit:', err)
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

  const disabledLines = savedCreditId === null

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
  {/* Card for  Credit Master */}
          <Card>
            <CardContent className="pt-2 pb-2 sm:pt-3 sm:pb-3">
              <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
                <h3 className="flex flex-wrap items-center gap-2 text-base sm:text-lg">
                  {/* Button for  Show/Hide Income */}
                  <Button
                    variant={incomeOpen ? 'default' : 'outline'}
                    size="sm"
                    className="mr-1 h-7 text-xs"
                    onClick={() => setIncomeOpen((v) => !v)}
                    disabled={disabledLines}
                    title={disabledLines ? 'Save the master record first' : 'Toggle income section'}
                  >
                    {incomeOpen ? 'Hide Income' : 'Show Income'}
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
                    ID : {savedCreditId !== null ? `${savedCreditId}` : '(new)'}
                  </span>
                </h3>
                <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-2">

                  {/* Button for  New Entry */}
                  <Button ref={newEntryRef} variant="outline" size="sm" onClick={handleNewEntry} title="Alt+N - new entry" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleNewEntry() } }}>
                    <Plus className="w-3 h-3 mr-1" /> New Entry
                  </Button>
                  {/* Button for  Save / Update */}
                  <Button ref={saveRef} size="sm" onClick={handleSaveMaster} disabled={saving} title="Alt+S - save master" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSaveMaster() } }}>
                    {saving ? <RefreshCw className="w-3 h-3 mr-1 animate-spin" /> : <Save className="w-3 h-3 mr-1" />}
                    {savedCreditId !== null ? 'Update' : 'Save'}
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
                    onValueChange={(value) => { setIdCategory(Number(value)); setTimeout(() => focusCustomer(), 50) }}
                    disabled={saving}
                  >
                    <SelectTrigger ref={categoryRef} className="w-full h-8 text-xs" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); focusCustomer() } }}>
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
                  {/* Label for  Customer */}
                  <Label className="text-xs">Customer</Label>
                  {/* Select for  Customer */}
                  <Select
                    value={idCustomer > 0 ? idCustomer.toString() : ''}
                    onValueChange={(value) => { setIdCustomer(Number(value)); setTimeout(() => focusCredit(), 50) }}
                    disabled={saving}
                  >
                    <SelectTrigger ref={customerRef} className="w-full h-8 text-xs" onKeyDown={(e) => { if (e.key === 'Enter' && idCustomer !== 0) { e.preventDefault(); focusCredit() } }}>
                      <SelectValue placeholder="Select customer" />
                    </SelectTrigger>
                    <SelectContent>
                      {customers.map((c: any) => (
                        <SelectItem key={c.idCustomer ?? c.IDCustomer} value={String(c.idCustomer ?? c.IDCustomer)}>
                          {c.customerName ?? c.CustomerName ?? `${c.firstName ?? ''} ${c.lastName ?? ''}`.trim()}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-1 sm:col-span-1">
                  {/* Label for  Credit */}
                  <Label className="text-xs">Credit</Label>
                  {/* Input for  Credit */}
                  <Input
                    ref={creditRef}
                    className="w-full h-8 text-xs text-right"
                    inputMode="decimal"
                    value={credit}
                    onChange={(e) => setCredit(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        if (idCustomer !== 0 && parseNum(credit) !== 0) focusSave()
                      }
                    }}
                    placeholder="0.00"
                  />
                </div>
                <div className="col-span-1 sm:col-span-1">
                  {/* Label for  CreditIncome */}
                  <Label className="text-xs">Credit Income</Label>
                  {/* Input for  CreditIncome (read-only, sum of income lines) */}
                  <Input
                    readOnly
                    tabIndex={-1}
                    className="w-full h-8 text-xs text-right font-medium"
                    value={formatDecimal(incomes.reduce((s, x) => s + Number(x.creditIncome), 0))}
                  />
                </div>
                <div className="col-span-1 sm:col-span-1">
                  {/* Label for  Total */}
                  <Label className="text-xs">Total</Label>
                  {/* Input for  Total (read-only, Credit + CreditIncome) */}
                  <Input
                    readOnly
                    tabIndex={-1}
                    className="w-full h-8 text-xs text-right font-medium"
                    value={formatDecimal(parseNum(credit) + incomes.reduce((s, x) => s + Number(x.creditIncome), 0))}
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
                      parseNum(credit) + incomes.reduce((s, x) => s + Number(x.creditIncome), 0) - payments.reduce((s, x) => s + Number(x.paid), 0),
                    )}
                  />
                </div>

              </div>
            </CardContent>
          </Card>
  {/* Card for CreditPayment */}
          <Card>
            <CardContent className="pt-3 pb-3">
              {/* CapCreditPaymentTable for  Credit Payments (inline edit + add) */}
              <CapCreditPaymentTable
                key={savedCreditId ?? 'new'}
                savedCreditId={savedCreditId}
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
          
  {/* Card for CreditIncome (hidden until Show Income) */}
          {incomeOpen && (
          <Card>
            <CardContent className="pt-3 pb-3">
              {/* CapCreditIncomeTable for  Income From Credit (inline edit + add) */}
              <CapCreditIncomeTable
                key={savedCreditId ?? 'new'}
                savedCreditId={savedCreditId}
                incomes={incomes}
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

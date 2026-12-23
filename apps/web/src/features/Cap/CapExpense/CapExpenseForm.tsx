//#region apps/web/src/features/Cap/CapExpense/CapExpenseForm.tsx
/**
 * CapExpenseForm — Bottom continuous-entry panel for Cap_Expense (master) + Cap_ExpenseSub (details).
 *
 * Flow: fill master -> Alt+S (POST /api/cap/expense) -> saved idExpense enables the sub section
 * -> add subs continuously (Alt+W focus, Enter on VAT Amt saves and keeps the add-row open)
 * -> Alt+N starts the next master entry.
 *
 * Enter chain:
 *   Category → Supplier → Bill No → VAT% (if Category found) Then save master + focus Subs Description (New)
 *   Description → Qty → Amount (if Amount <> 0 Then Save else Master.Discount) -> Save
 *
 * Global shortcuts (active while the panel is open):
 *   Alt+S  save master
 *   Alt+N  new entry (reset master + details)
 *   Alt+W  focus sub add row
 *   Alt+C  open the Category lookup sheet
 *   Alt+D  close panel
 *   F9     close panel
 */
//#endregion

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Plus, RefreshCw, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AibCardError } from '@/core/AibComponents/AibCard'
import { AibCombobox, AibComboSupplier } from '@/core/AibComponents/AibCombobox'
import type { ComboboxOption, AibComboSupplierOption } from '@/core/AibComponents/AibCombobox'
import { useAuthStore } from '@/features/Auth'
import { getComSuppliers, getComSupplier } from '@/features/Com/Supplier/Supplier.api'
import type { ComSupplierDTO } from '@/features/Com/Supplier/Supplier.types'
import { getComResources } from '@/features/Com/Resources/Resources.api'
import type { ComResourceDTO } from '@/features/Com/Resources/Resources.types'
import { SupplierSheet } from '@/features/Com/Supplier/SupplierSheet/SupplierSheet'
import { getIDMain } from '@/features/Work/Work.api'
import { formatDecimal, generateLookupCode, toTitleCase } from '@/core/lib/Aib.utils'
import {
  createCapExpense,
  createCapExpenseCategory,
  createCapExpenseSub,
  deleteCapExpenseSub,
  getCapExpenseCategories,
  getCapExpenseDescriptionSubs,
  getCapExpenseDetail,
  getCapExpenseSubs,
  updateCapExpense,
  updateCapExpenseSub,
} from '@/features/Cap/Cap.api'
import type {
  CapExpenseSubDetailDTO,
  CapLookup,
  CreateCapExpenseInput,
  CreateCapExpenseSubInput,
  UpdateCapExpenseInput,
} from '@/features/Cap/Cap.types'
import { CapExpenseSubTable } from './CapExpenseSub/CapExpenseSubTable'
import type { CapExpenseSubTableHandle } from './CapExpenseSub/CapExpenseSubTable'
import { CapExpenseCategorySheet } from './CapExpenseLookups/CapExpenseCategorySheet'

// -- Props --------

interface CapExpenseFormProps {
  idd: number
  onSaved: () => void
  onClose: () => void
  initialExpenseId?: number | null
}

// -- Form State --------

interface IDMainItem { IDDate: number; WDay: string; Month: string; SDate: string }

interface MasterForm {
  idCategory: number
  idSupplier: number
  idCashier: number
  idPaid: number
  billNo: string
  amount: string
  discount: string
  paid: string
  vat: string
  vAmount: string
  finalized: boolean
}

function createDefaultMaster(): MasterForm {
  return {
    idCategory: 0,
    idSupplier: 1001,
    idCashier: 0,
    idPaid: 0,
    billNo: '',
    amount: '0.00',
    discount: '0.00',
    paid: '0.00',
    vat: '0.00',
    vAmount: '0.00',
    finalized: false,
  }
}

function parseNum(v: unknown): number {
  return Number(String(v ?? '').replace(/,/g, '')) || 0
}

// -- Component --------

export function CapExpenseForm({ idd, onSaved, onClose, initialExpenseId }: CapExpenseFormProps) {
  const user = useAuthStore((s) => s.user)

  // Master state
  const [master, setMaster] = useState<MasterForm>(createDefaultMaster)
  const [savedExpenseId, setSavedExpenseId] = useState<number | null>(null)
  const [subId, setSubId] = useState<number | null>(null)

  // Working date bucket — initialized from the `idd` prop, updatable via the IDDate Select.
  const [workingIdd, setWorkingIdd] = useState<number>(idd)

  // Sub state
  const [subs, setSubs] = useState<CapExpenseSubDetailDTO[]>([])

  // Lookups
  const [suppliers, setSuppliers] = useState<ComSupplierDTO[]>([])
  const [categories, setCategories] = useState<CapLookup[]>([])
  const [descriptions, setDescriptions] = useState<CapLookup[]>([])
  const [cashierResources, setCashierResources] = useState<ComResourceDTO[]>([])
  const [idMainData, setIdMainData] = useState<IDMainItem[]>([])

  // Locally-created lookups
  const [extraCats, setExtraCats] = useState<CapLookup[]>([])

  // UI state
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Supplier create/edit on-the-fly sheet
  const [supplierSheetOpen, setSupplierSheetOpen] = useState(false)
  const [supplierInitialFirstName, setSupplierInitialFirstName] = useState('')
  const [supplierEdit, setSupplierEdit] = useState<ComSupplierDTO | null>(null)

  // Category lookup sheet (double-click / Alt+C)
  const [categorySheetOpen, setCategorySheetOpen] = useState(false)

  // Refs
  const categoryRef = useRef<HTMLDivElement>(null)
  const supplierRef = useRef<HTMLDivElement>(null)
  const subTableRef = useRef<CapExpenseSubTableHandle>(null)
  const billNoRef = useRef<HTMLInputElement>(null)
  const vatPctRef = useRef<HTMLInputElement>(null)
  const discRef = useRef<HTMLInputElement>(null)
  const paidRef = useRef<HTMLInputElement>(null)
  const saveMasterRef = useRef<HTMLButtonElement>(null)
  const newEntryRef = useRef<HTMLButtonElement>(null)

  const savedExpenseIdRef = useRef<number | null>(null)
  savedExpenseIdRef.current = savedExpenseId

  const subIdRef = useRef<number | null>(null)
  subIdRef.current = subId

  // Supplier display name for the header
  const supplierDisplayName = useMemo(() => {
    const s = suppliers.find((x) => x.idSupplier === master.idSupplier)
    if (!s) return ''
    return s.supplierName || `${s.firstName} ${s.lastName ?? ''}`.trim()
  }, [suppliers, master.idSupplier])

  // -- Enter-chain helper (master fields) --------
  const enterNextField = (
    e: React.KeyboardEvent<HTMLInputElement>,
    nextRef: React.RefObject<HTMLInputElement | null>,
  ) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      nextRef.current?.focus()
      nextRef.current?.select()
    }
  }

  // -- Load lookups on mount (and pre-load record if initialExpenseId is set) --------
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    Promise.all([
      getComSuppliers({}),
      getCapExpenseCategories(),
      getCapExpenseDescriptionSubs(),
      getComResources(),
      getIDMain(),
    ])
      .then(async ([supplierData, categoryData, subDescData, resourceData, idMainRes]) => {
        if (cancelled) return
        setSuppliers(supplierData)
        setCategories(categoryData)
        setDescriptions(subDescData)
        const sortedRes = [...resourceData].sort((a, b) => a.resourceName.localeCompare(b.resourceName))
        setCashierResources(sortedRes.filter((r) => r.Cashier === 1))
        setIdMainData(idMainRes.map((item) => ({ ...item, IDDate: Number(item.IDDate) })) as IDMainItem[])

        // If editing an existing record, pre-load master + subs
        if (initialExpenseId) {
          try {
            const record = await getCapExpenseDetail(initialExpenseId)
            if (cancelled) return
            setMaster({
              idCategory: record.idCategory ?? 0,
              idSupplier: record.idSupplier,
              idCashier: record.idCashier,
              idPaid: record.idPaid,
              billNo: record.billNo ?? '',
              amount: String(record.amount),
              discount: String(record.discount),
              paid: String(record.paid),
              vat: String(record.vat),
              vAmount: String(record.vAmount),
              finalized: record.finalized !== 0,
            })
            setSavedExpenseId(record.idExpense)
            setSubId(record.idExpense)
            setWorkingIdd(record.idd)
            const subData = await getCapExpenseSubs(record.idExpense)
            if (cancelled) return
            setSubs(subData)
          } catch (err) {
            if (cancelled) return
            console.error('Failed to load record for edit:', err)
            setError('Failed to load record for edit')
          }
        } else {
          setMaster((prev) => ({
            ...prev,
            idSupplier: 1001,
            idCashier: user?.idCashier ?? 0,
            idPaid: user?.idp ?? workingIdd,
          }))
        }
        setLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        console.error('Failed to load expense form lookups:', err)
        setError('Failed to load suppliers/descriptions')
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [idd, initialExpenseId])

  // -- Focus helpers --------
  const focusCategory = () => categoryRef.current?.querySelector<HTMLInputElement>('input')?.focus()

  // -- Focus Category on Add New (new) vs New Entry on Edit --------
  const didFocusRef = useRef(false)
  useEffect(() => {
    if (didFocusRef.current || loading) return
    didFocusRef.current = true
    const t = setTimeout(() => {
      if (!initialExpenseId) focusCategory()
      else newEntryRef.current?.focus()
    }, 100)
    return () => clearTimeout(t)
  }, [loading, initialExpenseId])

  // When Model's Add New is clicked while form is already open (initialExpenseId -> null), refocus Category
  useEffect(() => {
    if (loading) return
    if (initialExpenseId == null && didFocusRef.current) {
      const t = setTimeout(() => focusCategory(), 100)
      return () => clearTimeout(t)
    }
  }, [initialExpenseId, loading])

  // -- Refresh subs after any sub CRUD --------
  const refreshSubs = useCallback(async (idExpense: number) => {
    try {
      const data = await getCapExpenseSubs(idExpense)
      setSubs(data)
    } catch (err) {
      console.error('Failed to load expense subs:', err)
    }
  }, [])

  // -- Refresh master read-only fields (Amount, VAT Amt) from DB after sub CRUD --------
  const refreshMasterFromDb = useCallback(async (idExpense: number) => {
    try {
      const detail = await getCapExpenseDetail(idExpense)
      setMaster((prev) => ({
        ...prev,
        amount: String(detail.amount),
        vAmount: String(detail.vAmount),
      }))
    } catch (err) {
      console.error('Failed to refresh expense master:', err)
    }
  }, [])

  // -- Save master (create new, or update when a record is loaded) --------
  const handleSaveMaster = async (focusAfter?: () => void): Promise<boolean> => {
    if (master.idSupplier === 0) {
      setError('Please select a supplier')
      return false
    }
    try {
      setSaving(true)
      setError(null)

      const existingId = savedExpenseIdRef.current

      if (existingId !== null) {
        const total = parseNum(master.amount) - parseNum(master.discount) + parseNum(master.vAmount)
        const balance = total - parseNum(master.paid)
        const patch: UpdateCapExpenseInput = {
          idd: workingIdd,
          idCategory: master.idCategory || null,
          idSupplier: master.idSupplier,
          idPaid: master.idPaid,
          idCashier: master.idCashier,
          billNo: master.billNo || null,
          discount: parseNum(master.discount),
          paid: parseNum(master.paid),
          vat: parseNum(master.vat),
          total,
          balance,
          finalized: master.finalized ? 1 : 0,
        }
        await updateCapExpense(existingId, patch)
        onSaved()
        toast.success('Saved successfully')
        setTimeout(() => (focusAfter ? focusAfter() : newEntryRef.current?.focus()), 150)
        return true
      }

      const total = parseNum(master.amount) - parseNum(master.discount) + parseNum(master.vAmount)
      const balance = total - parseNum(master.paid)
      const input: CreateCapExpenseInput = {
        idd: workingIdd,
        idPaid: master.idPaid,
        idCategory: master.idCategory || null,
        idSupplier: master.idSupplier,
        idLogin: user?.idLogin ?? user?.id ?? 1,
        idBatch: 1,
        idCashier: master.idCashier,
        billNo: master.billNo || null,
        amount: parseNum(master.amount),
        vAmount: parseNum(master.vAmount),
        discount: parseNum(master.discount),
        total,
        paid: parseNum(master.paid),
        balance,
        vat: parseNum(master.vat),
        finalized: master.finalized ? 1 : 0,
      }
      const created = await createCapExpense(input)
      setSavedExpenseId(created.idExpense)
      setSubId(created.idExpense)
      onSaved()
      toast.success('Saved successfully')
      setTimeout(() => (focusAfter ? focusAfter() : newEntryRef.current?.focus()), 150)
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save expense')
      console.error('Error saving expense:', err)
      return false
    } finally {
      setSaving(false)
    }
  }

  // -- Save button click (non-async wrapper — avoids MouseEvent being passed as focusAfter) --------
  const handleSaveButtonClick = () => {
    handleSaveMaster()
  }

  // -- New entry --------
  const handleNewEntry = () => {
    const fresh = createDefaultMaster()
    fresh.idCashier = user?.idCashier ?? 0
    fresh.idPaid = user?.idp ?? workingIdd
    setMaster(fresh)
    setSubs([])
    setSavedExpenseId(null)
    setSubId(null)
    setError(null)
    setTimeout(() => categoryRef.current?.querySelector('input')?.focus(), 100)
  }

  // -- Change the working IDDate (drives previous records + new entries) --------
  const handleChangeIdDate = (newIdd: number) => {
    if (newIdd === workingIdd) return
    const hasLoadedRecord = savedExpenseIdRef.current !== null
    setWorkingIdd(newIdd)
    if (hasLoadedRecord) {
      setError(null)
      return
    }
    const fresh = createDefaultMaster()
    fresh.idCashier = user?.idCashier ?? 0
    fresh.idPaid = user?.idp ?? newIdd
    setMaster(fresh)
    setSubs([])
    setSavedExpenseId(null)
    setSubId(null)
    setError(null)
  }

  // -- Create sub (API + refresh; the table resets and refocuses its own add-row) --------
  const handleCreateSub = async (input: CreateCapExpenseSubInput) => {
    const idExpense = subIdRef.current
    if (idExpense === null) return
    try {
      setSaving(true)
      setError(null)
      await createCapExpenseSub({ ...input, idExpense })
      await refreshSubs(idExpense)
      await refreshMasterFromDb(idExpense)
      onSaved()
      toast.success('Saved successfully')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create expense sub')
      console.error('Error creating expense sub:', err)
    } finally {
      setSaving(false)
    }
  }

  // -- Update sub --------
  const handleUpdateSub = async (id: number, patch: Parameters<typeof updateCapExpenseSub>[1]) => {
    const idExpense = subIdRef.current
    if (idExpense === null) return
    try {
      setSaving(true)
      setError(null)
      await updateCapExpenseSub(id, patch)
      await refreshSubs(idExpense)
      await refreshMasterFromDb(idExpense)
      onSaved()
      toast.success('Saved successfully')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update expense sub')
      console.error('Error updating expense sub:', err)
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteSub = async (id: number) => {
    const idExpense = subIdRef.current
    if (idExpense === null) return
    try {
      setSaving(true)
      setError(null)
      await deleteCapExpenseSub(id)
      await refreshSubs(idExpense)
      await refreshMasterFromDb(idExpense)
      onSaved()
      toast.success('Saved successfully')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete expense sub')
      console.error('Error deleting expense sub:', err)
    } finally {
      setSaving(false)
    }
  }

  // -- Global keyboard shortcuts --------
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Alt+C: open the category lookup sheet
      if (e.altKey && e.key.toLowerCase() === 'c') {
        e.preventDefault()
        setCategorySheetOpen(true)
        return
      }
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
      // Alt+D / F9: close
      if ((e.altKey && e.key.toLowerCase() === 'd') || e.key === 'F9') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handleSaveMaster, handleNewEntry, handleCreateSub])

  const disabledSubs = subId === null

  // ── Master combobox options (Cap_ExpenseCategory lookup) ────────
  const allCategories = useMemo(() => {
    return [...extraCats, ...categories].filter(
      (c, i, arr) => c.idCategory && arr.findIndex((x) => x.idCategory === c.idCategory) === i,
    )
  }, [extraCats, categories])

  const categoryOptions = useMemo<ComboboxOption<number>[]>(
    () =>
      allCategories.map((c) => ({
        value: c.idCategory!,
        label: c.category!,
        data: { category: c.category!, code: generateLookupCode(c.category!) },
      })),
    [allCategories],
  )

  // ── Supplier options (searchable) ────────
  const supplierOptions = useMemo<AibComboSupplierOption[]>(
    () =>
      suppliers.map((s) => ({
        value: s.idSupplier,
        label: s.supplierName || `${s.firstName} ${s.lastName ?? ''}`.trim(),
        data: {
          idSupplier: s.idSupplier,
          supplierName: s.supplierName,
          firstName: s.firstName,
          lastName: s.lastName,
          phone1: s.phone1,
          phone2: s.phone2,
          city: s.city,
          address: s.address,
          trn: s.trn,
        },
      })),
    [suppliers],
  )

  const categoryCustomFilter = (option: ComboboxOption<number>, searchTerm: string) => {
    const search = searchTerm.toLowerCase()
    return (
      option.label.toLowerCase().includes(search) ||
      String(option.data?.code ?? '').toLowerCase().includes(search) ||
      String(option.data?.category ?? '').toLowerCase().includes(search)
    )
  }

  // ── Create category on the fly ────────
  const handleCreateCategory = async (term: string): Promise<number> => {
    const created = await createCapExpenseCategory({ category: toTitleCase(term) })
    setExtraCats((prev) => [...prev, created])
    return created.idCategory ?? 0
  }

  // ── Create supplier on the fly ────────
  const handleCreateSupplier = (term: string) => {
    setSupplierEdit(null)
    setSupplierInitialFirstName(term)
    setSupplierSheetOpen(true)
  }
  // ── Edit supplier (double-click on the combobox) ────────
  const handleEditSupplier = async (id: number) => {
    try {
      const supplier = await getComSupplier(id)
      setSupplierInitialFirstName('')
      setSupplierEdit(supplier)
      setSupplierSheetOpen(true)
    } catch (err) {
      console.error('Failed to load supplier for edit:', err)
    }
  }
  const onSupplierCreated = async (id: number) => {
    try {
      const data = await getComSuppliers({})
      setSuppliers(data)
    } catch (err) {
      console.error('Failed to refresh suppliers after create:', err)
    }
    setMaster((prev) => ({ ...prev, idSupplier: id }))
    setTimeout(() => supplierRef.current?.querySelector('input')?.focus(), 100)
  }

  return (
    <div className="mt-2 mb-2 space-y-3 border-t pt-2 sm:pt-3">
      {/* AibCard for  Error */}
      {error && <AibCardError error={error} />}

      {loading ? (
        <div className="flex items-center justify-center py-8">
          <div className="w-8 h-8 animate-spin border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : (
        <div className="space-y-1">
          {/* ── Master Card ────── */}
          <Card>
            <CardContent className="pt-2 pb-2 sm:pt-3 sm:pb-3">
              <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
                <h3 className="flex flex-wrap items-center gap-2 text-base sm:text-lg">
                  <span className="inline-flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-blue-600">
                    {/* Label for  IDD */}
                    IDD :
                    {/* Select for  IDDate */}
                    <Select
                      value={workingIdd.toString()}
                      onValueChange={(value) => handleChangeIdDate(Number(value))}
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
                      value={master.idCashier.toString()}
                      onValueChange={(value) => setMaster((prev) => ({ ...prev, idCashier: Number(value) }))}
                      disabled={saving}
                    >
                      <SelectTrigger className="w-full sm:w-28 lg:w-32 h-7 text-xs">
                        <SelectValue placeholder="Cashier" />
                      </SelectTrigger>
                      <SelectContent>
                        {cashierResources.map((resource) => (
                          <SelectItem key={resource.idResources} value={resource.idResources.toString()}>
                            {resource.resourceName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {/* Label for  IDP */}
                    IDP :
                    {/* Select for  IDPaid */}
                    <Select
                      value={master.idPaid.toString()}
                      onValueChange={(value) => setMaster((prev) => ({ ...prev, idPaid: Number(value) }))}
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
                    ID : {savedExpenseId !== null ? `${savedExpenseId}` : '(new)'}
                  </span>
                  {/* Label for  Supplier Name */}
                  {supplierDisplayName && (
                    <span className="ml-1 sm:ml-2 text-xs sm:text-sm font-semibold text-green-700 truncate max-w-[150px] sm:max-w-none">
                      {supplierDisplayName}
                    </span>
                  )}
                </h3>
                <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-2">
                  <label className="flex items-center gap-1 text-xs cursor-pointer">
                    {/* Checkbox for  Finalized */}
                    <input
                      type="checkbox"
                      className="accent-blue-600 cursor-pointer"
                      checked={master.finalized}
                      onChange={(e) => setMaster({ ...master, finalized: e.target.checked })}
                    />
                    Finalized
                  </label>
                  {/* Button for  New Entry */}
                  <Button
                    ref={newEntryRef}
                    variant="outline"
                    size="sm"
                    onClick={handleNewEntry}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleNewEntry()
                      }
                    }}
                    title="Alt+N - new entry"
                  >
                    <Plus className="w-3 h-3 mr-1" /> New Entry
                  </Button>
                  {/* Button for  Save / Update */}
                  <Button
                    ref={saveMasterRef}
                    size="sm"
                    onClick={handleSaveButtonClick}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleSaveMaster()
                      }
                    }}
                    disabled={saving}
                    title="Alt+S - save master"
                  >
                    {saving ? <RefreshCw className="w-3 h-3 mr-1 animate-spin" /> : <Save className="w-3 h-3 mr-1" />}
                    {savedExpenseId !== null ? 'Update' : 'Save'}
                  </Button>
                </div>
              </div>

              {/* Master fields */}
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-2 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-12 xl:gap-2">
                <div className="col-span-1 sm:col-span-2 md:col-span-2 lg:col-span-3 xl:col-span-2">
                  {/* Label for  Category */}
                  <Label className="text-xs">Category</Label>
                  <div
                    ref={categoryRef}
                    onDoubleClick={() => {
                      if (master.idCategory > 0) setCategorySheetOpen(true)
                    }}
                    title="Double-click to edit categories / Alt+C"
                  >
                    {/* AibCombobox for  Category */}
                    <AibCombobox<number>
                      value={master.idCategory > 0 ? master.idCategory : undefined}
                      onChange={(val) => setMaster((prev) => ({ ...prev, idCategory: typeof val === 'number' ? val : 0 }))}
                      options={categoryOptions}
                      placeholder="Search category..."
                      allowClear={false}
                      allowCreate
                      onCreate={handleCreateCategory}
                      customFilter={categoryCustomFilter}
                      openOnFocus={false}
                      openOnClick={false}
                      className="w-full"
                      inputClassName="h-8 text-xs"
                      dropdownClassName="text-xs min-w-[200px] max-h-[300px] overflow-y-auto z-[100]"
                      onInputKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          setTimeout(() => supplierRef.current?.querySelector('input')?.focus(), 100)
                        }
                      }}
                    />
                  </div>
                </div>
                <div className="col-span-1 sm:col-span-2 md:col-span-2 lg:col-span-3 xl:col-span-2">
                  {/* Label for  Supplier */}
                  <Label className="text-xs">Supplier</Label>
                  <div
                    ref={supplierRef}
                    onDoubleClick={() => {
                      if (master.idSupplier > 0) handleEditSupplier(master.idSupplier)
                    }}
                    title="Double-click to edit supplier / contacts"
                  >
                    {/* AibCombobox for  Supplier Form */}
                    <AibComboSupplier
                      value={master.idSupplier > 0 ? master.idSupplier : undefined}
                      onChange={(val) => setMaster((prev) => ({ ...prev, idSupplier: val }))}
                      options={supplierOptions}
                      placeholder="Search supplier..."
                      openOnFocus={false}
                      openOnClick={true}
                      onCreateSupplier={handleCreateSupplier}
                      onSelect={() => billNoRef.current?.focus()}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          setTimeout(() => billNoRef.current?.focus(), 100)
                        }
                      }}
                      className="w-full"
                    />
                  </div>
                </div>
                <div className="col-span-1 sm:col-span-1">
                  {/* Label for  Bill No */}
                  <Label className="text-xs">Bill No</Label>
                  {/* Input for  Bill No */}
                  <Input
                    ref={billNoRef}
                    className="w-full h-8 text-xs"
                    value={master.billNo}
                    onChange={(e) => setMaster({ ...master, billNo: e.target.value.toUpperCase() })}
                    onKeyDown={(e) => enterNextField(e, vatPctRef)}
                    placeholder="Bill #"
                  />
                </div>
                <div className="col-span-1 sm:col-span-1">
                  {/* Label for  VAT% */}
                  <Label className="text-xs">VAT%</Label>
                  {/* Input for  VAT% */}
                  <Input
                    ref={vatPctRef}
                    className="w-full h-8 text-xs text-right"
                    inputMode="decimal"
                    value={master.vat}
                    onChange={(e) => setMaster({ ...master, vat: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        const hasCategory =
                          master.idCategory !== 0 && allCategories.some((c) => c.idCategory === master.idCategory)
                        if (hasCategory) {
                          handleSaveMaster(() => subTableRef.current?.focusDesc())
                        } else {
                          focusCategory()
                        }
                      }
                    }}
                    placeholder="0"
                  />
                </div>
                <div className="col-span-1 sm:col-span-1">
                  {/* Label for  VAT Amt */}
                  <Label className="text-xs">VAT Amt</Label>
                  {/* Input for  VAT Amt (read-only, trigger-driven) */}
                  <Input
                    readOnly
                    className="w-full h-8 text-xs text-right font-medium"
                    value={formatDecimal(parseNum(master.vAmount))}
                    tabIndex={-1}
                  />
                </div>
                <div className="col-span-1 sm:col-span-1">
                  {/* Label for  Amount */}
                  <Label className="text-xs">Amount</Label>
                  {/* Input for  Amount (read-only, trigger-driven) */}
                  <Input
                    readOnly
                    className="w-full h-8 text-xs text-right font-medium"
                    value={formatDecimal(parseNum(master.amount))}
                    tabIndex={-1}
                  />
                </div>
                <div className="col-span-1 sm:col-span-1">
                  {/* Label for  Discount */}
                  <Label className="text-xs">Disc</Label>
                  {/* Input for  Discount */}
                  <Input
                    ref={discRef}
                    className="w-full h-8 text-xs text-right"
                    inputMode="decimal"
                    value={master.discount}
                    onDoubleClick={() => {
                      const currentVAmount = parseNum(master.vAmount)
                      const currentDiscount = parseNum(master.discount)
                      setMaster({ ...master, discount: String(currentDiscount + currentVAmount) })
                    }}
                    onChange={(e) => setMaster({ ...master, discount: e.target.value })}
                    onKeyDown={(e) => enterNextField(e, paidRef)}
                    placeholder="0"
                  />
                </div>
                <div className="col-span-1 sm:col-span-1">
                  {/* Label for  Total */}
                  <Label className="text-xs">Total</Label>
                  {/* Input for  Total (read-only, computed in client) */}
                  <Input
                    readOnly
                    className="w-full h-8 text-xs text-right font-medium"
                    value={formatDecimal(parseNum(master.amount) - parseNum(master.discount) + parseNum(master.vAmount))}
                    tabIndex={-1}
                  />
                </div>
                <div className="col-span-1 sm:col-span-1">
                  {/* Label for  Paid */}
                  <Label className="text-xs">Paid</Label>
                  {/* Input for  Paid */}
                  <Input
                    ref={paidRef}
                    className="w-full h-8 text-xs text-right"
                    inputMode="decimal"
                    value={master.paid}
                    onChange={(e) => setMaster({ ...master, paid: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        if (parseNum(master.amount) + parseNum(master.paid) !== 0) {
                          handleSaveMaster()
                        }
                      }
                    }}
                    placeholder="0"
                  />
                </div>
                <div className="col-span-1 sm:col-span-1">
                  {/* Label for  Balance */}
                  <Label className="text-xs">Balance</Label>
                  {/* Input for  Balance (read-only, computed in client) */}
                  <Input
                    readOnly
                    className="w-full h-8 text-xs text-right font-medium"
                    value={formatDecimal(
                      parseNum(master.amount) - parseNum(master.discount) + parseNum(master.vAmount) - parseNum(master.paid),
                    )}
                    tabIndex={-1}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* CapExpenseSubTable for  Expense Subs */}
          <CapExpenseSubTable
            ref={subTableRef}
            subs={subs}
            descriptions={descriptions}
            idExpense={subId ?? 0}
            disabled={disabledSubs}
            saving={saving}
            masterVat={parseNum(master.vat)}
            onCreateSub={handleCreateSub}
            onUpdateSub={handleUpdateSub}
            onDeleteSub={handleDeleteSub}
            onFocusMasterPaid={() => {
              paidRef.current?.focus()
              paidRef.current?.select()
            }}
            onFocusMasterDiscount={() => {
              discRef.current?.focus()
              discRef.current?.select()
            }}
          />
        </div>
      )}

      {/* Sheet for  Create / Edit Supplier (on the fly) */}
      <SupplierSheet
        isOpen={supplierSheetOpen}
        onClose={() => {
          setSupplierSheetOpen(false)
          setSupplierEdit(null)
        }}
        onCreated={onSupplierCreated}
        onUpdated={onSupplierCreated}
        supplier={supplierEdit}
        initialFirstName={supplierInitialFirstName}
      />

      {/* Sheet for  Expense Categories (lookup add/rename, double-click / Alt+C) */}
      <CapExpenseCategorySheet
        isOpen={categorySheetOpen}
        onClose={() => setCategorySheetOpen(false)}
        currentCategoryId={master.idCategory > 0 ? master.idCategory : null}
        onChanged={(cats) => {
          setCategories(cats)
          setExtraCats((prev) => prev.filter((c) => !cats.some((x) => x.idCategory === c.idCategory)))
        }}
      />
    </div>
  )
}

//#region apps/web/src/features/Exp/ExpMonthly/ExpMonthlyForm.tsx
/**
 * ExpMonthlyForm — Bottom continuous-entry panel for Exp_Monthly (aggregate master)
 * + Exp_MonthlySub (line items: supplier/bill/description/vat/amounts/paid per IDD).
 *
 * Flow: pick Category (+ defaults) -> Alt+S (POST /api/exp/monthly) -> saved idMonthly
 * enables the Monthly Subs section -> add subs continuously (Alt+W focus, Enter chains)
 * -> Alt+N starts the next master.
 *
 * The master's Amount / VAmount / Discount / Total / Paid / Balance are trigger-maintained
 * aggregates from the sub rows (Exp_MonthlySub_On_*), mirrored into the read-only fields.
 *
 * Enter chain:
 *   Category (if Category found) Then save master + focus Subs Supplier (New)
 *   Supplier → Description → Bill No (if Supplier and Description found VAT% else master New Entry → Category (New))
 *   VAT% → Amount → Paid (if Amount + Paid <> 0 Then Save/Update else master New Entry → Category (New)) → Save (= add & stay on Supplier for next row)
 *
 * Global shortcuts (active while the panel is open):
 *   Alt+S  save master
 *   Alt+N  new entry (reset master + subs)
 *   Alt+W  focus sub add row
 *   Alt+F  open the sub Description lookup sheet
 *   Alt+C  open the Category lookup sheet
 *   Alt+D  close panel
 *   F9     close panel
 */
//#endregion

import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Plus, RefreshCw, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AibCardError } from '@/core/AibComponents/AibCard'
import { AibCombobox } from '@/core/AibComponents/AibCombobox'
import type { ComboboxOption } from '@/core/AibComponents/AibCombobox'
import { useAuthStore } from '@/features/Auth'
import { getComResources } from '@/features/Com/Resources/Resources.api'
import type { ComResourceDTO } from '@/features/Com/Resources/Resources.types'
import { getComSuppliers, getComSupplier } from '@/features/Com/Supplier/Supplier.api'
import type { ComSupplierDTO } from '@/features/Com/Supplier/Supplier.types'
import { SupplierSheet } from '@/features/Com/Supplier/SupplierSheet/SupplierSheet'
import { getIDMain } from '@/features/Work/Work.api'
import { cn } from '@/core/lib/utils'
import { formatDecimal, generateLookupCode, toTitleCase } from '@/core/lib/Aib.utils'
import {
  createExpMonthly,
  createExpMonthlyCategory,
  createExpMonthlySub,
  deleteExpMonthlySub,
  getExpMonthlyCategories,
  getExpMonthlyDetail,
  getExpMonthlyDescriptionSubs,
  getExpMonthlySubs,
  updateExpMonthly,
  updateExpMonthlySub,
} from '../Exp.api'
import type {
  ExpMonthlyDetailDTO,
  ExpMonthlySubDetailDTO,
  ExpLookup,
  CreateExpMonthlyInput,
  CreateExpMonthlySubInput,
  UpdateExpMonthlyInput,
} from '../Exp.types'
import { ExpMonthlySubTable } from './ExpMonthlySub/ExpMonthlySubTable'
import type { ExpMonthlySubTableHandle } from './ExpMonthlySub/ExpMonthlySubTable'
import { ExpMonthlyCategorySheet } from './ExpMonthlyLookups/ExpMonthlyCategorySheet'

// -- Props --------

interface ExpMonthlyFormProps {
  idd: number
  onSaved: () => void
  onClose: () => void
  initialMonthlyId?: number | null
  initialCategoryId?: number | null
}

// -- Exposed handle (parent Model: Add New → focus Category) --------

export interface ExpMonthlyFormHandle {
  focusCategory: () => void
  newEntry: () => void
}

// -- Form State --------

interface IDMainItem { IDDate: number; WDay: string; Month: string; SDate: string }

interface MasterForm {
  idCategory: number
  idCashier: number
  idPaid: number
}

function createDefaultMaster(): MasterForm {
  return { idCategory: 0, idCashier: 0, idPaid: 0 }
}

// -- Master read-only aggregates (trigger-maintained from subs) --------

interface MasterAmounts {
  amount: number
  vAmount: number
  discount: number
  total: number
  paid: number
  balance: number
}

function blankAmounts(): MasterAmounts {
  return { amount: 0, vAmount: 0, discount: 0, total: 0, paid: 0, balance: 0 }
}

// -- Component --------

export const ExpMonthlyForm = forwardRef<ExpMonthlyFormHandle, ExpMonthlyFormProps>(function ExpMonthlyForm(
  { idd, onSaved, onClose, initialMonthlyId, initialCategoryId }: ExpMonthlyFormProps,
  ref,
) {
  const user = useAuthStore((s) => s.user)

  // Master state — pre-select category when opened from ExpMonthlyCategory drill-down
  const [master, setMaster] = useState<MasterForm>(() => ({
    ...createDefaultMaster(),
    idCategory: initialCategoryId ?? 0,
  }))
  const [savedMonthlyId, setSavedMonthlyId] = useState<number | null>(null)
  // Record the Monthly Subs table is bound to — stays live while the master drafts a new record
  const [subId, setSubId] = useState<number | null>(null)
  const [amounts, setAmounts] = useState<MasterAmounts>(blankAmounts)

  // Working date bucket — initialized from the `idd` prop, updatable via the IDDate Select.
  // Drives new-record month + sub default IDD (distinct from idPaid).
  const [workingIdd, setWorkingIdd] = useState<number>(idd)

  // Sub state
  const [subs, setSubs] = useState<ExpMonthlySubDetailDTO[]>([])

  // Lookups
  const [suppliers, setSuppliers] = useState<ComSupplierDTO[]>([])
  const [categories, setCategories] = useState<ExpLookup[]>([])
  const [descriptions, setDescriptions] = useState<ExpLookup[]>([])
  const [cashierResources, setCashierResources] = useState<ComResourceDTO[]>([])
  const [idMainData, setIdMainData] = useState<IDMainItem[]>([])

  const [extraCats, setExtraCats] = useState<ExpLookup[]>([])

  // UI state
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Supplier create/edit on-the-fly sheet (like Work's customer sheet)
  const [supplierSheetOpen, setSupplierSheetOpen] = useState(false)
  const [supplierInitialFirstName, setSupplierInitialFirstName] = useState('')
  const [supplierEdit, setSupplierEdit] = useState<ComSupplierDTO | null>(null)

  // Category lookup sheet (double-click / Alt+C)
  const [categorySheetOpen, setCategorySheetOpen] = useState(false)
  const [categoryAttempted, setCategoryAttempted] = useState(false)
  const isCategoryValid = master.idCategory > 0
  const isIddValid = workingIdd > 0
  const isIdcValid = master.idCashier > 0
  const isIdpValid = master.idPaid > 0
  const isMasterValid = isCategoryValid && isIddValid && isIdcValid && isIdpValid

  // Refs
  const categoryRef = useRef<HTMLDivElement>(null)
  const saveMasterRef = useRef<HTMLButtonElement>(null)
  const newEntryRef = useRef<HTMLButtonElement>(null)
  const subTableRef = useRef<ExpMonthlySubTableHandle>(null)

  const savedMonthlyIdRef = useRef<number | null>(null)
  savedMonthlyIdRef.current = savedMonthlyId
  const subIdRef = useRef<number | null>(null)
  subIdRef.current = subId

  // Working month bucket (YYYYMM) derived from the IDDate
  const workingMonth = Math.floor(workingIdd / 100)

  // -- Load lookups on mount (and pre-load record if initialMonthlyId is set) --------
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    Promise.all([
      getComSuppliers({}),
      getExpMonthlyCategories(),
      getExpMonthlyDescriptionSubs(),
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

        if (initialMonthlyId) {
          try {
            const record = await getExpMonthlyDetail(initialMonthlyId)
            if (cancelled) return
            setMaster({ idCategory: record.idCategory, idCashier: record.idCashier ?? 0, idPaid: record.idPaid ?? 0 })
            setWorkingIdd(record.idd ?? idd)
            setAmounts({
              amount: record.amount,
              vAmount: record.vAmount,
              discount: record.discount,
              total: record.total,
              paid: record.paid,
              balance: record.balance,
            })
            setSavedMonthlyId(record.idMonthly)
            setSubId(record.idMonthly)
            const subsData = await getExpMonthlySubs(record.idMonthly)
            if (cancelled) return
            setSubs(subsData)
          } catch (err) {
            if (cancelled) return
            console.error('Failed to load record for edit:', err)
            setError('Failed to load record for edit')
          }
        } else {
          setMaster((prev) => ({
            ...prev,
            idCashier: user?.idCashier ?? 0,
            idPaid: user?.idp ?? workingIdd,
          }))
        }
        setLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        console.error('Failed to load monthly form lookups:', err)
        setError('Failed to load categories/descriptions')
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idd, initialMonthlyId])

  // -- Focus helpers --------
  const focusCategory = () => {
    const input = categoryRef.current?.querySelector<HTMLInputElement>('input')
    if (input) {
      input.focus()
      input.select()
    } else {
      categoryRef.current?.querySelector<HTMLInputElement>('input')?.focus()
    }
  }

  useImperativeHandle(ref, () => ({
    focusCategory,
    newEntry: handleNewEntry,
  }))

  // -- Focus Category on Add New (new) vs New Entry on Edit --------
  const didFocusRef = useRef(false)
  useEffect(() => {
    if (didFocusRef.current || loading) return
    didFocusRef.current = true
    const t = setTimeout(() => {
      if (!initialMonthlyId) focusCategory()
      else newEntryRef.current?.focus()
    }, 100)
    return () => clearTimeout(t)
  }, [loading, initialMonthlyId])

  // When Model's Add New is clicked while form is already open (initialMonthlyId -> null), refocus Category
  useEffect(() => {
    if (loading) return
    if (initialMonthlyId == null && didFocusRef.current) {
      const t = setTimeout(() => focusCategory(), 100)
      return () => clearTimeout(t)
    }
  }, [initialMonthlyId, loading])

  // -- Refresh subs after any sub CRUD --------
  const refreshSubs = useCallback(async (idMonthly: number) => {
    try {
      const data = await getExpMonthlySubs(idMonthly)
      setSubs(data)
    } catch (err) {
      console.error('Failed to load monthly subs:', err)
    }
  }, [])

  // -- Refresh master read-only aggregates from DB after sub CRUD --------
  const refreshMasterFromDb = useCallback(async (idMonthly: number) => {
    try {
      const detail = await getExpMonthlyDetail(idMonthly)
      setAmounts({
        amount: detail.amount,
        vAmount: detail.vAmount,
        discount: detail.discount,
        total: detail.total,
        paid: detail.paid,
        balance: detail.balance,
      })
    } catch (err) {
      console.error('Failed to refresh monthly master:', err)
    }
  }, [])

  // -- Save master (create new, or update category when a record is loaded) --------
  const handleSaveMaster = async (focusAfter?: () => void): Promise<boolean> => {
    if (!isIddValid) {
      setError('IDD is required')
      setCategoryAttempted(true)
      return false
    }
    if (!isIdcValid) {
      setError('IDC is required')
      setCategoryAttempted(true)
      return false
    }
    if (!isIdpValid) {
      setError('IDP is required')
      setCategoryAttempted(true)
      return false
    }
    if (master.idCategory === 0) {
      setError('Category is required')
      setCategoryAttempted(true)
      setTimeout(() => focusCategory(), 100)
      return false
    }
    setCategoryAttempted(false)
    try {
      setSaving(true)
      setError(null)

      const existingId = savedMonthlyIdRef.current

      if (existingId !== null) {
        const patch: UpdateExpMonthlyInput = {
          idd: workingIdd,
          idCashier: master.idCashier || null,
          idPaid: master.idPaid || null,
          idCategory: master.idCategory || null,
        }
        await updateExpMonthly(existingId, patch)
        onSaved()
        toast.success('Saved successfully')
        setTimeout(() => (focusAfter ? focusAfter() : newEntryRef.current?.focus()), 150)
        return true
      }

      const input: CreateExpMonthlyInput = {
        idMonth: workingMonth,
        idd: workingIdd,
        idCashier: master.idCashier || null,
        idPaid: master.idPaid || null,
        idLogin: user?.idLogin ?? user?.id ?? 1,
        idCategory: master.idCategory || null,
      }
      const created = await createExpMonthly(input)
      setSavedMonthlyId(created.idMonthly)
      setSubId(created.idMonthly)
      setAmounts({
        amount: created.amount,
        vAmount: created.vAmount,
        discount: created.discount,
        total: created.total,
        paid: created.paid,
        balance: created.balance,
      })
      onSaved()
      toast.success('Saved successfully')
      setTimeout(() => (focusAfter ? focusAfter() : newEntryRef.current?.focus()), 150)
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save monthly expense')
      console.error('Error saving monthly expense:', err)
      return false
    } finally {
      setSaving(false)
    }
  }

  const handleSaveButtonClick = () => {
    handleSaveMaster()
  }

  // -- New entry --------
  const handleNewEntry = () => {
    const fresh = createDefaultMaster()
    fresh.idCategory = initialCategoryId ?? 0
    fresh.idCashier = user?.idCashier ?? 0
    fresh.idPaid = user?.idp ?? workingIdd
    setMaster(fresh)
    setAmounts(blankAmounts())
    setSubs([])
    setSavedMonthlyId(null)
    setSubId(null)
    setError(null)
    setCategoryAttempted(false)
    setTimeout(() => categoryRef.current?.querySelector('input')?.focus(), 100)
  }

  // -- Change the working IDDate (drives the month bucket + new records) --------
  const handleChangeIdDate = (newIdd: number) => {
    if (newIdd === workingIdd) return
    const hasLoadedRecord = savedMonthlyIdRef.current !== null
    setWorkingIdd(newIdd)
    if (newIdd > 0) setCategoryAttempted(false)
    if (hasLoadedRecord) {
      setError(null)
      return
    }
    const fresh = createDefaultMaster()
    fresh.idCashier = user?.idCashier ?? 0
    fresh.idPaid = user?.idp ?? newIdd
    setMaster(fresh)
    setAmounts(blankAmounts())
    setSubs([])
    setSavedMonthlyId(null)
    setSubId(null)
    setError(null)
    setCategoryAttempted(false)
  }

  // -- Create sub (API + refresh; inject the working IDD/idPaid) --------
  const handleCreateSub = async (input: CreateExpMonthlySubInput) => {
    const idMonthly = subIdRef.current
    if (idMonthly === null) return
    try {
      setSaving(true)
      setError(null)
      await createExpMonthlySub({ ...input, idMonthly, idd: workingIdd, idPaid: master.idPaid || workingIdd })
      await refreshSubs(idMonthly)
      await refreshMasterFromDb(idMonthly)
      onSaved()
      toast.success('Saved successfully')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create monthly sub')
      console.error('Error creating monthly sub:', err)
    } finally {
      setSaving(false)
    }
  }

  const handleUpdateSub = async (id: number, patch: Parameters<typeof updateExpMonthlySub>[1]) => {
    const idMonthly = subIdRef.current
    if (idMonthly === null) return
    try {
      setSaving(true)
      setError(null)
      await updateExpMonthlySub(id, patch)
      await refreshSubs(idMonthly)
      await refreshMasterFromDb(idMonthly)
      onSaved()
      toast.success('Saved successfully')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update monthly sub')
      console.error('Error updating monthly sub:', err)
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteSub = async (id: number) => {
    const idMonthly = subIdRef.current
    if (idMonthly === null) return
    try {
      setSaving(true)
      setError(null)
      await deleteExpMonthlySub(id)
      await refreshSubs(idMonthly)
      await refreshMasterFromDb(idMonthly)
      onSaved()
      toast.success('Saved successfully')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete monthly sub')
      console.error('Error deleting monthly sub:', err)
    } finally {
      setSaving(false)
    }
  }

  // -- Global keyboard shortcuts --------
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'c') {
        e.preventDefault()
        setCategorySheetOpen(true)
        return
      }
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
      if (e.altKey && e.key.toLowerCase() === 'w') {
        e.preventDefault()
        subTableRef.current?.focusAddRow()
        return
      }
      if (e.altKey && e.key.toLowerCase() === 'f') {
        e.preventDefault()
        subTableRef.current?.openDescSheet()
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

  const disabledSubs = subId === null

  // -- Master combobox options (Exp_MonthlyCategory lookup) --------
  const allCategories = useMemo(() => {
    return [...extraCats, ...categories].filter(
      (c, i, arr) => c.idCategory && arr.findIndex((x) => x.idCategory === c.idCategory) === i
    )
  }, [extraCats, categories])

  const categoryOptions = useMemo<ComboboxOption<number>[]>(
    () =>
      allCategories.map((c) => ({
        value: c.idCategory!,
        label: c.category!,
        data: { category: c.category!, code: generateLookupCode(c.category!) },
      })),
    [allCategories]
  )

  const categoryCustomFilter = (option: ComboboxOption<number>, searchTerm: string) => {
    const search = searchTerm.toLowerCase()
    return (
      option.label.toLowerCase().includes(search) ||
      String(option.data?.code ?? '').toLowerCase().includes(search) ||
      String(option.data?.category ?? '').toLowerCase().includes(search)
    )
  }

  const handleCreateCategory = async (term: string): Promise<number> => {
    const created = await createExpMonthlyCategory({ category: toTitleCase(term) })
    setExtraCats((prev) => [...prev, created])
    return created.idCategory ?? 0
  }

  // -- Supplier create/edit on the fly --------
  const handleCreateSupplier = (term: string) => {
    setSupplierEdit(null)
    setSupplierInitialFirstName(term)
    setSupplierSheetOpen(true)
  }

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
  }

  return (
    <div className="mt-1 mb-1 space-y-3 border-t pt-2 sm:pt-3">
      {/* AibCard for  Error */}
      {error && <AibCardError error={error} />}

      {loading ? (
        <div className="flex items-center justify-center py-2">
          <div className="w-8 h-8 animate-spin border-4 border-emerald-600 border-t-transparent" />
        </div>
      ) : (
        <div className="space-y-1">

          {/* ── Master Card ────── */}
          <Card>
            <CardContent className="pt-1 pb-1 sm:pt-3 sm:pb-3">
              <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
                <h3 className="flex flex-wrap items-center gap-2 text-base sm:text-lg">
                  <span className="inline-flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-emerald-600">
                    {/* Label for  IDD */}
                    IDD<span className="text-destructive ml-0.5">*</span> :
                    {/* Select for  IDDate */}
                    <Select
                      value={workingIdd.toString()}
                      onValueChange={(value) => handleChangeIdDate(Number(value))}
                      disabled={saving}
                    >
                      <SelectTrigger className={cn("w-full sm:w-28 lg:w-32 h-7 text-xs", categoryAttempted && !isIddValid && "border-destructive")}> 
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
                    IDC<span className="text-destructive ml-0.5">*</span> :
                    {/* Select for  Cashier */}
                    <Select
                      value={master.idCashier.toString()}
                      onValueChange={(value) => {
                        const v = Number(value)
                        setMaster((prev) => ({ ...prev, idCashier: v }))
                        if (v > 0) setCategoryAttempted(false)
                      }}
                      disabled={saving}
                    >
                      <SelectTrigger className={cn("w-full sm:w-28 lg:w-32 h-7 text-xs", categoryAttempted && !isIdcValid && "border-destructive")}> 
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
                    IDP<span className="text-destructive ml-0.5">*</span> :
                    {/* Select for  IDPaid */}
                    <Select
                      value={master.idPaid.toString()}
                      onValueChange={(value) => {
                        const v = Number(value)
                        setMaster((prev) => ({ ...prev, idPaid: v }))
                        if (v > 0) setCategoryAttempted(false)
                      }}
                      disabled={saving}
                    >
                      <SelectTrigger className={cn("w-full sm:w-28 lg:w-32 h-7 text-xs", categoryAttempted && !isIdpValid && "border-destructive")}> 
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
                    ID : {savedMonthlyId !== null ? `${savedMonthlyId}` : '(new)'}
                    {/* Label for  IDMonth */}
                    <span className="ml-2 text-emerald-700">Month : {String(workingMonth).slice(4, 6)}/{String(workingMonth).slice(0, 4)}</span>
                  </span>
                </h3>
                <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-2">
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
                    disabled={saving || !isMasterValid}
                    title={!isMasterValid ? 'IDD, IDC, IDP and Category are required' : 'Alt+S - save master'}
                  >
                    {saving ? <RefreshCw className="w-3 h-3 mr-1 animate-spin" /> : <Save className="w-3 h-3 mr-1" />}
                    {savedMonthlyId !== null ? 'Update' : 'Save'}
                  </Button>
                </div>
              </div>

              {/* Master fields */}
              <div className="mt-1 grid grid-cols-2 gap-2 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 xl:gap-2">
                <div className="col-span-2 md:col-span-2 lg:col-span-3 xl:col-span-2">
                  {/* Label for  Category */}
                  <Label className="text-xs">Category<span className="text-destructive ml-0.5">*</span></Label>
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
                      onChange={(val) => {
                        const v = typeof val === 'number' ? val : 0
                        setMaster((prev) => ({ ...prev, idCategory: v }))
                        if (v > 0) setCategoryAttempted(false)
                      }}
                      options={categoryOptions}
                      placeholder="Search category *"
                      error={categoryAttempted && !isCategoryValid}
                      errorMessage={categoryAttempted && !isCategoryValid ? 'Category is required' : undefined}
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
                          setTimeout(() => {
                            const hasCategory =
                              master.idCategory !== 0 &&
                              allCategories.some((c) => c.idCategory === master.idCategory)
                            if (hasCategory) {
                              handleSaveMaster(() => subTableRef.current?.focusAddRow())
                            } else {
                              focusCategory()
                            }
                          }, 100)
                        }
                      }}
                    />
                  </div>
                </div>
                <div className="col-span-1">
                  {/* Label for  Amount */}
                  <Label className="text-xs">Amount</Label>
                  {/* Display for  Amount (read-only, trigger-maintained) */}
                  <div className="h-8 flex items-center text-xs font-medium text-right tabular-nums">
                    {formatDecimal(amounts.amount)}
                  </div>
                </div>
                <div className="col-span-1">
                  {/* Label for  VAT Amt */}
                  <Label className="text-xs">VAT Amt</Label>
                  {/* Display for  VAT Amt (read-only, trigger-maintained) */}
                  <div className="h-8 flex items-center text-xs font-medium text-right tabular-nums">
                    {formatDecimal(amounts.vAmount)}
                  </div>
                </div>
                <div className="col-span-1">
                  {/* Label for  Disc */}
                  <Label className="text-xs">Disc</Label>
                  {/* Display for  Disc (read-only, trigger-maintained) */}
                  <div className="h-8 flex items-center text-xs font-medium text-right tabular-nums">
                    {formatDecimal(amounts.discount)}
                  </div>
                </div>
                <div className="col-span-1">
                  {/* Label for  Total */}
                  <Label className="text-xs">Total</Label>
                  {/* Display for  Total (read-only, trigger-maintained) */}
                  <div className="h-8 flex items-center text-xs font-semibold text-right tabular-nums">
                    {formatDecimal(amounts.total)}
                  </div>
                </div>
                <div className="col-span-1">
                  {/* Label for  Paid */}
                  <Label className="text-xs">Paid</Label>
                  {/* Display for  Paid (read-only, trigger-maintained) */}
                  <div className="h-8 flex items-center text-xs font-medium text-right tabular-nums">
                    {formatDecimal(amounts.paid)}
                  </div>
                </div>
                <div className="col-span-1">
                  {/* Label for  Balance */}
                  <Label className="text-xs">Balance</Label>
                  {/* Display for  Balance (read-only, trigger-maintained) */}
                  <div className="h-8 flex items-center text-xs font-semibold text-right tabular-nums">
                    {formatDecimal(amounts.balance)}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* ExpMonthlySubTable for  Monthly Subs */}
          <ExpMonthlySubTable
            ref={subTableRef}
            subs={subs}
            descriptions={descriptions}
            suppliers={suppliers}
            idMonthly={subId ?? 0}
            disabled={disabledSubs}
            saving={saving}
            onCreateSub={handleCreateSub}
            onUpdateSub={handleUpdateSub}
            onDeleteSub={handleDeleteSub}
            onCreateSupplier={handleCreateSupplier}
            onFocusMasterPaid={() => {
              saveMasterRef.current?.focus()
            }}
            onSaveMasterRequest={() => handleSaveMaster(() => subTableRef.current?.focusDesc())}
            hasMasterCategory={master.idCategory !== 0}
            onMasterNewEntry={handleNewEntry}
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

      {/* Sheet for  Monthly Categories (lookup add/rename, double-click / Alt+C) */}
      <ExpMonthlyCategorySheet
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
})
//#region apps/web/src/features/Exp/ExpEmp/ExpEmpPaid/ExpEmpPaidForm.tsx
/**
 * ExpEmpPaidForm — Bottom continuous-entry panel for Exp_EmpPaid (master).
 *
 * Flow: fill master -> Alt+S (POST /api/exp/emp-paids) -> saved
 * -> Alt+N starts the next master entry.
 *
 * Enter chain:
 *   Employee Name → Description → Paid (if Paid <> 0) → Save/Update → New Entry → Employee Name
 *
 * Global shortcuts (active while the panel is open):
 *   Alt+S  save master
 *   Alt+N  new entry
 *   Alt+E  close panel
 *   F9     close panel
 */
//#endregion

import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Plus, RefreshCw, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { AibCardError } from '@/core/AibComponents/AibCard'
import { AibCombobox } from '@/core/AibComponents/AibCombobox'
import { AibInputNoSpin } from '@/core/AibComponents/AibInput'
import { useAuthStore } from '@/features/Auth'
import { getComResources } from '@/features/Com/Resources/Resources.api'
import type { ComResourceDTO } from '@/features/Com/Resources/Resources.types'
import { getIDMain } from '@/features/Work/Work.api'
import { formatDecimal, toTitleCase } from '@/core/lib/Aib.utils'
import { ExpEmpCashModel } from './ExpEmpPaidCash/ExpEmpCashModel'
import {
  createExpEmpPaid,
  getExpEmpPaidDescriptions,
  getExpEmpPaidDetail,
  updateExpEmpPaid,
} from '../../Exp.api'
import type {
  CreateExpEmpPaidInput,
  UpdateExpEmpPaidInput,
} from '../../Exp.types'

// -- Props --------

interface ExpEmpPaidFormProps {
  idd: number
  onSaved: () => void
  onClose: () => void
  initialEmployeePaidId?: number | null
}

// -- Form State --------

interface IDMainItem { IDDate: number; WDay: string; Month: string; SDate: string }

interface MasterForm {
  idResources: number
  idPaid: number
  idCashier: number
  description: string
  paid: string
  finalized: boolean
}

function createDefaultMaster(): MasterForm {
  return {
    idResources: 0,
    idPaid: 0,
    idCashier: 0,
    description: '',
    paid: '0.00',
    finalized: false,
  }
}

function parseNum(v: unknown): number {
  return Number(String(v ?? '').replace(/,/g, '')) || 0
}

// -- Component --------

export function ExpEmpPaidForm({ idd, onSaved, onClose, initialEmployeePaidId }: ExpEmpPaidFormProps) {
  const user = useAuthStore((s) => s.user)

  const [master, setMaster] = useState<MasterForm>(createDefaultMaster)
  const [savedEmployeePaidId, setSavedEmployeePaidId] = useState<number | null>(null)

  const [resources, setResources] = useState<ComResourceDTO[]>([])
  const [cashierResources, setCashierResources] = useState<ComResourceDTO[]>([])
  const [idMainData, setIdMainData] = useState<IDMainItem[]>([])
  const [descriptionOptions, setDescriptionOptions] = useState<string[]>([])

  // Working date bucket — initialized from the `idd` prop, updatable via the IDDate Select.
  const [workingIdd, setWorkingIdd] = useState<number>(idd)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Cash audit-log panel — toggled by the Cash button before ID
  const [cashOpen, setCashOpen] = useState(false)

  const resourceRef = useRef<HTMLButtonElement>(null)
  const newEntryRef = useRef<HTMLButtonElement>(null)
  const saveMasterRef = useRef<HTMLButtonElement>(null)
  const paidInputRef = useRef<HTMLInputElement>(null)

  // -- Focus helpers for Enter chain: Employee Name → Description → Paid (if Paid <> 0) → Save/Update → New Entry → Employee Name --------
  const focusEmployee = () => resourceRef.current?.focus()
  const focusDescription = () => {
    const el = document.querySelector<HTMLInputElement>('input[placeholder="Description"]')
    if (el) { el.focus(); el.select() }
  }
  const focusPaid = () => {
    paidInputRef.current?.focus()
    paidInputRef.current?.select()
  }
  const focusSave = () => saveMasterRef.current?.focus()
  const focusNewEntry = () => newEntryRef.current?.focus()

  const savedIdRef = useRef<number | null>(null)
  savedIdRef.current = savedEmployeePaidId

  // -- Load lookups on mount (and pre-load record if initialEmployeePaidId is set) --------
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    Promise.all([getComResources({}), getIDMain(), getExpEmpPaidDescriptions().catch(() => [] as string[])])
      .then(async ([resData, idMainRes, descData]) => {
        if (cancelled) return
        const employeeResourcesRaw = resData.filter(
          (r) => r.Employee === 1 || r.Producer === 1 || r.Director === 1 || r.Executor === 1 || r.Helper === 1
        )
        const employeeResources = employeeResourcesRaw.length > 0 ? employeeResourcesRaw : resData.filter((r) => r.Show === 1)
        setResources(employeeResources.length > 0 ? employeeResources : resData)
        const sortedCashiers = [...resData].sort((a, b) => a.resourceName.localeCompare(b.resourceName))
        setCashierResources(sortedCashiers.filter((r) => r.Cashier === 1))
        setIdMainData(idMainRes.map((item) => ({ ...item, IDDate: Number(item.IDDate) })) as IDMainItem[])
        {
          const raw = Array.isArray(descData) ? (descData as string[]) : []
          const proper = raw.map((d) => toTitleCase(String(d ?? '').trim())).filter((v) => v !== '')
          const deduped = Array.from(new Set(proper)).sort((a, b) => a.localeCompare(b))
          setDescriptionOptions(deduped)
        }

        // If editing an existing record, pre-load master
        if (initialEmployeePaidId) {
          try {
            const record = await getExpEmpPaidDetail(initialEmployeePaidId)
            if (cancelled) return
            setMaster({
              idResources: record.idResources,
              idPaid: record.idPaid,
              idCashier: record.idCashier,
              description: toTitleCase(record.description ?? ''),
              paid: String(record.paid),
              finalized: record.finalized !== 0,
            })
            setSavedEmployeePaidId(record.idEmpPaid)
            setWorkingIdd(record.idd)
          } catch (err) {
            if (cancelled) return
            console.error('Failed to load record for edit:', err)
            setError('Failed to load record for edit')
          }
        } else {
          setMaster((prev) => ({
            ...prev,
            idResources: 0,
            idPaid: (user as unknown as { idp?: number })?.idp ?? idd,
            idCashier: (user as unknown as { idCashier?: number })?.idCashier ?? sortedCashiers.find((r) => r.Cashier === 1)?.idResources ?? 0,
          }))
        }
        setLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        console.error('Failed to load paid form lookups:', err)
        setError('Failed to load resources')
        setLoading(false)
      })
    return () => { cancelled = true }
  }, [idd, initialEmployeePaidId])

  const didFocusRef = useRef(false)
  useEffect(() => {
    if (didFocusRef.current || loading) return
    didFocusRef.current = true
    // Add New (initialEmployeePaidId == null) -> focus Employee Name directly; Edit keeps previous behaviour
    const t = setTimeout(() => {
      if (!initialEmployeePaidId) focusEmployee()
      else newEntryRef.current?.focus()
    }, 100)
    return () => clearTimeout(t)
  }, [loading, initialEmployeePaidId])

  // When Model's Add New is clicked while form is already open (initialEmployeePaidId -> null), refocus Employee Name
  useEffect(() => {
    if (loading) return
    if (initialEmployeePaidId == null && didFocusRef.current) {
      const t = setTimeout(() => focusEmployee(), 100)
      return () => clearTimeout(t)
    }
  }, [initialEmployeePaidId, loading])

  // -- Change the working IDDate (drives new entries) --------
  const handleChangeIdDate = (newIdd: number) => {
    if (newIdd === workingIdd) return
    const hasLoadedRecord = savedIdRef.current !== null
    setWorkingIdd(newIdd)
    if (hasLoadedRecord) {
      setError(null)
      return
    }
    const fresh = createDefaultMaster()
    fresh.idResources = 0
    fresh.idPaid = (user as unknown as { idp?: number })?.idp ?? newIdd
    fresh.idCashier = (user as unknown as { idCashier?: number })?.idCashier ?? cashierResources[0]?.idResources ?? 0
    setMaster(fresh)
    setSavedEmployeePaidId(null)
    setError(null)
  }

  // -- Computed Paid --------
  const computedPaid = useMemo(() => parseNum(master.paid), [master.paid])

  // -- Save master --------
  const handleSaveMaster = async () => {
    if (master.idResources === 0) {
      setError('Please select an employee')
      focusEmployee()
      return
    }
    try {
      setSaving(true)
      setError(null)
      const existingId = savedIdRef.current

      const normalizedDesc = master.description ? toTitleCase(master.description.trim()) : ''
      if (existingId !== null) {
        const patch: UpdateExpEmpPaidInput = {
          idd: workingIdd,
          idPaid: master.idPaid,
          idCashier: master.idCashier,
          idResources: master.idResources,
          description: normalizedDesc || null,
          paid: parseNum(master.paid),
          finalized: master.finalized ? 1 : 0,
        }
        await updateExpEmpPaid(existingId, patch)
        if (normalizedDesc) {
          setDescriptionOptions((prev) =>
            prev.includes(normalizedDesc) ? prev : [...prev, normalizedDesc].sort((a, b) => a.localeCompare(b))
          )
        }
        onSaved()
        toast.success('Saved successfully')
        setTimeout(() => focusNewEntry(), 50)
        return
      }

      const input: CreateExpEmpPaidInput = {
        idd: workingIdd,
        idLogin: user?.idLogin ?? (user as unknown as { id?: number })?.id ?? 1,
        idPaid: master.idPaid,
        idCashier: master.idCashier,
        idResources: master.idResources,
        description: normalizedDesc || null,
        paid: parseNum(master.paid),
        finalized: master.finalized ? 1 : 0,
      }
      const created = await createExpEmpPaid(input)
      setSavedEmployeePaidId(created.idEmpPaid)
      if (normalizedDesc) {
        setDescriptionOptions((prev) =>
          prev.includes(normalizedDesc) ? prev : [...prev, normalizedDesc].sort((a, b) => a.localeCompare(b))
        )
      }
      onSaved()
      toast.success('Saved successfully')
      setTimeout(() => focusNewEntry(), 50)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save paid')
      console.error('Error saving paid:', err)
    } finally {
      setSaving(false)
    }
  }

  // -- New entry --------
  const handleNewEntry = () => {
    const fresh = createDefaultMaster()
    fresh.idResources = 0
    fresh.idPaid = master.idPaid || ((user as unknown as { idp?: number })?.idp ?? workingIdd)
    fresh.idCashier = master.idCashier || ((user as unknown as { idCashier?: number })?.idCashier ?? cashierResources[0]?.idResources ?? 0)
    setMaster(fresh)
    setSavedEmployeePaidId(null)
    setError(null)
    setTimeout(() => focusEmployee(), 50)
  }

  // -- Keyboard shortcuts --------
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 's') { e.preventDefault(); handleSaveMaster(); return }
      if (e.altKey && e.key.toLowerCase() === 'n') { e.preventDefault(); handleNewEntry(); return }
      if ((e.altKey && e.key.toLowerCase() === 'e') || e.key === 'F9') { e.preventDefault(); onClose() }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handleSaveMaster, handleNewEntry])

  return (
    <div className="mt-2 mb-2 space-y-3 border-t pt-2 sm:pt-3">
      {/* AibCard for  Error */}
      {error && <AibCardError error={error} />}

      {loading ? (
        <div className="flex items-center justify-center py-8">
          <div className="w-8 h-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : (
        <div className="space-y-1">
          {/* ── Master Card ────── */}
          {/* Card for Detail */}
          <Card>
            <CardContent className="pt-2 pb-2 sm:pt-3 sm:pb-3">
              <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between lg:gap-3">
                <h3 className="flex flex-wrap items-center gap-2 text-base sm:text-lg">
                  {/* Button for  Cash */}
                  <Button
                    variant={cashOpen ? 'default' : 'outline'}
                    size="sm"
                    className="mr-1 h-7 text-xs"
                    onClick={() => setCashOpen((v) => !v)}
                    disabled={savedEmployeePaidId == null}
                    title={savedEmployeePaidId == null ? 'Save the paid record first' : 'Toggle cash audit log for this Paid ID'}
                  >
                    {cashOpen ? 'Hide Cash' : 'Show Cash'}
                  </Button>
                  <span className="w-auto sm:w-32 pr-2 ml-0 sm:ml-2 font-semibold text-gray-800 text-sm sm:text-base">
                    {/* Label for  ID */}
                    ID : {savedEmployeePaidId !== null ? `${savedEmployeePaidId}` : '(new)'}
                  </span>
                  <span className="ml-0 sm:ml-2 inline-flex flex-wrap items-center gap-1 sm:gap-2 text-xs sm:text-sm font-semibold text-blue-600">
                    {/* Label for  IDD */}
                    IDD :
                    {/* Select for  IDDate */}
                    <Select
                      value={workingIdd.toString()}
                      onValueChange={(value) => handleChangeIdDate(Number(value))}
                      disabled={saving}
                    >
                      <SelectTrigger className="w-full sm:w-28 lg:w-28 mr-1 h-7 text-xs">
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

                    {/* Label for  Paid */}
                    <div className="ml-0 sm:ml-3 flex flex-wrap items-center gap-1 sm:gap-3 text-xs sm:text-sm">
                    Paid :
                    <span className="text-gray-800">{formatDecimal(computedPaid)}</span>
                    </div>
                  </span>
                </h3>
                <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-1">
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
                  <Button ref={newEntryRef} variant="outline" size="sm" onClick={handleNewEntry} title="Alt+N - new entry" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleNewEntry() } }}>
                    {/* Icon for Add */}
                    <Plus className="w-3 h-3 mr-1" /> New Entry
                  </Button>
                  {/* Button for  Save / Update */}
                  <Button ref={saveMasterRef} size="sm" onClick={() => { handleSaveMaster() }} disabled={saving} title="Alt+S - save master" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSaveMaster() } }}>
                    {saving ? <RefreshCw className="w-3 h-3 mr-1 animate-spin" /> : <Save className="w-3 h-3 mr-1" />}
                    {savedEmployeePaidId !== null ? 'Update' : 'Save'}
                  </Button>
                </div>
              </div>

              {/* Master fields — IDC, IDP, Employee, Description, Paid */}
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-2 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-12 xl:gap-2">
                <div className="col-span-1 sm:col-span-1 md:col-span-2 lg:col-span-2 xl:col-span-2">
                  {/* Label for  Cashier */}
                  <Label className="text-xs">Cashier</Label>
                  {/* Select for  Cashier */}
                  <Select
                    value={master.idCashier.toString()}
                    onValueChange={(value) => setMaster((prev) => ({ ...prev, idCashier: Number(value) }))}
                    disabled={saving}
                  >
                    <SelectTrigger className="w-full h-8 text-xs">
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
                </div>
                <div className="col-span-1 sm:col-span-1 md:col-span-2 lg:col-span-2 xl:col-span-2">
                  {/* Label for  Date Paid */}
                  <Label className="text-xs">Date Paid</Label>
                  {/* Select for  Date Paid */}
                  <Select
                    value={master.idPaid.toString()}
                    onValueChange={(value) => setMaster((prev) => ({ ...prev, idPaid: Number(value) }))}
                    disabled={saving}
                  >
                    <SelectTrigger className="w-full h-8 text-xs">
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
                </div>
                <div className="col-span-1 sm:col-span-2 md:col-span-2 lg:col-span-3 xl:col-span-3">
                  {/* Label for  Employee Name */}
                  <Label className="text-xs">Employee Name <span className="text-destructive">*</span></Label>
                  {/* Select for  Employee Name */}
                  <Select
                    value={master.idResources ? String(master.idResources) : ""}
                    onValueChange={(v) => {
                      const id = v ? parseInt(v) : 0
                      setMaster({ ...master, idResources: id })
                    }}
                  >
                    <SelectTrigger
                      ref={resourceRef}
                      className="w-full h-8 text-xs"
                      onKeyDown={(e) => {
                        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                          e.preventDefault()
                          if (resources.length === 0) return
                          const idx = resources.findIndex((r) => r.idResources === master.idResources)
                          let nextIdx: number
                          if (idx === -1) {
                            nextIdx = e.key === 'ArrowRight' ? 0 : resources.length - 1
                          } else {
                            nextIdx = e.key === 'ArrowRight' ? (idx + 1) % resources.length : (idx - 1 + resources.length) % resources.length
                          }
                          const nextId = resources[nextIdx].idResources
                          setMaster((prev) => ({ ...prev, idResources: nextId }))
                          return
                        }
                        if (e.key === 'Enter' && master.idResources !== 0) {
                          e.preventDefault()
                          focusDescription()
                        }
                      }}
                    >
                      <SelectValue placeholder="Select employee" />
                    </SelectTrigger>
                    <SelectContent>
                      {resources.map((r) => (
                        <SelectItem key={r.idResources} value={String(r.idResources)}>{r.resourceName}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-1 sm:col-span-2 md:col-span-2 lg:col-span-3 xl:col-span-3">
                  {/* Label for  Description */}
                  <Label className="text-xs">Description</Label>
                  {/* AibCombobox for  Description */}
                  <AibCombobox
                    value={master.description}
                    onChange={(v) => {
                      if (String(v) === '__note__') return
                      setMaster({ ...master, description: toTitleCase(String(v ?? '')) })
                      setTimeout(() => focusPaid(), 50)
                    }}
                    options={[
                      ...(descriptionOptions.length > 0
                        ? [{ value: '__note__', label: '— Previous descriptions (A-Z) —', disabled: true } as const]
                        : []),
                      ...descriptionOptions.map((d) => ({ value: toTitleCase(d), label: toTitleCase(d) })),
                    ]}
                    placeholder="Description"
                    allowCreate
                    onCreate={(v) => toTitleCase(v)}
                    className="w-full h-8 text-xs"
                    inputClassName="w-full h-8 text-xs"
                    onInputKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        setTimeout(() => focusPaid(), 50)
                      }
                    }}
                  />
                  {/* List note popup */}
                  {descriptionOptions.length > 0 && (
                    <p className="mt-1 text-[10px] text-muted-foreground">Previous: {descriptionOptions.join(', ')}</p>
                  )}
                </div>
                <div className="col-span-1 sm:col-span-2 md:col-span-4 lg:col-span-2 xl:col-span-2">
                  {/* Label for  Paid */}
                  <Label className="text-xs">Paid</Label>
                  {/* AibInputNoSpin for  Paid */}
                  <AibInputNoSpin
                    ref={paidInputRef}
                    wrapperClassName="w-full"
                    className="w-full h-8 text-xs text-right"
                    value={parseNum(master.paid)}
                    onChange={(v) => setMaster({ ...master, paid: String(v) })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        if (parseNum(master.paid) !== 0) focusSave()
                      }
                    }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
          {/* Cash audit-log sub-panel — filtered by Paid ID */}
          {cashOpen && savedEmployeePaidId != null && (
            <ExpEmpCashModel idEmpPaid={savedEmployeePaidId} />
          )}
        </div>
      )}
    </div>
  )
}

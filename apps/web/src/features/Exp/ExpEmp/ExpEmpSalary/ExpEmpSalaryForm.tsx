//#region apps/web/src/features/Exp/ExpEmp/ExpEmpSalary/ExpEmpSalaryForm.tsx
/**
 * ExpEmpSalaryForm — Bottom continuous-entry panel for Exp_EmpSalary (master).
 *
 * Flow: fill master -> Alt+S (POST /api/exp/emp-salaries) -> saved
 * -> Alt+N starts the next master entry.
 *
 * Enter chain:
 *   Employee → Description → Salary (if Salary <> 0) → Save/Update → New Entry → Employee (New)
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { AibCardError } from '@/core/AibComponents/AibCard'
import { AibInputNoSpin } from '@/core/AibComponents/AibInput'
import { useAuthStore } from '@/features/Auth'
import { getComResources } from '@/features/Com/Resources/Resources.api'
import type { ComResourceDTO } from '@/features/Com/Resources/Resources.types'
import { getIDMain } from '@/features/Work/Work.api'
import { formatDecimal, formatIDDDateShortYY } from '@/core/lib/Aib.utils'
import {
  createExpEmpSalary,
  getExpEmpSalaryDetail,
  updateExpEmpSalary,
} from '../../Exp.api'
import type {
  CreateExpEmpSalaryInput,
  UpdateExpEmpSalaryInput,
} from '../../Exp.types'

// -- Props --------

interface ExpEmpSalaryFormProps {
  idd: number
  onSaved: () => void
  onClose: () => void
  initialEmployeeId?: number | null
}

// -- Form State --------

interface IDMainItem { IDDate: number; WDay: string; Month: string; SDate: string }

interface MasterForm {
  idResources: number
  startIdd: number | null
  endIdd: number | null
  description: string
  salary: string
  finalized: boolean
}

function createDefaultMaster(anchorIdd?: number): MasterForm {
  if (anchorIdd) {
    const y = Math.floor(anchorIdd / 10000)
    const m = Math.floor((anchorIdd % 10000) / 100)
    const startIdd = y * 10000 + m * 100 + 1
    const days = new Date(y, m, 0).getDate()
    const endIdd = y * 10000 + m * 100 + days
    return {
      idResources: 0,
      startIdd,
      endIdd,
      description: 'Salary',
      salary: '0.00',
      finalized: false,
    }
  }
  return {
    idResources: 0,
    startIdd: null,
    endIdd: null,
    description: 'Salary',
    salary: '0.00',
    finalized: false,
  }
}

function getMonthBounds(idd: number): { startIdd: number; endIdd: number } {
  const y = Math.floor(idd / 10000)
  const m = Math.floor((idd % 10000) / 100)
  const startIdd = y * 10000 + m * 100 + 1
  const days = new Date(y, m, 0).getDate()
  const endIdd = y * 10000 + m * 100 + days
  return { startIdd, endIdd }
}

function parseNum(v: unknown): number {
  return Number(String(v ?? '').replace(/,/g, '')) || 0
}

// -- Component --------

export function ExpEmpSalaryForm({ idd, onSaved, onClose, initialEmployeeId }: ExpEmpSalaryFormProps) {
  const user = useAuthStore((s) => s.user)

  const [master, setMaster] = useState<MasterForm>(() => createDefaultMaster(idd))
  const [savedEmployeeId, setSavedEmployeeId] = useState<number | null>(null)

  const [resources, setResources] = useState<ComResourceDTO[]>([])
  const [idMainData, setIdMainData] = useState<IDMainItem[]>([])

  // Working date bucket — initialized from the `idd` prop, updatable via the IDDate Select.
  const [workingIdd, setWorkingIdd] = useState<number>(idd)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const resourceRef = useRef<HTMLButtonElement>(null)
  const newEntryRef = useRef<HTMLButtonElement>(null)
  const saveMasterRef = useRef<HTMLButtonElement>(null)
  const descriptionRef = useRef<HTMLInputElement>(null)
  const salaryRef = useRef<HTMLInputElement>(null)

  // -- Focus helpers for Enter chain: Employee → Description → Salary (if Salary <> 0) → Save/Update → New Entry → Employee (New) --------
  const focusEmployee = () => resourceRef.current?.focus()
  const focusDescription = () => {
    descriptionRef.current?.focus()
    descriptionRef.current?.select()
  }
  const focusSalary = () => {
    salaryRef.current?.focus()
    salaryRef.current?.select()
  }
  const focusSave = () => saveMasterRef.current?.focus()
  const focusNewEntry = () => newEntryRef.current?.focus()

  const savedEmployeeIdRef = useRef<number | null>(null)
  savedEmployeeIdRef.current = savedEmployeeId

  // -- Load lookups on mount (and pre-load record if initialEmployeeId is set) --------
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    Promise.all([getComResources({}), getIDMain()])
      .then(async ([resData, idMainRes]) => {
        if (cancelled) return
        const employeeResourcesRaw = resData.filter(
          (r) => r.Employee === 1 || r.Producer === 1 || r.Director === 1 || r.Executor === 1 || r.Helper === 1
        )
        const employeeResources = employeeResourcesRaw.length > 0 ? employeeResourcesRaw : resData.filter((r) => r.Show === 1)
        setResources(employeeResources.length > 0 ? employeeResources : resData)
        setIdMainData(idMainRes.map((item) => ({ ...item, IDDate: Number(item.IDDate) })) as IDMainItem[])

        // If editing an existing record, pre-load master
        if (initialEmployeeId) {
          try {
            const record = await getExpEmpSalaryDetail(initialEmployeeId)
            if (cancelled) return
            setMaster({
              idResources: record.idResources,
              startIdd: record.startIdd,
              endIdd: record.endIdd,
              description: record.description ?? '',
              salary: String(record.salary),
              finalized: record.finalized !== 0,
            })
            setSavedEmployeeId(record.idEmpSalary)
            setWorkingIdd(record.idd)
          } catch (err) {
            if (cancelled) return
            console.error('Failed to load record for edit:', err)
            setError('Failed to load record for edit')
          }
        } else {
          const { startIdd, endIdd } = getMonthBounds(idd)
          setMaster((prev) => ({
            ...prev,
            idResources: 0,
            startIdd,
            endIdd,
          }))
        }
        setLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        console.error('Failed to load salary form lookups:', err)
        setError('Failed to load resources')
        setLoading(false)
      })
    return () => { cancelled = true }
  }, [idd, initialEmployeeId])

  const didFocusRef = useRef(false)
  useEffect(() => {
    if (didFocusRef.current || loading) return
    didFocusRef.current = true
    // Add New (initialEmployeeId == null) -> focus Employee Name directly; Edit keeps previous behaviour
    const t = setTimeout(() => {
      if (!initialEmployeeId) focusEmployee()
      else newEntryRef.current?.focus()
    }, 100)
    return () => clearTimeout(t)
  }, [loading, initialEmployeeId])

  // When Model's Add New is clicked while form is already open (initialEmployeeId -> null), refocus Employee Name
  useEffect(() => {
    if (loading) return
    if (initialEmployeeId == null && didFocusRef.current) {
      const t = setTimeout(() => focusEmployee(), 100)
      return () => clearTimeout(t)
    }
  }, [initialEmployeeId, loading])

  // -- Change the working IDDate (drives new entries) --------
  const handleChangeIdDate = (newIdd: number) => {
    if (newIdd === workingIdd) return
    const hasLoadedRecord = savedEmployeeIdRef.current !== null
    setWorkingIdd(newIdd)
    if (hasLoadedRecord) {
      setError(null)
      return
    }
    const fresh = createDefaultMaster(newIdd)
    fresh.idResources = 0
    setMaster(fresh)
    setSavedEmployeeId(null)
    setError(null)
  }

  // -- Computed Days (End - Start, derived by trigger) --------
  const computedDays = useMemo(() => {
    const s = master.startIdd ?? 0
    const e = master.endIdd ?? 0
    return e !== 0 && s !== 0 ? 1 + e - s : 0
  }, [master.startIdd, master.endIdd])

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
      const existingId = savedEmployeeIdRef.current

      if (existingId !== null) {
        const patch: UpdateExpEmpSalaryInput = {
          idd: workingIdd,
          idResources: master.idResources,
          startIdd: master.startIdd,
          endIdd: master.endIdd,
          description: master.description || null,
          salary: parseNum(master.salary),
          finalized: master.finalized ? 1 : 0,
        }
        await updateExpEmpSalary(existingId, patch)
        onSaved()
        toast.success('Saved successfully')
        setTimeout(() => focusNewEntry(), 50)
        return
      }

      const input: CreateExpEmpSalaryInput = {
        idd: workingIdd,
        idLogin: user?.idLogin ?? (user as unknown as { id?: number })?.id ?? 1,
        idResources: master.idResources,
        startIdd: master.startIdd,
        endIdd: master.endIdd,
        description: master.description || null,
        salary: parseNum(master.salary),
        finalized: master.finalized ? 1 : 0,
      }
      const created = await createExpEmpSalary(input)
      setSavedEmployeeId(created.idEmpSalary)
      onSaved()
      toast.success('Saved successfully')
      setTimeout(() => focusNewEntry(), 50)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save salary')
      console.error('Error saving salary:', err)
    } finally {
      setSaving(false)
    }
  }

  // -- New entry --------
  const handleNewEntry = () => {
    const fresh = createDefaultMaster(workingIdd)
    fresh.idResources = 0
    setMaster(fresh)
    setSavedEmployeeId(null)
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
                  <span className="w-auto sm:w-32 pr-2 ml-0 sm:ml-2 font-semibold text-gray-800 text-sm sm:text-base">
                    {/* Label for  ID */}
                    ID : {savedEmployeeId !== null ? `${savedEmployeeId}` : '(new)'}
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
                      <SelectTrigger className="w-full sm:w-28 lg:w-28 h-7 text-xs">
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

                    {/* Label for  Days */}
                    <div className="ml-0 sm:ml-3 flex flex-wrap items-center gap-1 sm:gap-3 text-xs sm:text-sm">
                    Days :
                    <span className="text-gray-800 border-amber-200">{String(computedDays)}</span>
                    </div>

                    {/* Label for  Salary */}
                    <div className="ml-0 sm:ml-3 flex flex-wrap items-center gap-1 sm:gap-3 text-xs sm:text-sm">
                    Salary :
                    <span className="text-gray-800">{formatDecimal(parseNum(master.salary))}</span>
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
                    {savedEmployeeId !== null ? 'Update' : 'Save'}
                  </Button>
                </div>
              </div>

              {/* Master fields — Employee, Start ID, End ID, Salary, Description */}
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-2 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-12 xl:gap-2">
                <div className="col-span-1 sm:col-span-2 md:col-span-2 lg:col-span-3 xl:col-span-3">
                  {/* Label for  Employee */}
                  <Label className="text-xs">Employee <span className="text-destructive">*</span></Label>
                  {/* Select for  Employee */}
                  <Select value={master.idResources ? String(master.idResources) : ""} onValueChange={(v) => { setMaster({ ...master, idResources: v ? parseInt(v) : 0 }) }}>
                    <SelectTrigger ref={resourceRef} className="h-8 text-xs" onKeyDown={(e) => {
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
                    }}>
                      <SelectValue placeholder="Select employee" />
                    </SelectTrigger>
                    <SelectContent>
                      {resources.map((r) => (
                        <SelectItem key={r.idResources} value={String(r.idResources)}>{r.resourceName}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-1 sm:col-span-1 md:col-span-2 lg:col-span-2 xl:col-span-2">
                  {/* Label for  Start ID */}
                  <Label className="text-xs">Start ID</Label>
                  {/* Select for  StartIDD */}
                  <Select
                    value={master.startIdd != null ? String(master.startIdd) : 'none'}
                    onValueChange={(v) => setMaster({ ...master, startIdd: v === 'none' ? null : Number(v) })}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="Start date" />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      {/* Select Item for  None */}
                      <SelectItem value="none">—</SelectItem>
                      {/* Synthetic start/end if month-end is future (Work_IDMainFinal filters IDDate <= today) */}
                      {master.startIdd != null && !idMainData.some((i) => i.IDDate === master.startIdd) && (
                        <SelectItem key={`start-synth-${master.startIdd}`} value={String(master.startIdd)}>{formatIDDDateShortYY(master.startIdd)}</SelectItem>
                      )}
                      {master.endIdd != null && !idMainData.some((i) => i.IDDate === master.endIdd) && master.endIdd !== master.startIdd && (
                        <SelectItem key={`start-synth-end-${master.endIdd}`} value={String(master.endIdd)}>{formatIDDDateShortYY(master.endIdd)}</SelectItem>
                      )}
                      {idMainData.map((item) => (
                        <SelectItem key={`start-${item.IDDate}`} value={String(item.IDDate)}>{item.SDate}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-1 sm:col-span-1 md:col-span-2 lg:col-span-2 xl:col-span-2">
                  {/* Label for  End ID */}
                  <Label className="text-xs">End ID</Label>
                  {/* Select for  EndIDD */}
                  <Select
                    value={master.endIdd != null ? String(master.endIdd) : 'none'}
                    onValueChange={(v) => setMaster({ ...master, endIdd: v === 'none' ? null : Number(v) })}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="End date" />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      {/* Select Item for  None */}
                      <SelectItem value="none">—</SelectItem>
                      {master.endIdd != null && !idMainData.some((i) => i.IDDate === master.endIdd) && (
                        <SelectItem key={`end-synth-${master.endIdd}`} value={String(master.endIdd)}>{formatIDDDateShortYY(master.endIdd)}</SelectItem>
                      )}
                      {master.startIdd != null && !idMainData.some((i) => i.IDDate === master.startIdd) && master.startIdd !== master.endIdd && (
                        <SelectItem key={`end-synth-start-${master.startIdd}`} value={String(master.startIdd)}>{formatIDDDateShortYY(master.startIdd)}</SelectItem>
                      )}
                      {idMainData.map((item) => (
                        <SelectItem key={`end-${item.IDDate}`} value={String(item.IDDate)}>{item.SDate}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-1 sm:col-span-2 md:col-span-4 lg:col-span-6 xl:col-span-3">
                  {/* Label for  Description */}
                  <Label className="text-xs">Description</Label>
                  {/* Input for  Description */}
                  <Input ref={descriptionRef} className="h-8 text-xs" value={master.description} onChange={(e) => setMaster({ ...master, description: e.target.value })} placeholder="Description" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); focusSalary() } }} />
                </div>
                <div className="col-span-1 sm:col-span-1 md:col-span-2 lg:col-span-2 xl:col-span-2">
                  {/* Label for  Salary */}
                  <Label className="text-xs">Salary</Label>
                  {/* AibInputNoSpin for  Salary */}
                  <AibInputNoSpin ref={salaryRef} wrapperClassName="w-full" className="w-full h-8 text-xs text-right" value={parseNum(master.salary)} onChange={(v) => setMaster({ ...master, salary: String(v) })} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (parseNum(master.salary) !== 0) focusSave() } }} />
                </div>
                
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}

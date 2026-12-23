//#region apps/web/src/features/Cap/CapDeposit/CapDepositForm.tsx
/**
 * CapDepositForm — Simple master form for Cap_Deposit (no subs, no Finalized).
 *
 * Fields: IDD / IDPaid / IDResources (resources-based) + Description + CashOut / CashIn
 * Description: AibCombobox lookup from previous Cap_Deposit descriptions (A-Z, proper case)
 * with Create/Cancel options; defaults to 'Cash' on new entry.
 * Add New: parent opens the form fresh — focus lands on Resources (chain start).
 * Flow: fill -> Save (POST /api/cap/deposit) or Update (PATCH) -> onSaved()
 *
 * Enter chain:
 *   Resources → Description → Cash OUT → Cash IN (if CashOut + CashIn <> 0 Then Save/Update
 *   else stay on Cash IN) → Save/Update (= form stays open in Update mode)
 *
 * Shortcuts:
 *   Alt+S  save
 *   Alt+N  new entry
 *   Alt+D / F9  close
 */
//#endregion

import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Plus, RefreshCw, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AibCardError } from '@/core/AibComponents/AibCard'
import { AibCombobox } from '@/core/AibComponents/AibCombobox'
import { toTitleCase } from '@/core/lib/Aib.utils'
import { getComResources } from '@/features/Com/Resources/Resources.api'
import type { ComResourceDTO } from '@/features/Com/Resources/Resources.types'
import { getIDMain } from '@/features/Work/Work.api'
import { useAuthStore } from '@/features/Auth'
import {
  createCapDeposit,
  getCapDepositDescriptions,
  getCapDepositDetail,
  updateCapDeposit,
} from '@/features/Cap/Cap.api'
import type { CreateCapDepositInput, UpdateCapDepositInput } from '@/features/Cap/Cap.types'

// -- Props --------

interface CapDepositFormProps {
  idd: number
  initialDepositId?: number | null
  onSaved: () => void
  onClose: () => void
}

// -- Helpers --------

interface IDMainItem { IDDate: number; WDay: string; Month: string; SDate: string }

function parseNum(v: unknown): number {
  return Number(String(v ?? '').replace(/,/g, '')) || 0
}

// -- Component --------

export function CapDepositForm({ idd, initialDepositId, onSaved, onClose }: CapDepositFormProps) {
  const user = useAuthStore((s) => s.user)

  // Working date bucket — initialized from the `idd` prop
  const [workingIdd, setWorkingIdd] = useState<number>(idd)
  const [idPaid, setIdPaid] = useState<number>(idd)
  const [idResources, setIdResources] = useState<number>(0)
  const [idCashier, setIdCashier] = useState<number>(0)
  const [description, setDescription] = useState('Cash')
  const [cashOut, setCashOut] = useState('0.00')
  const [cashIn, setCashIn] = useState('0.00')

  // Edit tracking
  const [savedDepositId, setSavedDepositId] = useState<number | null>(initialDepositId ?? null)

  // Lookups
  const [resources, setResources] = useState<ComResourceDTO[]>([])
  const [cashierResources, setCashierResources] = useState<ComResourceDTO[]>([])
  const [idMainData, setIdMainData] = useState<IDMainItem[]>([])
  const [descriptionOptions, setDescriptionOptions] = useState<string[]>([])

  // UI state
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // -- Focus helpers for Enter chain: Resources → Description → Cash OUT → Cash IN (if CashOut + CashIn <> 0 Then Save/Update else stay on Cash IN) → Save/Update --------
  const resourcesRef = useRef<HTMLButtonElement>(null)
  const cashOutRef = useRef<HTMLInputElement>(null)
  const cashInRef = useRef<HTMLInputElement>(null)
  const saveRef = useRef<HTMLButtonElement>(null)
  const focusResources = () => resourcesRef.current?.focus()
  const focusDescription = () => {
    const el = document.querySelector<HTMLInputElement>('input[placeholder="Description"]')
    if (el) { el.focus(); el.select() }
  }
  const focusCashOut = () => {
    cashOutRef.current?.focus()
    cashOutRef.current?.select()
  }
  const focusCashIn = () => {
    cashInRef.current?.focus()
    cashInRef.current?.select()
  }
  const focusSave = () => saveRef.current?.focus()

  // -- Load lookups + pre-load record if editing --------
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    Promise.all([getComResources(), getIDMain(), getCapDepositDescriptions().catch(() => [] as string[])])
      .then(async ([resourceData, idMainRes, descData]) => {
        if (cancelled) return
        const sortedRes = [...resourceData].sort((a, b) => a.resourceName.localeCompare(b.resourceName))
        setResources(sortedRes.filter((r) => r.Depositor === 1))
        setCashierResources(sortedRes.filter((r) => r.Cashier === 1))
        setIdMainData(idMainRes.map((item) => ({ ...item, IDDate: Number(item.IDDate) })) as IDMainItem[])
        {
          const raw = Array.isArray(descData) ? (descData as string[]) : []
          const proper = raw.map((d) => toTitleCase(String(d ?? '').trim())).filter((v) => v !== '')
          const deduped = Array.from(new Set(proper)).sort((a, b) => a.localeCompare(b))
          setDescriptionOptions(deduped)
        }

        if (initialDepositId) {
          try {
            const record = await getCapDepositDetail(initialDepositId)
            if (cancelled) return
            setSavedDepositId(record.idDeposit)
            setWorkingIdd(record.idd)
            setIdPaid(record.idPaid)
            setIdCashier(record.idCashier)
            setIdResources(record.idResources)
            setDescription(toTitleCase(record.description ?? ''))
            setCashOut(String(record.cashOut))
            setCashIn(String(record.cashIn))
          } catch (err) {
            if (cancelled) return
            console.error('Failed to load deposit for edit:', err)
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
        console.error('Failed to load deposit form lookups:', err)
        setError('Failed to load resources')
        setLoading(false)
      })
    return () => { cancelled = true }
  }, [idd, initialDepositId])

  const didFocusRef = useRef(false)
  useEffect(() => {
    if (didFocusRef.current || loading) return
    didFocusRef.current = true
    // Add New (initialDepositId == null) -> focus Resources directly; Edit keeps previous behaviour
    const t = setTimeout(() => {
      if (!initialDepositId) focusResources()
    }, 100)
    return () => clearTimeout(t)
  }, [loading, initialDepositId])

  // When Model's Add New is clicked while form is already open (initialDepositId -> null), refocus Resources
  useEffect(() => {
    if (loading) return
    if (initialDepositId == null && didFocusRef.current) {
      const t = setTimeout(() => focusResources(), 100)
      return () => clearTimeout(t)
    }
  }, [initialDepositId, loading])

  // -- New entry --------
  const handleNewEntry = () => {
    setSavedDepositId(null)
    setDescription('Cash')
    setCashOut('0.00')
    setCashIn('0.00')
    setIdResources(0)
    setError(null)
    setTimeout(() => focusResources(), 50)
  }

  // -- Save master (create or update) --------
  const handleSave = async () => {
    if (idResources === 0) {
      setError('Please select a resource')
      focusResources()
      return
    }
    try {
      setSaving(true)
      setError(null)
      if (savedDepositId !== null) {
        const patch: UpdateCapDepositInput = {
          idd: workingIdd,
          idPaid,
          idCashier,
          idResources,
          description: description || null,
          cashOut: parseNum(cashOut),
          cashIn: parseNum(cashIn),
        }
        await updateCapDeposit(savedDepositId, patch)
        toast.success('Saved successfully')
        onSaved()
      } else {
        const input: CreateCapDepositInput = {
          idd: workingIdd,
          idPaid,
          idLogin: user?.idLogin ?? user?.id ?? 1,
          idCashier,
          idResources,
          description: description || null,
          cashOut: parseNum(cashOut),
          cashIn: parseNum(cashIn),
        }
        const created = await createCapDeposit(input)
        setSavedDepositId(created.idDeposit)
        toast.success('Saved successfully')
        onSaved()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save deposit')
      console.error('Error saving deposit:', err)
    } finally {
      setSaving(false)
    }
  }

  // -- Keyboard shortcuts --------
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault()
        handleSave()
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
  }, [handleSave, handleNewEntry])

  return (
    <div className="mt-2 mb-2 space-y-3 border-t pt-2 sm:pt-3">
      {/* AibCard for  Error */}
      {error && <AibCardError error={error} />}

      {loading ? (
        <div className="flex items-center justify-center py-8">
          <div className="w-8 h-8 animate-spin border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : (
        /* Card for  Deposit Form */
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
                  ID : {savedDepositId !== null ? `${savedDepositId}` : '(new)'}
                </span>
              </h3>
              <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-2">
                {/* Button for  New Entry */}
                <Button variant="outline" size="sm" onClick={handleNewEntry} title="Alt+N - new entry">
                  <Plus className="w-3 h-3 mr-1" /> New Entry
                </Button>
                {/* Button for  Save / Update */}
                <Button ref={saveRef} size="sm" onClick={handleSave} disabled={saving} title="Alt+S - save" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSave() } }}>
                  {saving ? <RefreshCw className="w-3 h-3 mr-1 animate-spin" /> : <Save className="w-3 h-3 mr-1" />}
                  {savedDepositId !== null ? 'Update' : 'Save'}
                </Button>
                {/* Button for  Close */}
                <Button variant="outline" size="sm" onClick={onClose} title="Alt+D / F9 - close">
                  Close
                </Button>
              </div>
            </div>

            {/* Form fields */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-12 xl:gap-2">
              <div className="col-span-1 sm:col-span-2 md:col-span-2 lg:col-span-3 xl:col-span-3">
                {/* Label for  Resources */}
                <Label className="text-xs">Resources</Label>
                {/* Select for  Resources */}
                <Select
                  value={idResources > 0 ? idResources.toString() : ''}
                  onValueChange={(value) => setIdResources(Number(value))}
                  disabled={saving}
                >
                  <SelectTrigger
                    ref={resourcesRef}
                    className="w-full h-8 text-xs"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && idResources !== 0) {
                        e.preventDefault()
                        focusDescription()
                      }
                    }}
                  >
                    <SelectValue placeholder="Select resource" />
                  </SelectTrigger>
                  <SelectContent>
                    {resources.map((r) => (
                      <SelectItem key={r.idResources} value={r.idResources.toString()}>
                        {r.resourceName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-1 sm:col-span-2 md:col-span-3 lg:col-span-4 xl:col-span-5">
                {/* Label for  Description */}
                <Label className="text-xs">Description</Label>
                {/* AibCombobox for  Description */}
                <AibCombobox
                  value={description}
                  onChange={(v) => {
                    if (String(v) === '__note__') return
                    setDescription(toTitleCase(String(v ?? '')))
                    setTimeout(() => focusCashOut(), 50)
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
                      setTimeout(() => focusCashOut(), 50)
                    }
                  }}
                />
                {/* Previous descriptions note */}
                {descriptionOptions.length > 0 && (
                  <p className="mt-1 text-[10px] text-muted-foreground">Previous: {descriptionOptions.join(', ')}</p>
                )}
              </div>
              <div className="col-span-1 sm:col-span-1 text-center">
                {/* Label for  CashOut */}
                <Label className="text-xs">Cash OUT</Label>
                {/* Input for  CashOut */}
                <Input
                  ref={cashOutRef}
                  className="w-full h-8 text-xs text-right"
                  inputMode="decimal"
                  value={cashOut}
                  onChange={(e) => setCashOut(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      focusCashIn()
                    }
                  }}
                  placeholder="0.00"
                />
              </div>
              <div className="col-span-1 sm:col-span-1 text-center">
                {/* Label for  CashIn */}
                <Label className="text-xs">Cash IN</Label>
                {/* Input for  CashIn */}
                <Input
                  ref={cashInRef}
                  className="w-full h-8 text-xs text-right"
                  inputMode="decimal"
                  value={cashIn}
                  onChange={(e) => setCashIn(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      if (parseNum(cashOut) + parseNum(cashIn) !== 0) focusSave()
                    }
                  }}
                  placeholder="0.00"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

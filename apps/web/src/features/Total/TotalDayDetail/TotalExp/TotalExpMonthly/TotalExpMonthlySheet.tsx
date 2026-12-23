//#region apps/web/src/features/Total/TotalDayDetail/TotalExp/TotalExpMonthly/TotalExpMonthlySheet.tsx
/**
 * TotalExpMonthlySheet � Sheet-based drill-down for a single Exp_Monthly record.
 *
 * Opens from the right, shows all monthly expense fields with editable numeric fields,
 * Overtime Items table with edit sub-sheet, and Paid Items with inline CRUD.
 * Mirrors TotalSaleSheet pattern.
 */
//#endregion

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Pencil, Plus, Trash2, Check, X } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'

import {
  getExpMonthlyDetail,
  updateExpMonthly,
  getExpMonthlyOverTimes,
  createExpMonthlyOverTime,
  updateExpMonthlyOverTime,
  deleteExpMonthlyOverTime,
  getExpMonthlyPaids,
  createExpMonthlyPaid,
  updateExpMonthlyPaid,
  deleteExpMonthlyPaid,
} from '../TotalExp.api'
import {
  EXP_MONTHLY_OVERTIME_COLUMNS,
  type ExpMonthlyDetailDTO,
  type UpdateExpMonthlyInput,
  type ExpMonthlyPaidDTO,
  type ExpMonthlyOverTimeDetailDTO,
} from '../TotalExp.types'
import { formatNumber } from '../../../Total.utils'
import { getComResources } from '../../../../Com/Resources/Resources.api'
import type { ComResourceDTO } from '../../../../Com/Resources/Resources.types'
import { AibComboboxIDD } from '@/core/AibComponents/AibCombobox'
import type { AibComboboxIDDOption } from '@/core/AibComponents/AibCombobox'
import { TotalExpMonthlySubSheet } from './TotalExpMonthlySub/TotalExpMonthlySubSheet'

// -- Props ------

interface ExpMonthlySheetProps {
  isOpen: boolean
  onClose: () => void
  idMonthly: number | null
}

// -- Form State ------

interface FormState {
  idd: number
  idResources: number
  salary: string
  extra: string
  overTime: string
  vat: string
  vAmount: string
}

function detailToForm(detail: ExpMonthlyDetailDTO): FormState {
  return {
    idd: detail.idd,
    idResources: detail.idResources,
    salary: String(detail.salary),
    extra: String(detail.extra),
    overTime: String(detail.overTime),
    vat: String(detail.vat),
    vAmount: String(detail.vAmount),
  }
}

function buildPatch(form: FormState, original: ExpMonthlyDetailDTO): UpdateExpMonthlyInput | null {
  const patch: UpdateExpMonthlyInput = {}

  if (form.idd !== original.idd) patch.idd = form.idd
  if (form.idResources !== original.idResources) patch.idResources = form.idResources

  const numericFields: { key: keyof FormState; origKey: keyof ExpMonthlyDetailDTO; patchKey: keyof UpdateExpMonthlyInput }[] = [
    { key: 'salary',   origKey: 'salary',   patchKey: 'salary' },
    { key: 'extra', origKey: 'extra', patchKey: 'extra' },
    { key: 'overTime', origKey: 'overTime', patchKey: 'overTime' },
    { key: 'vat',      origKey: 'vat',      patchKey: 'vat' },
    { key: 'vAmount',  origKey: 'vAmount',  patchKey: 'vAmount' },
  ]

  for (const { key, origKey, patchKey } of numericFields) {
    const parsed = parseFloat(form[key] as string)
    if (Number.isNaN(parsed)) return null
    if (parsed !== original[origKey]) patch[patchKey] = parsed
  }

  if (Object.keys(patch).length === 0) return null
  return patch
}

// -- Display Fields ------

const DISPLAY_FIELDS: { key: keyof ExpMonthlyDetailDTO; label: string }[] = [
  { key: 'idMonthly',    label: 'Monthly #' },
  { key: 'loginName',    label: 'Login' },
  { key: 'cashierName',  label: 'Cashier' },
  { key: 'idMonth',      label: 'Month ID' },
  { key: 'description',  label: 'Description' },
  { key: 'mExp',         label: 'MExp' },
  { key: 'empl',         label: 'Empl' },
]

// -- Component ------

export function ExpMonthlySheet({
  isOpen,
  onClose,
  idMonthly,
}: ExpMonthlySheetProps) {
  const [detail, setDetail] = useState<ExpMonthlyDetailDTO | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState<FormState | null>(null)
  const [original, setOriginal] = useState<ExpMonthlyDetailDTO | null>(null)

  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState(false)

  const [resources, setResources] = useState<ComResourceDTO[]>([])

  // Overtime items state
  const [overtimes, setOvertimes] = useState<ExpMonthlyOverTimeDetailDTO[]>([])
  const [overtimesLoaded, setOvertimesLoaded] = useState(false)
  const [overtimeEditSheet, setOvertimeEditSheet] = useState<{ isOpen: boolean; item: ExpMonthlyOverTimeDetailDTO | null }>({ isOpen: false, item: null })

  // Paid items state
  const [paids, setPaids] = useState<ExpMonthlyPaidDTO[]>([])
  const [paidEditingId, setPaidEditingId] = useState<number | null>(null)
  const [paidEditData, setPaidEditData] = useState<Partial<ExpMonthlyPaidDTO>>({})
  const [isAddingPaid, setIsAddingPaid] = useState(false)
  const [newPaidData, setNewPaidData] = useState<Partial<ExpMonthlyPaidDTO>>({})

  // -- Derived: dirty state ------

  const isDirty = useMemo(() => {
    if (!form || !original) return false
    const patch = buildPatch(form, original)
    return patch !== null && Object.keys(patch).length > 0
  }, [form, original])

  // -- IDD options ------

  const iddOptions = useMemo((): AibComboboxIDDOption[] => {
    if (!form) return []
    const s = String(form.idd).padStart(8, '0')
    return [{ value: form.idd, label: `${s.slice(6, 8)}/${s.slice(4, 6)}/${s.slice(0, 4)}` }]
  }, [form?.idd])

  // -- Computed total ------

  const computedTotal = useMemo(() => {
    if (!form) return 0
    return (parseFloat(form.salary) || 0) + (parseFloat(form.extra) || 0) + (parseFloat(form.overTime) || 0)
  }, [form?.salary, form?.extra, form?.overTime])

  // -- Fetch on open ------

  useEffect(() => {
    if (!isOpen || idMonthly === null) {
      setDetail(null); setForm(null); setOriginal(null); setError(null)
      setSaveError(null); setSaveSuccess(false)
      setOvertimes([]); setOvertimesLoaded(false)
      setPaids([])
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)
    setSaveError(null)
    setSaveSuccess(false)

    Promise.all([
      getExpMonthlyDetail(idMonthly),
      getComResources({}),
    ])
      .then(([data, resourceData]) => {
        if (!cancelled) {
          setDetail(data)
          setForm(detailToForm(data))
          setOriginal(data)
          setResources(resourceData)
          setLoading(false)
          loadOvertimes(data.idMonthly)
          loadPaids(data.idMonthly)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load monthly detail')
          setLoading(false)
        }
      })

    return () => { cancelled = true }
  }, [isOpen, idMonthly])

  // -- Load helpers ------

  const loadOvertimes = async (mid: number) => {
    try {
      const data = await getExpMonthlyOverTimes(mid)
      setOvertimes(data)
      setOvertimesLoaded(true)
    } catch (err) {
      console.error('Failed to load overtimes:', err)
      setOvertimesLoaded(true)
    }
  }

  const loadPaids = async (mid: number) => {
    try {
      const data = await getExpMonthlyPaids(mid)
      setPaids(data)
    } catch (err) {
      console.error('Failed to load paid items:', err)
    }
  }

  // -- Retry ------

  const handleRetry = () => {
    if (idMonthly === null) return
    setLoading(true); setError(null)
    Promise.all([getExpMonthlyDetail(idMonthly), getComResources({})])
      .then(([data, rd]) => {
        setDetail(data); setForm(detailToForm(data)); setOriginal(data)
        setResources(rd); setLoading(false)
        loadOvertimes(data.idMonthly); loadPaids(data.idMonthly)
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load monthly detail')
        setLoading(false)
      })
  }

  // -- Save ------

  const handleSave = async () => {
    if (!form || !original || idMonthly === null) return
    const patch = buildPatch(form, original)
    if (!patch || Object.keys(patch).length === 0) return

    setSaving(true); setSaveError(null); setSaveSuccess(false)
    try {
      const updated = await updateExpMonthly(idMonthly, patch)
      setOriginal(updated); setForm(detailToForm(updated)); setDetail(updated)
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 3000)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    if (original) setForm(detailToForm(original))
    setSaveError(null); setSaveSuccess(false)
  }

  // -- Overtime handlers ------

  const handleOpenOvertimeEdit = useCallback((item: ExpMonthlyOverTimeDetailDTO) => {
    setOvertimeEditSheet({ isOpen: true, item })
  }, [])

  const handleCloseOvertimeEdit = useCallback(() => {
    setOvertimeEditSheet({ isOpen: false, item: null })
  }, [])

  const handleOvertimeSaved = useCallback((updatedItem: ExpMonthlyOverTimeDetailDTO) => {
    setOvertimes((prev) => {
      const exists = prev.find(o => o.idOverTime === updatedItem.idOverTime)
      if (exists) {
        return prev.map(o => o.idOverTime === updatedItem.idOverTime ? updatedItem : o)
      }
      return [...prev, updatedItem]
    })
    if (detail) {
      getExpMonthlyDetail(detail.idMonthly).then(updated => {
        setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
      }).catch(() => {})
    }
  }, [detail])

  const handleDeleteOvertime = async (item: ExpMonthlyOverTimeDetailDTO) => {
    if (!confirm(`Delete overtime #${item.idOverTime}?`)) return
    try {
      await deleteExpMonthlyOverTime(item.idOverTime)
      setOvertimes(prev => prev.filter(o => o.idOverTime !== item.idOverTime))
      if (detail) {
        const updated = await getExpMonthlyDetail(detail.idMonthly)
        setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to delete overtime')
    }
  }

  // -- Paid handlers ------

  const handlePaidStartEdit = (paid: ExpMonthlyPaidDTO) => {
    setPaidEditingId(paid.idMonthlyPaid)
    setPaidEditData({ ...paid })
  }

  const handlePaidCancelEdit = () => {
    setPaidEditingId(null)
    setPaidEditData({})
  }

  const handlePaidSave = async () => {
    if (paidEditingId === null) return
    const patch: any = {}
    if (paidEditData.description !== undefined) patch.description = paidEditData.description
    if (paidEditData.paid !== undefined) patch.paid = paidEditData.paid

    if (Object.keys(patch).length === 0) { handlePaidCancelEdit(); return }

    try {
      const updated = await updateExpMonthlyPaid(paidEditingId, patch)
      if (updated) {
        setPaids(prev => prev.map(p => p.idMonthlyPaid === paidEditingId ? { ...p, ...updated } : p))
      }
      handlePaidCancelEdit()
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save paid item')
    }
  }

  const handlePaidStartAdd = () => {
    setIsAddingPaid(true)
    setNewPaidData({
      idMonthly: detail?.idMonthly,
      idLogin: detail?.idLogin,
      idCashier: detail?.idCashier,
      idPaid: 1,
      description: '',
      paid: 0,
    })
  }

  const handlePaidCancelAdd = () => {
    setIsAddingPaid(false)
    setNewPaidData({})
  }

  const handlePaidSaveNew = async () => {
    if (!detail) return
    try {
      const created = await createExpMonthlyPaid({
        idMonthly: detail.idMonthly,
        idLogin: detail.idLogin,
        idCashier: detail.idCashier,
        idPaid: newPaidData.idPaid ?? 1,
        description: newPaidData.description ?? '',
        paid: newPaidData.paid ?? 0,
      })
      setPaids(prev => [...prev, created])
      handlePaidCancelAdd()
      const updated = await getExpMonthlyDetail(detail.idMonthly)
      setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to create paid item')
    }
  }

  const handlePaidDelete = async (paid: ExpMonthlyPaidDTO) => {
    if (!confirm('Delete this paid item?')) return
    try {
      await deleteExpMonthlyPaid(paid.idMonthlyPaid)
      setPaids(prev => prev.filter(p => p.idMonthlyPaid !== paid.idMonthlyPaid))
      if (detail) {
        const updated = await getExpMonthlyDetail(detail.idMonthly)
        setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to delete paid item')
    }
  }

  // -- Render ------

  return (
    <>
    {/* Sheet for  Monthly Expense Detail */}
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent side="right" className="w-full sm:max-w-3xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>
            {detail ? `Total Monthly Expense - #${detail.idMonthly}` : 'Monthly Expense Detail'}
          </SheetTitle>
        </SheetHeader>

        {/* Loading spinner */}
        {loading && (
          <div className="py-8 text-center text-muted-foreground italic">Loading monthly record…</div>
        )}

        {/* Error message */}
        {error && !loading && (
          <div className="flex flex-col items-center gap-4 py-8">
            <p className="text-destructive text-sm">{error}</p>
            {/* Button for Retry */}
            <button type="button" className="text-sm text-primary underline underline-offset-4 hover:text-primary/80" onClick={handleRetry}>Retry</button>
          </div>
        )}

        {!loading && !error && detail && form && (
          <>
            {/* -- Display-only fields ------ */}
            <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
              {DISPLAY_FIELDS.map(({ key, label }) => (
                <div key={key} className="flex justify-between border-b border-border/40 py-1">
                  <span className="text-muted-foreground">{label}</span>
                  <span className="font-medium">{String(detail[key] ?? '�')}</span>
                </div>
              ))}
            </div>

            {/* -- Editable fields ------ */}
            <div className="mt-6">
              <div className="grid grid-cols-3 gap-x-4 gap-y-3">
                <div className="space-y-1">
                  {/* Label for  Date */}
                  <Label className="text-xs text-center w-full block">Date</Label>
                  {/* AibCombobox for  Date */}
                  <AibComboboxIDD value={form.idd} onChange={(val) => setForm(prev => prev ? { ...prev, idd: val } : prev)} options={iddOptions} placeholder="Date" className="w-full" />
                </div>
                <div className="space-y-1">
                  {/* Label for  Resource */}
                  <Label className="text-xs text-center w-full block">Resource</Label>
                  {/* Select for  Resource */}
                  <Select value={String(form.idResources)} onValueChange={(v) => setForm(prev => prev ? { ...prev, idResources: parseInt(v) } : prev)}>
                    <SelectTrigger className="h-8 text-sm bg-white"><SelectValue placeholder="Select resource" /></SelectTrigger>
                    <SelectContent>
                      {resources.map((c) => (<SelectItem key={c.idResources} value={String(c.idResources)}>{c.resourceName}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
                <div />

                <FieldDisplay label="Salary" value={Number(form.salary)} />
                <FieldDisplay label="Extra" value={Number(form.extra)} />
                <ComputedDisplay label="Total" value={computedTotal} />

                <FieldDisplay label="OverTime" value={Number(form.overTime)} />
                <FieldDisplay label="VAT%" value={Number(form.vat)} />
                <FieldDisplay label="VAT Amt" value={Number(form.vAmount)} />
              </div>
            </div>

            {/* -- Save/Cancel ------ */}
            <div className="mt-4 flex items-center gap-4">
              {/* Button for Save Changes */}
              <Button onClick={handleSave} disabled={!isDirty || saving} size="sm">{saving ? 'Saving…' : 'Save Changes'}</Button>
              {/* Button for Cancel */}
              <Button variant="outline" onClick={handleCancel} disabled={!isDirty || saving} size="sm">Cancel</Button>
              {saveSuccess && <span className="text-sm text-green-600 font-medium">Changes saved</span>}
              {saveError && <span className="text-sm text-destructive font-medium">{saveError}</span>}
            </div>

            {/* -- Overtime Items section ------ */}
            {/* Columns: Action | Description | Qty | Rate | Amount | Disc */}
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-sm font-semibold">Overtime Items</h3>
                {/* Button for Action */}
                <Button variant="ghost" size="sm" className="h-6 text-xs text-green-600" onClick={() => {
                  setOvertimeEditSheet({ isOpen: true, item: {
                    idOverTime: 0, idMonthly: detail.idMonthly, idDescription: 0,
                    descriptionName: '', qty: 1, rate: 0, discount: 0, amount: 0,
                  }})
                }}>
                  {/* Icon for Add */}
                  <Plus className="w-3 h-3 mr-1" /> Add New
                </Button>
              </div>

              {!overtimesLoaded ? (
                <p className="py-4 text-center text-muted-foreground text-sm">Loading overtime items�</p>
              ) : overtimes.length === 0 ? (
                <p className="py-4 text-center text-muted-foreground text-sm">No overtime items for this record.</p>
              ) : (
                <div className="rounded-md border overflow-x-auto">
                  <table className="w-full border-collapse text-xs">
                    <thead className="sticky top-0 z-10 bg-muted/60">
                      <tr>
                        {EXP_MONTHLY_OVERTIME_COLUMNS.map((col) => (
                          <th key={col.key} className={`border-b border-r p-2 font-medium whitespace-nowrap ${col.align === 'left' ? 'text-left' : 'text-right'}`}>
                            {col.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {overtimes.map((item) => {
                        const numericKeys: Record<string, boolean> = {
                          qty: true, rate: true, amount: true, discount: true,
                        }
                        return (
                          <tr key={item.idOverTime} className="hover:bg-muted/20">
                            {EXP_MONTHLY_OVERTIME_COLUMNS.map((col) => {
                              if (col.key === 'action') {
                                return (
                                  <td key="action" className="border-b border-r p-1 text-center whitespace-nowrap">
                                    {/* Button for Edit */}
                                    <Button variant="ghost" size="icon" className="h-5 w-5" onClick={(e) => { e.stopPropagation(); handleOpenOvertimeEdit(item) }}>
                                      {/* Icon for Edit */}
                                      <Pencil className="h-3 w-3" />
                                    </Button>
                                    {/* Button for Delete */}
                                    <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={(e) => { e.stopPropagation(); handleDeleteOvertime(item) }}>
                                      {/* Icon for Delete */}
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                  </td>
                                )
                              }
                              const value = item[col.key as keyof ExpMonthlyOverTimeDetailDTO]
                              return (
                                <td key={col.key} className={`border-b border-r p-1 whitespace-nowrap ${col.align === 'left' ? 'text-left' : 'text-right tabular-nums'}`}>
                                  {numericKeys[col.key] ? formatNumber(value as number) : (value ?? '�')}
                                </td>
                              )
                            })}
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* -- Paid Items section ------ */}
            {/* Columns: Description | Paid | Action */}
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-sm font-semibold">Paid Items</h3>
                {/* Button for Add */}
                <Button variant="ghost" size="sm" className="h-6 text-xs text-green-600" onClick={handlePaidStartAdd}>
                  {/* Icon for Add */}
                  <Plus className="w-3 h-3 mr-1" /> Add
                </Button>
              </div>

              {paids.length === 0 && !isAddingPaid ? (
                <p className="py-4 text-center text-muted-foreground text-sm">No paid items for this record.</p>
              ) : (
                <div className="rounded-md border overflow-x-auto">
                  <table className="text-xs border" style={{ tableLayout: 'fixed', width: '100%' }}>
                    <thead>
                      <tr className="bg-muted/40">
                        {/* Table Headers */}
                        <th className="border p-1 text-left" style={{ width: 'auto' }}>Description</th>
                        <th className="border p-1 text-right" style={{ width: '90px' }}>Paid</th>
                        <th className="border p-1 text-center" style={{ width: '50px' }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {isAddingPaid && (
                        <tr className="bg-blue-50">
                          <td className="border p-1">
                            {/* Input for  description */}
                            <Input className="h-6 text-xs w-full" value={newPaidData.description ?? ''} onChange={(e) => setNewPaidData(prev => ({ ...prev, description: e.target.value }))} autoFocus />
                          </td>
                          <td className="border p-1">
                            {/* Input for  paid */}
                            <Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(newPaidData.paid ?? 0)} onChange={(e) => setNewPaidData(prev => ({ ...prev, paid: parseFloat(e.target.value) || 0 }))} />
                          </td>
                          <td className="border p-1 text-center">
                            {/* Button for Save */}
                            <Button variant="ghost" size="icon" className="h-5 w-5 text-green-600" onClick={handlePaidSaveNew}><Check className="w-3 h-3" /></Button>
                            {/* Button for Cancel */}
                            <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handlePaidCancelAdd}><X className="w-3 h-3" /></Button>
                          </td>
                        </tr>
                      )}
                      {paids.map((paid) => (
                        paidEditingId === paid.idMonthlyPaid ? (
                          <tr key={paid.idMonthlyPaid} className="bg-yellow-50">
                            <td className="border p-1">
                              {/* Input for Field */}
                              <Input className="h-6 text-xs w-full" value={paidEditData.description ?? ''} onChange={(e) => setPaidEditData(prev => ({ ...prev, description: e.target.value }))} autoFocus />
                            </td>
                            <td className="border p-1">
                              {/* Input for Field */}
                              <Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(paidEditData.paid ?? 0)} onChange={(e) => setPaidEditData(prev => ({ ...prev, paid: parseFloat(e.target.value) || 0 }))} />
                            </td>
                            <td className="border p-1 text-center">
                              {/* Button for Save */}
                              <Button variant="ghost" size="icon" className="h-5 w-5 text-green-600" onClick={handlePaidSave}><Check className="w-3 h-3" /></Button>
                              {/* Button for Cancel */}
                              <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handlePaidCancelEdit}><X className="w-3 h-3" /></Button>
                            </td>
                          </tr>
                        ) : (
                          <tr key={paid.idMonthlyPaid} className="hover:bg-muted/10">
                            <td className="border p-1">{paid.description || '�'}</td>
                            <td className="border p-1 text-right tabular-nums">{formatNumber(paid.paid)}</td>
                            <td className="border p-1 text-center">
                              {/* Button for Edit */}
                              <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => handlePaidStartEdit(paid)}><Pencil className="w-2.5 h-2.5" /></Button>
                              {/* Button for Delete */}
                              <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={() => handlePaidDelete(paid)}><Trash2 className="w-2.5 h-2.5" /></Button>
                            </td>
                          </tr>
                        )
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>

    {/* -- Overtime Edit Sub-Sheet ------ */}
    <TotalExpMonthlySubSheet
      isOpen={overtimeEditSheet.isOpen}
      onClose={handleCloseOvertimeEdit}
      item={overtimeEditSheet.item}
      idMonthly={detail?.idMonthly ?? 0}
      onSaved={handleOvertimeSaved}
    />
    </>
  )
}

// -- Helper sub-components ------

function FieldDisplay({ label, value }: { label: string; value: number }) {
  return (
    <div className="space-y-1">
      {/* Label for display field */}
      <Label className="text-xs text-center w-full block">{label}</Label>
      <div className="h-8 text-sm tabular-nums flex items-center justify-center border border-border rounded bg-white">
        {formatNumber(value || 0)}
      </div>
    </div>
  )
}

function ComputedDisplay({ label, value }: { label: string; value: number }) {
  return (
    <div className="space-y-1">
      {/* Label for Field */}
      <Label className="text-xs text-center w-full block">{label}</Label>
      <div className="h-8 text-sm tabular-nums flex items-center justify-center border border-border rounded bg-white">
        {formatNumber(value)}
      </div>
    </div>
  )
}

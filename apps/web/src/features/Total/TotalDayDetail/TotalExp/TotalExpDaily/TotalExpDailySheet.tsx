//#region apps/web/src/features/Total/TotalDayDetail/TotalExp/TotalExpDaily/TotalExpDailySheet.tsx
/**
 * TotalExpDailySheet � Sheet-based drill-down for a single Exp_Daily record.
 *
 * Opens from the right, shows all expense fields with editable numeric fields,
 * Cash table with inline CRUD (Paid only), and Daily Sub table with edit sheet.
 * Mirrors TotalSaleSheet pattern with same sections.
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
  getExpDailyDetail,
  updateExpDaily,
  getExpDailyCash,
  createExpDailyCash,
  updateExpDailyCash,
  deleteExpDailyCash,
  getExpDailySubs,
  deleteExpDailySub,
} from '../TotalExp.api'
import {
  EXP_DAILY_SUB_COLUMNS,
  type ExpDailyDetailDTO,
  type UpdateExpDailyInput,
  type ExpDailySubDetailDTO,
  type ExpDailyCashDTO,
} from '../TotalExp.types'
import { formatNumber } from '../../../Total.utils'
import { getComSuppliers } from '../../../../Com/Supplier/Supplier.api'
import type { ComSupplierDTO } from '../../../../Com/Supplier/Supplier.types'
import { AibComboboxIDD } from '@/core/AibComponents/AibCombobox'
import type { AibComboboxIDDOption } from '@/core/AibComponents/AibCombobox'
import { TotalExpDailySubSheet } from './TotalExpDailySub/TotalExpDailySubSheet'

// -- Props ------

interface ExpDailySheetProps {
  isOpen: boolean
  onClose: () => void
  idDaily: number | null
}

// -- Form State ------

interface FormState {
  idd: number
  idSupplier: number
  amount: string
  discount: string
  total: string
  paid: string
  balance: string
  vat: string
  vAmount: string
  finalized: boolean
}

function detailToForm(detail: ExpDailyDetailDTO): FormState {
  return {
    idd: detail.idd,
    idSupplier: detail.idSupplier,
    amount: String(detail.amount),
    discount: String(detail.discount),
    total: String(detail.total),
    paid: String(detail.paid),
    balance: String(detail.balance),
    vat: String(detail.vat),
    vAmount: String(detail.vAmount),
    finalized: detail.finalized !== 0,
  }
}

function buildPatch(form: FormState, original: ExpDailyDetailDTO): UpdateExpDailyInput | null {
  const patch: UpdateExpDailyInput = {}

  if (form.idd !== original.idd) patch.idd = form.idd
  if (form.idSupplier !== original.idSupplier) patch.idSupplier = form.idSupplier

  const numericFields: { key: keyof FormState; origKey: keyof ExpDailyDetailDTO; patchKey: keyof UpdateExpDailyInput }[] = [
    { key: 'amount',   origKey: 'amount',   patchKey: 'amount' },
    { key: 'discount', origKey: 'discount', patchKey: 'discount' },
    { key: 'total',    origKey: 'total',    patchKey: 'total' },
    { key: 'paid',     origKey: 'paid',     patchKey: 'paid' },
    { key: 'balance',  origKey: 'balance',  patchKey: 'balance' },
    { key: 'vat',      origKey: 'vat',      patchKey: 'vat' },
    { key: 'vAmount',  origKey: 'vAmount',  patchKey: 'vAmount' },
  ]

  for (const { key, origKey, patchKey } of numericFields) {
    const parsed = parseFloat(form[key] as string)
    if (Number.isNaN(parsed)) return null
    if (parsed !== original[origKey]) patch[patchKey] = parsed
  }

  const newFinalized = form.finalized ? 1 : 0
  if (newFinalized !== original.finalized) patch.finalized = newFinalized

  return patch
}

// -- Display Fields ------

const DISPLAY_FIELDS: { key: keyof ExpDailyDetailDTO; label: string }[] = [
  { key: 'idDaily',      label: 'Daily #' },
  { key: 'loginName',    label: 'Login' },
  { key: 'cashierName',  label: 'Cashier' },
  { key: 'pending',      label: 'Pending' },
  { key: 'return_',      label: 'Return' },
  { key: 'pay',          label: 'Pay' },
]

// -- Component ------

export function ExpDailySheet({
  isOpen,
  onClose,
  idDaily,
}: ExpDailySheetProps) {
  const [detail, setDetail] = useState<ExpDailyDetailDTO | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState<FormState | null>(null)
  const [original, setOriginal] = useState<ExpDailyDetailDTO | null>(null)

  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState(false)

  const [suppliers, setSuppliers] = useState<ComSupplierDTO[]>([])

  // Cash state
  const [cashEntries, setCashEntries] = useState<ExpDailyCashDTO[]>([])
  const [cashEditingId, setCashEditingId] = useState<number | null>(null)
  const [cashEditData, setCashEditData] = useState<Partial<ExpDailyCashDTO>>({})
  const [isAddingCash, setIsAddingCash] = useState(false)
  const [newCashData, setNewCashData] = useState<Partial<ExpDailyCashDTO>>({})

  // Sub-items state
  const [subs, setSubs] = useState<ExpDailySubDetailDTO[]>([])
  const [subsLoaded, setSubsLoaded] = useState(false)
  const [subEditSheet, setSubEditSheet] = useState<{ isOpen: boolean; sub: ExpDailySubDetailDTO | null }>({ isOpen: false, sub: null })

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

  // -- Fetch on open ------

  useEffect(() => {
    if (!isOpen || idDaily === null) {
      setDetail(null); setForm(null); setOriginal(null); setError(null)
      setSaveError(null); setSaveSuccess(false)
      setCashEntries([]); setSubs([]); setSubsLoaded(false)
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)
    setSaveError(null)
    setSaveSuccess(false)

    Promise.all([
      getExpDailyDetail(idDaily),
      getComSuppliers({}),
    ])
      .then(([data, supplierData]) => {
        if (!cancelled) {
          setDetail(data)
          setForm(detailToForm(data))
          setOriginal(data)
          setSuppliers(supplierData)
          setLoading(false)
          loadSubDetails(data.idDaily)
          loadCash(data.idDaily)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load daily expense detail')
          setLoading(false)
        }
      })

    return () => { cancelled = true }
  }, [isOpen, idDaily])

  // -- Load helpers ------

  const loadCash = async (dailyId: number) => {
    try {
      const data = await getExpDailyCash(dailyId)
      setCashEntries(data)
    } catch (err) {
      console.error('Failed to load cash:', err)
    }
  }

  const loadSubDetails = async (dailyId: number) => {
    try {
      const data = await getExpDailySubs(dailyId)
      setSubs(data)
      setSubsLoaded(true)
    } catch (err) {
      console.error('Failed to load subs:', err)
      setSubsLoaded(true)
    }
  }

  // -- Retry ------

  const handleRetry = () => {
    if (idDaily === null) return
    setLoading(true); setError(null)
    Promise.all([getExpDailyDetail(idDaily), getComSuppliers({})])
      .then(([data, sd]) => {
        setDetail(data); setForm(detailToForm(data)); setOriginal(data)
        setSuppliers(sd); setLoading(false)
        loadSubDetails(data.idDaily); loadCash(data.idDaily)
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load daily expense detail')
        setLoading(false)
      })
  }

  // -- Save ------

  const handleSave = async () => {
    if (!form || !original || idDaily === null) return
    const patch = buildPatch(form, original)
    if (!patch || Object.keys(patch).length === 0) return

    setSaving(true); setSaveError(null); setSaveSuccess(false)
    try {
      const updated = await updateExpDaily(idDaily, patch)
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

  // -- Cash handlers ------

  const handleCashStartEdit = (cash: ExpDailyCashDTO) => {
    setCashEditingId(cash.idDailyCash)
    setCashEditData({ ...cash })
  }

  const handleCashCancelEdit = () => {
    setCashEditingId(null)
    setCashEditData({})
  }

  const handleCashSave = async () => {
    if (cashEditingId === null) return
    const patch: any = {}
    if (cashEditData.paid !== undefined) patch.paid = cashEditData.paid

    if (Object.keys(patch).length === 0) { handleCashCancelEdit(); return }

    try {
      const updated = await updateExpDailyCash(cashEditingId, patch)
      if (updated) {
        setCashEntries(prev => prev.map(c => c.idDailyCash === cashEditingId ? { ...c, ...updated } : c))
      }
      handleCashCancelEdit()
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save cash')
    }
  }

  const handleCashStartAdd = () => {
    setIsAddingCash(true)
    setNewCashData({ idDaily: detail?.idDaily, idLogin: detail?.idLogin, idCashier: detail?.idCashier, idPaid: 1, paid: 0 })
  }

  const handleCashCancelAdd = () => {
    setIsAddingCash(false)
    setNewCashData({})
  }

  const handleCashSaveNew = async () => {
    if (!detail?.idDaily) return
    try {
      const created = await createExpDailyCash({
        idDaily: detail.idDaily,
        idLogin: detail.idLogin,
        idCashier: detail.idCashier,
        idPaid: 1,
        paid: newCashData.paid ?? 0,
      })
      setCashEntries(prev => [...prev, created])
      handleCashCancelAdd()
      const updated = await getExpDailyDetail(detail.idDaily)
      setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to create cash')
    }
  }

  const handleCashDelete = async (cash: ExpDailyCashDTO) => {
    if (!confirm('Delete this cash entry?')) return
    try {
      await deleteExpDailyCash(cash.idDailyCash)
      setCashEntries(prev => prev.filter(c => c.idDailyCash !== cash.idDailyCash))
      if (detail) {
        const updated = await getExpDailyDetail(detail.idDaily)
        setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to delete cash')
    }
  }

  // -- Sub handlers ------

  const handleOpenSubEdit = useCallback((sub: ExpDailySubDetailDTO) => {
    setSubEditSheet({ isOpen: true, sub })
  }, [])

  const handleCloseSubEdit = useCallback(() => {
    setSubEditSheet({ isOpen: false, sub: null })
  }, [])

  const handleSubSaved = useCallback((updatedSub: ExpDailySubDetailDTO) => {
    setSubs((prev) => {
      const exists = prev.find(s => s.idDailySub === updatedSub.idDailySub)
      if (exists) {
        return prev.map(s => s.idDailySub === updatedSub.idDailySub ? updatedSub : s)
      }
      return [...prev, updatedSub]
    })
    if (detail) {
      getExpDailyDetail(detail.idDaily).then(updated => {
        setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
      }).catch(() => {})
    }
  }, [detail])

  const handleDeleteSub = async (sub: ExpDailySubDetailDTO) => {
    if (!confirm(`Delete sub #${sub.idDailySub}?`)) return
    try {
      await deleteExpDailySub(sub.idDailySub)
      setSubs(prev => prev.filter(s => s.idDailySub !== sub.idDailySub))
      if (detail) {
        const updated = await getExpDailyDetail(detail.idDaily)
        setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to delete sub')
    }
  }

  // -- Render ------

  return (
    <>
    {/* Sheet for  Daily Expense Detail */}
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent side="right" className="w-full sm:max-w-3xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>
            {detail ? `Total Expense Daily - #${detail.idDaily}` : 'Daily Expense Detail'}
          </SheetTitle>
        </SheetHeader>

        {/* Loading spinner */}
        {loading && (
          <div className="py-8 text-center text-muted-foreground italic">Loading daily expense record…</div>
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
                  {/* Label for  Supplier */}
                  <Label className="text-xs text-center w-full block">Supplier</Label>
                  {/* Select for  Supplier */}
                  <Select value={String(form.idSupplier)} onValueChange={(v) => setForm(prev => prev ? { ...prev, idSupplier: parseInt(v) } : prev)}>
                    <SelectTrigger className="h-8 text-sm bg-white"><SelectValue placeholder="Select supplier" /></SelectTrigger>
                    <SelectContent>
                      {suppliers.map((s) => (<SelectItem key={s.idSupplier} value={String(s.idSupplier)}>{s.firstName} {s.lastName ?? ''}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end justify-center pb-px">
                  <label className="flex items-center gap-2 h-8 px-3 border rounded-md bg-white cursor-pointer">
                    <input type="checkbox" className="accent-primary" checked={form.finalized} onChange={(e) => setForm(prev => prev ? { ...prev, finalized: e.target.checked } : prev)} />
                    <span className="text-xs">Finalized</span>
                  </label>
                </div>

                <FieldDisplay label="Amount" value={Number(form.amount)} />
                <FieldDisplay label="Discount" value={Number(form.discount)} />
                <FieldDisplay label="Total" value={Number(form.total)} />
                <ComputedDisplay label="Credit" value={(Number(form.total) || 0) - (Number(form.paid) || 0)} />

                <FieldDisplay label="Paid" value={Number(form.paid)} />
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

            {/* -- Cash section ------ */}
            {/* Columns: Paid | Action */}
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-sm font-semibold">Cash</h3>
                {/* Button for Add */}
                <Button variant="ghost" size="sm" className="h-6 text-xs text-green-600" onClick={handleCashStartAdd}>
                  {/* Icon for Add */}
                  <Plus className="w-3 h-3 mr-1" /> Add
                </Button>
              </div>

              {cashEntries.length === 0 && !isAddingCash ? (
                <p className="py-4 text-center text-muted-foreground text-sm">No cash entries for this daily expense.</p>
              ) : (
                <div className="rounded-md border overflow-x-auto">
                  <table className="text-xs border" style={{ tableLayout: 'fixed', width: '100%' }}>
                    <thead>
                      <tr className="bg-muted/40">
                        {/* Table Headers */}
                        <th className="border p-1 text-right" style={{ width: '100px' }}>Paid</th>
                        <th className="border p-1 text-center" style={{ width: '50px' }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {isAddingCash && (
                        <tr className="bg-blue-50">
                          <td className="border p-1">
                            {/* Input for  paid */}
                            <Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(newCashData.paid ?? 0)} onChange={(e) => setNewCashData(prev => ({ ...prev, paid: parseFloat(e.target.value) || 0 }))} autoFocus />
                          </td>
                          <td className="border p-1 text-center">
                            {/* Button for Save */}
                            <Button variant="ghost" size="icon" className="h-5 w-5 text-green-600" onClick={handleCashSaveNew}><Check className="w-3 h-3" /></Button>
                            {/* Button for Cancel */}
                            <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handleCashCancelAdd}><X className="w-3 h-3" /></Button>
                          </td>
                        </tr>
                      )}
                      {cashEntries.map((cash) => (
                        cashEditingId === cash.idDailyCash ? (
                          <tr key={cash.idDailyCash} className="bg-yellow-50">
                            <td className="border p-1">
                              {/* Input for Field */}
                              <Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(cashEditData.paid ?? 0)} onChange={(e) => setCashEditData(prev => ({ ...prev, paid: parseFloat(e.target.value) || 0 }))} autoFocus />
                            </td>
                            <td className="border p-1 text-center">
                              {/* Button for Save */}
                              <Button variant="ghost" size="icon" className="h-5 w-5 text-green-600" onClick={handleCashSave}><Check className="w-3 h-3" /></Button>
                              {/* Button for Cancel */}
                              <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handleCashCancelEdit}><X className="w-3 h-3" /></Button>
                            </td>
                          </tr>
                        ) : (
                          <tr key={cash.idDailyCash} className="hover:bg-muted/10">
                            <td className="border p-1 text-right tabular-nums">{formatNumber(cash.paid)}</td>
                            <td className="border p-1 text-center">
                              {/* Button for Edit */}
                              <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => handleCashStartEdit(cash)}><Pencil className="w-2.5 h-2.5" /></Button>
                              {/* Button for Delete */}
                              <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={() => handleCashDelete(cash)}><Trash2 className="w-2.5 h-2.5" /></Button>
                            </td>
                          </tr>
                        )
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* -- Daily Sub table ------ */}
            {/* Columns: Action | Description | Qty | Rate | Amount | Disc | VAT% | VAT Amt */}
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-sm font-semibold">Daily Sub</h3>
                {/* Button for Action */}
                <Button variant="ghost" size="sm" className="h-6 text-xs text-green-600" onClick={() => {
                  setSubEditSheet({ isOpen: true, sub: {
                    idDailySub: 0, idDaily: detail.idDaily, idDescriptionSub: 0, descriptionName: '',
                    vatSub: 0, vAmountSub: 0, qty: 1, rate: 0, amountSub: 0,
                  }})
                }}>
                  {/* Icon for Add */}
                  <Plus className="w-3 h-3 mr-1" /> Add New
                </Button>
              </div>

              {!subsLoaded ? (
                <p className="py-4 text-center text-muted-foreground text-sm">Loading subs�</p>
              ) : subs.length === 0 ? (
                <p className="py-4 text-center text-muted-foreground text-sm">No daily sub items for this expense.</p>
              ) : (
                <div className="rounded-md border overflow-x-auto">
                  <table className="w-full border-collapse text-xs">
                    <thead className="sticky top-0 z-10 bg-muted/60">
                      <tr>
                        {EXP_DAILY_SUB_COLUMNS.map((col) => (
                          <th key={col.key} className={`border-b border-r p-2 font-medium whitespace-nowrap ${col.align === 'left' ? 'text-left' : 'text-right'}`}>
                            {col.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {subs.map((sub) => {
                        const numericKeys: Record<string, boolean> = {
                          qty: true, rate: true, amountSub: true, vatSub: true, vAmountSub: true,
                        }
                        return (
                          <tr key={sub.idDailySub} className="hover:bg-muted/20">
                            {EXP_DAILY_SUB_COLUMNS.map((col) => {
                              if (col.key === 'action') {
                                return (
                                  <td key="action" className="border-b border-r p-1 text-center whitespace-nowrap">
                                    {/* Button for Edit */}
                                    <Button variant="ghost" size="icon" className="h-5 w-5" onClick={(e) => { e.stopPropagation(); handleOpenSubEdit(sub) }}>
                                      {/* Icon for Edit */}
                                      <Pencil className="h-3 w-3" />
                                    </Button>
                                    {/* Button for Delete */}
                                    <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={(e) => { e.stopPropagation(); handleDeleteSub(sub) }}>
                                      {/* Icon for Delete */}
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                  </td>
                                )
                              }
                              const value = sub[col.key as keyof ExpDailySubDetailDTO]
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
          </>
        )}
      </SheetContent>
    </Sheet>

    {/* -- Daily Sub Edit Sheet ------ */}
    <TotalExpDailySubSheet
      isOpen={subEditSheet.isOpen}
      onClose={handleCloseSubEdit}
      sub={subEditSheet.sub}
      idDaily={detail?.idDaily ?? 0}
      onSaved={handleSubSaved}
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

//#region apps/web/src/features/Total/TotalDayDetail/TotalProd/TotalProdDamageSheet.tsx
/**
 * TotalProdDamageSheet � Sheet-based drill-down for a single Prod_Damage record.
 *
 * Opens from the right, shows all damage fields with editable controls,
 * Cash table with inline CRUD, and Sub table with edit sheet.
 * Mirrors TotalProdOpenStockSheet pattern.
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
  getProdDamageDetail,
  updateProdDamage,
  getProdDamageCash,
  createProdDamageCash,
  updateProdDamageCash,
  deleteProdDamageCash,
  getProdDamageSubs,
  deleteProdDamageSub,
} from '../TotalProd.api'
import {
  PROD_DAMAGE_SUB_COLUMNS,
  type ProdDamageDetailDTO,
  type UpdateProdDamageInput,
  type ProdDamageSubDTO,
  type ProdDamageCashDTO,
} from '../TotalProd.types'
import { formatNumber } from '../../../Total.utils'
import { getComSuppliers } from '../../../../Com/Supplier/Supplier.api'
import type { ComSupplierDTO } from '../../../../Com/Supplier/Supplier.types'
import { AibComboboxIDD } from '@/core/AibComponents/AibCombobox'
import type { AibComboboxIDDOption } from '@/core/AibComponents/AibCombobox'
import { AibInputSpin } from '@/core/AibComponents/AibInput'
import { TotalProdDamageSubSheet } from './TotalProdDamageSub/TotalProdDamageSubSheet'

// -- Props ------

interface Props {
  isOpen: boolean
  onClose: () => void
  idDamage: number | null
}

// -- Form State ------

interface FormState {
  idd: number
  idSupplier: number
  tam: string
  discount: string
  vat: string
  vAmount: string
  focAmount: string
  paid: string
  finalized: boolean
}

function detailToForm(detail: ProdDamageDetailDTO): FormState {
  return {
    idd: detail.idd,
    idSupplier: detail.idSupplier,
    tam: String(detail.tam),
    discount: String(detail.discount),
    vat: String(detail.vat),
    vAmount: String(detail.vAmount),
    focAmount: String(detail.focAmount),
    paid: String(detail.paid),
    finalized: detail.finalized !== 0,
  }
}

function buildPatch(form: FormState, original: ProdDamageDetailDTO): UpdateProdDamageInput | null {
  const patch: UpdateProdDamageInput = {}

  if (form.idd !== original.idd) patch.idd = form.idd
  if (form.idSupplier !== original.idSupplier) patch.idSupplier = form.idSupplier

  const numericFields: { key: keyof FormState; origKey: keyof ProdDamageDetailDTO; patchKey: keyof UpdateProdDamageInput }[] = [
    { key: 'tam',       origKey: 'tam',       patchKey: 'tam' },
    { key: 'discount',  origKey: 'discount',  patchKey: 'discount' },
    { key: 'vat',       origKey: 'vat',       patchKey: 'vat' },
    { key: 'vAmount',   origKey: 'vAmount',   patchKey: 'vAmount' },
    { key: 'focAmount', origKey: 'focAmount', patchKey: 'focAmount' },
    { key: 'paid',      origKey: 'paid',      patchKey: 'paid' },
  ]

  for (const { key, origKey, patchKey } of numericFields) {
    const parsed = parseFloat(form[key] as string)
    if (Number.isNaN(parsed)) return null
    if (parsed !== original[origKey]) patch[patchKey] = parsed
  }

  const newFinalized = form.finalized ? 1 : 0
  if (newFinalized !== original.finalized) patch.finalized = newFinalized

  return Object.keys(patch).length > 0 ? patch : null
}

// -- Display Fields ------

const DISPLAY_FIELDS: { key: string; label: string }[] = [
  { key: 'idDamage',    label: 'Damage #' },
  { key: 'description', label: 'Description' },
  { key: 'loginName',   label: 'Login' },
  { key: 'cashierName', label: 'Cashier' },
  { key: 'pending',     label: 'Pending' },
  { key: 'return_',     label: 'Return' },
  { key: 'pay',         label: 'Pay' },
  { key: 'balance',     label: 'Balance' },
]

// -- Component ------

export function TotalProdDamageSheet({ isOpen, onClose, idDamage }: Props) {
  const [detail, setDetail] = useState<ProdDamageDetailDTO | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState<FormState | null>(null)
  const [original, setOriginal] = useState<ProdDamageDetailDTO | null>(null)

  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState(false)

  const [suppliers, setSuppliers] = useState<ComSupplierDTO[]>([])

  // Cash state
  const [cashItems, setCashItems] = useState<ProdDamageCashDTO[]>([])
  const [cashEditingId, setCashEditingId] = useState<number | null>(null)
  const [cashEditData, setCashEditData] = useState<Partial<ProdDamageCashDTO>>({})
  const [isAddingCash, setIsAddingCash] = useState(false)
  const [newCashData, setNewCashData] = useState<Partial<ProdDamageCashDTO>>({})

  // Sub-items state
  const [subs, setSubs] = useState<ProdDamageSubDTO[]>([])
  const [subsLoaded, setSubsLoaded] = useState(false)
  const [subEditSheet, setSubEditSheet] = useState<{ isOpen: boolean; sub: ProdDamageSubDTO | null }>({ isOpen: false, sub: null })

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
    if (!isOpen || idDamage === null) {
      setDetail(null); setForm(null); setOriginal(null); setError(null)
      setSaveError(null); setSaveSuccess(false)
      setCashItems([]); setSubs([]); setSubsLoaded(false)
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)
    setSaveError(null)
    setSaveSuccess(false)

    Promise.all([
      getProdDamageDetail(idDamage),
      getComSuppliers({}),
    ])
      .then(([data, supplierData]) => {
        if (!cancelled) {
          setDetail(data)
          setForm(detailToForm(data))
          setOriginal(data)
          setSuppliers(supplierData)
          setLoading(false)
          loadSubs(data.idDamage)
          loadCash(data.idDamage)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load damage detail')
          setLoading(false)
        }
      })

    return () => { cancelled = true }
  }, [isOpen, idDamage])

  // -- Load helpers ------

  const loadCash = async (damageId: number) => {
    try {
      const data = await getProdDamageCash(damageId)
      setCashItems(data)
    } catch (err) {
      console.error('Failed to load damage cash:', err)
    }
  }

  const loadSubs = async (damageId: number) => {
    try {
      const data = await getProdDamageSubs(damageId)
      setSubs(data)
      setSubsLoaded(true)
    } catch (err) {
      console.error('Failed to load damage subs:', err)
      setSubsLoaded(true)
    }
  }

  // -- Retry ------

  const handleRetry = () => {
    if (idDamage === null) return
    setLoading(true); setError(null)
    Promise.all([getProdDamageDetail(idDamage), getComSuppliers({})])
      .then(([data, sd]) => {
        setDetail(data); setForm(detailToForm(data)); setOriginal(data)
        setSuppliers(sd); setLoading(false)
        loadSubs(data.idDamage); loadCash(data.idDamage)
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load damage detail')
        setLoading(false)
      })
  }

  // -- Save ------

  const handleSave = async () => {
    if (!form || !original || idDamage === null) return
    const patch = buildPatch(form, original)
    if (!patch || Object.keys(patch).length === 0) return

    setSaving(true); setSaveError(null); setSaveSuccess(false)
    try {
      const updated = await updateProdDamage(idDamage, patch)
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

  const handleCashStartEdit = (cash: ProdDamageCashDTO) => {
    setCashEditingId(cash.idDamageCash)
    setCashEditData({ ...cash })
  }

  const handleCashCancelEdit = () => {
    setCashEditingId(null)
    setCashEditData({})
  }

  const handleCashSave = async () => {
    if (cashEditingId === null) return
    const patch: any = {}
    if (cashEditData.damagePaid !== undefined) patch.damagePaid = cashEditData.damagePaid
    if (cashEditData.damageExpPaid !== undefined) patch.damageExpPaid = cashEditData.damageExpPaid

    if (Object.keys(patch).length === 0) { handleCashCancelEdit(); return }

    try {
      const updated = await updateProdDamageCash(cashEditingId, patch)
      if (updated) {
        setCashItems(prev => prev.map(c => c.idDamageCash === cashEditingId ? { ...c, ...updated } : c))
      }
      handleCashCancelEdit()
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save cash')
    }
  }

  const handleCashStartAdd = () => {
    setIsAddingCash(true)
    setNewCashData({ idDamage: detail?.idDamage, idLogin: detail?.idLogin, idCashier: detail?.idCashier, idPaid: 1, damagePaid: 0, damageExpPaid: 0 })
  }

  const handleCashCancelAdd = () => {
    setIsAddingCash(false)
    setNewCashData({})
  }

  const handleCashSaveNew = async () => {
    if (!detail?.idDamage) return
    try {
      const created = await createProdDamageCash({
        idDamage: detail.idDamage,
        idLogin: detail.idLogin,
        idCashier: detail.idCashier,
        idPaid: (newCashData.idPaid as number) ?? 1,
        damagePaid: (newCashData.damagePaid as number) ?? 0,
        damageExpPaid: (newCashData.damageExpPaid as number) ?? 0,
      })
      setCashItems(prev => [...prev, created])
      handleCashCancelAdd()
      const updated = await getProdDamageDetail(detail.idDamage)
      setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to create cash')
    }
  }

  const handleCashDelete = async (cash: ProdDamageCashDTO) => {
    if (!confirm('Delete this cash record?')) return
    try {
      await deleteProdDamageCash(cash.idDamageCash)
      setCashItems(prev => prev.filter(c => c.idDamageCash !== cash.idDamageCash))
      if (detail) {
        const updated = await getProdDamageDetail(detail.idDamage)
        setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to delete cash')
    }
  }

  // -- Sub handlers ------

  const handleOpenSubEdit = useCallback((sub: ProdDamageSubDTO) => {
    setSubEditSheet({ isOpen: true, sub })
  }, [])

  const handleCloseSubEdit = useCallback(() => {
    setSubEditSheet({ isOpen: false, sub: null })
  }, [])

  const handleSubSaved = useCallback((updatedSub: ProdDamageSubDTO) => {
    setSubs((prev) => {
      const exists = prev.find(s => s.idDamageSub === updatedSub.idDamageSub)
      if (exists) {
        return prev.map(s => s.idDamageSub === updatedSub.idDamageSub ? updatedSub : s)
      }
      return [...prev, updatedSub]
    })
    if (detail) {
      getProdDamageDetail(detail.idDamage).then(updated => {
        setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
      }).catch(() => {})
    }
  }, [detail])

  const handleDeleteSub = async (sub: ProdDamageSubDTO) => {
    if (!confirm(`Delete sub #${sub.idDamageSub}?`)) return
    try {
      await deleteProdDamageSub(sub.idDamageSub)
      setSubs(prev => prev.filter(s => s.idDamageSub !== sub.idDamageSub))
      if (detail) {
        const updated = await getProdDamageDetail(detail.idDamage)
        setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to delete sub')
    }
  }

  // -- Render ------

  return (
    <>
    {/* Sheet for  Damage Detail */}
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent side="right" className="w-full sm:max-w-3xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>
            {detail ? `Total Prod Damage - #${detail.idDamage}` : 'Damage Detail'}
          </SheetTitle>
        </SheetHeader>

        {/* Loading spinner */}
        {loading && (
          <div className="py-8 text-center text-muted-foreground italic">Loading damage record...</div>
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
                  <span className="font-medium">{String((detail as any)[key] ?? '�')}</span>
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

                <FieldDisplay label="Bill No" value={detail.billNo ?? '�'} />
                <FieldDisplay label="Amount" value={Number(form.tam)} />
                <ComputedDisplay label="Credit" value={(Number(form.tam) || 0) - ((Number(form.discount) || 0) + (Number(form.paid) || 0))} />

                <FieldDisplay label="Discount" value={Number(form.discount)} />
                <FieldDisplay label="Paid" value={Number(form.paid)} />
                <FieldDisplay label="FOC Amount" value={Number(form.focAmount)} />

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

            {/* -- Damage Cash section ------ */}
            {/* Columns: Paid# | Damage_Paid | Damage_ExpPaid */}
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-sm font-semibold">Damage Cash</h3>
                {/* Button for Add */}
                <Button variant="ghost" size="sm" className="h-6 text-xs text-green-600" onClick={handleCashStartAdd}>
                  {/* Icon for Add */}
                  <Plus className="w-3 h-3 mr-1" /> Add
                </Button>
              </div>

              {cashItems.length === 0 && !isAddingCash ? (
                <p className="py-4 text-center text-muted-foreground text-sm">No cash records for this damage.</p>
              ) : (
                <div className="rounded-md border overflow-x-auto">
                  <table className="text-xs border" style={{ tableLayout: 'fixed', width: '100%' }}>
                    <thead>
                      <tr className="bg-muted/40">
                        {/* Table Headers */}
                        <th className="border p-1 text-right" style={{ width: '25%' }}>Paid#</th>
                        <th className="border p-1 text-right" style={{ width: '25%' }}>Damage_Paid</th>
                        <th className="border p-1 text-right" style={{ width: '25%' }}>Damage_ExpPaid</th>
                        <th className="border p-1 text-center" style={{ width: '25%' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {isAddingCash && (
                        <tr className="bg-blue-50">
                          <td className="border p-1">
                            {/* Input for  idPaid */}
                            <Input className="h-6 text-xs w-full text-right" inputMode="numeric" value={String(newCashData.idPaid ?? 1)} onChange={(e) => setNewCashData(prev => ({ ...prev, idPaid: parseInt(e.target.value) || 1 }))} autoFocus />
                          </td>
                          <td className="border p-1">
                            {/* Input for  damagePaid */}
                            <Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(newCashData.damagePaid ?? 0)} onChange={(e) => setNewCashData(prev => ({ ...prev, damagePaid: parseFloat(e.target.value) || 0 }))} />
                          </td>
                          <td className="border p-1">
                            {/* Input for  damageExpPaid */}
                            <Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(newCashData.damageExpPaid ?? 0)} onChange={(e) => setNewCashData(prev => ({ ...prev, damageExpPaid: parseFloat(e.target.value) || 0 }))} />
                          </td>
                          <td className="border p-1 text-center">
                            {/* Button for Save */}
                            <Button variant="ghost" size="icon" className="h-5 w-5 text-green-600" onClick={handleCashSaveNew}><Check className="w-3 h-3" /></Button>
                            {/* Button for Cancel */}
                            <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handleCashCancelAdd}><X className="w-3 h-3" /></Button>
                          </td>
                        </tr>
                      )}
                      {cashItems.map((cash) => (
                        cashEditingId === cash.idDamageCash ? (
                          <tr key={cash.idDamageCash} className="bg-yellow-50">
                            <td className="border p-1">
                              {/* Input for Field */}
                              <Input className="h-6 text-xs w-full text-right" inputMode="numeric" value={String(cashEditData.idPaid ?? 0)} onChange={(e) => setCashEditData(prev => ({ ...prev, idPaid: parseInt(e.target.value) || 0 }))} />
                            </td>
                            <td className="border p-1">
                              {/* Input for Field */}
                              <Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(cashEditData.damagePaid ?? 0)} onChange={(e) => setCashEditData(prev => ({ ...prev, damagePaid: parseFloat(e.target.value) || 0 }))} autoFocus />
                            </td>
                            <td className="border p-1">
                              {/* Input for Field */}
                              <Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(cashEditData.damageExpPaid ?? 0)} onChange={(e) => setCashEditData(prev => ({ ...prev, damageExpPaid: parseFloat(e.target.value) || 0 }))} />
                            </td>
                            <td className="border p-1 text-center">
                              {/* Button for Save */}
                              <Button variant="ghost" size="icon" className="h-5 w-5 text-green-600" onClick={handleCashSave}><Check className="w-3 h-3" /></Button>
                              {/* Button for Cancel */}
                              <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handleCashCancelEdit}><X className="w-3 h-3" /></Button>
                            </td>
                          </tr>
                        ) : (
                          <tr key={cash.idDamageCash} className="hover:bg-muted/10">
                            <td className="border p-1 text-right tabular-nums">{cash.idPaid}</td>
                            <td className="border p-1 text-right tabular-nums">{formatNumber(cash.damagePaid)}</td>
                            <td className="border p-1 text-right tabular-nums">{formatNumber(cash.damageExpPaid)}</td>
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

            {/* -- Damage Sub table ------ */}
            {/* Columns: Action | Product | Qty Box | Rate Box | Qty Unit | Amount | Disc | VAT% | VAT Amt | FOC Amt */}
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-sm font-semibold">Damage Sub</h3>
                {/* Button for Action */}
                <Button variant="ghost" size="sm" className="h-6 text-xs text-green-600" onClick={() => {
                  setSubEditSheet({ isOpen: true, sub: {
                    idDamageSub: 0, idDamage: detail.idDamage, idProduct: 0, productName: '',
                    qtyBox: 0, qtyUnit: 0, rateBox: 0, amount: 0,
                    discount: 0, vat: 5, vAmountSub: 0, focAmountSub: 0,
                    type: 0, idSupplier: detail.idSupplier,
                    pRate: 0, sRate: 0, bQty: 0, bsRate: 0,
                    rQty: 0, rsRate: 0, retQty: 0, foc: 0,
                  }})
                }}>
                  {/* Icon for Add */}
                  <Plus className="w-3 h-3 mr-1" /> Add New
                </Button>
              </div>

              {!subsLoaded ? (
                <p className="py-4 text-center text-muted-foreground text-sm">Loading subs...</p>
              ) : subs.length === 0 ? (
                <p className="py-4 text-center text-muted-foreground text-sm">No damage sub items for this record.</p>
              ) : (
                <div className="rounded-md border overflow-x-auto">
                  <table className="w-full border-collapse text-xs">
                    <thead className="sticky top-0 z-10 bg-muted/60">
                      <tr>
                        {PROD_DAMAGE_SUB_COLUMNS.map((col) => (
                          <th key={col.key} className={`border-b border-r p-2 font-medium whitespace-nowrap ${col.align === 'left' ? 'text-left' : 'text-right'}`}>
                            {col.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {subs.map((sub) => {
                        const numericKeys: Record<string, boolean> = {
                          qtyBox: true, rateBox: true, qtyUnit: true, amount: true,
                          discount: true, vat: true, vAmountSub: true, focAmountSub: true,
                        }
                        return (
                          <tr key={sub.idDamageSub} className="hover:bg-muted/20">
                            {PROD_DAMAGE_SUB_COLUMNS.map((col) => {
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
                              const value = sub[col.key as keyof ProdDamageSubDTO]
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

    {/* -- Damage Sub Edit Sheet ------ */}
    <TotalProdDamageSubSheet
      isOpen={subEditSheet.isOpen}
      onClose={handleCloseSubEdit}
      sub={subEditSheet.sub}
      idDamage={detail?.idDamage ?? 0}
      idSupplier={detail?.idSupplier ?? 0}
      onSaved={handleSubSaved}
    />
    </>
  )
}

// -- Helper sub-components ------

function FieldDisplay({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="space-y-1">
      {/* Label for display field */}
      <Label className="text-xs text-center w-full block">{label}</Label>
      <div className="h-8 text-sm flex items-center justify-center border border-border rounded bg-white">
        {typeof value === 'number' ? formatNumber(value) : value}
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

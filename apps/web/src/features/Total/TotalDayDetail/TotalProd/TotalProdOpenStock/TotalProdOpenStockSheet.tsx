//#region apps/web/src/features/Total/TotalDayDetail/TotalProd/TotalProdOpenStockSheet.tsx
/**
 * TotalProdOpenStockSheet � Sheet-based drill-down for a single Prod_OpenStock record.
 *
 * Opens from the right, shows all open-stock fields with editable controls,
 * Cash table with inline CRUD, and Sub table with edit sheet.
 * Mirrors TotalExpYearlySheet pattern.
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
  getProdOpenStockDetail,
  updateProdOpenStock,
  getProdOpenStockCash,
  createProdOpenStockCash,
  updateProdOpenStockCash,
  deleteProdOpenStockCash,
  getProdOpenStockSubs,
  deleteProdOpenStockSub,
} from '../TotalProd.api'
import {
  PROD_OPENSTOCK_SUB_COLUMNS,
  type ProdOpenStockDetailDTO,
  type UpdateProdOpenStockInput,
  type ProdOpenStockSubDTO,
  type ProdOpenStockCashDTO,
} from '../TotalProd.types'
import { formatNumber } from '../../../Total.utils'
import { getComSuppliers } from '../../../../Com/Supplier/Supplier.api'
import type { ComSupplierDTO } from '../../../../Com/Supplier/Supplier.types'
import { AibComboboxIDD } from '@/core/AibComponents/AibCombobox'
import type { AibComboboxIDDOption } from '@/core/AibComponents/AibCombobox'
import { AibInputSpin } from '@/core/AibComponents/AibInput'
import { TotalProdOpenStockSubSheet } from './TotalProdOpenStockSub/TotalProdOpenStockSubSheet'

// -- Props ------

interface Props {
  isOpen: boolean
  onClose: () => void
  idOpenStock: number | null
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

function detailToForm(detail: ProdOpenStockDetailDTO): FormState {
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

function buildPatch(form: FormState, original: ProdOpenStockDetailDTO): UpdateProdOpenStockInput | null {
  const patch: UpdateProdOpenStockInput = {}

  if (form.idd !== original.idd) patch.idd = form.idd
  if (form.idSupplier !== original.idSupplier) patch.idSupplier = form.idSupplier

  const numericFields: { key: keyof FormState; origKey: keyof ProdOpenStockDetailDTO; patchKey: keyof UpdateProdOpenStockInput }[] = [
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

const DISPLAY_FIELDS: { key: keyof ProdOpenStockDetailDTO; label: string }[] = [
  { key: 'idOpenStock',  label: 'Stock #' },
  { key: 'loginName',    label: 'Login' },
  { key: 'cashierName',  label: 'Cashier' },
  { key: 'pending',      label: 'Pending' },
  { key: 'return_',      label: 'Return' },
  { key: 'pay',          label: 'Pay' },
  { key: 'balance',      label: 'Balance' },
]

// -- Component ------

export function TotalProdOpenStockSheet({ isOpen, onClose, idOpenStock }: Props) {
  const [detail, setDetail] = useState<ProdOpenStockDetailDTO | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState<FormState | null>(null)
  const [original, setOriginal] = useState<ProdOpenStockDetailDTO | null>(null)

  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState(false)

  const [suppliers, setSuppliers] = useState<ComSupplierDTO[]>([])

  // Cash state
  const [cashItems, setCashItems] = useState<ProdOpenStockCashDTO[]>([])
  const [cashEditingId, setCashEditingId] = useState<number | null>(null)
  const [cashEditData, setCashEditData] = useState<Partial<ProdOpenStockCashDTO>>({})
  const [isAddingCash, setIsAddingCash] = useState(false)
  const [newCashData, setNewCashData] = useState<Partial<ProdOpenStockCashDTO>>({})

  // Sub-items state
  const [subs, setSubs] = useState<ProdOpenStockSubDTO[]>([])
  const [subsLoaded, setSubsLoaded] = useState(false)
  const [subEditSheet, setSubEditSheet] = useState<{ isOpen: boolean; sub: ProdOpenStockSubDTO | null }>({ isOpen: false, sub: null })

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
    if (!isOpen || idOpenStock === null) {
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
      getProdOpenStockDetail(idOpenStock),
      getComSuppliers({}),
    ])
      .then(([data, supplierData]) => {
        if (!cancelled) {
          setDetail(data)
          setForm(detailToForm(data))
          setOriginal(data)
          setSuppliers(supplierData)
          setLoading(false)
          loadSubs(data.idOpenStock)
          loadCash(data.idOpenStock)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load open-stock detail')
          setLoading(false)
        }
      })

    return () => { cancelled = true }
  }, [isOpen, idOpenStock])

  // -- Load helpers ------

  const loadCash = async (stockId: number) => {
    try {
      const data = await getProdOpenStockCash(stockId)
      setCashItems(data)
    } catch (err) {
      console.error('Failed to load open-stock cash:', err)
    }
  }

  const loadSubs = async (stockId: number) => {
    try {
      const data = await getProdOpenStockSubs(stockId)
      setSubs(data)
      setSubsLoaded(true)
    } catch (err) {
      console.error('Failed to load open-stock subs:', err)
      setSubsLoaded(true)
    }
  }

  // -- Retry ------

  const handleRetry = () => {
    if (idOpenStock === null) return
    setLoading(true); setError(null)
    Promise.all([getProdOpenStockDetail(idOpenStock), getComSuppliers({})])
      .then(([data, sd]) => {
        setDetail(data); setForm(detailToForm(data)); setOriginal(data)
        setSuppliers(sd); setLoading(false)
        loadSubs(data.idOpenStock); loadCash(data.idOpenStock)
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load open-stock detail')
        setLoading(false)
      })
  }

  // -- Save ------

  const handleSave = async () => {
    if (!form || !original || idOpenStock === null) return
    const patch = buildPatch(form, original)
    if (!patch || Object.keys(patch).length === 0) return

    setSaving(true); setSaveError(null); setSaveSuccess(false)
    try {
      const updated = await updateProdOpenStock(idOpenStock, patch)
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

  const handleCashStartEdit = (cash: ProdOpenStockCashDTO) => {
    setCashEditingId(cash.idOpenStockCash)
    setCashEditData({ ...cash })
  }

  const handleCashCancelEdit = () => {
    setCashEditingId(null)
    setCashEditData({})
  }

  const handleCashSave = async () => {
    if (cashEditingId === null) return
    const patch: any = {}
    if (cashEditData.ostockPaid !== undefined) patch.ostockPaid = cashEditData.ostockPaid
    if (cashEditData.ostockExpPaid !== undefined) patch.ostockExpPaid = cashEditData.ostockExpPaid

    if (Object.keys(patch).length === 0) { handleCashCancelEdit(); return }

    try {
      const updated = await updateProdOpenStockCash(cashEditingId, patch)
      if (updated) {
        setCashItems(prev => prev.map(c => c.idOpenStockCash === cashEditingId ? { ...c, ...updated } : c))
      }
      handleCashCancelEdit()
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save cash')
    }
  }

  const handleCashStartAdd = () => {
    setIsAddingCash(true)
    setNewCashData({ idOpenStock: detail?.idOpenStock, idLogin: detail?.idLogin, idCashier: detail?.idCashier, idPaid: 1, ostockPaid: 0, ostockExpPaid: 0 })
  }

  const handleCashCancelAdd = () => {
    setIsAddingCash(false)
    setNewCashData({})
  }

  const handleCashSaveNew = async () => {
    if (!detail?.idOpenStock) return
    try {
      const created = await createProdOpenStockCash({
        idOpenStock: detail.idOpenStock,
        idLogin: detail.idLogin,
        idCashier: detail.idCashier,
        idPaid: (newCashData.idPaid as number) ?? 1,
        ostockPaid: (newCashData.ostockPaid as number) ?? 0,
        ostockExpPaid: (newCashData.ostockExpPaid as number) ?? 0,
      })
      setCashItems(prev => [...prev, created])
      handleCashCancelAdd()
      const updated = await getProdOpenStockDetail(detail.idOpenStock)
      setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to create cash')
    }
  }

  const handleCashDelete = async (cash: ProdOpenStockCashDTO) => {
    if (!confirm('Delete this cash record?')) return
    try {
      await deleteProdOpenStockCash(cash.idOpenStockCash)
      setCashItems(prev => prev.filter(c => c.idOpenStockCash !== cash.idOpenStockCash))
      if (detail) {
        const updated = await getProdOpenStockDetail(detail.idOpenStock)
        setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to delete cash')
    }
  }

  // -- Sub handlers ------

  const handleOpenSubEdit = useCallback((sub: ProdOpenStockSubDTO) => {
    setSubEditSheet({ isOpen: true, sub })
  }, [])

  const handleCloseSubEdit = useCallback(() => {
    setSubEditSheet({ isOpen: false, sub: null })
  }, [])

  const handleSubSaved = useCallback((updatedSub: ProdOpenStockSubDTO) => {
    setSubs((prev) => {
      const exists = prev.find(s => s.idOpenStockSub === updatedSub.idOpenStockSub)
      if (exists) {
        return prev.map(s => s.idOpenStockSub === updatedSub.idOpenStockSub ? updatedSub : s)
      }
      return [...prev, updatedSub]
    })
    if (detail) {
      getProdOpenStockDetail(detail.idOpenStock).then(updated => {
        setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
      }).catch(() => {})
    }
  }, [detail])

  const handleDeleteSub = async (sub: ProdOpenStockSubDTO) => {
    if (!confirm(`Delete sub #${sub.idOpenStockSub}?`)) return
    try {
      await deleteProdOpenStockSub(sub.idOpenStockSub)
      setSubs(prev => prev.filter(s => s.idOpenStockSub !== sub.idOpenStockSub))
      if (detail) {
        const updated = await getProdOpenStockDetail(detail.idOpenStock)
        setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to delete sub')
    }
  }

  // -- Render ------

  return (
    <>
    {/* Sheet for  Open-Stock Detail */}
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent side="right" className="w-full sm:max-w-3xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>
            {detail ? `Total Prod OpenStock - #${detail.idOpenStock}` : 'Open-Stock Detail'}
          </SheetTitle>
        </SheetHeader>

        {/* Loading spinner */}
        {loading && (
          <div className="py-8 text-center text-muted-foreground italic">Loading open-stock record...</div>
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

            {/* -- OpenStock Cash section ------ */}
            {/* Columns: Paid# | OStock_Paid | OStock_ExpPaid */}
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-sm font-semibold">OpenStock Cash</h3>
                {/* Button for Add */}
                <Button variant="ghost" size="sm" className="h-6 text-xs text-green-600" onClick={handleCashStartAdd}>
                  {/* Icon for Add */}
                  <Plus className="w-3 h-3 mr-1" /> Add
                </Button>
              </div>

              {cashItems.length === 0 && !isAddingCash ? (
                <p className="py-4 text-center text-muted-foreground text-sm">No cash records for this open-stock.</p>
              ) : (
                <div className="rounded-md border overflow-x-auto">
                  <table className="text-xs border" style={{ tableLayout: 'fixed', width: '100%' }}>
                    <thead>
                      <tr className="bg-muted/40">
                        {/* Table Headers */}
                        <th className="border p-1 text-right" style={{ width: '25%' }}>Paid#</th>
                        <th className="border p-1 text-right" style={{ width: '25%' }}>OStock_Paid</th>
                        <th className="border p-1 text-right" style={{ width: '25%' }}>OStock_ExpPaid</th>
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
                            {/* Input for  ostockPaid */}
                            <Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(newCashData.ostockPaid ?? 0)} onChange={(e) => setNewCashData(prev => ({ ...prev, ostockPaid: parseFloat(e.target.value) || 0 }))} />
                          </td>
                          <td className="border p-1">
                            {/* Input for  ostockExpPaid */}
                            <Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(newCashData.ostockExpPaid ?? 0)} onChange={(e) => setNewCashData(prev => ({ ...prev, ostockExpPaid: parseFloat(e.target.value) || 0 }))} />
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
                        cashEditingId === cash.idOpenStockCash ? (
                          <tr key={cash.idOpenStockCash} className="bg-yellow-50">
                            <td className="border p-1">
                              {/* Input for Field */}
                              <Input className="h-6 text-xs w-full text-right" inputMode="numeric" value={String(cashEditData.idPaid ?? 0)} onChange={(e) => setCashEditData(prev => ({ ...prev, idPaid: parseInt(e.target.value) || 0 }))} />
                            </td>
                            <td className="border p-1">
                              {/* Input for Field */}
                              <Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(cashEditData.ostockPaid ?? 0)} onChange={(e) => setCashEditData(prev => ({ ...prev, ostockPaid: parseFloat(e.target.value) || 0 }))} autoFocus />
                            </td>
                            <td className="border p-1">
                              {/* Input for Field */}
                              <Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(cashEditData.ostockExpPaid ?? 0)} onChange={(e) => setCashEditData(prev => ({ ...prev, ostockExpPaid: parseFloat(e.target.value) || 0 }))} />
                            </td>
                            <td className="border p-1 text-center">
                              {/* Button for Save */}
                              <Button variant="ghost" size="icon" className="h-5 w-5 text-green-600" onClick={handleCashSave}><Check className="w-3 h-3" /></Button>
                              {/* Button for Cancel */}
                              <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handleCashCancelEdit}><X className="w-3 h-3" /></Button>
                            </td>
                          </tr>
                        ) : (
                          <tr key={cash.idOpenStockCash} className="hover:bg-muted/10">
                            <td className="border p-1 text-right tabular-nums">{cash.idPaid}</td>
                            <td className="border p-1 text-right tabular-nums">{formatNumber(cash.ostockPaid)}</td>
                            <td className="border p-1 text-right tabular-nums">{formatNumber(cash.ostockExpPaid)}</td>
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

            {/* -- OpenStock Sub table ------ */}
            {/* Columns: Action | Product | Qty Box | Rate Box | Qty Unit | Amount | Disc | VAT% | VAT Amt | FOC Amt */}
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-sm font-semibold">OpenStock Sub</h3>
                {/* Button for Action */}
                <Button variant="ghost" size="sm" className="h-6 text-xs text-green-600" onClick={() => {
                  setSubEditSheet({ isOpen: true, sub: {
                    idOpenStockSub: 0, idOpenStock: detail.idOpenStock, idProduct: 0, productName: '',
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
                <p className="py-4 text-center text-muted-foreground text-sm">No open-stock sub items for this record.</p>
              ) : (
                <div className="rounded-md border overflow-x-auto">
                  <table className="w-full border-collapse text-xs">
                    <thead className="sticky top-0 z-10 bg-muted/60">
                      <tr>
                        {PROD_OPENSTOCK_SUB_COLUMNS.map((col) => (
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
                          <tr key={sub.idOpenStockSub} className="hover:bg-muted/20">
                            {PROD_OPENSTOCK_SUB_COLUMNS.map((col) => {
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
                              const value = sub[col.key as keyof ProdOpenStockSubDTO]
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

    {/* -- OpenStock Sub Edit Sheet ------ */}
    <TotalProdOpenStockSubSheet
      isOpen={subEditSheet.isOpen}
      onClose={handleCloseSubEdit}
      sub={subEditSheet.sub}
      idOpenStock={detail?.idOpenStock ?? 0}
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

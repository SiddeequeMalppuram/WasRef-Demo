//#region apps/web/src/features/Total/TotalDayDetail/TotalPurch/TotalPurchSheet.tsx
/**
 * TotalPurchSheet � Sheet-based drill-down for a single Sale_Purchase record.
 *
 * Sections: display fields, editable fields, Cash table, Payments table,
 * Expenses table, Sub-items table with edit sheet.
 * Mirrors TotalExpDailySheet / TotalSaleSheet pattern.
 */
//#endregion

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Pencil, Plus, Trash2, Check, X } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'

import {
  getPurchaseDetail,
  updatePurchase,
  getPurchaseCash,
  createPurchaseCash,
  updatePurchaseCash,
  deletePurchaseCash,
  getPurchasePayments,
  createPurchasePayment,
  updatePurchasePayment,
  deletePurchasePayment,
  getPurchaseExpenses,
  createPurchaseExpense,
  updatePurchaseExpense,
  deletePurchaseExpense,
  getPurchaseSubs,
  deletePurchaseSub,
} from './TotalPurch.api'
import {
  PURCHASE_SUB_COLUMNS,
  type PurchaseDetailDTO,
  type UpdatePurchaseInput,
  type PurchaseCashDTO,
  type PurchasePaymentDTO,
  type PurchaseExpenseDTO,
  type PurchaseSubDetailDTO,
} from './TotalPurch.types'
import { formatNumber } from '../../Total.utils'
import { getComSuppliers } from '../../../Com/Supplier/Supplier.api'
import type { ComSupplierDTO } from '../../../Com/Supplier/Supplier.types'
import { AibComboboxIDD } from '@/core/AibComponents/AibCombobox'
import type { AibComboboxIDDOption } from '@/core/AibComponents/AibCombobox'
import { TotalPurchSubSheet } from './TotalPurchSub/TotalPurchSubSheet'

// -- Props ------

interface Props { isOpen: boolean; onClose: () => void; idPurchase: number | null }

// -- Form State ------

interface FormState {
  idd: number; idSupplier: number; tam: string; discount: string; paid: string
  vat: string; vAmount: string; focAmount: string; purchExp: string; purchExpPaid: string
  finalized: boolean
}

function detailToForm(d: PurchaseDetailDTO): FormState {
  return { idd: d.idd, idSupplier: d.idSupplier, tam: String(d.tam), discount: String(d.discount),
    paid: String(d.paid), vat: String(d.vat), vAmount: String(d.vAmount),
    focAmount: String(d.focAmount), purchExp: String(d.purchExp), purchExpPaid: String(d.purchExpPaid),
    finalized: d.finalized !== 0 }
}

function buildPatch(form: FormState, orig: PurchaseDetailDTO): UpdatePurchaseInput | null {
  const p: UpdatePurchaseInput = {}
  if (form.idd !== orig.idd) p.idd = form.idd
  if (form.idSupplier !== orig.idSupplier) p.idSupplier = form.idSupplier
  const n: [keyof FormState, keyof PurchaseDetailDTO, keyof UpdatePurchaseInput][] = [
    ['tam', 'tam', 'tam'], ['discount', 'discount', 'discount'], ['paid', 'paid', 'paid'],
    ['vat', 'vat', 'vat'], ['vAmount', 'vAmount', 'vAmount'],
    ['focAmount', 'focAmount', 'focAmount'],
    ['purchExp', 'purchExp', 'purchExp'], ['purchExpPaid', 'purchExpPaid', 'purchExpPaid'],
  ]
  for (const [k, ok, pk] of n) {
    const v = parseFloat(form[k] as string); if (Number.isNaN(v)) return null; if (v !== orig[ok]) p[pk] = v
  }
  const f = form.finalized ? 1 : 0; if (f !== orig.finalized) p.finalized = f
  return Object.keys(p).length > 0 ? p : null
}

const DISPLAY_FIELDS: { key: keyof PurchaseDetailDTO; label: string }[] = [
  { key: 'idPurchase', label: 'Purchase #' }, { key: 'loginName', label: 'Login' },
  { key: 'cashierName', label: 'Cashier' }, { key: 'pending', label: 'Pending' },
  { key: 'return_', label: 'Return' }, { key: 'pay', label: 'Pay' },
  { key: 'balance', label: 'Balance' },
]

// -- Component ------

export function TotalPurchSheet({ isOpen, onClose, idPurchase }: Props) {
  const [detail, setDetail] = useState<PurchaseDetailDTO | null>(null)
  const [loading, setLoading] = useState(false); const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState<FormState | null>(null); const [original, setOriginal] = useState<PurchaseDetailDTO | null>(null)
  const [saving, setSaving] = useState(false); const [saveError, setSaveError] = useState<string | null>(null); const [saveSuccess, setSaveSuccess] = useState(false)
  const [suppliers, setSuppliers] = useState<ComSupplierDTO[]>([])

  // Cash
  const [cashEntries, setCashEntries] = useState<PurchaseCashDTO[]>([])
  const [cashEditingId, setCashEditingId] = useState<number | null>(null)
  const [cashEditData, setCashEditData] = useState<Partial<PurchaseCashDTO>>({})
  const [isAddingCash, setIsAddingCash] = useState(false)
  const [newCashData, setNewCashData] = useState<Partial<PurchaseCashDTO>>({})

  // Payments
  const [payments, setPayments] = useState<PurchasePaymentDTO[]>([])
  const [paymentEditingId, setPaymentEditingId] = useState<number | null>(null)
  const [paymentEditData, setPaymentEditData] = useState<Partial<PurchasePaymentDTO>>({})
  const [isAddingPayment, setIsAddingPayment] = useState(false)
  const [newPaymentData, setNewPaymentData] = useState<Partial<PurchasePaymentDTO>>({})

  // Expenses
  const [expenses, setExpenses] = useState<PurchaseExpenseDTO[]>([])
  const [expenseEditingId, setExpenseEditingId] = useState<number | null>(null)
  const [expenseEditData, setExpenseEditData] = useState<Partial<PurchaseExpenseDTO>>({})
  const [isAddingExpense, setIsAddingExpense] = useState(false)
  const [newExpenseData, setNewExpenseData] = useState<Partial<PurchaseExpenseDTO>>({})

  // Subs
  const [subs, setSubs] = useState<PurchaseSubDetailDTO[]>([])
  const [subsLoaded, setSubsLoaded] = useState(false)
  const [subEditSheet, setSubEditSheet] = useState<{ isOpen: boolean; sub: PurchaseSubDetailDTO | null }>({ isOpen: false, sub: null })

  const isDirty = useMemo(() => { if (!form || !original) return false; const p = buildPatch(form, original); return p !== null && Object.keys(p).length > 0 }, [form, original])

  const iddOptions = useMemo((): AibComboboxIDDOption[] => {
    if (!form) return []; const s = String(form.idd).padStart(8, '0'); return [{ value: form.idd, label: `${s.slice(6,8)}/${s.slice(4,6)}/${s.slice(0,4)}` }]
  }, [form?.idd])

  // -- Fetch ------

  useEffect(() => {
    if (!isOpen || idPurchase === null) { setDetail(null); setForm(null); setOriginal(null); setError(null); setCashEntries([]); setPayments([]); setExpenses([]); setSubs([]); setSubsLoaded(false); setSaveError(null); setSaveSuccess(false); return }
    let cancelled = false; setLoading(true); setError(null)
    Promise.all([getPurchaseDetail(idPurchase), getComSuppliers({})]).then(([data, sd]) => {
      if (!cancelled) { setDetail(data); setForm(detailToForm(data)); setOriginal(data); setSuppliers(sd); setLoading(false); loadCash(data.idPurchase); loadPayments(data.idPurchase); loadExpenses(data.idPurchase); loadSubs(data.idPurchase) }
    }).catch((err) => { if (!cancelled) { setError(err instanceof Error ? err.message : 'Failed to load'); setLoading(false) } })
    return () => { cancelled = true }
  }, [isOpen, idPurchase])

  const loadCash = async (id: number) => { try { setCashEntries(await getPurchaseCash(id)) } catch { } }
  const loadPayments = async (id: number) => { try { setPayments(await getPurchasePayments(id)) } catch { } }
  const loadExpenses = async (id: number) => { try { setExpenses(await getPurchaseExpenses(id)) } catch { } }
  const loadSubs = async (id: number) => { try { setSubs(await getPurchaseSubs(id)); setSubsLoaded(true) } catch { setSubsLoaded(true) } }

  const handleRetry = useCallback(() => {
    if (idPurchase === null) return; setLoading(true); setError(null)
    Promise.all([getPurchaseDetail(idPurchase), getComSuppliers({})]).then(([data, sd]) => {
      setDetail(data); setForm(detailToForm(data)); setOriginal(data); setSuppliers(sd); setLoading(false); loadCash(data.idPurchase); loadPayments(data.idPurchase); loadExpenses(data.idPurchase); loadSubs(data.idPurchase)
    }).catch((err) => { setError(err instanceof Error ? err.message : 'Failed to load'); setLoading(false) })
  }, [idPurchase])

  const handleSave = async () => { if (!form || !original || idPurchase === null) return; const p = buildPatch(form, original); if (!p) return; setSaving(true); setSaveError(null); setSaveSuccess(false); try { const u = await updatePurchase(idPurchase, p); setOriginal(u); setForm(detailToForm(u)); setDetail(u); setSaveSuccess(true); setTimeout(() => setSaveSuccess(false), 3000) } catch (e) { setSaveError(e instanceof Error ? e.message : 'Failed to save') } finally { setSaving(false) } }
  const handleCancel = () => { if (original) setForm(detailToForm(original)); setSaveError(null); setSaveSuccess(false) }

  // -- Cash handlers ------

  const handleCashStartEdit = (c: PurchaseCashDTO) => { setCashEditingId(c.idPurchaseCash); setCashEditData({ ...c }) }
  const handleCashCancelEdit = () => { setCashEditingId(null); setCashEditData({}) }
  const handleCashSave = async () => {
    if (cashEditingId === null) return; const patch: any = {}
    if (cashEditData.purchasedPaid !== undefined) patch.purchasedPaid = cashEditData.purchasedPaid
    if (cashEditData.purchasedExpPaid !== undefined) patch.purchasedExpPaid = cashEditData.purchasedExpPaid
    if (Object.keys(patch).length === 0) { handleCashCancelEdit(); return }
    try { const u = await updatePurchaseCash(cashEditingId, patch); setCashEntries(prev => prev.map(c => c.idPurchaseCash === cashEditingId ? { ...c, ...u } : c)); handleCashCancelEdit() } catch (e) { setSaveError(e instanceof Error ? e.message : 'Failed') }
  }
  const handleCashStartAdd = () => { if (idPurchase === null) return; setIsAddingCash(true); setNewCashData({ idPurchase, idLogin: 0, idCashier: 0, idPaid: 0, purchasedPaid: 0, purchasedExpPaid: null }) }
  const handleCashCancelAdd = () => { setIsAddingCash(false); setNewCashData({}) }
  const handleCashSaveNew = async () => {
    if (idPurchase === null) return; try {
      const created = await createPurchaseCash({ idPurchase, idLogin: 1, idCashier: 1, idPaid: newCashData.idPaid ?? 0, purchasedPaid: newCashData.purchasedPaid ?? 0, purchasedExpPaid: newCashData.purchasedExpPaid ?? null })
      setCashEntries(prev => [...prev, created]); handleCashCancelAdd(); const u = await getPurchaseDetail(idPurchase); setDetail(u); setForm(detailToForm(u)); setOriginal(u)
    } catch (e) { setSaveError(e instanceof Error ? e.message : 'Failed') }
  }
  const handleCashDelete = async (c: PurchaseCashDTO) => { if (!confirm('Delete this cash entry?')) return; try { await deletePurchaseCash(c.idPurchaseCash); setCashEntries(prev => prev.filter(x => x.idPurchaseCash !== c.idPurchaseCash)); if (detail) { const u = await getPurchaseDetail(detail.idPurchase); setDetail(u); setForm(detailToForm(u)); setOriginal(u) } } catch (e) { setSaveError(e instanceof Error ? e.message : 'Failed') } }

  // -- Payment handlers ------

  const handlePaymentStartEdit = (p: PurchasePaymentDTO) => { setPaymentEditingId(p.idPurchasePayment); setPaymentEditData({ ...p }) }
  const handlePaymentCancelEdit = () => { setPaymentEditingId(null); setPaymentEditData({}) }
  const handlePaymentSave = async () => {
    if (paymentEditingId === null) return; const patch: any = {}
    if (paymentEditData.paymentType !== undefined) patch.paymentType = paymentEditData.paymentType
    if (paymentEditData.description !== undefined) patch.description = paymentEditData.description
    if (paymentEditData.paid !== undefined) patch.paid = paymentEditData.paid
    if (Object.keys(patch).length === 0) { handlePaymentCancelEdit(); return }
    try { const u = await updatePurchasePayment(paymentEditingId, patch); setPayments(prev => prev.map(p => p.idPurchasePayment === paymentEditingId ? { ...p, ...u } : p)); handlePaymentCancelEdit() } catch (e) { setSaveError(e instanceof Error ? e.message : 'Failed') }
  }
  const handlePaymentStartAdd = () => { if (detail === null) return; setIsAddingPayment(true); setNewPaymentData({ idPurchase: detail.idPurchase, paymentType: 'Cash', description: '', paid: 0 }) }
  const handlePaymentCancelAdd = () => { setIsAddingPayment(false); setNewPaymentData({}) }
  const handlePaymentSaveNew = async () => {
    if (detail === null) return; try { const created = await createPurchasePayment({ idPurchase: detail.idPurchase, paymentType: newPaymentData.paymentType ?? 'Cash', description: newPaymentData.description ?? '', paid: newPaymentData.paid ?? 0 }); setPayments(prev => [...prev, created]); handlePaymentCancelAdd(); const u = await getPurchaseDetail(detail.idPurchase); setDetail(u); setForm(detailToForm(u)); setOriginal(u) } catch (e) { setSaveError(e instanceof Error ? e.message : 'Failed') }
  }
  const handlePaymentDelete = async (p: PurchasePaymentDTO) => { if (!confirm('Delete this payment?')) return; try { await deletePurchasePayment(p.idPurchasePayment); setPayments(prev => prev.filter(x => x.idPurchasePayment !== p.idPurchasePayment)); if (detail) { const u = await getPurchaseDetail(detail.idPurchase); setDetail(u); setForm(detailToForm(u)); setOriginal(u) } } catch (e) { setSaveError(e instanceof Error ? e.message : 'Failed') } }

  // -- Expense handlers ------

  const handleExpenseStartEdit = (e: PurchaseExpenseDTO) => { setExpenseEditingId(e.idPurchaseExp); setExpenseEditData({ ...e }) }
  const handleExpenseCancelEdit = () => { setExpenseEditingId(null); setExpenseEditData({}) }
  const handleExpenseSave = async () => {
    if (expenseEditingId === null) return; const patch: any = {}
    if (expenseEditData.description !== undefined) patch.description = expenseEditData.description
    if (expenseEditData.amount !== undefined) patch.amount = expenseEditData.amount
    if (expenseEditData.paid !== undefined) patch.paid = expenseEditData.paid
    if (Object.keys(patch).length === 0) { handleExpenseCancelEdit(); return }
    try { const u = await updatePurchaseExpense(expenseEditingId, patch); setExpenses(prev => prev.map(e => e.idPurchaseExp === expenseEditingId ? { ...e, ...u } : e)); handleExpenseCancelEdit() } catch (e) { setSaveError(e instanceof Error ? e.message : 'Failed') }
  }
  const handleExpenseStartAdd = () => { if (detail === null) return; setIsAddingExpense(true); setNewExpenseData({ idPurchase: detail.idPurchase, idExpSupplier: null, description: '', amount: 0, paid: 0 }) }
  const handleExpenseCancelAdd = () => { setIsAddingExpense(false); setNewExpenseData({}) }
  const handleExpenseSaveNew = async () => {
    if (detail === null) return; try { const created = await createPurchaseExpense({ idPurchase: detail.idPurchase, idExpSupplier: null, description: newExpenseData.description ?? '', amount: newExpenseData.amount ?? 0, paid: newExpenseData.paid ?? 0 }); setExpenses(prev => [...prev, created]); handleExpenseCancelAdd(); const u = await getPurchaseDetail(detail.idPurchase); setDetail(u); setForm(detailToForm(u)); setOriginal(u) } catch (e) { setSaveError(e instanceof Error ? e.message : 'Failed') }
  }
  const handleExpenseDelete = async (e: PurchaseExpenseDTO) => { if (!confirm('Delete this expense?')) return; try { await deletePurchaseExpense(e.idPurchaseExp); setExpenses(prev => prev.filter(x => x.idPurchaseExp !== e.idPurchaseExp)); if (detail) { const u = await getPurchaseDetail(detail.idPurchase); setDetail(u); setForm(detailToForm(u)); setOriginal(u) } } catch (err) { setSaveError(err instanceof Error ? err.message : 'Failed') } }

  // -- Sub handlers ------

  const handleOpenSubEdit = useCallback((sub: PurchaseSubDetailDTO) => { setSubEditSheet({ isOpen: true, sub }) }, [])
  const handleCloseSubEdit = useCallback(() => { setSubEditSheet({ isOpen: false, sub: null }) }, [])
  const handleSubSaved = useCallback((updatedSub: PurchaseSubDetailDTO) => {
    setSubs((prev) => { const exists = prev.find(s => s.idPurchaseSub === updatedSub.idPurchaseSub); if (exists) { return prev.map(s => s.idPurchaseSub === updatedSub.idPurchaseSub ? updatedSub : s) } return [...prev, updatedSub] })
    if (detail) { getPurchaseDetail(detail.idPurchase).then(updated => { setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated) }).catch(() => {}) }
  }, [detail])
  const handleDeleteSub = async (sub: PurchaseSubDetailDTO) => { if (!confirm(`Delete sub #${sub.idPurchaseSub}?`)) return; try { await deletePurchaseSub(sub.idPurchaseSub); setSubs(prev => prev.filter(s => s.idPurchaseSub !== sub.idPurchaseSub)); if (detail) { const u = await getPurchaseDetail(detail.idPurchase); setDetail(u); setForm(detailToForm(u)); setOriginal(u) } } catch (e) { setSaveError(e instanceof Error ? e.message : 'Failed') } }

  // -- Render ------

  return (
    <>
    {/* Sheet for  Purchase Detail */}
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent side="right" className="w-full sm:max-w-3xl overflow-y-auto">
        <SheetHeader><SheetTitle>{detail ? `Total Purchase - #${detail.idPurchase}` : 'Purchase Detail'}</SheetTitle></SheetHeader>
        {/* Loading spinner */}
        {loading && <div className="py-8 text-center text-muted-foreground italic">Loading purchase record�</div>}
        {/* Error message */}
        {error && !loading && <div className="flex flex-col items-center gap-4 py-8"><p className="text-destructive text-sm">{error}</p>{/* Button for Retry */}<button type="button" className="text-sm text-primary underline underline-offset-4 hover:text-primary/80" onClick={handleRetry}>Retry</button></div>}
        {!loading && !error && detail && form && (
          <>
            {/* -- Display-only fields ------ */}
            <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
              {DISPLAY_FIELDS.map(({ key, label }) => (
                <div key={key} className="flex justify-between border-b border-border/40 py-1"><span className="text-muted-foreground">{label}</span><span className="font-medium">{String(detail[key] ?? '�')}</span></div>
              ))}
              <div className="flex justify-between border-b border-border/40 py-1"><span className="text-muted-foreground">Bill No</span><span className="font-medium">{detail.billNo ?? '�'}</span></div>
            </div>

            {/* -- Editable fields ------ */}
            <div className="mt-6"><div className="grid grid-cols-3 gap-x-4 gap-y-3">
              <div className="space-y-1">{/* Label for  Date */}<Label className="text-xs text-center w-full block">Date</Label>{/* AibCombobox for  Date */}<AibComboboxIDD value={form.idd} onChange={(val) => setForm(prev => prev ? { ...prev, idd: val } : prev)} options={iddOptions} placeholder="Date" className="w-full" /></div>
              {/* Select for  Supplier */}
              <div className="space-y-1">{/* Label for  Supplier */}<Label className="text-xs text-center w-full block">Supplier</Label><Select value={String(form.idSupplier)} onValueChange={(v) => setForm(prev => prev ? { ...prev, idSupplier: parseInt(v) } : prev)}><SelectTrigger className="h-8 text-sm bg-white"><SelectValue placeholder="Select supplier" /></SelectTrigger><SelectContent>{suppliers.map((s) => (<SelectItem key={s.idSupplier} value={String(s.idSupplier)}>{s.firstName} {s.lastName ?? ''}</SelectItem>))}</SelectContent></Select></div>
              <div className="flex items-end justify-center pb-px"><label className="flex items-center gap-2 h-8 px-3 border rounded-md bg-white cursor-pointer"><input type="checkbox" className="accent-primary" checked={form.finalized} onChange={(e) => setForm(prev => prev ? { ...prev, finalized: e.target.checked } : prev)} /><span className="text-xs">Finalized</span></label></div>
              <FieldDisplay label="Amount" value={Number(form.tam)} /><FieldDisplay label="Discount" value={Number(form.discount)} />
              <ComputedDisplay label="Credit" value={(Number(form.tam) || 0) - ((Number(form.discount) || 0) + (Number(form.paid) || 0))} />
              <FieldDisplay label="Paid" value={Number(form.paid)} /><FieldDisplay label="VAT%" value={Number(form.vat)} /><FieldDisplay label="VAT Amt" value={Number(form.vAmount)} />
              <FieldDisplay label="FOC Amt" value={Number(form.focAmount)} /><FieldDisplay label="Exp" value={Number(form.purchExp)} /><FieldDisplay label="Exp Paid" value={Number(form.purchExpPaid)} />
            </div></div>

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
            {/* Columns: Paid# | Paid | Exp Paid */}
            {/* Button for Action */}
            <div className="mt-6"><div className="flex items-center gap-2 mb-2"><h3 className="text-sm font-semibold">Cash</h3><Button variant="ghost" size="sm" className="h-6 text-xs text-green-600" onClick={handleCashStartAdd}><Plus className="w-3 h-3 mr-1" />Add</Button></div>
            {cashEntries.length === 0 && !isAddingCash ? (<p className="py-4 text-center text-muted-foreground text-sm">No cash entries.</p>) : (
              <div className="rounded-md border overflow-x-auto"><table className="text-xs border" style={{ tableLayout: 'fixed', width: '100%' }}>
                <thead><tr className="bg-muted/40">
                    {/* Table Headers */}
                    <th className="border p-1 text-left" style={{ width: '60px' }}>Paid#</th><th className="border p-1 text-right" style={{ width: '80px' }}>Paid</th><th className="border p-1 text-right" style={{ width: '80px' }}>Exp Paid</th><th className="border p-1 text-center" style={{ width: '50px' }}></th></tr></thead>
                <tbody>
                  {isAddingCash && (<tr className="bg-blue-50"><td className="border p-1">{/* Input for  idPaid */}<Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(newCashData.idPaid ?? 0)} onChange={(e) => setNewCashData(prev => ({ ...prev, idPaid: parseInt(e.target.value) || 0 }))} /></td><td className="border p-1">{/* Input for  purchasedPaid */}<Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(newCashData.purchasedPaid ?? 0)} onChange={(e) => setNewCashData(prev => ({ ...prev, purchasedPaid: parseFloat(e.target.value) || 0 }))} /></td><td className="border p-1">{/* Input for  purchasedExpPaid */}<Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(newCashData.purchasedExpPaid ?? '')} onChange={(e) => { const v = e.target.value; setNewCashData(prev => ({ ...prev, purchasedExpPaid: v ? parseFloat(v) : null })) }} /></td><td className="border p-1 text-center"><Button variant="ghost" size="icon" className="h-5 w-5 text-green-600" onClick={handleCashSaveNew}><Check className="w-3 h-3" /></Button><Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handleCashCancelAdd}><X className="w-3 h-3" /></Button></td></tr>)}
                  {cashEntries.map((c) => (cashEditingId === c.idPurchaseCash ? (
                    <tr key={c.idPurchaseCash} className="bg-yellow-50"><td className="border p-1 text-right">{c.idPaid}</td><td className="border p-1">{/* Input for  purchasedPaid */}<Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(cashEditData.purchasedPaid ?? 0)} onChange={(e) => setCashEditData(prev => ({ ...prev, purchasedPaid: parseFloat(e.target.value) || 0 }))} /></td><td className="border p-1">{/* Input for  purchasedExpPaid */}<Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(cashEditData.purchasedExpPaid ?? '')} onChange={(e) => { const v = e.target.value; setCashEditData(prev => ({ ...prev, purchasedExpPaid: v ? parseFloat(v) : null })) }} /></td><td className="border p-1 text-center"><Button variant="ghost" size="icon" className="h-5 w-5 text-green-600" onClick={handleCashSave}><Check className="w-3 h-3" /></Button><Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handleCashCancelEdit}><X className="w-3 h-3" /></Button></td></tr>) : (
                    <tr key={c.idPurchaseCash} className="hover:bg-muted/10"><td className="border p-1 text-right">{c.idPaid}</td><td className="border p-1 text-right tabular-nums">{formatNumber(c.purchasedPaid)}</td><td className="border p-1 text-right tabular-nums">{c.purchasedExpPaid != null ? formatNumber(c.purchasedExpPaid) : '�'}</td><td className="border p-1 text-center"><Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => handleCashStartEdit(c)}><Pencil className="w-2.5 h-2.5" /></Button><Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={() => handleCashDelete(c)}><Trash2 className="w-2.5 h-2.5" /></Button></td></tr>)))}
                </tbody></table></div>)}</div>

            {/* -- Payments section ------ */}
            {/* Columns: Type | Description | Paid */}
            {/* Button for Action */}
            <div className="mt-6"><div className="flex items-center gap-2 mb-2"><h3 className="text-sm font-semibold">Payments</h3><Button variant="ghost" size="sm" className="h-6 text-xs text-green-600" onClick={handlePaymentStartAdd}><Plus className="w-3 h-3 mr-1" />Add</Button></div>
            {payments.length === 0 && !isAddingPayment ? (<p className="py-4 text-center text-muted-foreground text-sm">No payments.</p>) : (
              <div className="rounded-md border overflow-x-auto"><table className="text-xs border" style={{ tableLayout: 'fixed', width: '100%' }}>
                <thead><tr className="bg-muted/40">
                    {/* Table Headers */}
                    <th className="border p-1 text-left" style={{ width: '90px' }}>Type</th><th className="border p-1 text-left" style={{ width: '120px' }}>Description</th><th className="border p-1 text-right" style={{ width: '70px' }}>Paid</th><th className="border p-1 text-center" style={{ width: '50px' }}></th></tr></thead>
                <tbody>
                  {/* Select for  Payment Type */}
                  {isAddingPayment && (<tr className="bg-blue-50"><td className="border p-1"><Select value={newPaymentData.paymentType ?? 'Cash'} onValueChange={(val) => setNewPaymentData(prev => ({ ...prev, paymentType: val }))}><SelectTrigger className="h-6 text-xs"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Cash">Cash</SelectItem><SelectItem value="Check">Check</SelectItem><SelectItem value="Bank Transfer">Bank Transfer</SelectItem><SelectItem value="Other">Other</SelectItem></SelectContent></Select></td><td className="border p-1">{/* Input for  description */}<Input className="h-6 text-xs w-full" value={newPaymentData.description ?? ''} onChange={(e) => setNewPaymentData(prev => ({ ...prev, description: e.target.value }))} autoFocus /></td><td className="border p-1">{/* Input for  paid */}<Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(newPaymentData.paid ?? 0)} onChange={(e) => setNewPaymentData(prev => ({ ...prev, paid: parseFloat(e.target.value) || 0 }))} /></td><td className="border p-1 text-center"><Button variant="ghost" size="icon" className="h-5 w-5 text-green-600" onClick={handlePaymentSaveNew}><Check className="w-3 h-3" /></Button><Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handlePaymentCancelAdd}><X className="w-3 h-3" /></Button></td></tr>)}
                  {payments.map((p) => (paymentEditingId === p.idPurchasePayment ? (
                    // Select for  Payment Type
                    <tr key={p.idPurchasePayment} className="bg-yellow-50"><td className="border p-1"><Select value={paymentEditData.paymentType ?? 'Cash'} onValueChange={(val) => setPaymentEditData(prev => ({ ...prev, paymentType: val }))}><SelectTrigger className="h-6 text-xs"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Cash">Cash</SelectItem><SelectItem value="Check">Check</SelectItem><SelectItem value="Bank Transfer">Bank Transfer</SelectItem><SelectItem value="Other">Other</SelectItem></SelectContent></Select></td><td className="border p-1">{/* Input for  description */}<Input className="h-6 text-xs w-full" value={paymentEditData.description ?? ''} onChange={(e) => setPaymentEditData(prev => ({ ...prev, description: e.target.value }))} autoFocus /></td><td className="border p-1">{/* Input for  paid */}<Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(paymentEditData.paid ?? 0)} onChange={(e) => setPaymentEditData(prev => ({ ...prev, paid: parseFloat(e.target.value) || 0 }))} /></td><td className="border p-1 text-center"><Button variant="ghost" size="icon" className="h-5 w-5 text-green-600" onClick={handlePaymentSave}><Check className="w-3 h-3" /></Button><Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handlePaymentCancelEdit}><X className="w-3 h-3" /></Button></td></tr>) : (
                    <tr key={p.idPurchasePayment} className="hover:bg-muted/10"><td className="border p-1">{p.paymentType || '�'}</td><td className="border p-1">{p.description || '�'}</td><td className="border p-1 text-right tabular-nums">{formatNumber(p.paid)}</td><td className="border p-1 text-center"><Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => handlePaymentStartEdit(p)}><Pencil className="w-2.5 h-2.5" /></Button><Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={() => handlePaymentDelete(p)}><Trash2 className="w-2.5 h-2.5" /></Button></td></tr>)))}
                </tbody></table></div>)}</div>

            {/* -- Expenses section ------ */}
            {/* Columns: Description | Amount | Paid */}
            {/* Button for Action */}
            <div className="mt-6"><div className="flex items-center gap-2 mb-2"><h3 className="text-sm font-semibold">Expenses</h3><Button variant="ghost" size="sm" className="h-6 text-xs text-green-600" onClick={handleExpenseStartAdd}><Plus className="w-3 h-3 mr-1" />Add</Button></div>
            {expenses.length === 0 && !isAddingExpense ? (<p className="py-4 text-center text-muted-foreground text-sm">No expenses.</p>) : (
              <div className="rounded-md border overflow-x-auto"><table className="text-xs border" style={{ tableLayout: 'fixed', width: '100%' }}>
                <thead><tr className="bg-muted/40">
                    {/* Table Headers */}
                    <th className="border p-1 text-left" style={{ width: '120px' }}>Description</th><th className="border p-1 text-right" style={{ width: '70px' }}>Amount</th><th className="border p-1 text-right" style={{ width: '70px' }}>Paid</th><th className="border p-1 text-center" style={{ width: '50px' }}></th></tr></thead>
                <tbody>
                  {isAddingExpense && (<tr className="bg-blue-50"><td className="border p-1">{/* Input for  description */}<Input className="h-6 text-xs w-full" value={newExpenseData.description ?? ''} onChange={(e) => setNewExpenseData(prev => ({ ...prev, description: e.target.value }))} autoFocus /></td><td className="border p-1">{/* Input for  amount */}<Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(newExpenseData.amount ?? 0)} onChange={(e) => setNewExpenseData(prev => ({ ...prev, amount: parseFloat(e.target.value) || 0 }))} /></td><td className="border p-1">{/* Input for  paid */}<Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(newExpenseData.paid ?? 0)} onChange={(e) => setNewExpenseData(prev => ({ ...prev, paid: parseFloat(e.target.value) || 0 }))} /></td><td className="border p-1 text-center"><Button variant="ghost" size="icon" className="h-5 w-5 text-green-600" onClick={handleExpenseSaveNew}><Check className="w-3 h-3" /></Button><Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handleExpenseCancelAdd}><X className="w-3 h-3" /></Button></td></tr>)}
                  {expenses.map((e) => (expenseEditingId === e.idPurchaseExp ? (
                    <tr key={e.idPurchaseExp} className="bg-yellow-50"><td className="border p-1">{/* Input for  description */}<Input className="h-6 text-xs w-full" value={expenseEditData.description ?? ''} onChange={(v) => setExpenseEditData(prev => ({ ...prev, description: v.target.value }))} autoFocus /></td><td className="border p-1">{/* Input for  amount */}<Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(expenseEditData.amount ?? 0)} onChange={(v) => setExpenseEditData(prev => ({ ...prev, amount: parseFloat(v.target.value) || 0 }))} /></td><td className="border p-1">{/* Input for  paid */}<Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(expenseEditData.paid ?? 0)} onChange={(v) => setExpenseEditData(prev => ({ ...prev, paid: parseFloat(v.target.value) || 0 }))} /></td><td className="border p-1 text-center"><Button variant="ghost" size="icon" className="h-5 w-5 text-green-600" onClick={handleExpenseSave}><Check className="w-3 h-3" /></Button><Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handleExpenseCancelEdit}><X className="w-3 h-3" /></Button></td></tr>) : (
                    <tr key={e.idPurchaseExp} className="hover:bg-muted/10"><td className="border p-1">{e.description || '�'}</td><td className="border p-1 text-right tabular-nums">{formatNumber(e.amount)}</td><td className="border p-1 text-right tabular-nums">{formatNumber(e.paid)}</td><td className="border p-1 text-center"><Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => handleExpenseStartEdit(e)}><Pencil className="w-2.5 h-2.5" /></Button><Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={() => handleExpenseDelete(e)}><Trash2 className="w-2.5 h-2.5" /></Button></td></tr>)))}
                </tbody></table></div>)}</div>

            {/* -- Sub-items table ------ */}
            {/* Columns: Product | Qty Box | Rate Box | Qty Unit | Amount | Disc | VAT% | VAT Amt | FOC | P Rate */}
            {/* Button for Action */}
            <div className="mt-6"><div className="flex items-center gap-2 mb-2"><h3 className="text-sm font-semibold">Sub Items</h3><Button variant="ghost" size="sm" className="h-6 text-xs text-green-600" onClick={() => { if (detail) setSubEditSheet({ isOpen: true, sub: { idPurchaseSub: 0, idPurchase: detail.idPurchase, idProduct: 0, productName: '', qtyBox: 0, qtyUnit: 0, rateBox: 0, amount: 0, discount: 0, vat: 0, vAmountSub: 0, focAmountSub: 0, type: null, idSupplier: null, pRate: 0, sRate: 0, bQty: 0, bsRate: 0, rQty: 0, rsRate: 0, retQty: 0, foc: 0, pVAmountSub: 0 }}) }}><Plus className="w-3 h-3 mr-1" />Add New</Button></div>
            {!subsLoaded ? (<p className="py-4 text-center text-muted-foreground text-sm">Loading subs�</p>) : subs.length === 0 ? (<p className="py-4 text-center text-muted-foreground text-sm">No sub items.</p>) : (
              <div className="rounded-md border overflow-x-auto"><table className="w-full border-collapse text-xs"><thead className="sticky top-0 z-10 bg-muted/60"><tr>{PURCHASE_SUB_COLUMNS.map((col) => (<th key={col.key} className={`border-b border-r p-2 font-medium whitespace-nowrap ${col.align === 'left' ? 'text-left' : col.align === 'center' ? 'text-center' : 'text-right'}`}>{col.label}</th>))}</tr></thead>
              <tbody>{subs.map((sub) => {
                const numericKeys: Record<string, boolean> = { qtyBox: true, rateBox: true, qtyUnit: true, amount: true, discount: true, vat: true, vAmountSub: true, focAmountSub: true, pRate: true }
                return (<tr key={sub.idPurchaseSub} className="hover:bg-muted/20">{PURCHASE_SUB_COLUMNS.map((col) => {
                  {/* Button for Action */}
                  if (col.key === 'action') return (<td key="action" className="border-b border-r p-1 text-center whitespace-nowrap"><Button variant="ghost" size="icon" className="h-5 w-5" onClick={(ev) => { ev.stopPropagation(); handleOpenSubEdit(sub) }}><Pencil className="h-3 w-3" /></Button><Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={(ev) => { ev.stopPropagation(); handleDeleteSub(sub) }}><Trash2 className="h-3 w-3" /></Button></td>)
                  const value = sub[col.key as keyof PurchaseSubDetailDTO]
                  return (<td key={col.key} className={`border-b border-r p-1 whitespace-nowrap ${col.align === 'left' ? 'text-left' : col.align === 'center' ? 'text-center' : 'text-right tabular-nums'}`}>{numericKeys[col.key] ? formatNumber(value as number) : (value ?? '�')}</td>)
                })}</tr>)
              })}</tbody></table></div>)}</div>
          </>
        )}
      </SheetContent>
    </Sheet>

    {/* -- Sub Edit Sheet ------ */}
    <TotalPurchSubSheet isOpen={subEditSheet.isOpen} onClose={handleCloseSubEdit} sub={subEditSheet.sub} idPurchase={detail?.idPurchase ?? 0} onSaved={handleSubSaved} />
    </>
  )
}

// -- Helpers ------

function FieldDisplay({ label, value }: { label: string; value: number }) {
  return <div className="space-y-1">{/* Label for display field */}<Label className="text-xs text-center w-full block">{label}</Label><div className="h-8 text-sm tabular-nums flex items-center justify-center border border-border rounded bg-white">{formatNumber(value || 0)}</div></div>
}
function ComputedDisplay({ label, value }: { label: string; value: number }) {
  return <div className="space-y-1">{/* Label for display field */}<Label className="text-xs text-center w-full block">{label}</Label><div className="h-8 text-sm tabular-nums flex items-center justify-center border border-border rounded bg-white">{formatNumber(value)}</div></div>
}

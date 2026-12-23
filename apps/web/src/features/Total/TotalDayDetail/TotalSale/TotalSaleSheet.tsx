//#region apps/web/src/features/Total/TotalDayDetail/TotalSale/TotalSaleSheet.tsx
/**
 * TotalSaleSheet � Sheet-based drill-down for a single Sale_Sale record.
 *
 * Opens from the right, shows all sale fields with editable numeric fields,
 * Payments table with inline CRUD, and Sale Sub table with edit sheet.
 * Mirrors TotalWorkSheet pattern with same sections.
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
  getSaleDetail,
  updateSale,
  getSalePayments,
  createSalePayment,
  updateSalePayment,
  deleteSalePayment,
  getSaleSubs,
  deleteSaleSub,
} from './TotalSale.api'
import {
  SALE_SUB_COLUMNS,
  type SaleDetailDTO,
  type UpdateSaleInput,
  type SaleSubDetailDTO,
  type SalePaymentDTO,
} from './TotalSale.types'
import { formatNumber } from '../../Total.utils'
import { getComCustomers } from '../../../Com/Customer/Customer.api'
import type { ComCustomerDTO } from '../../../Com/Customer/Customer.types'
import { AibComboboxIDD } from '@/core/AibComponents/AibCombobox'
import type { AibComboboxIDDOption } from '@/core/AibComponents/AibCombobox'
import { SaleSubEditSheet } from './TotalSaleSub/TotalSaleSubSheet'

// -- Props ------

interface SaleDetailSheetProps {
  isOpen: boolean
  onClose: () => void
  idSale: number | null
}

// -- Form State ------

interface FormState {
  idd: number
  idCustomer: number
  saleAmount: string
  discount: string
  cashIN: string
  paid: string
  vat: string
  vAmount: string
  pAmount: string
  saleExp: string
  saleExpPaid: string
  finalized: boolean
}

function detailToForm(sale: SaleDetailDTO): FormState {
  return {
    idd: sale.idd,
    idCustomer: sale.idCustomer,
    saleAmount: String(sale.saleAmount),
    discount: String(sale.discount),
    cashIN: String(sale.cashIN),
    paid: String(sale.paid),
    vat: String(sale.vat),
    vAmount: String(sale.vAmount),
    pAmount: String(sale.pAmount),
    saleExp: String(sale.saleExp),
    saleExpPaid: String(sale.saleExpPaid),
    finalized: sale.finalized !== 0,
  }
}

function buildPatch(form: FormState, original: SaleDetailDTO): UpdateSaleInput | null {
  const patch: UpdateSaleInput = {}

  if (form.idd !== original.idd) patch.idd = form.idd
  if (form.idCustomer !== original.idCustomer) patch.idCustomer = form.idCustomer

  const numericFields: { key: keyof FormState; origKey: keyof SaleDetailDTO; patchKey: keyof UpdateSaleInput }[] = [
    { key: 'saleAmount', origKey: 'saleAmount', patchKey: 'saleAmount' },
    { key: 'discount',   origKey: 'discount',   patchKey: 'discount' },
    { key: 'cashIN',     origKey: 'cashIN',     patchKey: 'cashIN' },
    { key: 'paid',       origKey: 'paid',       patchKey: 'paid' },
    { key: 'vat',        origKey: 'vat',        patchKey: 'vat' },
    { key: 'vAmount',    origKey: 'vAmount',    patchKey: 'vAmount' },
    { key: 'pAmount',    origKey: 'pAmount',    patchKey: 'pAmount' },
    { key: 'saleExp',    origKey: 'saleExp',    patchKey: 'saleExp' },
    { key: 'saleExpPaid',origKey: 'saleExpPaid',patchKey: 'saleExpPaid' },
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

const DISPLAY_FIELDS: { key: keyof SaleDetailDTO; label: string }[] = [
  { key: 'idSale',       label: 'Sale #' },
  { key: 'loginName',    label: 'Login' },
  { key: 'cashierName',  label: 'Cashier' },
  { key: 'order',        label: 'Order' },
  { key: 'pending',      label: 'Pending' },
  { key: 'return_',      label: 'Return' },
  { key: 'pay',          label: 'Pay' },
]

// -- Component ------

export function SaleDetailSheet({
  isOpen,
  onClose,
  idSale,
}: SaleDetailSheetProps) {
  const [detail, setDetail] = useState<SaleDetailDTO | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState<FormState | null>(null)
  const [original, setOriginal] = useState<SaleDetailDTO | null>(null)

  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState(false)

  const [customers, setCustomers] = useState<ComCustomerDTO[]>([])

  // Payments state
  const [payments, setPayments] = useState<SalePaymentDTO[]>([])
  const [paymentEditingId, setPaymentEditingId] = useState<number | null>(null)
  const [paymentEditData, setPaymentEditData] = useState<Partial<SalePaymentDTO>>({})
  const [isAddingPayment, setIsAddingPayment] = useState(false)
  const [newPaymentData, setNewPaymentData] = useState<Partial<SalePaymentDTO>>({})

  // Sub-items state
  const [subs, setSubs] = useState<SaleSubDetailDTO[]>([])
  const [subsLoaded, setSubsLoaded] = useState(false)
  const [subEditSheet, setSubEditSheet] = useState<{ isOpen: boolean; sub: SaleSubDetailDTO | null }>({ isOpen: false, sub: null })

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
    return [{ value: form.idd, label: `${s.slice(6,8)}/${s.slice(4,6)}/${s.slice(0,4)}` }]
  }, [form?.idd])

  // -- Fetch on open ------

  useEffect(() => {
    if (!isOpen || idSale === null) {
      setDetail(null); setForm(null); setOriginal(null); setError(null)
      setSaveError(null); setSaveSuccess(false)
      setPayments([]); setSubs([]); setSubsLoaded(false)
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)
    setSaveError(null)
    setSaveSuccess(false)

    Promise.all([
      getSaleDetail(idSale),
      getComCustomers({}),
    ])
      .then(([data, customerData]) => {
        if (!cancelled) {
          setDetail(data)
          setForm(detailToForm(data))
          setOriginal(data)
          setCustomers(customerData)
          setLoading(false)
          loadSubDetails(data.idSale)
          loadPayments(data.idSale)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load sale detail')
          setLoading(false)
        }
      })

    return () => { cancelled = true }
  }, [isOpen, idSale])

  // -- Load helpers ------

  const loadPayments = async (saleId: number) => {
    try {
      const data = await getSalePayments(saleId)
      setPayments(data)
    } catch (err) {
      console.error('Failed to load payments:', err)
    }
  }

  const loadSubDetails = async (saleId: number) => {
    try {
      const data = await getSaleSubs(saleId)
      setSubs(data)
      setSubsLoaded(true)
    } catch (err) {
      console.error('Failed to load subs:', err)
      setSubsLoaded(true)
    }
  }

  // -- Retry ------

  const handleRetry = () => {
    if (idSale === null) return
    setLoading(true); setError(null)
    Promise.all([getSaleDetail(idSale), getComCustomers({})])
      .then(([data, cd]) => {
        setDetail(data); setForm(detailToForm(data)); setOriginal(data)
        setCustomers(cd); setLoading(false)
        loadSubDetails(data.idSale); loadPayments(data.idSale)
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load sale detail')
        setLoading(false)
      })
  }

  // -- Save ------

  const handleSave = async () => {
    if (!form || !original || idSale === null) return
    const patch = buildPatch(form, original)
    if (!patch || Object.keys(patch).length === 0) return

    setSaving(true); setSaveError(null); setSaveSuccess(false)
    try {
      const updated = await updateSale(idSale, patch)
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

  // -- Payment handlers ------

  const handlePaymentStartEdit = (payment: SalePaymentDTO) => {
    setPaymentEditingId(payment.idSalePayment)
    setPaymentEditData({ ...payment })
  }

  const handlePaymentCancelEdit = () => {
    setPaymentEditingId(null)
    setPaymentEditData({})
  }

  const handlePaymentSave = async () => {
    if (paymentEditingId === null) return
    const patch: any = {}
    if (paymentEditData.paymentType !== undefined) patch.paymentType = paymentEditData.paymentType
    if (paymentEditData.description !== undefined) patch.description = paymentEditData.description
    if (paymentEditData.paid !== undefined) patch.paid = paymentEditData.paid

    if (Object.keys(patch).length === 0) { handlePaymentCancelEdit(); return }

    try {
      const updated = await updateSalePayment(paymentEditingId, patch)
      if (updated) {
        setPayments(prev => prev.map(p => p.idSalePayment === paymentEditingId ? { ...p, ...updated } : p))
      }
      handlePaymentCancelEdit()
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save payment')
    }
  }

  const handlePaymentStartAdd = () => {
    setIsAddingPayment(true)
    setNewPaymentData({ idSale: detail?.idSale, paymentType: 'Cash', description: '', paid: 0 })
  }

  const handlePaymentCancelAdd = () => {
    setIsAddingPayment(false)
    setNewPaymentData({})
  }

  const handlePaymentSaveNew = async () => {
    if (!detail?.idSale) return
    try {
      const created = await createSalePayment({
        idSale: detail.idSale,
        paymentType: newPaymentData.paymentType ?? 'Cash',
        description: newPaymentData.description ?? '',
        paid: newPaymentData.paid ?? 0,
      })
      setPayments(prev => [...prev, created])
      handlePaymentCancelAdd()
      // Reload detail to get updated paid/cashIN
      const updated = await getSaleDetail(detail.idSale)
      setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to create payment')
    }
  }

  const handlePaymentDelete = async (payment: SalePaymentDTO) => {
    if (!confirm('Delete this payment?')) return
    try {
      await deleteSalePayment(payment.idSalePayment)
      setPayments(prev => prev.filter(p => p.idSalePayment !== payment.idSalePayment))
      if (detail) {
        const updated = await getSaleDetail(detail.idSale)
        setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to delete payment')
    }
  }

  // -- Sub handlers ------

  const handleOpenSubEdit = useCallback((sub: SaleSubDetailDTO) => {
    setSubEditSheet({ isOpen: true, sub })
  }, [])

  const handleCloseSubEdit = useCallback(() => {
    setSubEditSheet({ isOpen: false, sub: null })
  }, [])

  const handleSubSaved = useCallback((updatedSub: SaleSubDetailDTO) => {
    setSubs((prev) => {
      const exists = prev.find(s => s.idSaleSub === updatedSub.idSaleSub)
      if (exists) {
        return prev.map(s => s.idSaleSub === updatedSub.idSaleSub ? updatedSub : s)
      }
      return [...prev, updatedSub]
    })
    // Reload sale detail to reflect trigger-updated aggregates
    if (detail) {
      getSaleDetail(detail.idSale).then(updated => {
        setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
      }).catch(() => {})
    }
  }, [detail])

  const handleDeleteSub = async (sub: SaleSubDetailDTO) => {
    if (!confirm(`Delete sub #${sub.idSaleSub}?`)) return
    try {
      await deleteSaleSub(sub.idSaleSub)
      setSubs(prev => prev.filter(s => s.idSaleSub !== sub.idSaleSub))
      if (detail) {
        const updated = await getSaleDetail(detail.idSale)
        setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to delete sub')
    }
  }

  // -- Render ------

  return (
    <>
    {/* Sheet for  Sale Detail */}
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent side="right" className="w-full sm:max-w-3xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>
            {detail ? `Total Sale - #${detail.idSale}` : 'Sale Detail'}
          </SheetTitle>
        </SheetHeader>

        {/* Loading spinner */}
        {loading && (
          <div className="py-8 text-center text-muted-foreground italic">Loading sale record…</div>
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
                  {/* Label for  Customer */}
                  <Label className="text-xs text-center w-full block">Customer</Label>
                  {/* Select for  Customer */}
                  <Select value={String(form.idCustomer)} onValueChange={(v) => setForm(prev => prev ? { ...prev, idCustomer: parseInt(v) } : prev)}>
                    <SelectTrigger className="h-8 text-sm bg-white"><SelectValue placeholder="Select customer" /></SelectTrigger>
                    <SelectContent>
                      {customers.map((c) => (<SelectItem key={c.idCustomer} value={String(c.idCustomer)}>{c.firstname} {c.lastname ?? ''}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end justify-center pb-px">
                  <label className="flex items-center gap-2 h-8 px-3 border rounded-md bg-white cursor-pointer">
                    <input type="checkbox" className="accent-primary" checked={form.finalized} onChange={(e) => setForm(prev => prev ? { ...prev, finalized: e.target.checked } : prev)} />
                    <span className="text-xs">Finalized</span>
                  </label>
                </div>

                <FieldDisplay label="Sale Amount" value={Number(form.saleAmount)} />
                <FieldDisplay label="Discount" value={Number(form.discount)} />
                <ComputedDisplay label="Credit" value={(Number(form.saleAmount) || 0) - ((Number(form.discount) || 0) + (Number(form.paid) || 0))} />

                <FieldDisplay label="Paid" value={Number(form.paid)} />
                <FieldDisplay label="Cash IN" value={Number(form.cashIN)} />
                <FieldDisplay label="VAT" value={Number(form.vat)} />

                <FieldDisplay label="V Amount" value={Number(form.vAmount)} />
                <FieldDisplay label="P Amount" value={Number(form.pAmount)} />
                <FieldDisplay label="Sale Exp" value={Number(form.saleExp)} />

                <FieldDisplay label="Exp Paid" value={Number(form.saleExpPaid)} />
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

            {/* -- Payments section ------ */}
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-sm font-semibold">Payments</h3>
                {/* Button for Action */}
                <Button variant="ghost" size="sm" className="h-6 text-xs text-green-600" onClick={handlePaymentStartAdd}>
                  <Plus className="w-3 h-3 mr-1" /> Add
                </Button>
              </div>
              {/* Columns: Type | Description | Paid */}

              {payments.length === 0 && !isAddingPayment ? (
                <p className="py-4 text-center text-muted-foreground text-sm">No payments for this sale.</p>
              ) : (
                <div className="rounded-md border overflow-x-auto">
                  <table className="text-xs border" style={{ tableLayout: 'fixed', width: '100%' }}>
                    <thead>
                      <tr className="bg-muted/40">
                        {/* Table Headers */}
                        <th className="border p-1 text-left" style={{ width: '90px' }}>Type</th>
                        <th className="border p-1 text-left" style={{ width: '120px' }}>Description</th>
                        <th className="border p-1 text-right" style={{ width: '70px' }}>Paid</th>
                        <th className="border p-1 text-center" style={{ width: '50px' }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {isAddingPayment && (
                        <tr className="bg-blue-50">
                          <td className="border p-1">
                            {/* Select for  Payment Type */}
                            <Select value={newPaymentData.paymentType ?? 'Cash'} onValueChange={(val) => setNewPaymentData(prev => ({ ...prev, paymentType: val }))}>
                              <SelectTrigger className="h-6 text-xs"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Cash">Cash</SelectItem>
                                <SelectItem value="Check">Check</SelectItem>
                                <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                                <SelectItem value="Credit Card">Credit Card</SelectItem>
                                <SelectItem value="Other">Other</SelectItem>
                              </SelectContent>
                            </Select>
                          </td>
                          <td className="border p-1">
                            {/* Input for  description */}
                            <Input className="h-6 text-xs w-full" value={newPaymentData.description ?? ''} onChange={(e) => setNewPaymentData(prev => ({ ...prev, description: e.target.value }))} autoFocus />
                          </td>
                          <td className="border p-1">
                            {/* Input for  paid */}
                            <Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(newPaymentData.paid ?? 0)} onChange={(e) => setNewPaymentData(prev => ({ ...prev, paid: parseFloat(e.target.value) || 0 }))} />
                          </td>
                          <td className="border p-1 text-center">
                            {/* Button for Save */}
                            <Button variant="ghost" size="icon" className="h-5 w-5 text-green-600" onClick={handlePaymentSaveNew}><Check className="w-3 h-3" /></Button>
                            <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handlePaymentCancelAdd}><X className="w-3 h-3" /></Button>
                          </td>
                        </tr>
                      )}
                      {payments.map((payment) => (
                        paymentEditingId === payment.idSalePayment ? (
                          <tr key={payment.idSalePayment} className="bg-yellow-50">
                            <td className="border p-1">
                              {/* Select for Field */}
                              <Select value={paymentEditData.paymentType ?? 'Cash'} onValueChange={(val) => setPaymentEditData(prev => ({ ...prev, paymentType: val }))}>
                                <SelectTrigger className="h-6 text-xs"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="Cash">Cash</SelectItem>
                                  <SelectItem value="Check">Check</SelectItem>
                                  <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                                  <SelectItem value="Credit Card">Credit Card</SelectItem>
                                  <SelectItem value="Other">Other</SelectItem>
                                </SelectContent>
                              </Select>
                            </td>
                            <td className="border p-1">
                              {/* AibInput for Description */}
                              <Input className="h-6 text-xs w-full" value={paymentEditData.description ?? ''} onChange={(e) => setPaymentEditData(prev => ({ ...prev, description: e.target.value }))} autoFocus />
                            </td>
                            <td className="border p-1">
                              {/* AibInput for Paid */}
                              <Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(paymentEditData.paid ?? 0)} onChange={(e) => setPaymentEditData(prev => ({ ...prev, paid: parseFloat(e.target.value) || 0 }))} />
                            </td>
                            <td className="border p-1 text-center">
                              {/* Button for Save */}
                              <Button variant="ghost" size="icon" className="h-5 w-5 text-green-600" onClick={handlePaymentSave}><Check className="w-3 h-3" /></Button>
                              <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handlePaymentCancelEdit}><X className="w-3 h-3" /></Button>
                            </td>
                          </tr>
                        ) : (
                          <tr key={payment.idSalePayment} className="hover:bg-muted/10">
                            <td className="border p-1">{payment.paymentType || '�'}</td>
                            <td className="border p-1">{payment.description || '�'}</td>
                            <td className="border p-1 text-right tabular-nums">{formatNumber(payment.paid)}</td>
                            <td className="border p-1 text-center">
                              {/* Button for Action */}
                              <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => handlePaymentStartEdit(payment)}><Pencil className="w-2.5 h-2.5" /></Button>
                              <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={() => handlePaymentDelete(payment)}><Trash2 className="w-2.5 h-2.5" /></Button>
                            </td>
                          </tr>
                        )
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* -- Sale Sub table ------ */}
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-sm font-semibold">Sale Sub</h3>
                {/* Button for Action */}
                <Button variant="ghost" size="sm" className="h-6 text-xs text-green-600" onClick={() => {
                  setSubEditSheet({ isOpen: true, sub: {
                    idSaleSub: 0, idSale: detail.idSale, idProduct: 0, productName: '',
                    idExpSupplier: null, code: null, qty: 1, rate: 0, amount: 0, discount: 0,
                    pAmount: 0, expDescription: null, saleExp: 0, saleExpPaid: 0,
                    vat: 5, vAmountSub: 0, bQty: 0, wQty: 0, retQty: 0, svAmountSub: 0,
                  }})
                }}>
                  {/* Icon for Add */}
                  <Plus className="w-3 h-3 mr-1" /> Add New
                </Button>
              </div>
              {/* Columns: Action | Product | Qty | Rate | Amount | Disc | Cost | Exp | ExpPaid | VAT% | VAT Amt | Total */}

              {!subsLoaded ? (
                <p className="py-4 text-center text-muted-foreground text-sm">Loading subs�</p>
              ) : subs.length === 0 ? (
                <p className="py-4 text-center text-muted-foreground text-sm">No sale sub items for this sale.</p>
              ) : (
                <div className="rounded-md border overflow-x-auto">
                  <table className="w-full border-collapse text-xs">
                    <thead className="sticky top-0 z-10 bg-muted/60">
                      <tr>
                        {SALE_SUB_COLUMNS.map((col) => (
                          <th key={col.key} className={`border-b border-r p-2 font-medium whitespace-nowrap ${col.align === 'left' ? 'text-left' : 'text-right'}`}>
                            {col.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {subs.map((sub) => {
                        const numericKeys: Record<string, boolean> = {
                          qty: true, rate: true, amount: true, discount: true,
                          pAmount: true, saleExp: true, saleExpPaid: true,
                          vat: true, vAmountSub: true, svAmountSub: true,
                        }
                        return (
                          <tr key={sub.idSaleSub} className="hover:bg-muted/20">
                            {SALE_SUB_COLUMNS.map((col) => {
                              if (col.key === 'action') {
                                return (
                                  <td key="action" className="border-b border-r p-1 text-center whitespace-nowrap">
                                    {/* Button for Action */}
                                    <Button variant="ghost" size="icon" className="h-5 w-5" onClick={(e) => { e.stopPropagation(); handleOpenSubEdit(sub) }}>
                                      <Pencil className="h-3 w-3" />
                                    </Button>
                                    {/* Button for Action */}
                                    <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={(e) => { e.stopPropagation(); handleDeleteSub(sub) }}>
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                  </td>
                                )
                              }
                              const value = sub[col.key as keyof SaleSubDetailDTO]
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

    {/* -- Sale Sub Edit Sheet ------ */}
    <SaleSubEditSheet
      isOpen={subEditSheet.isOpen}
      onClose={handleCloseSubEdit}
      sub={subEditSheet.sub}
      idSale={detail?.idSale ?? 0}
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
      <Label className="text-xs text-center w-full block">{label}</Label>
      <div className="h-8 text-sm tabular-nums flex items-center justify-center border border-border rounded bg-white">
        {formatNumber(value)}
      </div>
    </div>
  )
}

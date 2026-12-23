//#region apps/web/src/features/Total/TotalDayDetail/TotalBulkSale/TotalBulkSaleSheet.tsx
/**
 * TotalBulkSaleSheet � Sheet-based drill-down for a single Bulk_Sale record.
 *
 * Opens from the right, shows all bulk sale fields with editable numeric fields,
 * Payments table with inline CRUD, Bulk Sale Sub table, and Bulk Sale Product table.
 * Mirrors TotalSaleSheet pattern with bulk-specific fields and dual sub-item types.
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
  getBulkDetail,
  updateBulk,
  getBulkPayments,
  createBulkPayment,
  updateBulkPayment,
  deleteBulkPayment,
  getBulkSaleSubs,
  deleteBulkSaleSub,
  getBulkSaleProducts,
  deleteBulkSaleProduct,
} from './TotalBulkSale.api'
import {
  BULK_SALE_SUB_COLUMNS,
  BULK_SALE_PRODUCT_COLUMNS,
  type BulkDetailDTO,
  type UpdateBulkInput,
  type BulkSaleSubDetailDTO,
  type BulkSaleProductDetailDTO,
  type BulkPaymentDTO,
} from './TotalBulkSale.types'
import { formatNumber } from '../../Total.utils'
import { getComCustomers } from '../../../Com/Customer/Customer.api'
import type { ComCustomerDTO } from '../../../Com/Customer/Customer.types'
import { AibComboboxIDD } from '@/core/AibComponents/AibCombobox'
import type { AibComboboxIDDOption } from '@/core/AibComponents/AibCombobox'
import { BulkSaleSubEditSheet } from './TotalBulkSaleSub/TotalBulkSaleSubSheet'
import { BulkSaleProductEditSheet } from './TotalBulkSaleProduct/TotalBulkSaleProductSheet'

// -- Props ------

interface BulkSaleSheetProps {
  isOpen: boolean
  onClose: () => void
  idBulk: number | null
}

// -- Form State ------

interface FormState {
  idd: number
  idCustomer: number
  bulkAmount: string
  discount: string
  cashIN: string
  paid: string
  vat: string
  vAmount: string
  pAmount: string
  bulkExp: string
  bulkExpPaid: string
  finalized: boolean
}

function detailToForm(bulk: BulkDetailDTO): FormState {
  return {
    idd: bulk.idd,
    idCustomer: bulk.idCustomer,
    bulkAmount: String(bulk.bulkAmount),
    discount: String(bulk.discount),
    cashIN: String(bulk.cashIN),
    paid: String(bulk.paid),
    vat: String(bulk.vat),
    vAmount: String(bulk.vAmount),
    pAmount: String(bulk.pAmount),
    bulkExp: String(bulk.bulkExp),
    bulkExpPaid: String(bulk.bulkExpPaid),
    finalized: bulk.finalized !== 0,
  }
}

function buildPatch(form: FormState, original: BulkDetailDTO): UpdateBulkInput | null {
  const patch: UpdateBulkInput = {}

  if (form.idd !== original.idd) patch.idd = form.idd
  if (form.idCustomer !== original.idCustomer) patch.idCustomer = form.idCustomer

  const numericFields: { key: keyof FormState; origKey: keyof BulkDetailDTO; patchKey: keyof UpdateBulkInput }[] = [
    { key: 'bulkAmount', origKey: 'bulkAmount', patchKey: 'bulkAmount' },
    { key: 'discount',   origKey: 'discount',   patchKey: 'discount' },
    { key: 'cashIN',     origKey: 'cashIN',     patchKey: 'cashIN' },
    { key: 'paid',       origKey: 'paid',       patchKey: 'paid' },
    { key: 'vat',        origKey: 'vat',        patchKey: 'vat' },
    { key: 'vAmount',    origKey: 'vAmount',    patchKey: 'vAmount' },
    { key: 'pAmount',    origKey: 'pAmount',    patchKey: 'pAmount' },
    { key: 'bulkExp',    origKey: 'bulkExp',    patchKey: 'bulkExp' },
    { key: 'bulkExpPaid',origKey: 'bulkExpPaid',patchKey: 'bulkExpPaid' },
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

const DISPLAY_FIELDS: { key: keyof BulkDetailDTO; label: string }[] = [
  { key: 'idBulk',       label: 'Bulk #' },
  { key: 'loginName',    label: 'Login' },
  { key: 'cashierName',  label: 'Cashier' },
  { key: 'order',        label: 'Order' },
  { key: 'pending',      label: 'Pending' },
  { key: 'return_',      label: 'Return' },
  { key: 'pay',          label: 'Pay' },
]

// -- Component ------

export function BulkSaleSheet({
  isOpen,
  onClose,
  idBulk,
}: BulkSaleSheetProps) {
  const [detail, setDetail] = useState<BulkDetailDTO | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState<FormState | null>(null)
  const [original, setOriginal] = useState<BulkDetailDTO | null>(null)

  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState(false)

  const [customers, setCustomers] = useState<ComCustomerDTO[]>([])

  // Payments state
  const [payments, setPayments] = useState<BulkPaymentDTO[]>([])
  const [paymentEditingId, setPaymentEditingId] = useState<number | null>(null)
  const [paymentEditData, setPaymentEditData] = useState<Partial<BulkPaymentDTO>>({})
  const [isAddingPayment, setIsAddingPayment] = useState(false)
  const [newPaymentData, setNewPaymentData] = useState<Partial<BulkPaymentDTO>>({})

  // Sub-items state
  const [subs, setSubs] = useState<BulkSaleSubDetailDTO[]>([])
  const [subsLoaded, setSubsLoaded] = useState(false)
  const [subEditSheet, setSubEditSheet] = useState<{ isOpen: boolean; sub: BulkSaleSubDetailDTO | null }>({ isOpen: false, sub: null })

  // Product items state
  const [products, setProducts] = useState<BulkSaleProductDetailDTO[]>([])
  const [productsLoaded, setProductsLoaded] = useState(false)
  const [productEditSheet, setProductEditSheet] = useState<{ isOpen: boolean; product: BulkSaleProductDetailDTO | null }>({ isOpen: false, product: null })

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
    if (!isOpen || idBulk === null) {
      setDetail(null); setForm(null); setOriginal(null); setError(null)
      setSaveError(null); setSaveSuccess(false)
      setPayments([]); setSubs([]); setSubsLoaded(false)
      setProducts([]); setProductsLoaded(false)
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)
    setSaveError(null)
    setSaveSuccess(false)

    Promise.all([
      getBulkDetail(idBulk),
      getComCustomers({}),
    ])
      .then(([data, customerData]) => {
        if (!cancelled) {
          setDetail(data)
          setForm(detailToForm(data))
          setOriginal(data)
          setCustomers(customerData)
          setLoading(false)
          loadSubDetails(data.idBulk)
          loadProductDetails(data.idBulk)
          loadPayments(data.idBulk)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load bulk detail')
          setLoading(false)
        }
      })

    return () => { cancelled = true }
  }, [isOpen, idBulk])

  // -- Load helpers ------

  const loadPayments = async (bulkId: number) => {
    try {
      const data = await getBulkPayments(bulkId)
      setPayments(data)
    } catch (err) {
      console.error('Failed to load payments:', err)
    }
  }

  const loadSubDetails = async (bulkId: number) => {
    try {
      const data = await getBulkSaleSubs(bulkId)
      setSubs(data)
      setSubsLoaded(true)
    } catch (err) {
      console.error('Failed to load subs:', err)
      setSubsLoaded(true)
    }
  }

  const loadProductDetails = async (bulkId: number) => {
    try {
      const data = await getBulkSaleProducts(bulkId)
      setProducts(data)
      setProductsLoaded(true)
    } catch (err) {
      console.error('Failed to load products:', err)
      setProductsLoaded(true)
    }
  }

  // -- Retry ------

  const handleRetry = () => {
    if (idBulk === null) return
    setLoading(true); setError(null)
    Promise.all([getBulkDetail(idBulk), getComCustomers({})])
      .then(([data, cd]) => {
        setDetail(data); setForm(detailToForm(data)); setOriginal(data)
        setCustomers(cd); setLoading(false)
        loadSubDetails(data.idBulk); loadProductDetails(data.idBulk); loadPayments(data.idBulk)
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load bulk detail')
        setLoading(false)
      })
  }

  // -- Save ------

  const handleSave = async () => {
    if (!form || !original || idBulk === null) return
    const patch = buildPatch(form, original)
    if (!patch || Object.keys(patch).length === 0) return

    setSaving(true); setSaveError(null); setSaveSuccess(false)
    try {
      const updated = await updateBulk(idBulk, patch)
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

  const handlePaymentStartEdit = (payment: BulkPaymentDTO) => {
    setPaymentEditingId(payment.idBulkPayment)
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
      const updated = await updateBulkPayment(paymentEditingId, patch)
      if (updated) {
        setPayments(prev => prev.map(p => p.idBulkPayment === paymentEditingId ? { ...p, ...updated } : p))
      }
      handlePaymentCancelEdit()
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save payment')
    }
  }

  const handlePaymentStartAdd = () => {
    setIsAddingPayment(true)
    setNewPaymentData({ idBulk: detail?.idBulk, paymentType: 'Cash', description: '', paid: 0 })
  }

  const handlePaymentCancelAdd = () => {
    setIsAddingPayment(false)
    setNewPaymentData({})
  }

  const handlePaymentSaveNew = async () => {
    if (!detail?.idBulk) return
    try {
      const created = await createBulkPayment({
        idBulk: detail.idBulk,
        paymentType: newPaymentData.paymentType ?? 'Cash',
        description: newPaymentData.description ?? '',
        paid: newPaymentData.paid ?? 0,
      })
      setPayments(prev => [...prev, created])
      handlePaymentCancelAdd()
      const updated = await getBulkDetail(detail.idBulk)
      setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to create payment')
    }
  }

  const handlePaymentDelete = async (payment: BulkPaymentDTO) => {
    if (!confirm('Delete this payment?')) return
    try {
      await deleteBulkPayment(payment.idBulkPayment)
      setPayments(prev => prev.filter(p => p.idBulkPayment !== payment.idBulkPayment))
      if (detail) {
        const updated = await getBulkDetail(detail.idBulk)
        setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to delete payment')
    }
  }

  // -- Sub handlers ------

  const handleOpenSubEdit = useCallback((sub: BulkSaleSubDetailDTO) => {
    setSubEditSheet({ isOpen: true, sub })
  }, [])

  const handleCloseSubEdit = useCallback(() => {
    setSubEditSheet({ isOpen: false, sub: null })
  }, [])

  const handleSubSaved = useCallback((updatedSub: BulkSaleSubDetailDTO) => {
    setSubs((prev) => {
      const exists = prev.find(s => s.idBulkSub === updatedSub.idBulkSub)
      if (exists) {
        return prev.map(s => s.idBulkSub === updatedSub.idBulkSub ? updatedSub : s)
      }
      return [...prev, updatedSub]
    })
    if (detail) {
      getBulkDetail(detail.idBulk).then(updated => {
        setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
      }).catch(() => {})
    }
  }, [detail])

  const handleDeleteSub = async (sub: BulkSaleSubDetailDTO) => {
    if (!confirm(`Delete bulk sub #${sub.idBulkSub}?`)) return
    try {
      await deleteBulkSaleSub(sub.idBulkSub)
      setSubs(prev => prev.filter(s => s.idBulkSub !== sub.idBulkSub))
      if (detail) {
        const updated = await getBulkDetail(detail.idBulk)
        setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to delete sub')
    }
  }

  // -- Product handlers ------

  const handleOpenProductEdit = useCallback((product: BulkSaleProductDetailDTO) => {
    setProductEditSheet({ isOpen: true, product })
  }, [])

  const handleCloseProductEdit = useCallback(() => {
    setProductEditSheet({ isOpen: false, product: null })
  }, [])

  const handleProductSaved = useCallback((updatedProduct: BulkSaleProductDetailDTO) => {
    setProducts((prev) => {
      const exists = prev.find(p => p.idBulkSaleProduct === updatedProduct.idBulkSaleProduct)
      if (exists) {
        return prev.map(p => p.idBulkSaleProduct === updatedProduct.idBulkSaleProduct ? updatedProduct : p)
      }
      return [...prev, updatedProduct]
    })
    if (detail) {
      getBulkDetail(detail.idBulk).then(updated => {
        setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
      }).catch(() => {})
    }
  }, [detail])

  const handleDeleteProduct = async (product: BulkSaleProductDetailDTO) => {
    if (!confirm(`Delete bulk product #${product.idBulkSaleProduct}?`)) return
    try {
      await deleteBulkSaleProduct(product.idBulkSaleProduct)
      setProducts(prev => prev.filter(p => p.idBulkSaleProduct !== product.idBulkSaleProduct))
      if (detail) {
        const updated = await getBulkDetail(detail.idBulk)
        setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated)
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to delete product')
    }
  }

  // -- Render ------

  return (
    <>
    {/* Sheet for  Bulk Sale Detail */}
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent side="right" className="w-full sm:max-w-3xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>
            {detail ? `Total Bulk Sale - #${detail.idBulk}` : 'Bulk Sale Detail'}
          </SheetTitle>
        </SheetHeader>

        {/* Loading spinner */}
        {loading && (
          <div className="py-8 text-center text-muted-foreground italic">Loading bulk sale record…</div>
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

                <FieldDisplay label="Bulk Amount" value={Number(form.bulkAmount)} />
                <FieldDisplay label="Discount" value={Number(form.discount)} />
                <ComputedDisplay label="Credit" value={(Number(form.bulkAmount) || 0) - ((Number(form.discount) || 0) + (Number(form.paid) || 0))} />

                <FieldDisplay label="Paid" value={Number(form.paid)} />
                <FieldDisplay label="Cash IN" value={Number(form.cashIN)} />
                <FieldDisplay label="VAT" value={Number(form.vat)} />

                <FieldDisplay label="V Amount" value={Number(form.vAmount)} />
                <FieldDisplay label="P Amount" value={Number(form.pAmount)} />
                <FieldDisplay label="Bulk Exp" value={Number(form.bulkExp)} />

                <FieldDisplay label="Exp Paid" value={Number(form.bulkExpPaid)} />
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
            {/* Columns: Type | Description | Paid */}
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-sm font-semibold">Payments</h3>
                {/* Button for Add */}
                <Button variant="ghost" size="sm" className="h-6 text-xs text-green-600" onClick={handlePaymentStartAdd}>
                  {/* Icon for Add */}
                  <Plus className="w-3 h-3 mr-1" /> Add
                </Button>
              </div>

              {payments.length === 0 && !isAddingPayment ? (
                <p className="py-4 text-center text-muted-foreground text-sm">No payments for this bulk sale.</p>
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
                            {/* Button for Cancel */}
                            <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handlePaymentCancelAdd}><X className="w-3 h-3" /></Button>
                          </td>
                        </tr>
                      )}
                      {payments.map((payment) => (
                        paymentEditingId === payment.idBulkPayment ? (
                          <tr key={payment.idBulkPayment} className="bg-yellow-50">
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
                              {/* Input for Field */}
                              <Input className="h-6 text-xs w-full" value={paymentEditData.description ?? ''} onChange={(e) => setPaymentEditData(prev => ({ ...prev, description: e.target.value }))} autoFocus />
                            </td>
                            <td className="border p-1">
                              {/* Input for Field */}
                              <Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(paymentEditData.paid ?? 0)} onChange={(e) => setPaymentEditData(prev => ({ ...prev, paid: parseFloat(e.target.value) || 0 }))} />
                            </td>
                            <td className="border p-1 text-center">
                              {/* Button for Save */}
                              <Button variant="ghost" size="icon" className="h-5 w-5 text-green-600" onClick={handlePaymentSave}><Check className="w-3 h-3" /></Button>
                              {/* Button for Cancel */}
                              <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handlePaymentCancelEdit}><X className="w-3 h-3" /></Button>
                            </td>
                          </tr>
                        ) : (
                          <tr key={payment.idBulkPayment} className="hover:bg-muted/10">
                            <td className="border p-1">{payment.paymentType || '�'}</td>
                            <td className="border p-1">{payment.description || '�'}</td>
                            <td className="border p-1 text-right tabular-nums">{formatNumber(payment.paid)}</td>
                            <td className="border p-1 text-center">
                              {/* Button for Edit */}
                              <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => handlePaymentStartEdit(payment)}><Pencil className="w-2.5 h-2.5" /></Button>
                              {/* Button for Delete */}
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

            {/* -- Bulk Sale Sub table ------ */}
            {/* Columns: Action | # | Category | Description | Qty | Rate | Amount | Disc | Cost | Exp | ExpPaid | VAT% | VAT Amt */}
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-sm font-semibold">Bulk Sale Sub</h3>
                {/* Button for Action */}
                <Button variant="ghost" size="sm" className="h-6 text-xs text-green-600" onClick={() => {
                  setSubEditSheet({ isOpen: true, sub: {
                    idBulkSub: 0, idBulk: detail.idBulk, idExpSupplier: null,
                    idCategory: 0, categoryName: '', idDescription: 0, descriptionName: '',
                    qty: 1, rate: 0, amount: 0, discount: 0,
                    pAmount: 0, expDescription: null, bulkExp: 0, bulkExpPaid: 0,
                    vat: 5, vAmountSub: 0,
                  }})
                }}>
                  {/* Icon for Add */}
                  <Plus className="w-3 h-3 mr-1" /> Add New
                </Button>
              </div>

              {!subsLoaded ? (
                <p className="py-4 text-center text-muted-foreground text-sm">Loading subs�</p>
              ) : subs.length === 0 ? (
                <p className="py-4 text-center text-muted-foreground text-sm">No bulk sale sub items.</p>
              ) : (
                <div className="rounded-md border overflow-x-auto">
                  <table className="w-full border-collapse text-xs">
                    <thead className="sticky top-0 z-10 bg-muted/60">
                      <tr>
                        {BULK_SALE_SUB_COLUMNS.map((col) => (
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
                          pAmount: true, bulkExp: true, bulkExpPaid: true,
                          vat: true, vAmountSub: true,
                        }
                        return (
                          <tr key={sub.idBulkSub} className="hover:bg-muted/20">
                            {BULK_SALE_SUB_COLUMNS.map((col) => {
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
                              const value = sub[col.key as keyof BulkSaleSubDetailDTO]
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

            {/* -- Bulk Sale Product table ------ */}
            {/* Columns: Action | Product | Qty | Rate | Amount | Disc | Cost | VAT% | VAT Amt */}
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-sm font-semibold">Bulk Sale Products</h3>
                {/* Button for Action */}
                <Button variant="ghost" size="sm" className="h-6 text-xs text-green-600" onClick={() => {
                  setProductEditSheet({ isOpen: true, product: {
                    idBulkSaleProduct: 0, idBulk: detail.idBulk, idBulkProduct: 0, productName: '',
                    qty: 1, rate: 0, amount: 0, discount: 0,
                    pAmount: 0, vat: 5, vAmountSub: 0,
                  }})
                }}>
                  {/* Icon for Add */}
                  <Plus className="w-3 h-3 mr-1" /> Add New
                </Button>
              </div>

              {!productsLoaded ? (
                <p className="py-4 text-center text-muted-foreground text-sm">Loading products�</p>
              ) : products.length === 0 ? (
                <p className="py-4 text-center text-muted-foreground text-sm">No bulk sale products.</p>
              ) : (
                <div className="rounded-md border overflow-x-auto">
                  <table className="w-full border-collapse text-xs">
                    <thead className="sticky top-0 z-10 bg-muted/60">
                      <tr>
                        {BULK_SALE_PRODUCT_COLUMNS.map((col) => (
                          <th key={col.key} className={`border-b border-r p-2 font-medium whitespace-nowrap ${col.align === 'left' ? 'text-left' : 'text-right'}`}>
                            {col.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((product) => {
                        const numericKeys: Record<string, boolean> = {
                          qty: true, rate: true, amount: true, discount: true,
                          pAmount: true, vat: true, vAmountSub: true,
                        }
                        return (
                          <tr key={product.idBulkSaleProduct} className="hover:bg-muted/20">
                            {BULK_SALE_PRODUCT_COLUMNS.map((col) => {
                              if (col.key === 'action') {
                                return (
                                  <td key="action" className="border-b border-r p-1 text-center whitespace-nowrap">
                                    {/* Button for Edit */}
                                    <Button variant="ghost" size="icon" className="h-5 w-5" onClick={(e) => { e.stopPropagation(); handleOpenProductEdit(product) }}>
                                      {/* Icon for Edit */}
                                      <Pencil className="h-3 w-3" />
                                    </Button>
                                    {/* Button for Delete */}
                                    <Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={(e) => { e.stopPropagation(); handleDeleteProduct(product) }}>
                                      {/* Icon for Delete */}
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                  </td>
                                )
                              }
                              const value = product[col.key as keyof BulkSaleProductDetailDTO]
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

    {/* -- Bulk Sale Sub Edit Sheet ------ */}
    <BulkSaleSubEditSheet
      isOpen={subEditSheet.isOpen}
      onClose={handleCloseSubEdit}
      sub={subEditSheet.sub}
      idBulk={detail?.idBulk ?? 0}
      onSaved={handleSubSaved}
    />

    {/* -- Bulk Sale Product Edit Sheet ------ */}
    <BulkSaleProductEditSheet
      isOpen={productEditSheet.isOpen}
      onClose={handleCloseProductEdit}
      product={productEditSheet.product}
      idBulk={detail?.idBulk ?? 0}
      onSaved={handleProductSaved}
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

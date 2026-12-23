//#region apps/web/src/features/Total/TotalDayDetail/TotalSale/TotalSaleSub/TotalSaleSubSheet.tsx
/**
 * SaleSubEditSheet — Right-sliding sheet form for editing/creating a Sale_SaleSub item.
 *
 * Opens when user clicks a Sale Sub row or "+ Add New". Provides editable fields
 * with AibComboProduct for product search, linked Qty/Rate/Amount, and full numeric fields.
 */
//#endregion

import { useEffect, useMemo, useState } from 'react'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { AibInputSpin } from '@/core/AibComponents/AibInput'
import { AibComboProduct, type AibComboProductOption } from '@/core/AibComponents/AibCombobox'
import type {
  SaleSubDetailDTO,
  CreateSaleSubInput,
  UpdateSaleSubInput,
} from '../TotalSale.types'
import {
  createSaleSub,
  updateSaleSub,
} from '../TotalSale.api'
import { getProdMarginProducts, getProdMarginProductByIdProduct } from '../../../../Prod/Prod.api'
import { formatNumber } from '../../../Total.utils'
import { formatDecimal } from '@/core/lib/Aib.utils'

// ── Props ──────

interface SaleSubEditSheetProps {
  isOpen: boolean
  onClose: () => void
  sub: SaleSubDetailDTO | null
  idSale: number
  onSaved: (updatedSub: SaleSubDetailDTO) => void
}

// ── Form State ──────

interface FormState {
  idProduct: number
  productName: string
  qty: string
  rate: string
  amount: string
  discount: string
  pAmount: string
  expDescription: string
  saleExp: string
  saleExpPaid: string
  vat: string
  vAmountSub: string
}

function subToForm(sub: SaleSubDetailDTO): FormState {
  return {
    idProduct: sub.idProduct,
    productName: sub.productName,
    qty: String(sub.qty),
    rate: String(sub.rate),
    amount: String(sub.amount),
    discount: String(sub.discount),
    pAmount: String(sub.pAmount),
    expDescription: sub.expDescription ?? '',
    saleExp: String(sub.saleExp),
    saleExpPaid: String(sub.saleExpPaid),
    vat: String(sub.vat),
    vAmountSub: String(sub.vAmountSub),
  }
}

function buildPatch(form: FormState, original: SaleSubDetailDTO): UpdateSaleSubInput | null {
  const patch: UpdateSaleSubInput = {}

  if (form.idProduct !== original.idProduct) patch.idProduct = form.idProduct

  const numericFields: { key: keyof FormState; origKey: keyof SaleSubDetailDTO; patchKey: keyof UpdateSaleSubInput }[] = [
    { key: 'qty', origKey: 'qty', patchKey: 'qty' },
    { key: 'rate', origKey: 'rate', patchKey: 'rate' },
    { key: 'amount', origKey: 'amount', patchKey: 'amount' },
    { key: 'discount', origKey: 'discount', patchKey: 'discount' },
    { key: 'pAmount', origKey: 'pAmount', patchKey: 'pAmount' },
    { key: 'saleExp', origKey: 'saleExp', patchKey: 'saleExp' },
    { key: 'saleExpPaid', origKey: 'saleExpPaid', patchKey: 'saleExpPaid' },
    { key: 'vat', origKey: 'vat', patchKey: 'vat' },
    { key: 'vAmountSub', origKey: 'vAmountSub', patchKey: 'vAmountSub' },
  ]

  for (const { key, origKey, patchKey } of numericFields) {
    const parsed = parseFloat(form[key])
    if (Number.isNaN(parsed)) continue
    if (parsed !== original[origKey]) patch[patchKey] = parsed
  }

  if (form.expDescription !== (original.expDescription ?? '')) {
    patch.expDescription = form.expDescription || null
  }

  if (Object.keys(patch).length === 0) return null
  return patch
}

// ── Component ──────

export function SaleSubEditSheet({
  isOpen,
  onClose,
  sub,
  idSale,
  onSaved,
}: SaleSubEditSheetProps) {
  const isNew = !sub || sub.idSaleSub === 0

  const [form, setForm] = useState<FormState | null>(null)
  const [original, setOriginal] = useState<SaleSubDetailDTO | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [productOptions, setProductOptions] = useState<AibComboProductOption[]>([])

  // Load product options
  useEffect(() => {
    if (isOpen) {
      getProdMarginProducts(1, 100).then((data) => {
        setProductOptions(data.map((p) => ({
          value: p.idProduct,
          label: `${p.productName} (${formatDecimal(p.sRate)})`,
          id: p.idProduct,
          name: p.productName,
          rate: p.sRate,
        })))
      }).catch(() => {})
    }
  }, [isOpen])

  // Reset form when sub changes
  useEffect(() => {
    if (!isOpen || !sub) {
      setForm(null)
      setOriginal(null)
      setSaveError(null)
      return
    }
    if (isNew) {
      setForm({
        idProduct: 0,
        productName: '',
        qty: '1',
        rate: '0',
        amount: '0',
        discount: '0',
        pAmount: '0',
        expDescription: '',
        saleExp: '0',
        saleExpPaid: '0',
        vat: '5',
        vAmountSub: '0',
      })
      setOriginal(null)
    } else {
      setForm(subToForm(sub))
      setOriginal(sub)
    }
    setSaveError(null)
  }, [isOpen, sub])

  // ── Linked field handlers ──────

  const handleQtyChange = (value: string) => {
    setForm((prev) => {
      if (!prev) return prev
      const qty = parseFloat(value) || 0
      const rate = parseFloat(prev.rate) || 0
      const newAmount = qty * rate
      return { ...prev, qty: value, amount: formatDecimal(newAmount) }
    })
  }

  const handleRateChange = (value: string) => {
    setForm((prev) => {
      if (!prev) return prev
      const rate = parseFloat(value) || 0
      const qty = parseFloat(prev.qty) || 0
      const newAmount = qty * rate
      return { ...prev, rate: value, amount: formatDecimal(newAmount) }
    })
  }

  const handleAmountChange = (value: string) => {
    setForm((prev) => {
      if (!prev) return prev
      const amount = parseFloat(value) || 0
      const qty = parseFloat(prev.qty) || 1
      const newRate = qty > 0 ? amount / qty : 0
      return { ...prev, amount: value, rate: formatDecimal(newRate) }
    })
  }

  // ── Computed values ──────

  const computedSubtotal = useMemo(() => {
    if (!form) return 0
    return (parseFloat(form.amount) || 0) - (parseFloat(form.discount) || 0)
  }, [form?.amount, form?.discount])

  const computedTotal = useMemo(() => {
    if (!form) return 0
    return computedSubtotal + (parseFloat(form.vAmountSub) || 0)
  }, [computedSubtotal, form?.vAmountSub])

  // ── Save Handler ──────

  const handleSave = async () => {
    if (!form) return
    setSaving(true)
    setSaveError(null)

    try {
      if (isNew) {
        const input: CreateSaleSubInput = {
          idSale,
          idProduct: form.idProduct,
          qty: parseFloat(form.qty) || 0,
          rate: parseFloat(form.rate) || 0,
          amount: parseFloat(form.amount) || 0,
          discount: parseFloat(form.discount) || 0,
          pAmount: parseFloat(form.pAmount) || 0,
          expDescription: form.expDescription || null,
          saleExp: parseFloat(form.saleExp) || 0,
          saleExpPaid: parseFloat(form.saleExpPaid) || 0,
          vat: parseFloat(form.vat) || 0,
          vAmountSub: parseFloat(form.vAmountSub) || 0,
        }
        const created = await createSaleSub(input)
        onSaved(created)
      } else if (original) {
        const patch = buildPatch(form, original)
        if (!patch) { setSaving(false); return }
        const updated = await updateSaleSub(original.idSaleSub, patch)
        onSaved(updated)
      }
      onClose()
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  // ── Render ──────

  return (
    // Sheet for  New Sale Sub
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      {/* Sheet for  New Sale Sub */}
      <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{isNew ? 'New Sale Sub' : `Edit Sale Sub #${sub?.idSaleSub ?? ''}`}</SheetTitle>
        </SheetHeader>

        {form && (
          <div className="mt-4 space-y-4">
            {/* ── Product ────── */}
            <div className="space-y-1">
              {/* Label for  Product */}
              <Label className="text-xs">Product</Label>
              {/* AibCombobox for  Product */}
              <AibComboProduct
                value={form.idProduct}
                options={productOptions}
                onChange={(opt) => {
                  setForm((prev) => prev ? {
                    ...prev,
                    idProduct: opt.id,
                    productName: opt.name,
                    rate: formatDecimal(opt.rate || 0),
                    amount: formatDecimal((parseFloat(prev.qty) || 1) * (opt.rate || 0)),
                  } : prev)
                }}
                onSearch={async (query) => {
                  try {
                    const results = await getProdMarginProducts(1, 100)
                    setProductOptions(results
                      .filter((p) => p.productName.toLowerCase().includes(query.toLowerCase()))
                      .map((p) => ({
                        value: p.idProduct,
                        label: `${p.productName} (${formatDecimal(p.sRate)})`,
                        id: p.idProduct,
                        name: p.productName,
                        rate: p.sRate,
                      })))
                  } catch { /* ignore */ }
                }}
                placeholder="Search product…"
                className="w-full"
              />
            </div>

            {/* ── Qty / Rate / Amount ────── */}
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                {/* Label for  Qty */}
                <Label className="text-xs">Qty</Label>
                {/* AibInput for  Qty */}
                <AibInputSpin
                  className="h-8 text-sm"
                  value={form.qty}
                  onChange={handleQtyChange}
                  step={1}
                  min={0}
                />
              </div>
              <div className="space-y-1">
                {/* Label for  Rate */}
                <Label className="text-xs">Rate</Label>
                {/* AibInput for  Rate */}
                <AibInputSpin
                  className="h-8 text-sm"
                  value={form.rate}
                  onChange={handleRateChange}
                  step={0.01}
                  min={0}
                />
              </div>
              <div className="space-y-1">
                {/* Label for  Amount */}
                <Label className="text-xs">Amount</Label>
                {/* AibInput for  Amount */}
                <AibInputSpin
                  className="h-8 text-sm"
                  value={form.amount}
                  onChange={handleAmountChange}
                  step={0.01}
                  min={0}
                />
              </div>
            </div>

            {/* ── Discount / Cost / Exp Desc ────── */}
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                {/* Label for  Discount */}
                <Label className="text-xs">Discount</Label>
                {/* AibInput for  Discount */}
                <AibInputSpin
                  className="h-8 text-sm"
                  value={form.discount}
                  onChange={(v) => setForm((prev) => prev ? { ...prev, discount: v } : prev)}
                  step={0.01}
                  min={0}
                />
              </div>
              <div className="space-y-1">
                {/* Label for  Cost (PAmount) */}
                <Label className="text-xs">Cost (PAmount)</Label>
                {/* AibInput for  Cost (PAmount) */}
                <AibInputSpin
                  className="h-8 text-sm"
                  value={form.pAmount}
                  onChange={(v) => setForm((prev) => prev ? { ...prev, pAmount: v } : prev)}
                  step={0.01}
                  min={0}
                />
              </div>
              <div className="space-y-1">
                {/* Label for  Exp Description */}
                <Label className="text-xs">Exp Description</Label>
                <input
                  className="h-8 text-sm border border-border rounded px-2 w-full"
                  value={form.expDescription}
                  onChange={(e) => setForm((prev) => prev ? { ...prev, expDescription: e.target.value } : prev)}
                />
              </div>
            </div>

            {/* ── Sale Exp / Exp Paid / VAT% ────── */}
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                {/* Label for  Sale Exp */}
                <Label className="text-xs">Sale Exp</Label>
                {/* AibInput for  Sale Exp */}
                <AibInputSpin
                  className="h-8 text-sm"
                  value={form.saleExp}
                  onChange={(v) => setForm((prev) => prev ? { ...prev, saleExp: v } : prev)}
                  step={0.01}
                  min={0}
                />
              </div>
              <div className="space-y-1">
                {/* Label for  Exp Paid */}
                <Label className="text-xs">Exp Paid</Label>
                {/* AibInput for  Exp Paid */}
                <AibInputSpin
                  className="h-8 text-sm"
                  value={form.saleExpPaid}
                  onChange={(v) => setForm((prev) => prev ? { ...prev, saleExpPaid: v } : prev)}
                  step={0.01}
                  min={0}
                />
              </div>
              <div className="space-y-1">
                {/* Label for  VAT% */}
                <Label className="text-xs">VAT%</Label>
                {/* AibInput for  VAT% */}
                <AibInputSpin
                  className="h-8 text-sm"
                  value={form.vat}
                  onChange={(v) => setForm((prev) => prev ? { ...prev, vat: v } : prev)}
                  step={0.5}
                  min={0}
                />
              </div>
            </div>

            {/* ── VAmountSub (auto-computed) ────── */}
            <div className="space-y-1">
              {/* Label for  VAT Amount (Sub) */}
              <Label className="text-xs">VAT Amount (Sub)</Label>
              {/* AibInput for  VAT Amount (Sub) */}
              <AibInputSpin
                className="h-8 text-sm"
                value={form.vAmountSub}
                onChange={(v) => setForm((prev) => prev ? { ...prev, vAmountSub: v } : prev)}
                step={0.01}
                min={0}
              />
            </div>

            {/* ── Computed Display ────── */}
            <div className="p-3 bg-muted/20 rounded-md space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Amount:</span>
                <span className="tabular-nums">{formatNumber(parseFloat(form.amount) || 0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Discount:</span>
                <span className="tabular-nums">-{formatNumber(parseFloat(form.discount) || 0)}</span>
              </div>
              <div className="flex justify-between font-medium border-t pt-1">
                <span>Subtotal:</span>
                <span className="tabular-nums">{formatNumber(computedSubtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">VAT Amount:</span>
                <span className="tabular-nums">{formatNumber(parseFloat(form.vAmountSub) || 0)}</span>
              </div>
              <div className="flex justify-between font-semibold border-t pt-1">
                <span>Total:</span>
                <span className="tabular-nums">{formatNumber(computedTotal)}</span>
              </div>
            </div>

            {/* ── Actions ────── */}
            {saveError && (
              <p className="text-sm text-destructive">{saveError}</p>
            )}
            <div className="flex items-center gap-3">
              <Button onClick={handleSave} disabled={saving || form.idProduct === 0} size="sm">
                {saving ? 'Saving…' : isNew ? 'Create' : 'Save'}
              </Button>
              <Button variant="outline" onClick={onClose} disabled={saving} size="sm">
                Cancel
              </Button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
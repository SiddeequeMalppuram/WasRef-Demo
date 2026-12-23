//#region apps/web/src/features/Total/TotalDayDetail/TotalBulkSale/TotalBulkSaleSub/TotalBulkSaleSubSheet.tsx
/**
 * BulkSaleSubEditSheet � Right-sliding sheet form for editing/creating a Bulk_SaleSub item.
 *
 * Opens when user clicks a Bulk Sale Sub row or "+ Add New". Provides editable fields
 * with category/description dropdowns, linked Qty/Rate/Amount, and full numeric fields.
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { AibInputSpin } from '@/core/AibComponents/AibInput'
import type {
  BulkSaleSubDetailDTO,
  CreateBulkSaleSubInput,
  UpdateBulkSaleSubInput,
} from '../TotalBulkSale.types'
import {
  createBulkSaleSub,
  updateBulkSaleSub,
  getBulkCategories,
  getBulkDescriptions,
} from '../TotalBulkSale.api'
import { formatNumber } from '../../../Total.utils'
import { formatDecimal } from '@/core/lib/Aib.utils'

// -- Props ------

interface BulkSaleSubEditSheetProps {
  isOpen: boolean
  onClose: () => void
  sub: BulkSaleSubDetailDTO | null
  idBulk: number
  onSaved: (updatedSub: BulkSaleSubDetailDTO) => void
}

// -- Form State ------

interface FormState {
  idCategory: number
  idDescription: number
  qty: string
  rate: string
  amount: string
  discount: string
  pAmount: string
  expDescription: string
  bulkExp: string
  bulkExpPaid: string
  vat: string
  vAmountSub: string
}

function subToForm(s: BulkSaleSubDetailDTO): FormState {
  return {
    idCategory: s.idCategory,
    idDescription: s.idDescription,
    qty: String(s.qty),
    rate: String(s.rate),
    amount: String(s.amount),
    discount: String(s.discount),
    pAmount: String(s.pAmount),
    expDescription: s.expDescription ?? '',
    bulkExp: String(s.bulkExp),
    bulkExpPaid: String(s.bulkExpPaid),
    vat: String(s.vat),
    vAmountSub: String(s.vAmountSub),
  }
}

function buildPatch(form: FormState, original: BulkSaleSubDetailDTO): UpdateBulkSaleSubInput | null {
  const patch: UpdateBulkSaleSubInput = {}

  if (form.idCategory !== original.idCategory) patch.idCategory = form.idCategory
  if (form.idDescription !== original.idDescription) patch.idDescription = form.idDescription

  const numericFields: { key: keyof FormState; origKey: keyof BulkSaleSubDetailDTO; patchKey: keyof UpdateBulkSaleSubInput }[] = [
    { key: 'qty', origKey: 'qty', patchKey: 'qty' },
    { key: 'rate', origKey: 'rate', patchKey: 'rate' },
    { key: 'amount', origKey: 'amount', patchKey: 'amount' },
    { key: 'discount', origKey: 'discount', patchKey: 'discount' },
    { key: 'pAmount', origKey: 'pAmount', patchKey: 'pAmount' },
    { key: 'bulkExp', origKey: 'bulkExp', patchKey: 'bulkExp' },
    { key: 'bulkExpPaid', origKey: 'bulkExpPaid', patchKey: 'bulkExpPaid' },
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

// -- Component ------

export function BulkSaleSubEditSheet({
  isOpen,
  onClose,
  sub,
  idBulk,
  onSaved,
}: BulkSaleSubEditSheetProps) {
  const isNew = !sub || sub.idBulkSub === 0

  const [form, setForm] = useState<FormState | null>(null)
  const [original, setOriginal] = useState<BulkSaleSubDetailDTO | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [categories, setCategories] = useState<{ idCategory: number; category: string }[]>([])
  const [descriptions, setDescriptions] = useState<{ idDescription: number; description: string }[]>([])

  // Load lookups
  useEffect(() => {
    if (isOpen) {
      getBulkCategories().then(setCategories).catch(() => {})
      getBulkDescriptions().then(setDescriptions).catch(() => {})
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
        idCategory: 0,
        idDescription: 0,
        qty: '1',
        rate: '0',
        amount: '0',
        discount: '0',
        pAmount: '0',
        expDescription: '',
        bulkExp: '0',
        bulkExpPaid: '0',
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

  // -- Linked field handlers ------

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

  // -- Computed values ------

  const computedSubtotal = useMemo(() => {
    if (!form) return 0
    return (parseFloat(form.amount) || 0) - (parseFloat(form.discount) || 0)
  }, [form?.amount, form?.discount])

  const computedTotal = useMemo(() => {
    if (!form) return 0
    return computedSubtotal + (parseFloat(form.vAmountSub) || 0)
  }, [computedSubtotal, form?.vAmountSub])

  // -- Save Handler ------

  const handleSave = async () => {
    if (!form) return
    setSaving(true)
    setSaveError(null)

    try {
      if (isNew) {
        const input: CreateBulkSaleSubInput = {
          idBulk,
          idCategory: form.idCategory,
          idDescription: form.idDescription,
          qty: parseFloat(form.qty) || 0,
          rate: parseFloat(form.rate) || 0,
          amount: parseFloat(form.amount) || 0,
          discount: parseFloat(form.discount) || 0,
          pAmount: parseFloat(form.pAmount) || 0,
          expDescription: form.expDescription || null,
          bulkExp: parseFloat(form.bulkExp) || 0,
          bulkExpPaid: parseFloat(form.bulkExpPaid) || 0,
          vat: parseFloat(form.vat) || 0,
          vAmountSub: parseFloat(form.vAmountSub) || 0,
        }
        const created = await createBulkSaleSub(input)
        onSaved(created)
      } else if (original) {
        const patch = buildPatch(form, original)
        if (!patch) { setSaving(false); return }
        const updated = await updateBulkSaleSub(original.idBulkSub, patch)
        onSaved(updated)
      }
      onClose()
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  // -- Render ------

  return (
    // Sheet for  New Bulk Sub
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      {/* Sheet for  New Bulk Sub */}
      <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{isNew ? 'New Bulk Sub' : `Edit Bulk Sub #${sub?.idBulkSub ?? ''}`}</SheetTitle>
        </SheetHeader>

        {form && (
          <div className="mt-4 space-y-4">
            {/* -- Category / Description ------ */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                {/* Label for  Category */}
                <Label className="text-xs">Category</Label>
                {/* Select for  Category */}
                <Select value={String(form.idCategory)} onValueChange={(v) => setForm((prev) => prev ? { ...prev, idCategory: parseInt(v) } : prev)}>
                  <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (<SelectItem key={c.idCategory} value={String(c.idCategory)}>{c.category}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                {/* Label for  Description */}
                <Label className="text-xs">Description</Label>
                {/* Select for  Description */}
                <Select value={String(form.idDescription)} onValueChange={(v) => setForm((prev) => prev ? { ...prev, idDescription: parseInt(v) } : prev)}>
                  <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="Select description" /></SelectTrigger>
                  <SelectContent>
                    {descriptions.map((d) => (<SelectItem key={d.idDescription} value={String(d.idDescription)}>{d.description}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* -- Qty / Rate / Amount ------ */}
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

            {/* -- Discount / Cost / Exp Desc ------ */}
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

            {/* -- Bulk Exp / Exp Paid / VAT% ------ */}
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                {/* Label for  Bulk Exp */}
                <Label className="text-xs">Bulk Exp</Label>
                {/* AibInput for  Bulk Exp */}
                <AibInputSpin
                  className="h-8 text-sm"
                  value={form.bulkExp}
                  onChange={(v) => setForm((prev) => prev ? { ...prev, bulkExp: v } : prev)}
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
                  value={form.bulkExpPaid}
                  onChange={(v) => setForm((prev) => prev ? { ...prev, bulkExpPaid: v } : prev)}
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

            {/* -- VAT Amount ------ */}
            <div className="space-y-1">
              {/* Label for  VAT Amount */}
              <Label className="text-xs">VAT Amount</Label>
              {/* AibInput for  VAT Amount */}
              <AibInputSpin
                className="h-8 text-sm"
                value={form.vAmountSub}
                onChange={(v) => setForm((prev) => prev ? { ...prev, vAmountSub: v } : prev)}
                step={0.01}
                min={0}
              />
            </div>

            {/* -- Computed Display ------ */}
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

            {/* -- Actions ------ */}
            {saveError && (
              <p className="text-sm text-destructive">{saveError}</p>
            )}
            <div className="flex items-center gap-3">
              <Button onClick={handleSave} disabled={saving || form.idCategory === 0 || form.idDescription === 0} size="sm">
                {saving ? 'Saving�' : isNew ? 'Create' : 'Save'}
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

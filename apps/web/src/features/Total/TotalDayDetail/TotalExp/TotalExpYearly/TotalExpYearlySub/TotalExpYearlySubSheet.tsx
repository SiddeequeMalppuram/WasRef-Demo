//#region apps/web/src/features/Total/TotalDayDetail/TotalExp/TotalExpYearly/TotalExpYearlySub/TotalExpYearlySubSheet.tsx
/**
 * ExpYearlySubEditSheet � Right-sliding sheet form for editing/creating an Exp_YearlySub item.
 *
 * Opens when user clicks a Yearly Sub row or "+ Add New". Provides editable fields
 * with description dropdown, linked Qty/Rate/Amount, discount/vat numeric fields,
 * and computed amount display at bottom.
 * Mirrors TotalBulkSaleSubSheet pattern.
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
import { AibInputSpin } from '@/core/AibComponents/AibInput'
import type {
  ExpYearlySubDetailDTO,
  CreateExpYearlySubInput,
  UpdateExpYearlySubInput,
} from '../../TotalExp.types'
import {
  createExpYearlySub,
  updateExpYearlySub,
  getExpYearlyDescriptions,
} from '../../TotalExp.api'
import { formatNumber } from '../../../../Total.utils'
import { formatDecimal } from '@/core/lib/Aib.utils'

// -- Props ------

interface ExpYearlySubEditSheetProps {
  isOpen: boolean
  onClose: () => void
  sub: ExpYearlySubDetailDTO | null
  idYearly: number
  onSaved: (updatedSub: ExpYearlySubDetailDTO) => void
}

// -- Form State ------

interface FormState {
  idDescription: number
  qty: string
  rate: string
  amount: string
  discount: string
  vat: string
  vAmountSub: string
}

function subToForm(s: ExpYearlySubDetailDTO): FormState {
  return {
    idDescription: s.idDescription,
    qty: String(s.qty),
    rate: String(s.rate),
    amount: String(s.amount),
    discount: String(s.discount),
    vat: String(s.vat),
    vAmountSub: String(s.vAmountSub),
  }
}

function buildPatch(form: FormState, original: ExpYearlySubDetailDTO): UpdateExpYearlySubInput | null {
  const patch: UpdateExpYearlySubInput = {}

  if (form.idDescription !== original.idDescription) patch.idDescription = form.idDescription

  const numericFields: { key: keyof FormState; origKey: keyof ExpYearlySubDetailDTO; patchKey: keyof UpdateExpYearlySubInput }[] = [
    { key: 'qty', origKey: 'qty', patchKey: 'qty' },
    { key: 'rate', origKey: 'rate', patchKey: 'rate' },
    { key: 'amount', origKey: 'amount', patchKey: 'amount' },
    { key: 'discount', origKey: 'discount', patchKey: 'discount' },
    { key: 'vat', origKey: 'vat', patchKey: 'vat' },
    { key: 'vAmountSub', origKey: 'vAmountSub', patchKey: 'vAmountSub' },
  ]

  for (const { key, origKey, patchKey } of numericFields) {
    const parsed = parseFloat(form[key])
    if (Number.isNaN(parsed)) continue
    if (parsed !== original[origKey]) patch[patchKey] = parsed
  }

  if (Object.keys(patch).length === 0) return null
  return patch
}

// -- Component ------

export function TotalExpYearlySubSheet({
  isOpen,
  onClose,
  sub,
  idYearly,
  onSaved,
}: ExpYearlySubEditSheetProps) {
  const isNew = !sub || sub.idYearlySub === 0

  const [form, setForm] = useState<FormState | null>(null)
  const [original, setOriginal] = useState<ExpYearlySubDetailDTO | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [descriptions, setDescriptions] = useState<{ idDescription: number; description: string }[]>([])

  useEffect(() => {
    if (isOpen) {
      getExpYearlyDescriptions().then(setDescriptions).catch(() => {})
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen || !sub) {
      setForm(null)
      setOriginal(null)
      setSaveError(null)
      return
    }
    if (isNew) {
      setForm({
        idDescription: 0,
        qty: '1',
        rate: '0',
        amount: '0',
        discount: '0',
        vat: '0',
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
        const input: CreateExpYearlySubInput = {
          idYearly,
          idDescription: form.idDescription,
          qty: parseFloat(form.qty) || 0,
          rate: parseFloat(form.rate) || 0,
          amount: parseFloat(form.amount) || 0,
          discount: parseFloat(form.discount) || 0,
          vat: parseFloat(form.vat) || 0,
          vAmountSub: parseFloat(form.vAmountSub) || 0,
        }
        const created = await createExpYearlySub(input)
        onSaved(created)
      } else if (original) {
        const patch = buildPatch(form, original)
        if (!patch) { setSaving(false); return }
        const updated = await updateExpYearlySub(original.idYearlySub, patch)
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
    // Sheet for  New Yearly Sub
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      {/* Sheet for  New Yearly Sub */}
      <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{isNew ? 'New Yearly Sub' : `Edit Yearly Sub #${sub?.idYearlySub ?? ''}`}</SheetTitle>
        </SheetHeader>

        {form && (
          <div className="mt-4 space-y-4">
            {/* -- Description ------ */}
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

            {/* -- Discount / VAT% / VAT Amount ------ */}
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
              <Button onClick={handleSave} disabled={saving || form.idDescription === 0} size="sm">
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

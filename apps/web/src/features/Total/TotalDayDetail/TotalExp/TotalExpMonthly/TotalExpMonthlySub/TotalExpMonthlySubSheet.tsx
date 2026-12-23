//#region apps/web/src/features/Total/TotalDayDetail/TotalExp/TotalExpMonthly/TotalExpMonthlySub/TotalExpMonthlySubSheet.tsx
/**
 * TotalExpMonthlySubSheet — Right-sliding sheet for editing/creating an Exp_MonthlyOverTime item.
 *
 * Opens from the right when user clicks edit or add on an overtime row in the Monthly sheet.
 * Provides selectable Description (from monthly paid descriptions lookup),
 * linked Qty/Rate/Amount fields, and a Discount spin input. No VAT fields.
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
  ExpMonthlyOverTimeDetailDTO,
  CreateExpMonthlyOverTimeInput,
  UpdateExpMonthlyOverTimeInput,
} from '../../TotalExp.types'
import {
  createExpMonthlyOverTime,
  updateExpMonthlyOverTime,
  getExpMonthlyPaidDescriptions,
} from '../../TotalExp.api'
import { formatNumber } from '../../../../Total.utils'

// -- Props ------

interface ExpMonthlySubEditSheetProps {
  isOpen: boolean
  onClose: () => void
  overtime: ExpMonthlyOverTimeDetailDTO | null
  idMonthly: number
  onSaved: (updated: ExpMonthlyOverTimeDetailDTO) => void
}

// -- Form State ------

interface FormState {
  idDescription: number
  qty: string
  rate: string
  amount: string
  discount: string
}

function subToForm(overtime: ExpMonthlyOverTimeDetailDTO): FormState {
  return {
    idDescription: overtime.idDescription,
    qty: String(overtime.qty),
    rate: String(overtime.rate),
    amount: String(overtime.amount),
    discount: String(overtime.discount),
  }
}

function buildPatch(
  form: FormState,
  original: ExpMonthlyOverTimeDetailDTO,
): UpdateExpMonthlyOverTimeInput | null {
  const patch: UpdateExpMonthlyOverTimeInput = {}

  if (form.idDescription !== original.idDescription) patch.idDescription = form.idDescription

  const numericFields: { key: keyof FormState; origKey: keyof ExpMonthlyOverTimeDetailDTO; patchKey: keyof UpdateExpMonthlyOverTimeInput }[] = [
    { key: 'qty',      origKey: 'qty',      patchKey: 'qty' },
    { key: 'rate',     origKey: 'rate',     patchKey: 'rate' },
    { key: 'amount',   origKey: 'amount',   patchKey: 'amount' },
    { key: 'discount', origKey: 'discount', patchKey: 'discount' },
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

export function TotalExpMonthlySubSheet({
  isOpen,
  onClose,
  overtime,
  idMonthly,
  onSaved,
}: ExpMonthlySubEditSheetProps) {
  const isNew = !overtime || overtime.idOverTime === 0

  const [form, setForm] = useState<FormState | null>(null)
  const [original, setOriginal] = useState<ExpMonthlyOverTimeDetailDTO | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [descriptions, setDescriptions] = useState<{ idDescription?: number; description?: string }[]>([])

  useEffect(() => {
    if (isOpen) {
      getExpMonthlyPaidDescriptions().then(setDescriptions).catch(() => setDescriptions([]))
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen || !overtime) {
      setForm(null)
      setOriginal(null)
      setSaveError(null)
      return
    }
    if (isNew) {
      setForm({ idDescription: 0, qty: '1', rate: '0', amount: '0', discount: '0' })
      setOriginal(null)
    } else {
      setForm(subToForm(overtime))
      setOriginal(overtime)
    }
    setSaveError(null)
  }, [isOpen, overtime])

  // -- Linked field handlers ------

  const handleQtyChange = (value: string) => {
    setForm((prev) => {
      if (!prev) return prev
      const qty = parseFloat(value) || 0
      const rate = parseFloat(prev.rate) || 0
      const newAmount = qty * rate
      return { ...prev, qty: value, amount: formatNumber(newAmount) }
    })
  }

  const handleRateChange = (value: string) => {
    setForm((prev) => {
      if (!prev) return prev
      const rate = parseFloat(value) || 0
      const qty = parseFloat(prev.qty) || 0
      const newAmount = qty * rate
      return { ...prev, rate: value, amount: formatNumber(newAmount) }
    })
  }

  const handleAmountChange = (value: string) => {
    setForm((prev) => {
      if (!prev) return prev
      const amount = parseFloat(value) || 0
      const qty = parseFloat(prev.qty) || 1
      const newRate = qty > 0 ? amount / qty : 0
      return { ...prev, amount: value, rate: formatNumber(newRate) }
    })
  }

  // -- Computed values ------

  const computedSubtotal = useMemo(() => {
    if (!form) return 0
    return (parseFloat(form.amount) || 0) - (parseFloat(form.discount) || 0)
  }, [form?.amount, form?.discount])

  // -- Save Handler ------

  const handleSave = async () => {
    if (!form) return
    setSaving(true)
    setSaveError(null)

    try {
      if (isNew) {
        const input: CreateExpMonthlyOverTimeInput = {
          idMonthly,
          idDescription: form.idDescription,
          qty: parseFloat(form.qty) || 0,
          rate: parseFloat(form.rate) || 0,
          amount: parseFloat(form.amount) || 0,
          discount: parseFloat(form.discount) || 0,
        }
        const created = await createExpMonthlyOverTime(input)
        onSaved(created)
      } else if (original) {
        const patch = buildPatch(form, original)
        if (!patch) { setSaving(false); return }
        const updated = await updateExpMonthlyOverTime(original.idOverTime, patch)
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
    // Sheet for  New Overtime Item
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      {/* Sheet for  New Overtime Item */}
      <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{isNew ? 'New Overtime Item' : `Edit Overtime #${overtime?.idOverTime ?? ''}`}</SheetTitle>
        </SheetHeader>

        {form && (
          <div className="mt-4 space-y-4">
            {/* -- Description ------ */}
            <div className="space-y-1">
              {/* Label for  Description */}
              <Label className="text-xs">Description</Label>
              {/* Select for  Description */}
              <Select value={String(form.idDescription)} onValueChange={(v) => setForm((prev) => prev ? { ...prev, idDescription: parseInt(v) } : prev)}>
                <SelectTrigger className="h-8 text-sm bg-white"><SelectValue placeholder="Select description" /></SelectTrigger>
                <SelectContent>
                  {descriptions.map((d) => (
                    <SelectItem key={d.idDescription} value={String(d.idDescription)}>{d.description}</SelectItem>
                  ))}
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
                  value={Number(form.qty)}
                  onChange={(v) => handleQtyChange(String(v))}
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
                  value={Number(form.rate)}
                  onChange={(v) => handleRateChange(String(v))}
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
                  value={Number(form.amount)}
                  onChange={(v) => handleAmountChange(String(v))}
                  step={0.01}
                  min={0}
                />
              </div>
            </div>

            {/* -- Discount ------ */}
            <div className="space-y-1">
              {/* Label for  Discount */}
              <Label className="text-xs">Discount</Label>
              {/* AibInput for  Discount */}
              <AibInputSpin
                className="h-8 text-sm"
                value={Number(form.discount)}
                onChange={(v) => setForm((prev) => prev ? { ...prev, discount: String(v) } : prev)}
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
            </div>

            {/* -- Actions ------ */}
            {saveError && (
              <p className="text-sm text-destructive">{saveError}</p>
            )}
            <div className="flex items-center gap-3">
              <Button onClick={handleSave} disabled={saving || form.idDescription === 0} size="sm">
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

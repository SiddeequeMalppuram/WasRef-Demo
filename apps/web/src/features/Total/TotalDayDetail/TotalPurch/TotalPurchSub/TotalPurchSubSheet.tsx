//#region apps/web/src/features/Total/TotalDayDetail/TotalPurch/TotalPurchSub/TotalPurchSubSheet.tsx
/**
 * TotalPurchSubSheet — Right-sliding sheet for editing/creating a Sale_PurchaseSub item.
 * Follows SaleSubEditSheet pattern.
 */
//#endregion

import { useEffect, useMemo, useState } from 'react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { AibInputSpin } from '@/core/AibComponents/AibInput'
import { AibComboProduct } from '@/core/AibComponents/AibCombobox'
import type { PurchaseSubDetailDTO, CreatePurchaseSubInput, UpdatePurchaseSubInput } from '../TotalPurch.types'
import { createPurchaseSub, updatePurchaseSub } from '../TotalPurch.api'
import { getProdMarginProducts } from '../../../../Prod/Prod.api'
import { formatNumber } from '../../../Total.utils'
import { formatDecimal } from '@/core/lib/Aib.utils'

interface Props { isOpen: boolean; onClose: () => void; sub: PurchaseSubDetailDTO | null; idPurchase: number; onSaved: (updatedSub: PurchaseSubDetailDTO) => void }

interface FormState {
  idProduct: number; productName: string; qtyBox: string; qtyUnit: string; rateBox: string
  amount: string; discount: string; vat: string; vAmountSub: string; focAmountSub: string
  pRate: string; sRate: string
}

function subToForm(sub: PurchaseSubDetailDTO): FormState {
  return {
    idProduct: sub.idProduct, productName: sub.productName,
    qtyBox: String(sub.qtyBox), qtyUnit: String(sub.qtyUnit), rateBox: String(sub.rateBox),
    amount: String(sub.amount), discount: String(sub.discount),
    vat: String(sub.vat), vAmountSub: String(sub.vAmountSub), focAmountSub: String(sub.focAmountSub),
    pRate: String(sub.pRate), sRate: String(sub.sRate),
  }
}

function buildPatch(form: FormState, original: PurchaseSubDetailDTO): UpdatePurchaseSubInput | null {
  const p: UpdatePurchaseSubInput = {}
  if (form.idProduct !== original.idProduct) p.idProduct = form.idProduct
  const fields: { key: keyof FormState; oKey: keyof PurchaseSubDetailDTO; pKey: keyof UpdatePurchaseSubInput }[] = [
    { key: 'qtyBox', oKey: 'qtyBox', pKey: 'qtyBox' }, { key: 'qtyUnit', oKey: 'qtyUnit', pKey: 'qtyUnit' },
    { key: 'rateBox', oKey: 'rateBox', pKey: 'rateBox' }, { key: 'amount', oKey: 'amount', pKey: 'amount' },
    { key: 'discount', oKey: 'discount', pKey: 'discount' }, { key: 'vat', oKey: 'vat', pKey: 'vat' },
    { key: 'vAmountSub', oKey: 'vAmountSub', pKey: 'vAmountSub' }, { key: 'focAmountSub', oKey: 'focAmountSub', pKey: 'focAmountSub' },
    { key: 'pRate', oKey: 'pRate', pKey: 'pRate' }, { key: 'sRate', oKey: 'sRate', pKey: 'sRate' },
  ]
  for (const { key, oKey, pKey } of fields) { const v = parseFloat(form[key] as string); if (Number.isNaN(v)) continue; if (v !== original[oKey]) (p as any)[pKey] = v }
  return Object.keys(p).length > 0 ? p : null
}

export function TotalPurchSubSheet({ isOpen, onClose, sub, idPurchase, onSaved }: Props) {
  const isNew = !sub || sub.idPurchaseSub === 0
  const [form, setForm] = useState<FormState | null>(null)
  const [original, setOriginal] = useState<PurchaseSubDetailDTO | null>(null)
  const [saving, setSaving] = useState(false); const [saveError, setSaveError] = useState<string | null>(null)
  const [productOptions, setProductOptions] = useState<any[]>([])

  useEffect(() => { if (isOpen) { getProdMarginProducts().then(data => setProductOptions(data.map((p: any) => ({ value: p.idProduct, label: `${p.description || 'Product'} (${formatDecimal(p.pRate)})`, id: p.idProduct, name: p.description || '', rate: p.pRate })))).catch(() => {}) } }, [isOpen])

  useEffect(() => {
    if (!isOpen || !sub) { setForm(null); setOriginal(null); setSaveError(null); return }
    if (isNew) { setForm({ idProduct: 0, productName: '', qtyBox: '0', qtyUnit: '0', rateBox: '0', amount: '0', discount: '0', vat: '5', vAmountSub: '0', focAmountSub: '0', pRate: '0', sRate: '0' }); setOriginal(null) }
    else { setForm(subToForm(sub)); setOriginal(sub) }
    setSaveError(null)
  }, [isOpen, sub])

  const handleQtyUnitChange = (value: string) => { setForm(prev => prev ? { ...prev, qtyUnit: value, amount: formatDecimal((parseFloat(value) || 0) * (parseFloat(prev.pRate) || 0)) } : prev) }
  const handlePRateChange = (value: string) => { setForm(prev => prev ? { ...prev, pRate: value, amount: formatDecimal((parseFloat(prev.qtyUnit) || 0) * (parseFloat(value) || 0)) } : prev) }

  const handleSave = async () => {
    if (!form) return; setSaving(true); setSaveError(null)
    try {
      if (isNew) {
        const input: CreatePurchaseSubInput = { idPurchase, idProduct: form.idProduct, qtyBox: parseFloat(form.qtyBox) || 0, qtyUnit: parseFloat(form.qtyUnit) || 0, rateBox: parseFloat(form.rateBox) || 0, amount: parseFloat(form.amount) || 0, discount: parseFloat(form.discount) || 0, vat: parseFloat(form.vat) || 0, vAmountSub: parseFloat(form.vAmountSub) || 0, focAmountSub: parseFloat(form.focAmountSub) || 0, pRate: parseFloat(form.pRate) || 0, sRate: parseFloat(form.sRate) || 0 }
        onSaved(await createPurchaseSub(input))
      } else if (original) { const p = buildPatch(form, original); if (p) onSaved(await updatePurchaseSub(original.idPurchaseSub, p)) }
      onClose()
    } catch (e) { setSaveError(e instanceof Error ? e.message : 'Failed') } finally { setSaving(false) }
  }

  const calcSubtotal = useMemo(() => (parseFloat(form?.amount ?? '0') || 0) - (parseFloat(form?.discount ?? '0') || 0), [form?.amount, form?.discount])

  // Sheet for  New Purchase Sub
  return (<Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}><SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto"><SheetHeader><SheetTitle>{isNew ? 'New Purchase Sub' : `Edit Purchase Sub #${sub?.idPurchaseSub ?? ''}`}</SheetTitle></SheetHeader>
  {form && (<div className="mt-4 space-y-4">
    <div className="space-y-1">{/* Label for  Product */}<Label className="text-xs">Product</Label>
      {/* AibCombobox for  Product */}
      <AibComboProduct
        value={form.idProduct}
        options={productOptions}
        onChange={(opt: any) => { setForm((prev: any) => prev ? { ...prev, idProduct: opt.id, productName: opt.name, pRate: formatDecimal(opt.rate || 0), amount: formatDecimal((parseFloat(prev.qtyUnit) || 0) * (opt.rate || 0)) } : prev) }}
        onSearch={async (q: string) => { try { const r = await getProdMarginProducts(q); setProductOptions(r.map((p: any) => ({ value: p.idProduct, label: `${p.description || 'Product'} (${formatDecimal(p.pRate)})`, id: p.idProduct, name: p.description || '', rate: p.pRate }))) } catch {} }}
        placeholder="Search product…"
        className="w-full"
      />
    </div>
    <div className="grid grid-cols-3 gap-3">
      {/* AibInput for  Qty Box */}
      <div className="space-y-1">{/* Label for  Qty Box */}<Label className="text-xs">Qty Box</Label><AibInputSpin className="h-8 text-sm" value={parseFloat(form.qtyBox) || 0} onChange={(v: number) => setForm(prev => prev ? { ...prev, qtyBox: String(v) } : prev)} step={1} min={0} /></div>
      {/* AibInput for  Rate Box */}
      <div className="space-y-1">{/* Label for  Rate Box */}<Label className="text-xs">Rate Box</Label><AibInputSpin className="h-8 text-sm" value={parseFloat(form.rateBox) || 0} onChange={(v: number) => setForm(prev => prev ? { ...prev, rateBox: String(v) } : prev)} step={0.01} min={0} /></div>
      {/* AibInput for  Qty Unit */}
      <div className="space-y-1">{/* Label for  Qty Unit */}<Label className="text-xs">Qty Unit</Label><AibInputSpin className="h-8 text-sm" value={parseFloat(form.qtyUnit) || 0} onChange={(v: number) => handleQtyUnitChange(String(v))} step={1} min={0} /></div>
    </div>
    <div className="grid grid-cols-3 gap-3">
      {/* AibInput for  P Rate */}
      <div className="space-y-1">{/* Label for  P Rate */}<Label className="text-xs">P Rate</Label><AibInputSpin className="h-8 text-sm" value={parseFloat(form.pRate) || 0} onChange={(v: number) => handlePRateChange(String(v))} step={0.01} min={0} /></div>
      {/* AibInput for  S Rate */}
      <div className="space-y-1">{/* Label for  S Rate */}<Label className="text-xs">S Rate</Label><AibInputSpin className="h-8 text-sm" value={parseFloat(form.sRate) || 0} onChange={(v: number) => setForm(prev => prev ? { ...prev, sRate: String(v) } : prev)} step={0.01} min={0} /></div>
      {/* AibInput for  Amount */}
      <div className="space-y-1">{/* Label for  Amount */}<Label className="text-xs">Amount</Label><AibInputSpin className="h-8 text-sm" value={parseFloat(form.amount) || 0} onChange={(v: number) => setForm(prev => prev ? { ...prev, amount: String(v) } : prev)} step={0.01} min={0} /></div>
    </div>
    <div className="grid grid-cols-3 gap-3">
      {/* AibInput for  Discount */}
      <div className="space-y-1">{/* Label for  Discount */}<Label className="text-xs">Discount</Label><AibInputSpin className="h-8 text-sm" value={parseFloat(form.discount) || 0} onChange={(v: number) => setForm(prev => prev ? { ...prev, discount: String(v) } : prev)} step={0.01} min={0} /></div>
      {/* AibInput for  VAT% */}
      <div className="space-y-1">{/* Label for  VAT% */}<Label className="text-xs">VAT%</Label><AibInputSpin className="h-8 text-sm" value={parseFloat(form.vat) || 0} onChange={(v: number) => setForm(prev => prev ? { ...prev, vat: String(v) } : prev)} step={0.5} min={0} /></div>
      {/* AibInput for  VAT Amt */}
      <div className="space-y-1">{/* Label for  VAT Amt */}<Label className="text-xs">VAT Amt</Label><AibInputSpin className="h-8 text-sm" value={parseFloat(form.vAmountSub) || 0} onChange={(v: number) => setForm(prev => prev ? { ...prev, vAmountSub: String(v) } : prev)} step={0.01} min={0} /></div>
    </div>
    <div className="grid grid-cols-3 gap-3">
      {/* AibInput for  FOC Amt */}
      <div className="space-y-1">{/* Label for  FOC Amt */}<Label className="text-xs">FOC Amt</Label><AibInputSpin className="h-8 text-sm" value={parseFloat(form.focAmountSub) || 0} onChange={(v: number) => setForm(prev => prev ? { ...prev, focAmountSub: String(v) } : prev)} step={0.01} min={0} /></div>
    </div>
    <div className="p-3 bg-muted/20 rounded-md space-y-1 text-sm">
      <div className="flex justify-between"><span className="text-muted-foreground">Amount:</span><span className="tabular-nums">{formatNumber(parseFloat(form.amount) || 0)}</span></div>
      <div className="flex justify-between"><span className="text-muted-foreground">Discount:</span><span className="tabular-nums">-{formatNumber(parseFloat(form.discount) || 0)}</span></div>
      <div className="flex justify-between font-medium border-t pt-1"><span>Subtotal:</span><span className="tabular-nums">{formatNumber(calcSubtotal)}</span></div>
      <div className="flex justify-between"><span className="text-muted-foreground">VAT Amt:</span><span className="tabular-nums">{formatNumber(parseFloat(form.vAmountSub) || 0)}</span></div>
      <div className="flex justify-between font-semibold border-t pt-1"><span>Total:</span><span className="tabular-nums">{formatNumber(calcSubtotal + (parseFloat(form.vAmountSub) || 0))}</span></div>
    </div>
    {saveError && <p className="text-sm text-destructive">{saveError}</p>}
    <div className="flex items-center gap-3"><Button onClick={handleSave} disabled={saving || form.idProduct === 0} size="sm">{saving ? 'Saving…' : isNew ? 'Create' : 'Save'}</Button><Button variant="outline" onClick={onClose} disabled={saving} size="sm">Cancel</Button></div>
  </div>)}</SheetContent></Sheet>)
}
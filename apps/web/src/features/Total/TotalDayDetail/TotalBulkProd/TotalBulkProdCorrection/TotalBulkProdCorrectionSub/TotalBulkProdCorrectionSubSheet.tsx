//#region apps/web/src/features/Total/TotalDayDetail/TotalBulkProd/TotalBulkProdCorrectionSub/TotalBulkProdCorrectionSubSheet.tsx
/**
 * TotalBulkProdCorrectionSubSheet � Right-sliding sheet for editing/creating a BulkProd_CorrectionSub.
 *
 * Opens when user clicks a Correction Sub row or "+ Add New". Provides editable fields
 * with bulk product selection dropdown, linked Qty/Amount, discount/vat/noc/foc numeric fields,
 * and computed amount display at bottom.
 * Mirrors TotalBulkProdOpenStockSubSheet pattern.
 */
//#endregion

import { useEffect, useMemo, useState } from 'react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AibInputSpin } from '@/core/AibComponents/AibInput'
import type { BulkProdCorrectionSubDTO, CreateBulkProdCorrectionSubInput, UpdateBulkProdCorrectionSubInput } from '../../TotalBulkProd.types'
import { createBulkProdCorrectionSub, updateBulkProdCorrectionSub } from '../../TotalBulkProd.api'
import { getBulkProdProducts } from '../../../../../Bulk_Prod/Bulk_Prod.api'
import type { BulkProdProductDTO } from '../../../../../Bulk_Prod/Bulk_Prod.types'
import { formatNumber } from '../../../../Total.utils'
import { formatDecimal } from '@/core/lib/Aib.utils'

interface Props {
  isOpen: boolean
  onClose: () => void
  sub: BulkProdCorrectionSubDTO | null
  idCorrection: number
  onSaved: (updatedSub: BulkProdCorrectionSubDTO) => void
}

interface FormState {
  idBulkProduct: number
  bulkProductName: string
  qtyBox: string
  qtyUnit: string
  rateBox: string
  amount: string
  discount: string
  vat: string
  vAmountSub: string
  focAmountSub: string
  pRate: string
  sRate: string
}

function subToForm(sub: BulkProdCorrectionSubDTO): FormState {
  return {
    idBulkProduct: sub.idBulkProduct, bulkProductName: sub.bulkProductName,
    qtyBox: String(sub.qtyBox), qtyUnit: String(sub.qtyUnit), rateBox: String(sub.rateBox),
    amount: String(sub.amount), discount: String(sub.discount),
    vat: String(sub.vat), vAmountSub: String(sub.vAmountSub), focAmountSub: String(sub.focAmountSub),
    pRate: String(sub.pRate), sRate: String(sub.sRate),
  }
}

function buildPatch(form: FormState, original: BulkProdCorrectionSubDTO): UpdateBulkProdCorrectionSubInput | null {
  const p: UpdateBulkProdCorrectionSubInput = {}
  if (form.idBulkProduct !== original.idBulkProduct) p.idBulkProduct = form.idBulkProduct
  const fields: { key: keyof FormState; oKey: keyof BulkProdCorrectionSubDTO; pKey: keyof UpdateBulkProdCorrectionSubInput }[] = [
    { key: 'qtyBox', oKey: 'qtyBox', pKey: 'qtyBox' }, { key: 'qtyUnit', oKey: 'qtyUnit', pKey: 'qtyUnit' },
    { key: 'rateBox', oKey: 'rateBox', pKey: 'rateBox' }, { key: 'amount', oKey: 'amount', pKey: 'amount' },
    { key: 'discount', oKey: 'discount', pKey: 'discount' }, { key: 'vat', oKey: 'vat', pKey: 'vat' },
    { key: 'vAmountSub', oKey: 'vAmountSub', pKey: 'vAmountSub' }, { key: 'focAmountSub', oKey: 'focAmountSub', pKey: 'focAmountSub' },
    { key: 'pRate', oKey: 'pRate', pKey: 'pRate' }, { key: 'sRate', oKey: 'sRate', pKey: 'sRate' },
  ]
  for (const { key, oKey, pKey } of fields) {
    const v = parseFloat(form[key] as string); if (Number.isNaN(v)) continue; if (v !== original[oKey]) (p as any)[pKey] = v
  }
  return Object.keys(p).length > 0 ? p : null
}

export function TotalBulkProdCorrectionSubSheet({ isOpen, onClose, sub, idCorrection, onSaved }: Props) {
  const isNew = !sub || sub.idCorrectionSub === 0
  const [form, setForm] = useState<FormState | null>(null)
  const [original, setOriginal] = useState<BulkProdCorrectionSubDTO | null>(null)
  const [saving, setSaving] = useState(false); const [saveError, setSaveError] = useState<string | null>(null)
  const [bulkProducts, setBulkProducts] = useState<BulkProdProductDTO[]>([])

  useEffect(() => { if (isOpen) { getBulkProdProducts({}).then(setBulkProducts).catch(() => {}) } }, [isOpen])

  useEffect(() => {
    if (!isOpen || !sub) { setForm(null); setOriginal(null); setSaveError(null); return }
    if (isNew) {
      setForm({
        idBulkProduct: 0, bulkProductName: '',
        qtyBox: '0', qtyUnit: '0', rateBox: '0', amount: '0',
        discount: '0', vat: '5', vAmountSub: '0', focAmountSub: '0',
        pRate: '0', sRate: '0',
      })
      setOriginal(null)
    } else { setForm(subToForm(sub)); setOriginal(sub) }
    setSaveError(null)
  }, [isOpen, sub])

  const handleQtyUnitChange = (value: string) => {
    setForm(prev => prev ? { ...prev, qtyUnit: value, amount: formatDecimal((parseFloat(value) || 0) * (parseFloat(prev.pRate) || 0)) } : prev)
  }
  const handlePRateChange = (value: string) => {
    setForm(prev => prev ? { ...prev, pRate: value, amount: formatDecimal((parseFloat(prev.qtyUnit) || 0) * (parseFloat(value) || 0)) } : prev)
  }

  const handleBulkProductChange = (v: string) => {
    const id = parseInt(v)
    const bp = bulkProducts.find(x => x.idProduct === id)
    setForm(prev => prev ? {
      ...prev, idBulkProduct: id,
      bulkProductName: bp ? (bp.code || bp.model || `#${id}`) : '',
      pRate: formatDecimal(bp?.pRate || 0),
      sRate: formatDecimal(bp?.sRate || 0),
      amount: formatDecimal((parseFloat(prev.qtyUnit) || 0) * (bp?.pRate || 0)),
    } : prev)
  }

  const handleSave = async () => {
    if (!form) return; setSaving(true); setSaveError(null)
    try {
      if (isNew) {
        const input: CreateBulkProdCorrectionSubInput = {
          idCorrection, idBulkProduct: form.idBulkProduct,
          qtyBox: parseFloat(form.qtyBox) || 0, qtyUnit: parseFloat(form.qtyUnit) || 0,
          rateBox: parseFloat(form.rateBox) || 0, amount: parseFloat(form.amount) || 0,
          discount: parseFloat(form.discount) || 0, vat: parseFloat(form.vat) || 0,
          vAmountSub: parseFloat(form.vAmountSub) || 0, focAmountSub: parseFloat(form.focAmountSub) || 0,
          pRate: parseFloat(form.pRate) || 0, sRate: parseFloat(form.sRate) || 0,
        }
        onSaved(await createBulkProdCorrectionSub(input))
      } else if (original) {
        const p = buildPatch(form, original); if (p) onSaved(await updateBulkProdCorrectionSub(original.idCorrectionSub, p))
      }
      onClose()
    } catch (e) { setSaveError(e instanceof Error ? e.message : 'Failed') } finally { setSaving(false) }
  }

  const calcSubtotal = useMemo(() => (parseFloat(form?.amount ?? '0') || 0) - (parseFloat(form?.discount ?? '0') || 0), [form?.amount, form?.discount])

  return (
    // Sheet for  New Bulk Correction Sub
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      {/* Sheet for  New Bulk Correction Sub */}
      <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader><SheetTitle>{isNew ? 'New Bulk Correction Sub' : `Edit Bulk Correction Sub #${sub?.idCorrectionSub ?? ''}`}</SheetTitle></SheetHeader>
        {form && (
          <div className="mt-4 space-y-4">
            <div className="space-y-1">
              {/* Label for  Bulk Product */}
              <Label className="text-xs">Bulk Product</Label>
              {/* Select for  Bulk Product */}
              <Select value={String(form.idBulkProduct)} onValueChange={handleBulkProductChange}>
                <SelectTrigger className="h-8 text-sm bg-white"><SelectValue placeholder="Select bulk product" /></SelectTrigger>
                <SelectContent>
                  {bulkProducts.map((bp) => (
                    <SelectItem key={bp.idProduct} value={String(bp.idProduct)}>
                      {bp.code || bp.model || `#${bp.idProduct}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
            <div className="grid grid-cols-4 gap-3">
              {/* AibInput for  Discount */}
              <div className="space-y-1">{/* Label for  Discount */}<Label className="text-xs">Discount</Label><AibInputSpin className="h-8 text-sm" value={parseFloat(form.discount) || 0} onChange={(v: number) => setForm(prev => prev ? { ...prev, discount: String(v) } : prev)} step={0.01} min={0} /></div>
              {/* AibInput for  VAT% */}
              <div className="space-y-1">{/* Label for  VAT% */}<Label className="text-xs">VAT%</Label><AibInputSpin className="h-8 text-sm" value={parseFloat(form.vat) || 0} onChange={(v: number) => setForm(prev => prev ? { ...prev, vat: String(v) } : prev)} step={0.5} min={0} /></div>
              {/* AibInput for  VAT Amt */}
              <div className="space-y-1">{/* Label for  VAT Amt */}<Label className="text-xs">VAT Amt</Label><AibInputSpin className="h-8 text-sm" value={parseFloat(form.vAmountSub) || 0} onChange={(v: number) => setForm(prev => prev ? { ...prev, vAmountSub: String(v) } : prev)} step={0.01} min={0} /></div>
              {/* AibInput for  FOC Amt */}
              <div className="space-y-1">{/* Label for  FOC Amt */}<Label className="text-xs">FOC Amt</Label><AibInputSpin className="h-8 text-sm" value={parseFloat(form.focAmountSub) || 0} onChange={(v: number) => setForm(prev => prev ? { ...prev, focAmountSub: String(v) } : prev)} step={0.01} min={0} /></div>
            </div>
            <div className="p-3 bg-muted/20 rounded-md space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Amount:</span><span className="tabular-nums">{formatNumber(parseFloat(form.amount) || 0)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Discount:</span><span className="tabular-nums">-{formatNumber(parseFloat(form.discount) || 0)}</span></div>
              <div className="flex justify-between font-medium border-t pt-1"><span>Subtotal:</span><span className="tabular-nums">{formatNumber(calcSubtotal)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">VAT Amt:</span><span className="tabular-nums">{formatNumber(parseFloat(form.vAmountSub) || 0)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">FOC Amt:</span><span className="tabular-nums">{formatNumber(parseFloat(form.focAmountSub) || 0)}</span></div>
              <div className="flex justify-between font-semibold border-t pt-1"><span>Total:</span><span className="tabular-nums">{formatNumber(calcSubtotal + (parseFloat(form.vAmountSub) || 0) + (parseFloat(form.focAmountSub) || 0))}</span></div>
            </div>
            {saveError && <p className="text-sm text-destructive">{saveError}</p>}
            <div className="flex items-center gap-3">
              <Button onClick={handleSave} disabled={saving || form.idBulkProduct === 0} size="sm">{saving ? 'Saving�' : isNew ? 'Create' : 'Save'}</Button>
              <Button variant="outline" onClick={onClose} disabled={saving} size="sm">Cancel</Button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}

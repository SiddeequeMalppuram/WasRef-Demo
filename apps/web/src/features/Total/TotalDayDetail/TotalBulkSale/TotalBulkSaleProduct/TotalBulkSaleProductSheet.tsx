//#region apps/web/src/features/Total/TotalDayDetail/TotalBulkSale/TotalBulkSaleProduct/TotalBulkSaleProductSheet.tsx
/**
 * BulkSaleProductEditSheet — Right-sliding sheet form for editing/creating a Bulk_SaleProduct item.
 *
 * Opens when user clicks a Bulk Sale Product row or "+ Add New". Provides editable fields
 * with bulk product search, linked Qty/Rate/Amount, and full numeric fields.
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
import type {
  BulkSaleProductDetailDTO,
  CreateBulkSaleProductInput,
  UpdateBulkSaleProductInput,
} from '../TotalBulkSale.types'
import {
  createBulkSaleProduct,
  updateBulkSaleProduct,
} from '../TotalBulkSale.api'
import { getBulkProdProducts } from '../../../../Bulk_Prod/Bulk_Prod.api'
import { formatNumber } from '../../../Total.utils'
import { formatDecimal } from '@/core/lib/Aib.utils'
import type { BulkProdProductDTO } from '../../../../Bulk_Prod/Bulk_Prod.types'

// ── Props ──────

interface BulkSaleProductEditSheetProps {
  isOpen: boolean
  onClose: () => void
  product: BulkSaleProductDetailDTO | null
  idBulk: number
  onSaved: (updatedProduct: BulkSaleProductDetailDTO) => void
}

// ── Form State ──────

interface FormState {
  idBulkProduct: number
  productName: string
  qty: string
  rate: string
  amount: string
  discount: string
  pAmount: string
  vat: string
  vAmountSub: string
}

function productToForm(p: BulkSaleProductDetailDTO): FormState {
  return {
    idBulkProduct: p.idBulkProduct,
    productName: p.productName,
    qty: String(p.qty),
    rate: String(p.rate),
    amount: String(p.amount),
    discount: String(p.discount),
    pAmount: String(p.pAmount),
    vat: String(p.vat),
    vAmountSub: String(p.vAmountSub),
  }
}

function buildPatch(form: FormState, original: BulkSaleProductDetailDTO): UpdateBulkSaleProductInput | null {
  const patch: UpdateBulkSaleProductInput = {}

  if (form.idBulkProduct !== original.idBulkProduct) patch.idBulkProduct = form.idBulkProduct

  const numericFields: { key: keyof FormState; origKey: keyof BulkSaleProductDetailDTO; patchKey: keyof UpdateBulkSaleProductInput }[] = [
    { key: 'qty', origKey: 'qty', patchKey: 'qty' },
    { key: 'rate', origKey: 'rate', patchKey: 'rate' },
    { key: 'amount', origKey: 'amount', patchKey: 'amount' },
    { key: 'discount', origKey: 'discount', patchKey: 'discount' },
    { key: 'pAmount', origKey: 'pAmount', patchKey: 'pAmount' },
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

// ── Component ──────

export function BulkSaleProductEditSheet({
  isOpen,
  onClose,
  product,
  idBulk,
  onSaved,
}: BulkSaleProductEditSheetProps) {
  const isNew = !product || product.idBulkSaleProduct === 0

  const [form, setForm] = useState<FormState | null>(null)
  const [original, setOriginal] = useState<BulkSaleProductDetailDTO | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [bulkProducts, setBulkProducts] = useState<BulkProdProductDTO[]>([])
  const [searchQuery, setSearchQuery] = useState('')

  // Load bulk products
  useEffect(() => {
    if (isOpen) {
      getBulkProdProducts({}).then((data) => {
        setBulkProducts(data)
      }).catch(() => {})
    }
  }, [isOpen])

  // Reset form when product changes
  useEffect(() => {
    if (!isOpen || !product) {
      setForm(null)
      setOriginal(null)
      setSaveError(null)
      return
    }
    if (isNew) {
      setForm({
        idBulkProduct: 0,
        productName: '',
        qty: '1',
        rate: '0',
        amount: '0',
        discount: '0',
        pAmount: '0',
        vat: '5',
        vAmountSub: '0',
      })
      setOriginal(null)
    } else {
      setForm(productToForm(product))
      setOriginal(product)
    }
    setSaveError(null)
    setSearchQuery('')
  }, [isOpen, product])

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

  const handleSelectProduct = (bp: BulkProdProductDTO) => {
    setForm((prev) => prev ? {
      ...prev,
      idBulkProduct: bp.idProduct,
      productName: bp.model || bp.code || `Product #${bp.idP}`,
      rate: formatDecimal(bp.sRate || 0),
      amount: formatDecimal((parseFloat(prev.qty) || 1) * (bp.sRate || 0)),
    } : prev)
    setSearchQuery('')
  }

  // ── Filtered products ──────

  const filteredProducts = useMemo(() => {
    if (!searchQuery) return bulkProducts.slice(0, 50)
    const q = searchQuery.toLowerCase()
    return bulkProducts.filter((p) =>
      (p.model ?? '').toLowerCase().includes(q) ||
      (p.code ?? '').toLowerCase().includes(q) ||
      String(p.idP).includes(q)
    ).slice(0, 50)
  }, [bulkProducts, searchQuery])

  // ── Save Handler ──────

  const handleSave = async () => {
    if (!form) return
    setSaving(true)
    setSaveError(null)

    try {
      if (isNew) {
        const input: CreateBulkSaleProductInput = {
          idBulk,
          idBulkProduct: form.idBulkProduct,
          qty: parseFloat(form.qty) || 0,
          rate: parseFloat(form.rate) || 0,
          amount: parseFloat(form.amount) || 0,
          discount: parseFloat(form.discount) || 0,
          pAmount: parseFloat(form.pAmount) || 0,
          vat: parseFloat(form.vat) || 0,
          vAmountSub: parseFloat(form.vAmountSub) || 0,
        }
        const created = await createBulkSaleProduct(input)
        onSaved(created)
      } else if (original) {
        const patch = buildPatch(form, original)
        if (!patch) { setSaving(false); return }
        const updated = await updateBulkSaleProduct(original.idBulkSaleProduct, patch)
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
    // Sheet for  New Bulk Product
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      {/* Sheet for  New Bulk Product */}
      <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{isNew ? 'New Bulk Product' : `Edit Bulk Product #${product?.idBulkSaleProduct ?? ''}`}</SheetTitle>
        </SheetHeader>

        {form && (
          <div className="mt-4 space-y-4">
            {/* ── Product Search ────── */}
            <div className="space-y-1">
              {/* Label for  Bulk Product */}
              <Label className="text-xs">Bulk Product</Label>
              {form.idBulkProduct === 0 ? (
                <>
                  <input
                    className="h-8 text-sm border border-border rounded px-2 w-full"
                    placeholder="Search bulk product by ID/Model/Code…"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    autoFocus
                  />
                  {searchQuery && (
                    <div className="max-h-40 overflow-y-auto border rounded">
                      {filteredProducts.length === 0 ? (
                        <p className="p-2 text-sm text-muted-foreground">No products found</p>
                      ) : (
                        filteredProducts.map((bp) => (
                          <button
                            key={bp.idProduct}
                            type="button"
                            className="w-full text-left px-2 py-1 text-sm hover:bg-muted"
                            onClick={() => handleSelectProduct(bp)}
                          >
                            {bp.model || bp.code || `#${bp.idP}`} (SRate: {formatNumber(bp.sRate)})
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </>
              ) : (
                <div className="h-8 text-sm flex items-center border rounded px-2 bg-muted/20">
                  {form.productName || `Product #${form.idBulkProduct}`}
                </div>
              )}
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

            {/* ── Discount / Cost / VAT% ────── */}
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

            {/* ── VAT Amount ────── */}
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
                <span className="tabular-nums">{formatNumber((parseFloat(form.amount) || 0) - (parseFloat(form.discount) || 0))}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">VAT Amount:</span>
                <span className="tabular-nums">{formatNumber(parseFloat(form.vAmountSub) || 0)}</span>
              </div>
              <div className="flex justify-between font-semibold border-t pt-1">
                <span>Total:</span>
                <span className="tabular-nums">{formatNumber((parseFloat(form.amount) || 0) - (parseFloat(form.discount) || 0) + (parseFloat(form.vAmountSub) || 0))}</span>
              </div>
            </div>

            {/* ── Actions ────── */}
            {saveError && (
              <p className="text-sm text-destructive">{saveError}</p>
            )}
            <div className="flex items-center gap-3">
              <Button onClick={handleSave} disabled={saving || form.idBulkProduct === 0} size="sm">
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
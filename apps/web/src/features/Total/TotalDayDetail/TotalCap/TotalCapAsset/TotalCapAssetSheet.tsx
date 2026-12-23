//#region apps/web/src/features/Total/TotalDayDetail/TotalCap/TotalCapAsset/TotalCapAssetSheet.tsx
/**
 * TotalCapAssetSheet � Sheet-based drill-down for a single Cap_Asset record.
 */
//#endregion

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { getCapAssetDetail, updateCapAsset } from '../TotalCap.api'
import type { CapAssetDetailDTO, UpdateCapAssetInput } from '../TotalCap.types'
import { formatNumber } from '../../../Total.utils'
import { getComSuppliers } from '../../../../Com/Supplier/Supplier.api'
import type { ComSupplierDTO } from '../../../../Com/Supplier/Supplier.types'
import { AibComboboxIDD } from '@/core/AibComponents/AibCombobox'
import type { AibComboboxIDDOption } from '@/core/AibComponents/AibCombobox'

// -- Props ------

interface Props { isOpen: boolean; onClose: () => void; idAsset: number | null }

// -- Form ------

interface FormState { idd: number; idSupplier: number; idCategory: number; tam: string; discount: string; paid: string; finalized: boolean }

function detailToForm(d: CapAssetDetailDTO): FormState {
  return { idd: d.idd, idSupplier: d.idSupplier, idCategory: d.idCategory, tam: String(d.tam), discount: String(d.discount), paid: String(d.paid), finalized: d.finalized !== 0 }
}

function buildPatch(form: FormState, orig: CapAssetDetailDTO): UpdateCapAssetInput | null {
  const p: UpdateCapAssetInput = {}
  if (form.idd !== orig.idd) p.idd = form.idd
  if (form.idSupplier !== orig.idSupplier) p.idSupplier = form.idSupplier
  if (form.idCategory !== orig.idCategory) p.idCategory = form.idCategory
  const n: [keyof FormState, keyof CapAssetDetailDTO, keyof UpdateCapAssetInput][] = [
    ['tam', 'tam', 'tam'], ['discount', 'discount', 'discount'], ['paid', 'paid', 'paid'],
  ]
  for (const [k, ok, pk] of n) { const v = parseFloat(form[k] as string); if (Number.isNaN(v)) return null; if (v !== orig[ok]) p[pk] = v }
  const f = form.finalized ? 1 : 0; if (f !== orig.finalized) p.finalized = f
  return Object.keys(p).length > 0 ? p : null
}

const DISPLAY_FIELDS: { key: keyof CapAssetDetailDTO; label: string }[] = [
  { key: 'idAsset', label: 'Asset #' }, { key: 'loginName', label: 'Login' }, { key: 'cashierName', label: 'Cashier' },
  { key: 'pending', label: 'Pending' }, { key: 'return_', label: 'Return' }, { key: 'pay', label: 'Pay' },
]

// -- Component ------

export function TotalCapAssetSheet({ isOpen, onClose, idAsset }: Props) {
  const [detail, setDetail] = useState<CapAssetDetailDTO | null>(null)
  const [loading, setLoading] = useState(false); const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState<FormState | null>(null); const [original, setOriginal] = useState<CapAssetDetailDTO | null>(null)
  const [saving, setSaving] = useState(false); const [saveError, setSaveError] = useState<string | null>(null); const [saveSuccess, setSaveSuccess] = useState(false)
  const [suppliers, setSuppliers] = useState<ComSupplierDTO[]>([])

  const isDirty = useMemo(() => { if (!form || !original) return false; const p = buildPatch(form, original); return p !== null && Object.keys(p).length > 0 }, [form, original])

  const iddOptions = useMemo((): AibComboboxIDDOption[] => {
    if (!form) return []; const s = String(form.idd).padStart(8, '0'); return [{ value: form.idd, label: `${s.slice(6,8)}/${s.slice(4,6)}/${s.slice(0,4)}` }]
  }, [form?.idd])

  useEffect(() => {
    if (!isOpen || idAsset === null) { setDetail(null); setForm(null); setOriginal(null); setError(null); setSaveError(null); setSaveSuccess(false); return }
    let cancelled = false; setLoading(true); setError(null)
    Promise.all([getCapAssetDetail(idAsset), getComSuppliers({})]).then(([data, sd]) => {
      if (!cancelled) { setDetail(data); setForm(detailToForm(data)); setOriginal(data); setSuppliers(sd); setLoading(false) }
    }).catch((err) => { if (!cancelled) { setError(err instanceof Error ? err.message : 'Failed to load'); setLoading(false) } })
    return () => { cancelled = true }
  }, [isOpen, idAsset])

  const handleRetry = useCallback(() => {
    if (idAsset === null) return; setLoading(true); setError(null)
    Promise.all([getCapAssetDetail(idAsset), getComSuppliers({})]).then(([data, sd]) => {
      setDetail(data); setForm(detailToForm(data)); setOriginal(data); setSuppliers(sd); setLoading(false)
    }).catch((err) => { setError(err instanceof Error ? err.message : 'Failed to load'); setLoading(false) })
  }, [idAsset])

  const handleSave = async () => { if (!form || !original || idAsset === null) return; const p = buildPatch(form, original); if (!p) return; setSaving(true); setSaveError(null); setSaveSuccess(false); try { const u = await updateCapAsset(idAsset, p); setOriginal(u); setForm(detailToForm(u)); setDetail(u); setSaveSuccess(true); setTimeout(() => setSaveSuccess(false), 3000) } catch (e) { setSaveError(e instanceof Error ? e.message : 'Failed to save') } finally { setSaving(false) } }
  const handleCancel = () => { if (original) setForm(detailToForm(original)); setSaveError(null); setSaveSuccess(false) }

  return (
    // Sheet for  Capital Asset Detail
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      {/* Sheet for  Capital Asset Detail */}
      <SheetContent side="right" className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader><SheetTitle>{detail ? `Capital Asset - #${detail.idAsset}` : 'Capital Asset Detail'}</SheetTitle></SheetHeader>
        {/* Loading spinner */}
        {loading && <div className="py-8 text-center text-muted-foreground italic">Loading asset record�</div>}
        {/* Error message */}
        {error && !loading && <div className="flex flex-col items-center gap-4 py-8"><p className="text-destructive text-sm">{error}</p>{/* Button for Retry */}<button className="text-sm text-primary underline" onClick={handleRetry}>Retry</button></div>}
        {!loading && !error && detail && form && (
          <>
            {/* Columns: Asset # | Login | Cashier | Pending | Return | Pay */}
            <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
              {DISPLAY_FIELDS.map(({ key, label }) => (<div key={key} className="flex justify-between border-b border-border/40 py-1"><span className="text-muted-foreground">{label}</span><span className="font-medium">{String(detail[key] ?? '�')}</span></div>))}
            </div>
            {/* Columns: Date | Supplier | Finalized | Bill No | Amount | Discount | Paid | Credit */}
            <div className="mt-6 grid grid-cols-3 gap-x-4 gap-y-3">
              <div className="space-y-1">{/* Label for  Date */}<Label className="text-xs text-center w-full block">Date</Label>{/* AibCombobox for  Date */}<AibComboboxIDD value={form.idd} onChange={(v) => setForm(p => p ? { ...p, idd: v } : p)} options={iddOptions} placeholder="Date" className="w-full" /></div>
              {/* Select for  Supplier */}
              <div className="space-y-1">{/* Label for  Supplier */}<Label className="text-xs text-center w-full block">Supplier</Label><Select value={String(form.idSupplier)} onValueChange={(v) => setForm(p => p ? { ...p, idSupplier: parseInt(v) } : p)}><SelectTrigger className="h-8 text-sm bg-white"><SelectValue placeholder="Select" /></SelectTrigger><SelectContent>{suppliers.map(s => (<SelectItem key={s.idSupplier} value={String(s.idSupplier)}>{s.firstName} {s.lastName ?? ''}</SelectItem>))}</SelectContent></Select></div>
              <div className="flex items-end justify-center pb-px"><label className="flex items-center gap-2 h-8 px-3 border rounded-md bg-white cursor-pointer"><input type="checkbox" className="accent-primary" checked={form.finalized} onChange={(e) => setForm(p => p ? { ...p, finalized: e.target.checked } : p)} /><span className="text-xs">Finalized</span></label></div>
              <FieldDisplay label="Bill No" value={detail.billNo ?? '�'} />
              <FieldDisplay label="Amount" value={Number(form.tam)} />
              <FieldDisplay label="Discount" value={Number(form.discount)} />
              <FieldDisplay label="Paid" value={Number(form.paid)} />
              <ComputedDisplay label="Credit" value={(Number(form.tam) || 0) - ((Number(form.discount) || 0) + (Number(form.paid) || 0))} />
            </div>
            <div className="mt-4 flex items-center gap-4">
              <Button onClick={handleSave} disabled={!isDirty || saving} size="sm">{saving ? 'Saving�' : 'Save Changes'}</Button>
              <Button variant="outline" onClick={handleCancel} disabled={!isDirty || saving} size="sm">Cancel</Button>
              {saveSuccess && <span className="text-sm text-green-600 font-medium">Changes saved</span>}
              {saveError && <span className="text-sm text-destructive font-medium">{saveError}</span>}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

function FieldDisplay({ label, value }: { label: string; value: string | number }) {
  return <div className="space-y-1">{/* Label for display field */}<Label className="text-xs text-center w-full block">{label}</Label><div className="h-8 text-sm flex items-center justify-center border border-border rounded bg-white">{typeof value === 'number' ? formatNumber(value) : value}</div></div>
}

function ComputedDisplay({ label, value }: { label: string; value: number }) {
  return <div className="space-y-1">{/* Label for display field */}<Label className="text-xs text-center w-full block">{label}</Label><div className="h-8 text-sm tabular-nums flex items-center justify-center border border-border rounded bg-white">{formatNumber(value)}</div></div>
}

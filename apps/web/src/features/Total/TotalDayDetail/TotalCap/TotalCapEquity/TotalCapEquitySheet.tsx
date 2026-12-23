//#region apps/web/src/features/Total/TotalDayDetail/TotalCap/TotalCapEquity/TotalCapEquitySheet.tsx
/**
 * TotalCapEquitySheet � Sheet-based drill-down for a single Cap_Equity record.
 */
//#endregion

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { getCapEquityDetail, updateCapEquity, getCapEquityCategories, getCapEquityDescriptions } from '../TotalCap.api'
import type { CapEquityDetailDTO, UpdateCapEquityInput } from '../TotalCap.types'
import { formatNumber } from '../../../Total.utils'
import { AibComboboxIDD } from '@/core/AibComponents/AibCombobox'
import type { AibComboboxIDDOption } from '@/core/AibComponents/AibCombobox'

type Lookup = { idCategory?: number; idDescription?: number; category?: string; description?: string }

interface Props { isOpen: boolean; onClose: () => void; idEquity: number | null }

interface FormState { idd: number; idCategory: number; idDescription: number; amount: string; paid: string }

function detailToForm(d: CapEquityDetailDTO): FormState {
  return { idd: d.idd, idCategory: d.idCategory, idDescription: d.idDescription, amount: String(d.amount), paid: String(d.paid) }
}

function buildPatch(form: FormState, orig: CapEquityDetailDTO): UpdateCapEquityInput | null {
  const p: UpdateCapEquityInput = {}
  if (form.idd !== orig.idd) p.idd = form.idd
  if (form.idCategory !== orig.idCategory) p.idCategory = form.idCategory
  if (form.idDescription !== orig.idDescription) p.idDescription = form.idDescription
  const n: [keyof FormState, keyof CapEquityDetailDTO, keyof UpdateCapEquityInput][] = [['amount', 'amount', 'amount'], ['paid', 'paid', 'paid']]
  for (const [k, ok, pk] of n) { const v = parseFloat(form[k]); if (Number.isNaN(v)) return null; if (v !== orig[ok]) p[pk] = v }
  return Object.keys(p).length > 0 ? p : null
}

export function TotalCapEquitySheet({ isOpen, onClose, idEquity }: Props) {
  const [detail, setDetail] = useState<CapEquityDetailDTO | null>(null)
  const [loading, setLoading] = useState(false); const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState<FormState | null>(null); const [original, setOriginal] = useState<CapEquityDetailDTO | null>(null)
  const [saving, setSaving] = useState(false); const [saveError, setSaveError] = useState<string | null>(null); const [saveSuccess, setSaveSuccess] = useState(false)
  const [categories, setCategories] = useState<Lookup[]>([]); const [descriptions, setDescriptions] = useState<Lookup[]>([])

  const isDirty = useMemo(() => { if (!form || !original) return false; const p = buildPatch(form, original); return p !== null && Object.keys(p).length > 0 }, [form, original])

  const iddOptions = useMemo((): AibComboboxIDDOption[] => {
    if (!form) return []; const s = String(form.idd).padStart(8, '0'); return [{ value: form.idd, label: `${s.slice(6,8)}/${s.slice(4,6)}/${s.slice(0,4)}` }]
  }, [form?.idd])

  useEffect(() => {
    if (!isOpen || idEquity === null) { setDetail(null); setForm(null); setOriginal(null); setError(null); setSaveError(null); setSaveSuccess(false); return }
    let cancelled = false; setLoading(true); setError(null)
    Promise.all([getCapEquityDetail(idEquity), getCapEquityCategories(), getCapEquityDescriptions()]).then(([data, cats, descs]) => {
      if (!cancelled) { setDetail(data); setForm(detailToForm(data)); setOriginal(data); setCategories(cats); setDescriptions(descs); setLoading(false) }
    }).catch((err) => { if (!cancelled) { setError(err instanceof Error ? err.message : 'Failed to load'); setLoading(false) } })
    return () => { cancelled = true }
  }, [isOpen, idEquity])

  const handleRetry = useCallback(() => {
    if (idEquity === null) return; setLoading(true); setError(null)
    Promise.all([getCapEquityDetail(idEquity), getCapEquityCategories(), getCapEquityDescriptions()]).then(([data, cats, descs]) => {
      setDetail(data); setForm(detailToForm(data)); setOriginal(data); setCategories(cats); setDescriptions(descs); setLoading(false)
    }).catch((err) => { setError(err instanceof Error ? err.message : 'Failed to load'); setLoading(false) })
  }, [idEquity])

  const handleSave = async () => { if (!form || !original || idEquity === null) return; const p = buildPatch(form, original); if (!p) return; setSaving(true); setSaveError(null); setSaveSuccess(false); try { const u = await updateCapEquity(idEquity, p); setOriginal(u); setForm(detailToForm(u)); setDetail(u); setSaveSuccess(true); setTimeout(() => setSaveSuccess(false), 3000) } catch (e) { setSaveError(e instanceof Error ? e.message : 'Failed to save') } finally { setSaving(false) } }
  const handleCancel = () => { if (original) setForm(detailToForm(original)); setSaveError(null); setSaveSuccess(false) }

  return (
    // Sheet for  Capital Equity Detail
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      {/* Sheet for  Capital Equity Detail */}
      <SheetContent side="right" className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader><SheetTitle>{detail ? `Capital Equity - #${detail.idEquity}` : 'Capital Equity Detail'}</SheetTitle></SheetHeader>
        {/* Loading spinner */}
        {loading && <div className="py-8 text-center text-muted-foreground italic">Loading equity record�</div>}
        {/* Error message */}
        {error && !loading && <div className="flex flex-col items-center gap-4 py-8"><p className="text-destructive text-sm">{error}</p>{/* Button for Retry */}<button className="text-sm text-primary underline" onClick={handleRetry}>Retry</button></div>}
        {!loading && !error && detail && form && (
          <>
            {/* Columns: Equity # | Login | Cashier */}
            <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
              {(['idEquity', 'loginName', 'cashierName'] as const).map(k => (<div key={k} className="flex justify-between border-b border-border/40 py-1"><span className="text-muted-foreground">{k === 'idEquity' ? 'Equity #' : k === 'loginName' ? 'Login' : 'Cashier'}</span><span className="font-medium">{String(detail[k] ?? '�')}</span></div>))}
            </div>
            {/* Columns: Date | Category | Description | Amount | Paid | Credit */}
            <div className="mt-6 grid grid-cols-3 gap-x-4 gap-y-3">
              <div className="space-y-1">{/* Label for  Date */}<Label className="text-xs text-center w-full block">Date</Label>{/* AibCombobox for  Date */}<AibComboboxIDD value={form.idd} onChange={(v) => setForm(p => p ? { ...p, idd: v } : p)} options={iddOptions} placeholder="Date" className="w-full" /></div>
              {/* Select for  Category */}
              <div className="space-y-1">{/* Label for  Category */}<Label className="text-xs text-center w-full block">Category</Label><Select value={String(form.idCategory)} onValueChange={(v) => setForm(p => p ? { ...p, idCategory: parseInt(v) } : p)}><SelectTrigger className="h-8 text-sm bg-white"><SelectValue /></SelectTrigger><SelectContent>{categories.map(c => (<SelectItem key={c.idCategory} value={String(c.idCategory)}>{c.category}</SelectItem>))}</SelectContent></Select></div>
              {/* Select for  Description */}
              <div className="space-y-1">{/* Label for  Description */}<Label className="text-xs text-center w-full block">Description</Label><Select value={String(form.idDescription)} onValueChange={(v) => setForm(p => p ? { ...p, idDescription: parseInt(v) } : p)}><SelectTrigger className="h-8 text-sm bg-white"><SelectValue /></SelectTrigger><SelectContent>{descriptions.map(d => (<SelectItem key={d.idDescription} value={String(d.idDescription)}>{d.description}</SelectItem>))}</SelectContent></Select></div>
              <FieldDisplay label="Amount" value={Number(form.amount)} />
              <FieldDisplay label="Paid" value={Number(form.paid)} />
              <ComputedDisplay label="Credit" value={(Number(form.amount) || 0) - (Number(form.paid) || 0)} />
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

function FieldDisplay({ label, value }: { label: string; value: number }) {
  return <div className="space-y-1">{/* Label for display field */}<Label className="text-xs text-center w-full block">{label}</Label><div className="h-8 text-sm tabular-nums flex items-center justify-center border border-border rounded bg-white">{formatNumber(value || 0)}</div></div>
}

function ComputedDisplay({ label, value }: { label: string; value: number }) {
  return <div className="space-y-1">{/* Label for display field */}<Label className="text-xs text-center w-full block">{label}</Label><div className="h-8 text-sm tabular-nums flex items-center justify-center border border-border rounded bg-white">{formatNumber(value)}</div></div>
}

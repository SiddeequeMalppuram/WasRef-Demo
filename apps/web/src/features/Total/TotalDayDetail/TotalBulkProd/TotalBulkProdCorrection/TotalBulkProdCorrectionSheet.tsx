//#region apps/web/src/features/Total/TotalDayDetail/TotalBulkProd/TotalBulkProdCorrectionSheet.tsx
/**
 * TotalBulkProdCorrectionSheet � Sheet-based drill-down for a single BulkProd_Correction record.
 *
 * Sections: display fields, editable fields, Cash table, Sub-items table with sub-edit sheet.
 */
//#endregion

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Pencil, Plus, Trash2, Check, X } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'

import {
  getBulkProdCorrectionDetail,
  updateBulkProdCorrection,
  getBulkProdCorrectionCash,
  createBulkProdCorrectionCash,
  updateBulkProdCorrectionCash,
  deleteBulkProdCorrectionCash,
  getBulkProdCorrectionSubs,
  deleteBulkProdCorrectionSub,
} from '../TotalBulkProd.api'
import {
  Bulk_ProdCOLUMNS,
  type BulkProdCorrectionDetailDTO,
  type UpdateBulkProdCorrectionInput,
  type BulkProdCorrectionCashDTO,
  type BulkProdCorrectionSubDTO,
} from '../TotalBulkProd.types'
import { formatNumber } from '../../../Total.utils'
import { getComSuppliers } from '../../../../Com/Supplier/Supplier.api'
import type { ComSupplierDTO } from '../../../../Com/Supplier/Supplier.types'
import { AibComboboxIDD } from '@/core/AibComponents/AibCombobox'
import type { AibComboboxIDDOption } from '@/core/AibComponents/AibCombobox'
import { TotalBulkProdCorrectionSubSheet } from './TotalBulkProdCorrectionSub/TotalBulkProdCorrectionSubSheet'

interface Props { isOpen: boolean; onClose: () => void; idCorrection: number | null }

interface FormState { idd: number; idSupplier: number; tam: string; discount: string; paid: string; vat: string; vAmount: string; focAmount: string; finalized: boolean }

function detailToForm(d: BulkProdCorrectionDetailDTO): FormState {
  return { idd: d.idd, idSupplier: d.idSupplier, tam: String(d.tam), discount: String(d.discount), paid: String(d.paid), vat: String(d.vat), vAmount: String(d.vAmount), focAmount: String(d.focAmount), finalized: d.finalized !== 0 }
}

function buildPatch(form: FormState, orig: BulkProdCorrectionDetailDTO): UpdateBulkProdCorrectionInput | null {
  const p: UpdateBulkProdCorrectionInput = {}
  if (form.idd !== orig.idd) p.idd = form.idd
  if (form.idSupplier !== orig.idSupplier) p.idSupplier = form.idSupplier
  const n: [keyof FormState, keyof BulkProdCorrectionDetailDTO, keyof UpdateBulkProdCorrectionInput][] = [
    ['tam', 'tam', 'tam'], ['discount', 'discount', 'discount'], ['paid', 'paid', 'paid'],
    ['vat', 'vat', 'vat'], ['vAmount', 'vAmount', 'vAmount'], ['focAmount', 'focAmount', 'focAmount'],
  ]
  for (const [k, ok, pk] of n) { const v = parseFloat(form[k] as string); if (Number.isNaN(v)) return null; if (v !== orig[ok]) p[pk] = v }
  const f = form.finalized ? 1 : 0; if (f !== orig.finalized) p.finalized = f
  return Object.keys(p).length > 0 ? p : null
}

const DISPLAY_FIELDS: { key: keyof BulkProdCorrectionDetailDTO; label: string }[] = [
  { key: 'idCorrection', label: 'Corr #' }, { key: 'loginName', label: 'Login' },
  { key: 'cashierName', label: 'Cashier' }, { key: 'pending', label: 'Pending' },
  { key: 'return_', label: 'Return' }, { key: 'pay', label: 'Pay' },
  { key: 'balance', label: 'Balance' },
]

export function TotalBulkProdCorrectionSheet({ isOpen, onClose, idCorrection }: Props) {
  const [detail, setDetail] = useState<BulkProdCorrectionDetailDTO | null>(null)
  const [loading, setLoading] = useState(false); const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState<FormState | null>(null); const [original, setOriginal] = useState<BulkProdCorrectionDetailDTO | null>(null)
  const [saving, setSaving] = useState(false); const [saveError, setSaveError] = useState<string | null>(null); const [saveSuccess, setSaveSuccess] = useState(false)
  const [suppliers, setSuppliers] = useState<ComSupplierDTO[]>([])

  const [cashEntries, setCashEntries] = useState<BulkProdCorrectionCashDTO[]>([])
  const [cashEditingId, setCashEditingId] = useState<number | null>(null)
  const [cashEditData, setCashEditData] = useState<Partial<BulkProdCorrectionCashDTO>>({})
  const [isAddingCash, setIsAddingCash] = useState(false)
  const [newCashData, setNewCashData] = useState<Partial<BulkProdCorrectionCashDTO>>({})

  const [subs, setSubs] = useState<BulkProdCorrectionSubDTO[]>([])
  const [subsLoaded, setSubsLoaded] = useState(false)
  const [subEditSheet, setSubEditSheet] = useState<{ isOpen: boolean; sub: BulkProdCorrectionSubDTO | null }>({ isOpen: false, sub: null })

  const isDirty = useMemo(() => { if (!form || !original) return false; const p = buildPatch(form, original); return p !== null && Object.keys(p).length > 0 }, [form, original])
  const iddOptions = useMemo((): AibComboboxIDDOption[] => { if (!form) return []; const s = String(form.idd).padStart(8, '0'); return [{ value: form.idd, label: `${s.slice(6,8)}/${s.slice(4,6)}/${s.slice(0,4)}` }] }, [form?.idd])

  useEffect(() => {
    if (!isOpen || idCorrection === null) { setDetail(null); setForm(null); setOriginal(null); setError(null); setCashEntries([]); setSubs([]); setSubsLoaded(false); setSaveError(null); setSaveSuccess(false); return }
    let cancelled = false; setLoading(true); setError(null)
    Promise.all([getBulkProdCorrectionDetail(idCorrection), getComSuppliers({})]).then(([data, sd]) => { if (!cancelled) { setDetail(data); setForm(detailToForm(data)); setOriginal(data); setSuppliers(sd); setLoading(false); loadCash(data.idCorrection); loadSubs(data.idCorrection) } }).catch((err) => { if (!cancelled) { setError(err instanceof Error ? err.message : 'Failed to load'); setLoading(false) } })
    return () => { cancelled = true }
  }, [isOpen, idCorrection])

  const loadCash = async (id: number) => { try { setCashEntries(await getBulkProdCorrectionCash(id)) } catch {} }
  const loadSubs = async (id: number) => { try { setSubs(await getBulkProdCorrectionSubs(id)); setSubsLoaded(true) } catch { setSubsLoaded(true) } }

  const handleRetry = useCallback(() => { if (idCorrection === null) return; setLoading(true); setError(null); Promise.all([getBulkProdCorrectionDetail(idCorrection), getComSuppliers({})]).then(([data, sd]) => { setDetail(data); setForm(detailToForm(data)); setOriginal(data); setSuppliers(sd); setLoading(false); loadCash(data.idCorrection); loadSubs(data.idCorrection) }).catch((err) => { setError(err instanceof Error ? err.message : 'Failed to load'); setLoading(false) }) }, [idCorrection])

  const handleSave = async () => { if (!form || !original || idCorrection === null) return; const p = buildPatch(form, original); if (!p) return; setSaving(true); setSaveError(null); setSaveSuccess(false); try { const u = await updateBulkProdCorrection(idCorrection, p); setOriginal(u); setForm(detailToForm(u)); setDetail(u); setSaveSuccess(true); setTimeout(() => setSaveSuccess(false), 3000) } catch (e) { setSaveError(e instanceof Error ? e.message : 'Failed to save') } finally { setSaving(false) } }
  const handleCancel = () => { if (original) setForm(detailToForm(original)); setSaveError(null); setSaveSuccess(false) }

  // Cash handlers
  const handleCashStartEdit = (c: BulkProdCorrectionCashDTO) => { setCashEditingId(c.idCorrectionCash); setCashEditData({ ...c }) }
  const handleCashCancelEdit = () => { setCashEditingId(null); setCashEditData({}) }
  const handleCashSave = async () => { if (cashEditingId === null) return; const patch: any = {}; if (cashEditData.corrPaid !== undefined) patch.corrPaid = cashEditData.corrPaid; if (cashEditData.corrExpPaid !== undefined) patch.corrExpPaid = cashEditData.corrExpPaid; if (Object.keys(patch).length === 0) { handleCashCancelEdit(); return }; try { const u = await updateBulkProdCorrectionCash(cashEditingId, patch); setCashEntries(prev => prev.map(c => c.idCorrectionCash === cashEditingId ? { ...c, ...u } : c)); handleCashCancelEdit() } catch (e) { setSaveError(e instanceof Error ? e.message : 'Failed') } }
  const handleCashStartAdd = () => { if (detail === null) return; setIsAddingCash(true); setNewCashData({ idCorrection: detail.idCorrection, idLogin: 0, idCashier: 0, idPaid: 0, corrPaid: 0, corrExpPaid: 0 }) }
  const handleCashCancelAdd = () => { setIsAddingCash(false); setNewCashData({}) }
  const handleCashSaveNew = async () => { if (detail === null) return; try { const created = await createBulkProdCorrectionCash({ idCorrection: detail.idCorrection, idLogin: 1, idCashier: 1, idPaid: newCashData.idPaid ?? 0, corrPaid: newCashData.corrPaid ?? 0, corrExpPaid: newCashData.corrExpPaid ?? 0 }); setCashEntries(prev => [...prev, created]); handleCashCancelAdd(); const u = await getBulkProdCorrectionDetail(detail.idCorrection); setDetail(u); setForm(detailToForm(u)); setOriginal(u) } catch (e) { setSaveError(e instanceof Error ? e.message : 'Failed') } }
  const handleCashDelete = async (c: BulkProdCorrectionCashDTO) => { if (!confirm('Delete this cash entry?')) return; try { await deleteBulkProdCorrectionCash(c.idCorrectionCash); setCashEntries(prev => prev.filter(x => x.idCorrectionCash !== c.idCorrectionCash)); if (detail) { const u = await getBulkProdCorrectionDetail(detail.idCorrection); setDetail(u); setForm(detailToForm(u)); setOriginal(u) } } catch (e) { setSaveError(e instanceof Error ? e.message : 'Failed') } }

  // Sub handlers
  const handleOpenSubEdit = useCallback((sub: BulkProdCorrectionSubDTO) => { setSubEditSheet({ isOpen: true, sub }) }, [])
  const handleCloseSubEdit = useCallback(() => { setSubEditSheet({ isOpen: false, sub: null }) }, [])
  const handleSubSaved = useCallback((updatedSub: BulkProdCorrectionSubDTO) => { setSubs((prev) => { const exists = prev.find(s => s.idCorrectionSub === updatedSub.idCorrectionSub); if (exists) return prev.map(s => s.idCorrectionSub === updatedSub.idCorrectionSub ? updatedSub : s); return [...prev, updatedSub] }); if (detail) { getBulkProdCorrectionDetail(detail.idCorrection).then(updated => { setDetail(updated); setForm(detailToForm(updated)); setOriginal(updated) }).catch(() => {}) } }, [detail])
  const handleDeleteSub = async (sub: BulkProdCorrectionSubDTO) => { if (!confirm(`Delete sub #${sub.idCorrectionSub}?`)) return; try { await deleteBulkProdCorrectionSub(sub.idCorrectionSub); setSubs(prev => prev.filter(s => s.idCorrectionSub !== sub.idCorrectionSub)); if (detail) { const u = await getBulkProdCorrectionDetail(detail.idCorrection); setDetail(u); setForm(detailToForm(u)); setOriginal(u) } } catch (e) { setSaveError(e instanceof Error ? e.message : 'Failed') } }

  return (
    <>
    {/* Sheet for  Bulk Product Correction */}
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent side="right" className="w-full sm:max-w-3xl overflow-y-auto">
        <SheetHeader><SheetTitle>{detail ? `Bulk Product Correction - #${detail.idCorrection}` : 'Bulk Product Correction'}</SheetTitle></SheetHeader>
        {/* Loading spinner */}
        {loading && <div className="py-8 text-center text-muted-foreground italic">Loading bulk correction record�</div>}
        {/* Error message */}
        {error && !loading && <div className="flex flex-col items-center gap-4 py-8"><p className="text-destructive text-sm">{error}</p>{/* Button for Retry */}<button type="button" className="text-sm text-primary underline" onClick={handleRetry}>Retry</button></div>}
        {!loading && !error && detail && form && (<>
          <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
            {DISPLAY_FIELDS.map(({ key, label }) => (<div key={key} className="flex justify-between border-b border-border/40 py-1"><span className="text-muted-foreground">{label}</span><span className="font-medium">{String(detail[key] ?? '�')}</span></div>))}
            <div className="flex justify-between border-b border-border/40 py-1"><span className="text-muted-foreground">Bill No</span><span className="font-medium">{detail.billNo ?? '�'}</span></div>
            <div className="flex justify-between border-b border-border/40 py-1"><span className="text-muted-foreground">Description</span><span className="font-medium">{(detail as any).description ?? '�'}</span></div>
          </div>
          <div className="mt-6"><div className="grid grid-cols-3 gap-x-4 gap-y-3">
            <div className="space-y-1">{/* Label for  Date */}<Label className="text-xs text-center w-full block">Date</Label>{/* AibCombobox for  Date */}<AibComboboxIDD value={form.idd} onChange={(val) => setForm(prev => prev ? { ...prev, idd: val } : prev)} options={iddOptions} placeholder="Date" className="w-full" /></div>
            {/* Select for  Supplier */}
            <div className="space-y-1">{/* Label for  Supplier */}<Label className="text-xs text-center w-full block">Supplier</Label><Select value={String(form.idSupplier)} onValueChange={(v) => setForm(prev => prev ? { ...prev, idSupplier: parseInt(v) } : prev)}><SelectTrigger className="h-8 text-sm bg-white"><SelectValue placeholder="Select supplier" /></SelectTrigger><SelectContent>{suppliers.map((s) => (<SelectItem key={s.idSupplier} value={String(s.idSupplier)}>{s.firstName} {s.lastName ?? ''}</SelectItem>))}</SelectContent></Select></div>
            <div className="flex items-end justify-center pb-px"><label className="flex items-center gap-2 h-8 px-3 border rounded-md bg-white cursor-pointer"><input type="checkbox" className="accent-primary" checked={form.finalized} onChange={(e) => setForm(prev => prev ? { ...prev, finalized: e.target.checked } : prev)} /><span className="text-xs">Finalized</span></label></div>
            <FieldDisplay label="Amount" value={Number(form.tam)} /><FieldDisplay label="Discount" value={Number(form.discount)} />
            <ComputedDisplay label="Credit" value={(Number(form.tam) || 0) - ((Number(form.discount) || 0) + (Number(form.paid) || 0))} />
            <FieldDisplay label="Paid" value={Number(form.paid)} /><FieldDisplay label="VAT%" value={Number(form.vat)} /><FieldDisplay label="VAT Amt" value={Number(form.vAmount)} />
            <FieldDisplay label="FOC Amt" value={Number(form.focAmount)} />
          </div></div>
          {/* Button for Save */}
          <div className="mt-4 flex items-center gap-4"><Button onClick={handleSave} disabled={!isDirty || saving} size="sm">{saving ? 'Saving�' : 'Save Changes'}</Button><Button variant="outline" onClick={handleCancel} disabled={!isDirty || saving} size="sm">Cancel</Button>{saveSuccess && <span className="text-sm text-green-600 font-medium">Changes saved</span>}{saveError && <span className="text-sm text-destructive font-medium">{saveError}</span>}</div>

          {/* Cash */}
          {/* Columns: Paid# | Corr_Paid | Corr_ExpPaid */}
          {/* Button for Add */}
          <div className="mt-6"><div className="flex items-center gap-2 mb-2"><h3 className="text-sm font-semibold">Cash</h3><Button variant="ghost" size="sm" className="h-6 text-xs text-green-600" onClick={handleCashStartAdd}><Plus className="w-3 h-3 mr-1" />Add</Button></div>
          {cashEntries.length === 0 && !isAddingCash ? (<p className="py-4 text-center text-muted-foreground text-sm">No cash entries.</p>) : (<div className="rounded-md border overflow-x-auto"><table className="text-xs border" style={{ tableLayout: 'fixed', width: '100%' }}><thead><tr className="bg-muted/40">
                    {/* Table Headers */}
                    <th className="border p-1 text-left" style={{ width: '60px' }}>Paid#</th><th className="border p-1 text-right" style={{ width: '90px' }}>Corr_Paid</th><th className="border p-1 text-right" style={{ width: '90px' }}>Corr_ExpPaid</th><th className="border p-1 text-center" style={{ width: '50px' }}></th></tr></thead><tbody>
          {isAddingCash && (<tr className="bg-blue-50"><td className="border p-1">{/* Input for  idPaid */}<Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(newCashData.idPaid ?? 0)} onChange={(e) => setNewCashData(prev => ({ ...prev, idPaid: parseInt(e.target.value) || 0 }))} /></td><td className="border p-1">{/* Input for  corrPaid */}<Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(newCashData.corrPaid ?? 0)} onChange={(e) => setNewCashData(prev => ({ ...prev, corrPaid: parseFloat(e.target.value) || 0 }))} /></td><td className="border p-1">{/* Input for  corrExpPaid */}<Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(newCashData.corrExpPaid ?? 0)} onChange={(e) => setNewCashData(prev => ({ ...prev, corrExpPaid: parseFloat(e.target.value) || 0 }))} /></td><td className="border p-1 text-center"><Button variant="ghost" size="icon" className="h-5 w-5 text-green-600" onClick={handleCashSaveNew}><Check className="w-3 h-3" /></Button><Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handleCashCancelAdd}><X className="w-3 h-3" /></Button></td></tr>)}
          {cashEntries.map((c) => (cashEditingId === c.idCorrectionCash ? (<tr key={c.idCorrectionCash} className="bg-yellow-50"><td className="border p-1 text-right">{c.idPaid}</td><td className="border p-1">{/* Input for  corrPaid */}<Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(cashEditData.corrPaid ?? 0)} onChange={(e) => setCashEditData(prev => ({ ...prev, corrPaid: parseFloat(e.target.value) || 0 }))} /></td><td className="border p-1">{/* Input for  corrExpPaid */}<Input className="h-6 text-xs w-full text-right" inputMode="decimal" value={String(cashEditData.corrExpPaid ?? 0)} onChange={(e) => setCashEditData(prev => ({ ...prev, corrExpPaid: parseFloat(e.target.value) || 0 }))} /></td><td className="border p-1 text-center"><Button variant="ghost" size="icon" className="h-5 w-5 text-green-600" onClick={handleCashSave}><Check className="w-3 h-3" /></Button><Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={handleCashCancelEdit}><X className="w-3 h-3" /></Button></td></tr>) : (<tr key={c.idCorrectionCash} className="hover:bg-muted/10"><td className="border p-1 text-right">{c.idPaid}</td><td className="border p-1 text-right tabular-nums">{formatNumber(c.corrPaid)}</td><td className="border p-1 text-right tabular-nums">{formatNumber(c.corrExpPaid)}</td><td className="border p-1 text-center"><Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => handleCashStartEdit(c)}><Pencil className="w-2.5 h-2.5" /></Button><Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={() => handleCashDelete(c)}><Trash2 className="w-2.5 h-2.5" /></Button></td></tr>)))}
          </tbody></table></div>)}</div>

          {/* Subs */}
          {/* Columns: Product | Qty Box | Rate Box | Qty Unit | Amount | Disc | VAT% | VAT Amt | FOC Amt | P Rate */}
          {/* Button for Add */}
          <div className="mt-6"><div className="flex items-center gap-2 mb-2"><h3 className="text-sm font-semibold">Sub Items</h3><Button variant="ghost" size="sm" className="h-6 text-xs text-green-600" onClick={() => { if (detail) setSubEditSheet({ isOpen: true, sub: { idCorrectionSub: 0, idCorrection: detail.idCorrection, idBulkProduct: 0, bulkProductName: '', qtyBox: 0, qtyUnit: 0, rateBox: 0, amount: 0, discount: 0, vat: 0, vAmountSub: 0, focAmountSub: 0, type: null, idSupplier: null, pRate: 0, sRate: 0, bQty: 0, bsRate: 0, rQty: 0, rsRate: 0, retQty: 0, foc: 0 }}) }}><Plus className="w-3 h-3 mr-1" />Add New</Button></div>
          {/* Button for Delete */}
          {!subsLoaded ? (<p className="py-4 text-center text-muted-foreground text-sm">Loading subs�</p>) : subs.length === 0 ? (<p className="py-4 text-center text-muted-foreground text-sm">No sub items.</p>) : (<div className="rounded-md border overflow-x-auto"><table className="w-full border-collapse text-xs"><thead className="sticky top-0 z-10 bg-muted/60"><tr>{Bulk_ProdCOLUMNS.map((col) => (<th key={col.key} className={`border-b border-r p-2 font-medium whitespace-nowrap ${col.align === 'left' ? 'text-left' : col.align === 'center' ? 'text-center' : 'text-right'}`}>{col.label}</th>))}</tr></thead><tbody>{subs.map((sub) => { const numericKeys: Record<string, boolean> = { qtyBox: true, rateBox: true, qtyUnit: true, amount: true, discount: true, vat: true, vAmountSub: true, focAmountSub: true, pRate: true }; return (<tr key={sub.idCorrectionSub} className="hover:bg-muted/20">{Bulk_ProdCOLUMNS.map((col) => { if (col.key === 'action') return (<td key="action" className="border-b border-r p-1 text-center whitespace-nowrap"><Button variant="ghost" size="icon" className="h-5 w-5" onClick={(ev) => { ev.stopPropagation(); handleOpenSubEdit(sub) }}><Pencil className="h-3 w-3" /></Button><Button variant="ghost" size="icon" className="h-5 w-5 text-red-600" onClick={(ev) => { ev.stopPropagation(); handleDeleteSub(sub) }}><Trash2 className="h-3 w-3" /></Button></td>); const value = sub[col.key as keyof BulkProdCorrectionSubDTO]; return (<td key={col.key} className={`border-b border-r p-1 whitespace-nowrap ${col.align === 'left' ? 'text-left' : col.align === 'center' ? 'text-center' : 'text-right tabular-nums'}`}>{numericKeys[col.key] ? formatNumber(value as number) : (value ?? '�')}</td>) })}</tr>) })}</tbody></table></div>)}</div>
        </>)}
      </SheetContent>
    </Sheet>
    <TotalBulkProdCorrectionSubSheet isOpen={subEditSheet.isOpen} onClose={handleCloseSubEdit} sub={subEditSheet.sub} idCorrection={detail?.idCorrection ?? 0} onSaved={handleSubSaved} />
    </>
  )
}

function FieldDisplay({ label, value }: { label: string; value: number }) { return <div className="space-y-1">{/* Label for display field */}<Label className="text-xs text-center w-full block">{label}</Label><div className="h-8 text-sm tabular-nums flex items-center justify-center border border-border rounded bg-white">{formatNumber(value || 0)}</div></div> }
function ComputedDisplay({ label, value }: { label: string; value: number }) { return <div className="space-y-1">{/* Label for display field */}<Label className="text-xs text-center w-full block">{label}</Label><div className="h-8 text-sm tabular-nums flex items-center justify-center border border-border rounded bg-white">{formatNumber(value)}</div></div> }

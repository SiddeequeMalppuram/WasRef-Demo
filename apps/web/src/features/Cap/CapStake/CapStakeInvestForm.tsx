//#region apps/web/src/features/Cap/CapStake/CapStakeInvestForm.tsx
/**
 * CapStakeInvestForm — Bottom panel for Cap_StakeInvest.
 */
//#endregion

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Plus, RefreshCw, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AibCardError } from '@/core/AibComponents/AibCard'
import { useAuthStore } from '@/features/Auth'
import { getComResources } from '@/features/Com/Resources/Resources.api'
import type { ComResourceDTO } from '@/features/Com/Resources/Resources.types'
import { getIDMain } from '@/features/Work/Work.api'
import { createCapStakeInvest, getCapStakeInvestDetail, updateCapStakeInvest } from '@/features/Cap/Cap.api'
import type { CreateCapStakeInvestInput, UpdateCapStakeInvestInput } from '@/features/Cap/Cap.types'

interface CapStakeInvestFormProps {
  idd: number
  initialStakeInvestId?: number | null
  onSaved: () => void
  onClose: () => void
}

interface IDMainItem { IDDate: number; SDate: string }
function parseNum(v: unknown): number { return Number(String(v ?? '').replace(/,/g, '')) || 0 }

export function CapStakeInvestForm({ idd, initialStakeInvestId, onSaved, onClose }: CapStakeInvestFormProps) {
  const user = useAuthStore((s) => s.user)
  const [workingIdd, setWorkingIdd] = useState<number>(idd)
  const [idPaid, setIdPaid] = useState<number>(idd)
  const [idCashier, setIdCashier] = useState<number>(0)
  const [idResources, setIdResources] = useState<number>(0)
  const [description, setDescription] = useState<string>('')
  const [investDeposit, setInvestDeposit] = useState<string>('0.00')
  const [investWithdrawal, setInvestWithdrawal] = useState<string>('0.00')
  const [finalized, setFinalized] = useState<boolean>(false)
  const [savedId, setSavedId] = useState<number | null>(initialStakeInvestId ?? null)

  const [resources, setResources] = useState<ComResourceDTO[]>([])
  const [cashierResources, setCashierResources] = useState<ComResourceDTO[]>([])
  const [idMainData, setIdMainData] = useState<IDMainItem[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => { setWorkingIdd(idd); setIdPaid(idd) }, [idd])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    Promise.all([getComResources(), getIDMain()])
      .then(async ([resData, idMainRes]) => {
        if (cancelled) return
        const sorted = [...resData].sort((a, b) => a.resourceName.localeCompare(b.resourceName))
        setResources(sorted)
        setCashierResources(sorted.filter((r) => r.Cashier === 1))
        setIdMainData(idMainRes.map((it) => ({ IDDate: Number((it as unknown as { IDDate: number }).IDDate), SDate: (it as unknown as { SDate: string }).SDate })) as IDMainItem[])
        if (initialStakeInvestId) {
          try {
            const rec = await getCapStakeInvestDetail(initialStakeInvestId)
            if (cancelled) return
            setWorkingIdd(rec.idd)
            setIdPaid(rec.idPaid)
            setIdCashier(rec.idCashier)
            setIdResources(rec.idResources)
            setDescription(rec.description ?? '')
            setInvestDeposit(String(rec.investDeposit))
            setInvestWithdrawal(String(rec.investWithdrawal))
            setFinalized(rec.finalized !== 0)
            setSavedId(rec.idStakeInvest)
          } catch (err) {
            if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load stake invest')
          }
        } else {
          if (sorted.length > 0) setIdResources(sorted[0].idResources)
          setIdCashier(user?.idCashier ?? 0)
          setIdPaid(user?.idp ?? idd)
        }
        setLoading(false)
      })
      .catch((err) => { if (!cancelled) { setError(err instanceof Error ? err.message : 'Failed to load lookups'); setLoading(false) } })
    return () => { cancelled = true }
  }, [initialStakeInvestId])

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 's') { e.preventDefault(); handleSave() }
      if (e.altKey && e.key.toLowerCase() === 'n') { e.preventDefault(); handleNew() }
      if ((e.altKey && e.key.toLowerCase() === 'd') || e.key === 'F9') { e.preventDefault(); onClose() }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workingIdd, idPaid, idCashier, idResources, description, investDeposit, investWithdrawal, finalized, savedId])

  const handleSave = async () => {
    if (!idResources) { setError('Please select Resources'); return }
    try {
      setSaving(true); setError(null)
      if (savedId !== null) {
        const patch: UpdateCapStakeInvestInput = { idd: workingIdd, idPaid, idCashier, idResources, description: description || null, investDeposit: parseNum(investDeposit), investWithdrawal: parseNum(investWithdrawal), finalized: finalized ? 1 : 0 }
        await updateCapStakeInvest(savedId, patch)
        onSaved(); toast.success('Saved successfully')
      } else {
        const input: CreateCapStakeInvestInput = { idd: workingIdd, idLogin: user?.idLogin ?? user?.id ?? 1, idPaid, idCashier, idResources, description: description || null, investDeposit: parseNum(investDeposit), investWithdrawal: parseNum(investWithdrawal), finalized: finalized ? 1 : 0 }
        const created = await createCapStakeInvest(input)
        setSavedId(created.idStakeInvest)
        onSaved(); toast.success('Saved successfully')
      }
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to save stake invest') }
    finally { setSaving(false) }
  }

  const handleNew = () => {
    setSavedId(null); setDescription(''); setInvestDeposit('0.00'); setInvestWithdrawal('0.00'); setFinalized(false); setError(null)
    if (resources.length > 0) setIdResources(resources[0].idResources)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-6">
        <div className="w-6 h-6 animate-spin border-4 border-blue-600 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="mt-2 mb-2 space-y-2 border-t pt-2">
      {/* AibCard for  Error */}
      {error && <AibCardError error={error} />}
      {/* Card for  StakeInvest Form */}
      <Card>
        <CardContent className="pt-3 pb-3">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <h3 className="flex flex-wrap items-center gap-2 text-sm font-semibold">
              {/* Label for  IDD */}
              IDD :
              {/* Select for  IDDate */}
              <Select value={workingIdd.toString()} onValueChange={(v) => setWorkingIdd(Number(v))} disabled={saving}>
                <SelectTrigger className="w-28 h-7 text-xs"><SelectValue placeholder="IDDate" /></SelectTrigger>
                <SelectContent className="max-h-72">
                  {idMainData.map((it) => (<SelectItem key={it.IDDate} value={it.IDDate.toString()}>{it.SDate}</SelectItem>))}
                </SelectContent>
              </Select>
              {/* Label for  IDP */}
              IDP :
              {/* Select for  IDPaid */}
              <Select value={idPaid.toString()} onValueChange={(v) => setIdPaid(Number(v))} disabled={saving}>
                <SelectTrigger className="w-28 h-7 text-xs"><SelectValue placeholder="Paid Date" /></SelectTrigger>
                <SelectContent className="max-h-72">
                  {idMainData.map((it) => (<SelectItem key={it.IDDate} value={it.IDDate.toString()}>{it.SDate}</SelectItem>))}
                </SelectContent>
              </Select>
              {/* Label for  IDC */}
              IDC :
              {/* Select for  Cashier */}
              <Select value={idCashier.toString()} onValueChange={(v) => setIdCashier(Number(v))} disabled={saving}>
                <SelectTrigger className="w-28 h-7 text-xs"><SelectValue placeholder="Cashier" /></SelectTrigger>
                <SelectContent>
                  {cashierResources.map((r) => (<SelectItem key={r.idResources} value={r.idResources.toString()}>{r.resourceName}</SelectItem>))}
                </SelectContent>
              </Select>
              <span className="ml-2 text-gray-800">ID : {savedId !== null ? `${savedId}` : '(new)'}</span>
            </h3>
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1 text-xs cursor-pointer">
                {/* Checkbox for  Finalized */}
                <input type="checkbox" className="accent-blue-600 cursor-pointer" checked={finalized} onChange={(e) => setFinalized(e.target.checked)} />
                Finalized
              </label>
              {/* Button for  New Entry */}
              <Button variant="outline" size="sm" onClick={handleNew} title="Alt+N - new entry"><Plus className="w-3 h-3 mr-1" /> New Entry</Button>
              {/* Button for  Save / Update */}
              <Button size="sm" onClick={handleSave} disabled={saving} title="Alt+S - save">
                {saving ? <RefreshCw className="w-3 h-3 mr-1 animate-spin" /> : <Save className="w-3 h-3 mr-1" />}
                {savedId !== null ? 'Update' : 'Save'}
              </Button>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              {/* Label for  Resources */}
              <Label className="text-xs">Resources</Label>
              {/* Select for  Resources */}
              <Select value={idResources ? String(idResources) : ''} onValueChange={(v) => setIdResources(Number(v))} disabled={saving}>
                <SelectTrigger className="w-full h-8 text-xs"><SelectValue placeholder="Resources" /></SelectTrigger>
                <SelectContent>
                  {resources.map((r) => (<SelectItem key={r.idResources} value={r.idResources.toString()}>{r.resourceName}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div>
              {/* Label for  Description */}
              <Label className="text-xs">Description</Label>
              {/* Input for  Description */}
              <Input className="w-full h-8 text-xs" value={description} onChange={(e) => setDescription(e.target.value.toUpperCase())} placeholder="Description" />
            </div>
            <div>
              {/* Label for  Deposit */}
              <Label className="text-xs">Deposit</Label>
              {/* Input for  Deposit */}
              <Input className="w-full h-8 text-xs text-right" inputMode="decimal" value={investDeposit} onChange={(e) => setInvestDeposit(e.target.value)} placeholder="0.00" />
            </div>
            <div>
              {/* Label for  Withdrawal */}
              <Label className="text-xs">Withdrawal</Label>
              {/* Input for  Withdrawal */}
              <Input className="w-full h-8 text-xs text-right" inputMode="decimal" value={investWithdrawal} onChange={(e) => setInvestWithdrawal(e.target.value)} placeholder="0.00" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

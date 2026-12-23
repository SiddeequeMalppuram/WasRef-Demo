//#region apps/web/src/features/Cap/CapStake/CapStakeForm.tsx
/**
 * CapStakeForm — Bottom panel for Cap_Stake (IDD/Resources/Investor/Partner/Owner/Finalized).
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
import { formatDecimal } from '@/core/lib/Aib.utils'
import { useAuthStore } from '@/features/Auth'
import { getComResources } from '@/features/Com/Resources/Resources.api'
import type { ComResourceDTO } from '@/features/Com/Resources/Resources.types'
import { getIDMain } from '@/features/Work/Work.api'
import { createCapStake, getCapStakeDetail, updateCapStake } from '@/features/Cap/Cap.api'
import type { CreateCapStakeInput, UpdateCapStakeInput } from '@/features/Cap/Cap.types'

interface CapStakeFormProps {
  idd: number
  initialStakeId?: number | null
  onSaved: () => void
  onClose: () => void
}

interface IDMainItem { IDDate: number; SDate: string }

function parseNum(v: unknown): number { return Number(String(v ?? '').replace(/,/g, '')) || 0 }

export function CapStakeForm({ idd, initialStakeId, onSaved, onClose }: CapStakeFormProps) {
  const user = useAuthStore((s) => s.user)
  const [workingIdd, setWorkingIdd] = useState<number>(idd)
  const [idResources, setIdResources] = useState<number>(0)
  const [description, setDescription] = useState<string>('')
  const [investorProfit, setInvestorProfit] = useState<string>('0.00')
  const [partnerProfit, setPartnerProfit] = useState<string>('0.00')
  const [ownerProfit, setOwnerProfit] = useState<string>('0.00')
  const [finalized, setFinalized] = useState<boolean>(false)
  const [savedId, setSavedId] = useState<number | null>(initialStakeId ?? null)

  const [resources, setResources] = useState<ComResourceDTO[]>([])
  const [idMainData, setIdMainData] = useState<IDMainItem[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => { setWorkingIdd(idd) }, [idd])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    Promise.all([getComResources(), getIDMain()])
      .then(async ([resData, idMainRes]) => {
        if (cancelled) return
        const sorted = [...resData].sort((a, b) => a.resourceName.localeCompare(b.resourceName))
        setResources(sorted)
        setIdMainData(idMainRes.map((it) => ({ IDDate: Number((it as unknown as { IDDate: number }).IDDate), SDate: (it as unknown as { SDate: string }).SDate })) as IDMainItem[])
        if (initialStakeId) {
          try {
            const rec = await getCapStakeDetail(initialStakeId)
            if (cancelled) return
            setWorkingIdd(rec.idd)
            setIdResources(rec.idResources)
            setDescription(rec.description ?? '')
            setInvestorProfit(formatDecimal(rec.investorProfit))
            setPartnerProfit(formatDecimal(rec.partnerProfit))
            setOwnerProfit(formatDecimal(rec.ownerProfit))
            setFinalized(rec.finalized !== 0)
            setSavedId(rec.idStake)
          } catch (err) {
            if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load stake')
          }
        } else {
          if (sorted.length > 0) setIdResources(sorted[0].idResources)
        }
        setLoading(false)
      })
      .catch((err) => {
        if (!cancelled) { setError(err instanceof Error ? err.message : 'Failed to load lookups'); setLoading(false) }
      })
    return () => { cancelled = true }
  }, [initialStakeId])

  // -- Global shortcuts: Alt+S save, Alt+N new, F9/Alt+D close --------
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 's') { e.preventDefault(); handleSave() }
      if (e.altKey && e.key.toLowerCase() === 'n') { e.preventDefault(); handleNew() }
      if ((e.altKey && e.key.toLowerCase() === 'd') || e.key === 'F9') { e.preventDefault(); onClose() }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workingIdd, idResources, description, investorProfit, partnerProfit, ownerProfit, finalized, savedId])

  const handleSave = async () => {
    if (!idResources) { setError('Please select Resources'); return }
    try {
      setSaving(true); setError(null)
      if (savedId !== null) {
        const patch: UpdateCapStakeInput = {
          idd: workingIdd,
          idResources,
          description: description || null,
          investorProfit: parseNum(investorProfit),
          partnerProfit: parseNum(partnerProfit),
          ownerProfit: parseNum(ownerProfit),
          finalized: finalized ? 1 : 0,
        }
        await updateCapStake(savedId, patch)
        onSaved(); toast.success('Saved successfully')
      } else {
        const input: CreateCapStakeInput = {
          idd: workingIdd,
          idLogin: user?.idLogin ?? user?.id ?? 1,
          idResources,
          description: description || null,
          investorProfit: parseNum(investorProfit),
          partnerProfit: parseNum(partnerProfit),
          ownerProfit: parseNum(ownerProfit),
          finalized: finalized ? 1 : 0,
        }
        const created = await createCapStake(input)
        setSavedId(created.idStake)
        onSaved(); toast.success('Saved successfully')
      }
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to save stake') }
    finally { setSaving(false) }
  }

  const handleNew = () => {
    setSavedId(null)
    setDescription('')
    setInvestorProfit('0.00')
    setPartnerProfit('0.00')
    setOwnerProfit('0.00')
    setFinalized(false)
    setError(null)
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
      {/* Card for  Stake Form */}
      <Card>
        <CardContent className="pt-3 pb-3">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              {/* Label for  IDD */}
              IDD :
              {/* Select for  IDDate */}
              <Select value={workingIdd.toString()} onValueChange={(v) => setWorkingIdd(Number(v))} disabled={saving}>
                <SelectTrigger className="w-32 h-7 text-xs">
                  <SelectValue placeholder="IDDate" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {idMainData.map((it) => (
                    <SelectItem key={it.IDDate} value={it.IDDate.toString()}>{it.SDate}</SelectItem>
                  ))}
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
              <Button variant="outline" size="sm" onClick={handleNew} title="Alt+N - new entry">
                <Plus className="w-3 h-3 mr-1" /> New Entry
              </Button>
              {/* Button for  Save / Update */}
              <Button size="sm" onClick={handleSave} disabled={saving} title="Alt+S - save">
                {saving ? <RefreshCw className="w-3 h-3 mr-1 animate-spin" /> : <Save className="w-3 h-3 mr-1" />}
                {savedId !== null ? 'Update' : 'Save'}
              </Button>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div>
              {/* Label for  Resources */}
              <Label className="text-xs">Resources</Label>
              {/* Select for  Resources */}
              <Select value={idResources ? String(idResources) : ''} onValueChange={(v) => setIdResources(Number(v))} disabled={saving}>
                <SelectTrigger className="w-full h-8 text-xs">
                  <SelectValue placeholder="Resources" />
                </SelectTrigger>
                <SelectContent>
                  {resources.map((r) => (
                    <SelectItem key={r.idResources} value={r.idResources.toString()}>{r.resourceName}</SelectItem>
                  ))}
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
              {/* Label for  InvestorProfit */}
              <Label className="text-xs">Investor Profit</Label>
              {/* Input for  InvestorProfit */}
              <Input className="w-full h-8 text-xs text-right" inputMode="decimal" value={investorProfit} onChange={(e) => setInvestorProfit(e.target.value)} placeholder="0.00" />
            </div>
            <div>
              {/* Label for  PartnerProfit */}
              <Label className="text-xs">Partner Profit</Label>
              {/* Input for  PartnerProfit */}
              <Input className="w-full h-8 text-xs text-right" inputMode="decimal" value={partnerProfit} onChange={(e) => setPartnerProfit(e.target.value)} placeholder="0.00" />
            </div>
            <div>
              {/* Label for  OwnerProfit */}
              <Label className="text-xs">Owner Profit</Label>
              {/* Input for  OwnerProfit */}
              <Input className="w-full h-8 text-xs text-right" inputMode="decimal" value={ownerProfit} onChange={(e) => setOwnerProfit(e.target.value)} placeholder="0.00" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

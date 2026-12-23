//#region apps/web/src/features/Exp/TabExp/Emp/TabExpPaidFormSheet.tsx
/**
 * TabExpPaidFormSheet â€” compact bottom-sheet form for Exp_EmpPaid.
 * Tab counterpart of ExpEmpPaidForm (Employee + Date Paid + Cashier + Paid).
 * Keep the create/update payload in sync with ExpEmpPaidForm.tsx.
 */
//#endregion

import { useEffect, useState } from 'react'
import { AlertCircle, Save, X } from 'lucide-react'
import { toast } from 'sonner'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useAuthStore } from '@/features/Auth'
import { toTitleCase } from '@/core/lib/Aib.utils'
import { createExpEmpPaid, getExpEmpPaidDetail, updateExpEmpPaid } from '../../Exp.api'
import {
  TabCheckbox,
  TabField,
  TabInput,
  TabNumberInput,
  TabSection,
  TabSelect,
} from '../shared/TabExpField'
import { useTabExpLookups } from '../shared/useTabExpLookups'
import { iddOptionLabel } from '../shared/utils'

interface TabExpPaidFormSheetProps {
  isOpen: boolean
  onClose: () => void
  idd: number
  initialId?: number | null
  onSaved: () => void
}

interface MasterForm {
  idResources: number
  idPaid: number
  idCashier: number
  description: string
  paid: number
  finalized: boolean
}

function blankMaster(idd: number, idCashier: number): MasterForm {
  return { idResources: 0, idPaid: idd, idCashier, description: '', paid: 0, finalized: false }
}

export function TabExpPaidFormSheet({ isOpen, onClose, idd, initialId, onSaved }: TabExpPaidFormSheetProps) {
  const user = useAuthStore((s) => s.user)
  const lookups = useTabExpLookups('paid')

  const [savedId, setSavedId] = useState<number | null>(null)
  const [workingIdd, setWorkingIdd] = useState<number>(idd)
  const [master, setMaster] = useState<MasterForm>(() => blankMaster(idd, 0))
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) return
    let cancelled = false
    setError(null)

    if (!initialId) {
      setSavedId(null)
      setWorkingIdd(idd)
      setMaster(blankMaster(idd, user?.idCashier ?? 0))
      return
    }

    setLoading(true)
    void (async () => {
      try {
        const detail = await getExpEmpPaidDetail(initialId)
        if (cancelled) return
        setSavedId(detail.idEmpPaid)
        setWorkingIdd(detail.idd)
        setMaster({
          idResources: detail.idResources,
          idPaid: detail.idPaid,
          idCashier: detail.idCashier,
          description: detail.description ?? '',
          paid: detail.paid,
          finalized: detail.finalized !== 0,
        })
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load paid record')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [isOpen, initialId, idd, user?.idCashier])

  const handleSave = async () => {
    if (!master.idResources) {
      setError('Please select an employee')
      return
    }
    try {
      setSaving(true)
      setError(null)
      const normalizedDesc = master.description ? toTitleCase(master.description.trim()) : ''
      const payload = {
        idd: workingIdd,
        idPaid: master.idPaid,
        idCashier: master.idCashier,
        idResources: master.idResources,
        description: normalizedDesc || null,
        paid: master.paid,
        finalized: master.finalized ? 1 : 0,
      }
      if (savedId !== null) {
        await updateExpEmpPaid(savedId, payload)
      } else {
        const created = await createExpEmpPaid({
          ...payload,
          idLogin: user?.idLogin ?? user?.id ?? 1,
        })
        setSavedId(created.idEmpPaid)
      }
      onSaved()
      toast.success('Saved successfully')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save paid record')
    } finally {
      setSaving(false)
    }
  }

  return (
    /* Sheet for  Paid */
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent side="bottom" className="rounded-t-lg max-h-[92vh] overflow-y-auto px-4 pb-6 pt-2">
        <SheetHeader className="w-full">
          {/* Title for  Paid */}
          <SheetTitle className="w-full text-center text-base">
            Paid{savedId ? ` â€” #${savedId}` : ' â€” New'}
          </SheetTitle>
        </SheetHeader>

        <div className="mt-2 space-y-3">
          {/* AibCard for  Error */}
          {error ? (
            <div className="flex items-center gap-2 rounded-md border border-destructive-bg bg-destructive-bg px-3 py-2 text-sm text-destructive">
              {/* Icon for  Error */}
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-6 h-6 animate-spin rounded-full border-4 border-violet-600 border-t-transparent" />
            </div>
          ) : (
            <>
              {/* Card for  Master */}
              <TabSection title="Paid">
                <div className="grid grid-cols-2 gap-2">
                  <TabField label="IDDate" required htmlFor="exp-mobile-paid-idd">
                    {/* Select for  IDDate */}
                    <TabSelect
                      id="exp-mobile-paid-idd"
                      value={workingIdd}
                      onChange={(v) => setWorkingIdd(Number(v))}
                      options={lookups.idMain.map((d) => ({ value: d.IDDate, label: iddOptionLabel(d.IDDate) }))}
                    />
                  </TabField>
                  <TabField label="Date Paid" htmlFor="exp-mobile-paid-idpaid">
                    {/* Select for  Paid Date */}
                    <TabSelect
                      id="exp-mobile-paid-idpaid"
                      value={master.idPaid}
                      onChange={(v) => setMaster((prev) => ({ ...prev, idPaid: Number(v) }))}
                      options={lookups.idMain.map((d) => ({ value: d.IDDate, label: iddOptionLabel(d.IDDate) }))}
                    />
                  </TabField>
                </div>

                <TabField label="Employee" required htmlFor="exp-mobile-paid-resource">
                  {/* Select for  Employee */}
                  <TabSelect
                    id="exp-mobile-paid-resource"
                    value={master.idResources}
                    onChange={(v) => setMaster((prev) => ({ ...prev, idResources: Number(v) }))}
                    options={lookups.resources.map((r) => ({ value: r.idResources, label: r.resourceName }))}
                    allowEmpty
                    placeholder="Select employee"
                  />
                </TabField>

                <div className="grid grid-cols-2 gap-2">
                  <TabField label="Cashier">
                    {/* Select for  Cashier */}
                    <TabSelect
                      value={master.idCashier}
                      onChange={(v) => setMaster((prev) => ({ ...prev, idCashier: Number(v) }))}
                      options={lookups.cashierResources.map((r) => ({ value: r.idResources, label: r.resourceName }))}
                      allowEmpty
                      placeholder="Select cashier"
                    />
                  </TabField>
                  <TabField label="Paid">
                    {/* Input for  Paid */}
                    <TabNumberInput
                      value={master.paid}
                      onChange={(v) => setMaster((prev) => ({ ...prev, paid: v }))}
                    />
                  </TabField>
                </div>

                <TabField label="Description">
                  {/* Input for  Description */}
                  <TabInput
                    value={master.description}
                    placeholder="e.g. Salary advance"
                    onChange={(v) => setMaster((prev) => ({ ...prev, description: v }))}
                  />
                </TabField>

                {lookups.paidDescriptions.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {lookups.paidDescriptions.slice(0, 8).map((desc) => (
                      /* Button for  previous description */
                      <button
                        key={desc}
                        type="button"
                        onClick={() => setMaster((prev) => ({ ...prev, description: desc }))}
                        className="px-2 py-1 text-xs font-medium rounded-full border border-gray-300 bg-white active:bg-gray-100"
                      >
                        {desc}
                      </button>
                    ))}
                  </div>
                ) : null}

                <TabCheckbox
                  checked={master.finalized}
                  onChange={(checked) => setMaster((prev) => ({ ...prev, finalized: checked }))}
                  label="Finalized"
                />
              </TabSection>

              {/* Button for  Save paid */}
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="w-full h-12 inline-flex items-center justify-center gap-2 bg-blue-600 text-white text-base font-semibold rounded-md shadow-sm active:bg-blue-700 transition-colors disabled:opacity-50"
              >
                <Save className="w-5 h-5" /> {saving ? 'Saving...' : savedId ? 'Update' : 'Save'}
              </button>

              {/* Button for  Done */}
              <button
                type="button"
                onClick={onClose}
                className="w-full h-12 inline-flex items-center justify-center gap-2 border border-gray-300 text-base font-semibold rounded-md shadow-sm active:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" /> Done
              </button>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

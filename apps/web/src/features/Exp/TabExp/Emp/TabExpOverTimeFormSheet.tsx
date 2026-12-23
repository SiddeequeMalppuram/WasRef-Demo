//#region apps/web/src/features/Exp/TabExp/Emp/TabExpOverTimeFormSheet.tsx
/**
 * TabExpOverTimeFormSheet — compact bottom-sheet form for Exp_EmpOverTime.
 * Tab counterpart of ExpEmpOverTimeForm (Employee + Hours + OverTime).
 * Keep the create/update payload in sync with ExpEmpOverTimeForm.tsx.
 */
//#endregion

import { useEffect, useState } from 'react'
import { AlertCircle, Save, X } from 'lucide-react'
import { toast } from 'sonner'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useAuthStore } from '@/features/Auth'
import { createExpEmpOverTime, getExpEmpOverTimeDetail, updateExpEmpOverTime } from '../../Exp.api'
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

interface TabExpOverTimeFormSheetProps {
  isOpen: boolean
  onClose: () => void
  idd: number
  initialId?: number | null
  onSaved: () => void
}

interface MasterForm {
  idResources: number
  description: string
  hours: number
  overTime: number
  finalized: boolean
}

function blankMaster(): MasterForm {
  return { idResources: 0, description: 'OverTime', hours: 1, overTime: 0, finalized: false }
}

export function TabExpOverTimeFormSheet({
  isOpen,
  onClose,
  idd,
  initialId,
  onSaved,
}: TabExpOverTimeFormSheetProps) {
  const user = useAuthStore((s) => s.user)
  const lookups = useTabExpLookups('overtime')

  const [savedId, setSavedId] = useState<number | null>(null)
  const [workingIdd, setWorkingIdd] = useState<number>(idd)
  const [master, setMaster] = useState<MasterForm>(blankMaster)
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
      setMaster(blankMaster())
      return
    }

    setLoading(true)
    void (async () => {
      try {
        const detail = await getExpEmpOverTimeDetail(initialId)
        if (cancelled) return
        setSavedId(detail.idEmpOverTime)
        setWorkingIdd(detail.idd)
        setMaster({
          idResources: detail.idResources,
          description: detail.description ?? 'OverTime',
          hours: detail.hours,
          overTime: detail.overTime,
          finalized: detail.finalized !== 0,
        })
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load overtime')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [isOpen, initialId, idd])

  const handleSave = async () => {
    if (!master.idResources) {
      setError('Please select an employee')
      return
    }
    try {
      setSaving(true)
      setError(null)
      const payload = {
        idd: workingIdd,
        idResources: master.idResources,
        description: master.description || null,
        hours: master.hours,
        overTime: master.overTime,
        finalized: master.finalized ? 1 : 0,
      }
      if (savedId !== null) {
        await updateExpEmpOverTime(savedId, payload)
      } else {
        const created = await createExpEmpOverTime({
          ...payload,
          idLogin: user?.idLogin ?? user?.id ?? 1,
        })
        setSavedId(created.idEmpOverTime)
      }
      onSaved()
      toast.success('Saved successfully')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save overtime')
    } finally {
      setSaving(false)
    }
  }

  return (
    /* Sheet for  OverTime */
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent side="bottom" className="rounded-t-lg max-h-[92vh] overflow-y-auto px-4 pb-6 pt-2">
        <SheetHeader className="w-full">
          {/* Title for  OverTime */}
          <SheetTitle className="w-full text-center text-base">
            OverTime{savedId ? ` — #${savedId}` : ' — New'}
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
              <TabSection title="OverTime">
                <TabField label="IDDate" required htmlFor="exp-mobile-ot-idd">
                  {/* Select for  IDDate */}
                  <TabSelect
                    id="exp-mobile-ot-idd"
                    value={workingIdd}
                    onChange={(v) => setWorkingIdd(Number(v))}
                    options={lookups.idMain.map((d) => ({ value: d.IDDate, label: iddOptionLabel(d.IDDate) }))}
                  />
                </TabField>

                <TabField label="Employee" required htmlFor="exp-mobile-ot-resource">
                  {/* Select for  Employee */}
                  <TabSelect
                    id="exp-mobile-ot-resource"
                    value={master.idResources}
                    onChange={(v) => setMaster((prev) => ({ ...prev, idResources: Number(v) }))}
                    options={lookups.resources.map((r) => ({ value: r.idResources, label: r.resourceName }))}
                    allowEmpty
                    placeholder="Select employee"
                  />
                </TabField>

                <TabField label="Description">
                  {/* Input for  Description */}
                  <TabInput
                    value={master.description}
                    onChange={(v) => setMaster((prev) => ({ ...prev, description: v }))}
                  />
                </TabField>

                <div className="grid grid-cols-2 gap-2">
                  <TabField label="Hours">
                    {/* Input for  Hours */}
                    <TabNumberInput
                      value={master.hours}
                      onChange={(v) => setMaster((prev) => ({ ...prev, hours: v }))}
                    />
                  </TabField>
                  <TabField label="OverTime">
                    {/* Input for  OverTime */}
                    <TabNumberInput
                      value={master.overTime}
                      onChange={(v) => setMaster((prev) => ({ ...prev, overTime: v }))}
                    />
                  </TabField>
                </div>

                <TabCheckbox
                  checked={master.finalized}
                  onChange={(checked) => setMaster((prev) => ({ ...prev, finalized: checked }))}
                  label="Finalized"
                />
              </TabSection>

              {/* Button for  Save overtime */}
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

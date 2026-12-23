//#region apps/web/src/features/Exp/TabExp/Emp/TabExpSalaryFormSheet.tsx
/**
 * TabExpSalaryFormSheet — compact bottom-sheet form for Exp_EmpSalary.
 * Tab counterpart of ExpEmpSalaryForm (Start/End IDD + Days + Salary).
 * Keep the create/update payload in sync with ExpEmpSalaryForm.tsx.
 */
//#endregion

import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, Save, X } from 'lucide-react'
import { toast } from 'sonner'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useAuthStore } from '@/features/Auth'
import { createExpEmpSalary, getExpEmpSalaryDetail, updateExpEmpSalary } from '../../Exp.api'
import {
  TabCheckbox,
  TabField,
  TabInput,
  TabNumberInput,
  TabSection,
  TabSelect,
} from '../shared/TabExpField'
import { useTabExpLookups } from '../shared/useTabExpLookups'
import { iddOptionLabel, monthBounds } from '../shared/utils'

interface TabExpSalaryFormSheetProps {
  isOpen: boolean
  onClose: () => void
  idd: number
  initialId?: number | null
  onSaved: () => void
}

interface MasterForm {
  idResources: number
  startIdd: number | null
  endIdd: number | null
  description: string
  salary: number
  finalized: boolean
}

function blankMaster(idd: number): MasterForm {
  const { startIdd, endIdd } = monthBounds(idd)
  return {
    idResources: 0,
    startIdd,
    endIdd,
    description: 'Salary',
    salary: 0,
    finalized: false,
  }
}

export function TabExpSalaryFormSheet({
  isOpen,
  onClose,
  idd,
  initialId,
  onSaved,
}: TabExpSalaryFormSheetProps) {
  const user = useAuthStore((s) => s.user)
  const lookups = useTabExpLookups('salary')

  const [savedId, setSavedId] = useState<number | null>(null)
  const [workingIdd, setWorkingIdd] = useState<number>(idd)
  const [master, setMaster] = useState<MasterForm>(() => blankMaster(idd))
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
      setMaster(blankMaster(idd))
      return
    }

    setLoading(true)
    void (async () => {
      try {
        const detail = await getExpEmpSalaryDetail(initialId)
        if (cancelled) return
        setSavedId(detail.idEmpSalary)
        setWorkingIdd(detail.idd)
        setMaster({
          idResources: detail.idResources,
          startIdd: detail.startIdd,
          endIdd: detail.endIdd,
          description: detail.description ?? 'Salary',
          salary: detail.salary,
          finalized: detail.finalized !== 0,
        })
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load salary')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [isOpen, initialId, idd])

  const computedDays = useMemo(() => {
    const s = master.startIdd ?? 0
    const e = master.endIdd ?? 0
    return e !== 0 && s !== 0 ? 1 + e - s : 0
  }, [master.startIdd, master.endIdd])

  const handleChangeIdDate = (value: string) => {
    const nextIdd = Number(value)
    setWorkingIdd(nextIdd)
    if (savedId === null) {
      const { startIdd, endIdd } = monthBounds(nextIdd)
      setMaster((prev) => ({ ...prev, startIdd, endIdd }))
    }
  }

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
        startIdd: master.startIdd,
        endIdd: master.endIdd,
        description: master.description || null,
        salary: master.salary,
        finalized: master.finalized ? 1 : 0,
      }
      if (savedId !== null) {
        await updateExpEmpSalary(savedId, payload)
      } else {
        const created = await createExpEmpSalary({
          ...payload,
          idLogin: user?.idLogin ?? user?.id ?? 1,
        })
        setSavedId(created.idEmpSalary)
      }
      onSaved()
      toast.success('Saved successfully')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save salary')
    } finally {
      setSaving(false)
    }
  }

  return (
    /* Sheet for  Salary */
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent side="bottom" className="rounded-t-lg max-h-[92vh] overflow-y-auto px-4 pb-6 pt-2">
        <SheetHeader className="w-full">
          {/* Title for  Salary */}
          <SheetTitle className="w-full text-center text-base">
            Salary{savedId ? ` — #${savedId}` : ' — New'}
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
              <TabSection title="Salary">
                <TabField label="IDDate" required htmlFor="exp-mobile-salary-idd">
                  {/* Select for  IDDate */}
                  <TabSelect
                    id="exp-mobile-salary-idd"
                    value={workingIdd}
                    onChange={handleChangeIdDate}
                    options={lookups.idMain.map((d) => ({ value: d.IDDate, label: iddOptionLabel(d.IDDate) }))}
                  />
                </TabField>

                <TabField label="Employee" required htmlFor="exp-mobile-salary-resource">
                  {/* Select for  Employee */}
                  <TabSelect
                    id="exp-mobile-salary-resource"
                    value={master.idResources}
                    onChange={(v) => setMaster((prev) => ({ ...prev, idResources: Number(v) }))}
                    options={lookups.resources.map((r) => ({ value: r.idResources, label: r.resourceName }))}
                    allowEmpty
                    placeholder="Select employee"
                  />
                </TabField>

                <div className="grid grid-cols-2 gap-2">
                  <TabField label="Start IDD">
                    {/* Select for  StartIDD */}
                    <TabSelect
                      value={master.startIdd ?? ''}
                      onChange={(v) => setMaster((prev) => ({ ...prev, startIdd: v ? Number(v) : null }))}
                      options={lookups.idMain.map((d) => ({ value: d.IDDate, label: iddOptionLabel(d.IDDate) }))}
                      allowEmpty
                      placeholder="-"
                    />
                  </TabField>
                  <TabField label="End IDD">
                    {/* Select for  EndIDD */}
                    <TabSelect
                      value={master.endIdd ?? ''}
                      onChange={(v) => setMaster((prev) => ({ ...prev, endIdd: v ? Number(v) : null }))}
                      options={lookups.idMain.map((d) => ({ value: d.IDDate, label: iddOptionLabel(d.IDDate) }))}
                      allowEmpty
                      placeholder="-"
                    />
                  </TabField>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <TabField label="Days">
                    {/* Input for  Days (read-only) */}
                    <TabNumberInput value={computedDays} onChange={() => {}} readOnly />
                  </TabField>
                  <TabField label="Salary">
                    {/* Input for  Salary */}
                    <TabNumberInput
                      value={master.salary}
                      onChange={(v) => setMaster((prev) => ({ ...prev, salary: v }))}
                    />
                  </TabField>
                </div>

                <TabField label="Description">
                  {/* Input for  Description */}
                  <TabInput
                    value={master.description}
                    onChange={(v) => setMaster((prev) => ({ ...prev, description: v }))}
                  />
                </TabField>

                <TabCheckbox
                  checked={master.finalized}
                  onChange={(checked) => setMaster((prev) => ({ ...prev, finalized: checked }))}
                  label="Finalized"
                />
              </TabSection>

              {/* Button for  Save salary */}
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

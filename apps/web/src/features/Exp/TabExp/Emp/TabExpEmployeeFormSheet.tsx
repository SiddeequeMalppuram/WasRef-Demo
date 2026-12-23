//#region apps/web/src/features/Exp/TabExp/Emp/TabExpEmployeeFormSheet.tsx
/**
 * TabExpEmployeeFormSheet — compact bottom-sheet form for Exp_Employee.
 * Tab counterpart of ExpEmployeeForm (commission components + computed Amount).
 * Keep the create/update payload in sync with ExpEmployeeForm.tsx.
 */
//#endregion

import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, Save, X } from 'lucide-react'
import { toast } from 'sonner'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useAuthStore } from '@/features/Auth'
import { formatDecimal } from '@/core/lib/Aib.utils'
import { createExpEmployee, getExpEmployeeDetail, updateExpEmployee } from '../../Exp.api'
import {
  TabCheckbox,
  TabField,
  TabInput,
  TabNumberInput,
  TabSection,
  TabSelect,
} from '../shared/TabExpField'
import { useTabExpLookups } from '../shared/useTabExpLookups'
import { employeeAmount, iddOptionLabel } from '../shared/utils'

interface TabExpEmployeeFormSheetProps {
  isOpen: boolean
  onClose: () => void
  idd: number
  initialId?: number | null
  onSaved: () => void
}

interface MasterForm {
  idResources: number
  description: string
  producer: number
  director: number
  executor: number
  helper: number
  commission: number
  extra: number
  oldBalance: number
  finalized: boolean
}

function blankMaster(): MasterForm {
  return {
    idResources: 0,
    description: '',
    producer: 0,
    director: 0,
    executor: 0,
    helper: 0,
    commission: 0,
    extra: 0,
    oldBalance: 0,
    finalized: false,
  }
}

export function TabExpEmployeeFormSheet({
  isOpen,
  onClose,
  idd,
  initialId,
  onSaved,
}: TabExpEmployeeFormSheetProps) {
  const user = useAuthStore((s) => s.user)
  const lookups = useTabExpLookups('employee')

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
        const detail = await getExpEmployeeDetail(initialId)
        if (cancelled) return
        setSavedId(detail.idEmployee)
        setWorkingIdd(detail.idd)
        setMaster({
          idResources: detail.idResources,
          description: detail.description ?? '',
          producer: detail.producer,
          director: detail.director,
          executor: detail.executor,
          helper: detail.helper,
          commission: detail.commission,
          extra: detail.extra,
          oldBalance: detail.oldBalance,
          finalized: detail.finalized !== 0,
        })
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load employee expense')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [isOpen, initialId, idd])

  const amount = useMemo(() => employeeAmount(master), [master])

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
        producer: master.producer,
        director: master.director,
        executor: master.executor,
        helper: master.helper,
        commission: master.commission,
        extra: master.extra,
        oldBalance: master.oldBalance,
        finalized: master.finalized ? 1 : 0,
      }
      if (savedId !== null) {
        await updateExpEmployee(savedId, payload)
      } else {
        const created = await createExpEmployee({
          ...payload,
          idLogin: user?.idLogin ?? user?.id ?? 1,
        })
        setSavedId(created.idEmployee)
      }
      onSaved()
      toast.success('Saved successfully')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save employee expense')
    } finally {
      setSaving(false)
    }
  }

  return (
    /* Sheet for  Employee Expense */
    <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent side="bottom" className="rounded-t-lg max-h-[92vh] overflow-y-auto px-4 pb-6 pt-2">
        <SheetHeader className="w-full">
          {/* Title for  Employee Expense */}
          <SheetTitle className="w-full text-center text-base">
            Employee Expense{savedId ? ` — #${savedId}` : ' — New'}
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
              <TabSection title="Employee Expense">
                <TabField label="IDDate" required htmlFor="exp-mobile-emp-idd">
                  {/* Select for  IDDate */}
                  <TabSelect
                    id="exp-mobile-emp-idd"
                    value={workingIdd}
                    onChange={(v) => setWorkingIdd(Number(v))}
                    options={lookups.idMain.map((d) => ({ value: d.IDDate, label: iddOptionLabel(d.IDDate) }))}
                  />
                </TabField>

                <TabField label="Employee" required htmlFor="exp-mobile-emp-resource">
                  {/* Select for  Employee */}
                  <TabSelect
                    id="exp-mobile-emp-resource"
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
                  <TabField label="Producer">
                    {/* Input for  Producer */}
                    <TabNumberInput
                      value={master.producer}
                      onChange={(v) => setMaster((prev) => ({ ...prev, producer: v }))}
                    />
                  </TabField>
                  <TabField label="Director">
                    {/* Input for  Director */}
                    <TabNumberInput
                      value={master.director}
                      onChange={(v) => setMaster((prev) => ({ ...prev, director: v }))}
                    />
                  </TabField>
                  <TabField label="Executor">
                    {/* Input for  Executor */}
                    <TabNumberInput
                      value={master.executor}
                      onChange={(v) => setMaster((prev) => ({ ...prev, executor: v }))}
                    />
                  </TabField>
                  <TabField label="Helper">
                    {/* Input for  Helper */}
                    <TabNumberInput
                      value={master.helper}
                      onChange={(v) => setMaster((prev) => ({ ...prev, helper: v }))}
                    />
                  </TabField>
                  <TabField label="Commission">
                    {/* Input for  Commission */}
                    <TabNumberInput
                      value={master.commission}
                      onChange={(v) => setMaster((prev) => ({ ...prev, commission: v }))}
                    />
                  </TabField>
                  <TabField label="Extra">
                    {/* Input for  Extra */}
                    <TabNumberInput
                      value={master.extra}
                      onChange={(v) => setMaster((prev) => ({ ...prev, extra: v }))}
                    />
                  </TabField>
                  <TabField label="Old Balance">
                    {/* Input for  Old Balance */}
                    <TabNumberInput
                      value={master.oldBalance}
                      onChange={(v) => setMaster((prev) => ({ ...prev, oldBalance: v }))}
                    />
                  </TabField>
                  <TabField label="Amount">
                    {/* Input for  Amount (read-only) */}
                    <TabNumberInput value={amount} onChange={() => {}} readOnly />
                  </TabField>
                </div>

                <div className="text-center text-xs text-gray-500">Amount : {formatDecimal(amount)}</div>

                <TabCheckbox
                  checked={master.finalized}
                  onChange={(checked) => setMaster((prev) => ({ ...prev, finalized: checked }))}
                  label="Finalized"
                />
              </TabSection>

              {/* Button for  Save master */}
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
